"""The most recent RoomCall broadcast without message content, and each announcement's task."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .announcements import Announcer
from .button import announcement_device
from .const import DOMAIN, SIGNAL_ANNOUNCEMENT, SIGNAL_CALL_FINISHED
from .core import CallRecord


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([LastCallSensor(entry)])
    announcer: Announcer = hass.data[DOMAIN].announcer
    for subentry_id, item in announcer.items.items():
        if item.task:
            async_add_entities(
                [TaskSensor(entry, announcer, subentry_id)], config_subentry_id=subentry_id
            )


class LastCallSensor(SensorEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "last_call"
    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_icon = "mdi:account-voice"

    def __init__(self, entry: ConfigEntry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_last_call"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name="RoomCall",
            manufacturer="RoomCall",
            entry_type=DeviceEntryType.SERVICE,
        )
        self._record: CallRecord | None = None

    async def async_added_to_hass(self) -> None:
        records = self.hass.data[DOMAIN].history.records()
        self._record = records[0] if records else None
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_CALL_FINISHED, self._on_call)
        )
        self.async_on_remove(
            self.hass.bus.async_listen("roomcall_delivery_updated", self._on_delivery)
        )

    @callback
    def _on_delivery(self, event) -> None:
        self.async_write_ha_state()

    @callback
    def _on_call(self, record: CallRecord) -> None:
        self._record = record
        self.async_write_ha_state()

    @property
    def native_value(self) -> Any:
        return self._record.at if self._record else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        if self._record is None:
            return None
        return {
            "kind": self._record.kind,
            "priority": self._record.priority,
            "ok": self._record.ok,
            "accepted_count": sum(result.ok for result in self._record.results),
            "failed_count": sum(not result.ok for result in self._record.results),
            "skipped_count": len(self._record.skipped),
        }


class TaskSensor(SensorEntity):
    """idle, open (waiting for someone to do it) or done, with who did it and when."""

    _attr_has_entity_name = True
    _attr_translation_key = "task"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_icon = "mdi:clipboard-check-outline"

    def __init__(self, entry: ConfigEntry, announcer: Announcer, subentry_id: str) -> None:
        self._attr_options = ["idle", "open", "done"]
        self._item = announcer.items[subentry_id]
        self._attr_unique_id = f"{subentry_id}_task"
        self._attr_device_info = announcement_device(entry, subentry_id)

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(
                self.hass, f"{SIGNAL_ANNOUNCEMENT}_{self._item.subentry_id}", self._updated
            )
        )

    @callback
    def _updated(self) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> str | None:
        return self._item.task_state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        summary = self._item.task_summary()
        return {key: summary[key] for key in ("task", "opened", "done", "done_by")}
