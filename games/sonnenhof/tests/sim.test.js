import test from 'node:test'
import assert from 'node:assert/strict'
import { start, yieldSize, hire, tick, migrate, valid } from '../src/sim.js'
function pass(s,n){while(n--)tick(s)}
test('first wheat harvest pays for work and prevents double dispatch',()=>{
 const s=start(0)
 assert.ok(hire(s,0,0))
 assert.ok(!hire(s,0,0))
 pass(s,5)
 assert.ok(hire(s,0,1))
 pass(s,20)
 assert.ok(hire(s,0,4))
 pass(s,8)
 assert.equal(s.done,1)
 assert.ok(s.cash>5000)
 s.fields[0].crop=1
 assert.equal(yieldSize(s.fields[0]),9)
})
test('silo overflow sells automatically and treatments cannot stack',()=>{
 const s=start(1)
 s.fields[0].stage=3
 s.build.spread=s.build.silo=1
 s.stock[1]=24
 assert.ok(hire(s,0,2))
 pass(s,5)
 assert.ok(!hire(s,0,2))
 hire(s,0,4,true)
 pass(s,8)
 assert.equal(s.stock[0],1)
 assert.ok(s.sold>0)
})

test('legacy field job resumes once, flight data stays out', () => {
  const prior = start(1)
  hire(prior,0,0)
  pass(prior,2)
  const old = { ...prior, version: undefined, air:false, lines:[], machines:[{id:0,wear:0,job:{i:0,t:0,cost:55,left:3,total:5}}] }
  const state = migrate(JSON.parse(JSON.stringify(old)))
  assert.ok(valid(state))
  assert.ok(!('lines' in state))
  assert.equal(state.cash,4945)
  pass(state,3)
  assert.equal(state.fields[0].stage,1)
  assert.equal(state.cash,4945)
})
