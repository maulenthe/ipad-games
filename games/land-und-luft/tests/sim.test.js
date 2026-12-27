import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const {start,report,hire,tick,yieldSize,unlocked}=vm.runInNewContext(readFileSync(new URL('../sim.js',import.meta.url),'utf8')+';({start,report,hire,tick,yieldSize,unlocked})')
function pass(s,n){while(n--)tick(s)}
test('weekly accounts, capacity and reputation',()=>{
 const s=start(true,0)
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
 const s=start(true,0)
 s.done=100
 assert.ok(!unlocked(s,9))
 s.build[2]=1
 assert.ok(!unlocked(s,9))
 s.build[6]=1
 assert.ok(unlocked(s,9))
})
test('first wheat harvest pays for work and prevents double dispatch',()=>{
 const s=start(false,0)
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
 assert.equal(yieldSize(s.fields[0]),8)
})
test('silo overflow sells automatically and treatments cannot stack',()=>{
 const s=start(false,1)
 s.fields[0].stage=3
 s.tools=s.silo=1
 s.stock[1]=24
 assert.ok(hire(s,0,2))
 pass(s,5)
 assert.ok(!hire(s,0,2))
 hire(s,0,4,true)
 pass(s,8)
 assert.equal(s.stock[0],1)
 assert.ok(s.sold>0)
})
