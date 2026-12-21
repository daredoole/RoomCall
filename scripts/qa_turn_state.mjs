import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('custom_components/roomcall/frontend/roomcall-views.js');
const {TalkTurns,inboundAudioStats}=await import('data:text/javascript;base64,'+src.toString('base64'));
const describe=(key,{value})=>key+"="+value;
const rx={type:"inbound-rtp",kind:"audio",packetsLost:2,jitter:.007,
  jitterBufferDelay:3,jitterBufferEmittedCount:150,concealedSamples:92};
assert.equal(inboundAudioStats([rx],describe),
  "radio_lost=2 · radio_jitter=7 · radio_buffer=20 · radio_concealed=92");
assert.equal(inboundAudioStats([{...rx,kind:"video"}],describe),"");
assert.equal(inboundAudioStats([{type:"inbound-rtp",kind:"audio",jitterBufferDelay:2,
  jitterBufferEmittedCount:0,packetsLost:-1,jitter:0}],describe),"radio_jitter=0");
const tick=()=>new Promise(r=>setImmediate(r));
let pending, active, state, failed, opened;
const io={available:()=>true,
  command:(action,fields)=>new Promise((resolve,reject)=>pending.push({resolve,reject,action,fields})),
  diagnostics:true, stats:()=>{},receive:()=>{},fail:()=>failed++,show:v=>state=v,
  transmit:v=>{active=v;if(v)opened++}
};
function setup(){
  pending=[]; active=false; failed=opened=0; state="ready";
  return new TalkTurns(io);
}
for (const numbered of [true,false]) {
  let c=setup();
  const grant=i=>numbered?{turn:i}:{};
  c.press(); assert.equal(state,'waiting');
  c.release(); c.press();
  pending.shift().resolve(grant(1)); await tick();
  assert.equal(opened,0);
  assert.equal(pending[0].action,'release');
  assert.deepEqual(pending[0].fields,grant(1));
  c.remote({type:'muted', ...grant(1)});
  pending.shift().resolve();await tick();
  pending.shift().resolve(grant(2));await tick();
  assert(active);
  if(numbered){
    c.remote({type:'muted',turn:1});
    c.remote({type:'speaking',turn:1});
    assert(active);
  }
  c.remote({type:'muted',...grant(2)});
  assert(!active);
  c.press();
  c.remote({type:'speaking',...grant(3)});
  pending.shift().reject({code:'station_busy'});await tick();
  assert.equal(state,'listen');
  c.remote({type:'muted',...grant(3)});
  assert.equal(state,'ready');
  c.press(); c.close();
  pending.shift().resolve(grant(4));await tick();
  assert.equal(failed,0);
  assert.equal(opened,1);
  assert.equal(c.durations.grant.length,0);
}
const c=setup();
for(let n=1;n<=102;n++){
  c.press();pending.shift().resolve({turn:n});await tick();
  c.release();pending.shift().resolve();await tick();
}
assert.equal(c.durations.grant.length,100);
assert.equal(c.durations.release.length,100);
c.press();
await new Promise(r=>setTimeout(r,4100));
assert.equal(failed,1);
assert(!active);
c.close();
console.log('Delayed grants, old release, cancellation, busy reply, timeout and bounded counters passed.');
