"""Check caller attribution without contacting live phones."""

from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from custom_components.roomcall.core import CallRecord
from custom_components.roomcall.replies import notify_call
from pytest_homeassistant_custom_component.common import async_mock_service


@pytest.mark.parametrize(
    ("caller", "name", "active", "system", "room", "origin"),
    [
        ("u1", "  Alex  ", True, False, None, "Alex"),
        ("u2", "Lee", True, False, "kitchen", "Lee (Kitchen)"),
        ("u3", "   ", True, False, None, "someone"),
        ("u4", None, True, False, "kitchen", "Kitchen"),
        ("u5", "Internal", True, True, None, "someone"),
        ("u6", "Inactive", False, False, None, "someone"),
        ("deleted", None, False, False, None, "someone"),
        (None, None, False, False, "kitchen", "Kitchen"),
    ],
)
async def test_sender(hass, caller, name, active, system, room, origin):
    user = SimpleNamespace(name=name, is_active=active, system_generated=system)
    lookup = AsyncMock(return_value=None if caller == "deleted" else user)
    phone = async_mock_service(hass, "notify", "phone")
    record = CallRecord("basement", "message", [], from_room=room, message="Dinner")
    with patch.object(hass.auth, "async_get_user", lookup):
        await notify_call(
            hass,
            record,
            services=["notify.phone"],
            dashboard_path="/home",
            caller_user_id=caller,
            room_names={"kitchen": "Kitchen", "basement": "Basement"},
        )
    await hass.async_block_till_done()
    if caller:
        lookup.assert_awaited_once_with(caller)
    else:
        lookup.assert_not_awaited()
    assert phone[0].data["message"] == f"{origin} → Basement: “Dinner”"
    assert phone[0].data["data"]["url"] == f"/home?roomcall={room or 'all'}"
