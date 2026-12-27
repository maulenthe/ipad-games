import test from 'node:test'
import assert from 'node:assert/strict'
import { routes, buildings, start, limit, unlocked, report, tick, migrate, valid } from '../src/sim.js'
function pass(s,n){while(n--)tick(s)}
test('weekly accounts, capacity and reputation',()=>{
 const s=start(0)
 s.lines[0]=3
 const r=report(s)
 assert.equal(r.miss,1)
 s.flight=10
 pass(s,10)
 assert.equal(s.cash,5000+r.net)
 assert.equal(s.rep,69)
 assert.equal(s.done,2)
 pass(s,20)
 assert.equal(s.week,2)
})
test('cargo and international gates',()=>{
 const s=start(0)
 s.done=100
 assert.ok(!unlocked(s,9))
 s.build[2]=1
 assert.ok(!unlocked(s,9))
 s.build[6]=1
 assert.ok(unlocked(s,9))
})

test('old flight in progress settles once, field data stays out', () => {
  const prior = start(1)
  prior.lines[0] = 2
  prior.flight = 2
  const old = { ...prior, version: undefined, air:true, fields:[] }
  const state = migrate(JSON.parse(JSON.stringify(old)))
  assert.ok(valid(state))
  assert.ok(!('fields' in state))
  const net = report(state).net
  pass(state,20)
  assert.equal(state.cash,5000+net)
  assert.equal(state.done,2)
})

test('airport incident requires an affordable decision and applies consequences once', async()=>{
 const {currentEvent,chooseEvent}=await import('../src/events.js')
 const s=start(0)
 s.lines[0]=2
 s.week=2
 assert.equal(currentEvent(s).title,'Nebel am Morgen')
 const before=s.cash
 assert.ok(chooseEvent(s,'a'))
 assert.equal(s.cash,before-280)
 assert.ok(!chooseEvent(s,'a'))
 s.flight=10
 pass(s,10)
 assert.equal(s.rep,80)
 assert.equal(s.week,3)
 assert.ok(chooseEvent(s,'b'))
})

test('unmitigated incident removes a flight and lowers reputation',async()=>{
 const {chooseEvent}=await import('../src/events.js')
 const s=start(0)
 s.lines[0]=2;s.week=2
 assert.ok(chooseEvent(s,'b'))
 const r=report(s)
 assert.equal(r.count,1)
 assert.equal(r.miss,1)
 s.flight=10
 pass(s,10)
 assert.equal(s.done,1)
 assert.equal(s.rep,67)
})


test('airport can make the free incident decision even when in debt',async()=>{
 const {chooseEvent}=await import('../src/events.js')
 const s=start(0)
 s.week=2;s.cash=-100
 assert.ok(!chooseEvent(s,'a'))
 assert.ok(chooseEvent(s,'b'))
})
