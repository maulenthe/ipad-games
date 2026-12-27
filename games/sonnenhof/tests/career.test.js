import test from 'node:test'
import assert from 'node:assert/strict'
import {start,valid,tick,order,quote,cancel,rotation,estimate,join,split,joinable,purchase,neighborJob,maxKit,area} from '../src/sim.js'
import {build,awards,acquire,tune,deliver,accept,processBatch,sell,loan,upkeep,freeSpace,giveBack,busy,hp} from '../src/economy.js'

function run(s,n=70){while(n--)tick(s)}
function farm() {
  const s=start(1)
  s.cash=100000
  return s
}

test('rotation is local to each plot after joining and splitting',()=>{
  const s=farm()
  s.fields[0].last=0
  s.fields[1].last=2
  assert.deepEqual([0,1,2].map(c=>rotation(s.fields[0],c)),[-1,3,2])
  assert.ok(join(s,1,0))
  assert.equal(estimate(s,1,0),13)
  assert.ok(order(s,1,{steps:[0,1,4]}))
  assert.equal(split(s,1),false)
  run(s)
  assert.equal(s.harvests[0].n,13)
  assert.equal(s.fields[0].soil,56)
  assert.equal(s.fields[1].soil,78)
  assert.ok(split(s,1))
  assert.equal(area(s,1),1)
  assert.equal(s.fields[0].soil,56)
})

test('land layout rejects diagonal and L shapes, allows six plots',()=>{
  const s=farm()
  for(let i=2;i<6;i++)assert.ok(purchase(s,i))
  assert.ok(!joinable(s,0,4))
  assert.ok(join(s,0,1))
  assert.ok(!joinable(s,0,3))
  for(const [i,j] of [[0,2],[3,4],[3,5],[0,3]])assert.ok(join(s,i,j))
  assert.equal(area(s,0),6)
  assert.equal(estimate(s,0),36)
})

test('a job charges once, cancels only outstanding steps and returns diesel credit',()=>{
  const s=start()
  s.fuel=40
  assert.ok(order(s,0,{steps:[0,1,4]}))
  assert.equal(s.cash,4730)
  assert.ok(!neighborJob(s,0))
  assert.ok(cancel(s,0))
  assert.equal(s.cash,4962)
  assert.equal(s.fuel,23)
  assert.ok(!cancel(s,0))
  run(s)
  assert.equal(s.fields[0].stage,1)
  assert.equal(s.fields[0].spent,38)
})

test('manual equipment requires both engine power and tools',()=>{
  const s=farm()
  assert.ok(acquire(s,2))
  const m=s.machines[1]
  assert.equal(maxKit(s,m),0)
  assert.ok(build(s,'kit')&&build(s,'kit'))
  assert.ok(!order(s,0,{id:2,steps:[0],kit:2}))
  assert.ok(tune(s,m,'engine'))
  assert.equal(hp(m),150)
  assert.ok(tune(s,m,'tires'))
  const q=quote(s,0,2,0,2)
  assert.ok(q.diesel<27)
  assert.ok(order(s,0,{id:2,kit:2,steps:[0]}))
  assert.ok(!tune(s,m,'engine'))
  run(s,6)
  assert.ok(m.wear>0)
  assert.ok(tune(s,m,'wear'))
  assert.equal(m.wear,0)
})

test('one purchased combine cannot harvest two fields at once',()=>{
  const s=farm()
  build(s,'combine')
  acquire(s,1)
  for(const i of [0,1]){
    s.fields[i].stage=3
    assert.ok(order(s,i,{id:i,steps:[4]}))
  }
  assert.equal(s.fields[0].plan[0].started,true)
  assert.equal(s.fields[1].plan[0].started,false)
  run(s,6)
  assert.equal(s.done,1)
  assert.equal(s.fields[1].plan[0].started,true)
  run(s,6)
  assert.equal(s.done,2)
})

test('wheat, rapeseed and potato chains consume stock, time and cash',()=>{
  const s=farm()
  assert.ok(!build(s,'bakery'))
  assert.ok(build(s,'silo'))
  for(const key of ['mill','bakery','oil','refinery','sorter','fryer'])assert.ok(build(s,key))
  for(const i of [0,1,3])s.stock[i]=2
  for(const i of [0,2,4,1,3,5]){
    assert.ok(processBatch(s,i))
    assert.ok(!processBatch(s,i))
    run(s,18)
    assert.equal(s.stock[6+i],2)
  }
  assert.equal(freeSpace(s),25)
  assert.ok(sell(s,7,2))
  assert.ok(!sell(s,7,1))
})

test('rotation earns contract bonus, late delivery deducts the penalty once',()=>{
  const s=farm()
  build(s,'silo')
  s.done=1
  s.fields[0].last=0
  assert.ok(accept(s,1))
  assert.ok(order(s,0,{steps:[0,1,4],crop:1,store:true}))
  run(s)
  const expected=s.contract.rate*6+320
  const cash=s.cash
  assert.ok(deliver(s))
  assert.equal(s.cash-cash,expected)
  assert.ok(!accept(s,1))
  run(s,5)
  assert.ok(accept(s,0))
  const before=s.cash
  run(s,375)
  assert.equal(s.cash,before-180)
  assert.equal(s.contract,null)
})

test('leased machines can be returned after work, costs settle once per week',()=>{
  const s=start()
  assert.ok(loan(s,3000))
  assert.ok(acquire(s,1,true))
  const m=s.machines[1]
  assert.equal(upkeep(s),186)
  assert.ok(neighborJob(s,1))
  assert.ok(!giveBack(s,m))
  run(s,18)
  assert.ok(!busy(s,1))
  assert.equal(s.helped,1)
  const cash=s.cash
  run(s,57)
  assert.equal(s.cash,cash-186)
  assert.ok(giveBack(s,m))
  assert.equal(upkeep(s),60)
  assert.ok(loan(s,-1000))
  assert.equal(upkeep(s),40)
})

test('long free game pays every award at most once and allows continued harvests',()=>{
  const s=start()
  for(let n=0;n<105;n++){
    if(s.machines[0].wear>=100)assert.ok(tune(s,s.machines[0],'wear'))
    assert.ok(order(s,0,{steps:[0,1,4],crop:n%2}))
    run(s,40)
    assert.ok(valid(s))
  }
  assert.equal(s.done,105)
  assert.equal(s.rotations,104)
  assert.ok(s.won.includes(17))
  const cash=s.cash
  awards(s)
  assert.equal(s.cash,cash)
  assert.equal(s.cash,5000+s.receipts-s.costs)
})

test('seeded 2,000-action replay is deterministic, bounded and serializable',()=>{
  function play(){
    let seed=873
    function random(n){seed=(1664525*seed+1013904223)>>>0;return seed%n}
    const s=start(1)
    for(let n=0;n<2000;n++){
      const i=random(6),id=random(7)
      const actions=[()=>purchase(s,i),()=>split(s,i),()=>join(s,i,random(6)),()=>acquire(s,id,true),
        ()=>order(s,i,{steps:[0,1,4],crop:random(6)}),()=>cancel(s,i),()=>build(s,'silo'),
        ()=>neighborJob(s,id),()=>sell(s,i,1),()=>tune(s,s.machines[0],'wear'),()=>accept(s,i),
        ()=>deliver(s),()=>giveBack(s,s.machines.at(-1)),()=>processBatch(s,i)]
      actions[random(actions.length)]()
      run(s,random(8))
      assert.ok(valid(s))
      assert.ok(freeSpace(s)>=0)
      assert.ok(s.fields.every(f=>f.soil>=20&&f.soil<=100))
      assert.equal(s.cash,5000+s.receipts-s.costs)
    }
    return JSON.parse(JSON.stringify(s))
  }
  assert.deepEqual(play(),play())
})

test('village request rewards an actual harvest once and expires at season end',async()=>{
  const {requestFor,takeRequest}=await import('../src/requests.js')
  const s=start()
  assert.equal(requestFor(s).crop,0)
  assert.ok(takeRequest(s))
  assert.ok(!takeRequest(s))
  assert.ok(order(s,0,{steps:[0,1,4]}))
  run(s,40)
  assert.equal(s.request,null)
  assert.equal(s.requestDone,0)
  assert.equal(s.journal.filter(x=>x.reason.startsWith('Dorfauftrag')).length,1)
  assert.ok(!takeRequest(s))
  run(s,185)
  assert.ok(takeRequest(s))
  run(s,225)
  assert.equal(s.request,null)
})
