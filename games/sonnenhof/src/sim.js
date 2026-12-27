import {recordHarvest,expireRequest} from './requests.js'
import {fleet,crops,tasks,after,kits,unlock,upgrades,landPrice} from './catalog.js'
import {hp,book,price,freeSpace,busy,runBusiness,awards} from './economy.js'

export function start(mode=0) {
  const cash=mode===2?3500:5000
  return {
    version:3,mode,cash,debt:0,week:1,time:0,done:0,workers:0,sold:0,
    fields:Array.from({length:6},(_,i)=>({
      area:i===0||mode===1&&i===1?1:0,root:i,soil:70,stage:0,crop:0,last:-1,
      grow:0,bonus:0,plan:[],spent:0,fed:false,clean:false
    })),
    machines:[{id:0,wear:0,engine:0,tires:0,lease:false}],
    build:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
    stock:Array(12).fill(0),processing:Array(6).fill(0),made:Array(6).fill(0),
    variety:Array(6).fill(false),contract:null,lastContract:0,neighbor:null,won:[],
    message:'',helped:0,joins:0,delivered:0,bestSoil:0,rotations:0,
    costs:0,receipts:0,journal:[],harvests:[],fuel:0
  }
}

export function members(s,i) {
  return s.fields.flatMap((f,k)=>f.root===i?[k]:[])
}

export function area(s,i) {
  return members(s,i).reduce((n,k)=>n+s.fields[k].area,0)
}

export function idle(s,i) {
  const f=s.fields[i]
  return f?.root===i&&f.area>0&&f.stage===0&&!f.plan.length
}

export function purchase(s,i) {
  const cost=landPrice[i]
  if(!cost||s.fields[i].area||s.cash<cost)return false
  book(s,-cost,'Landkauf')
  s.fields[i].area=1
  return true
}

// Only adjacent plots whose union is rectangular can be run in uninterrupted lanes.
export function joinable(s,i,j) {
  if(i===j||!idle(s,i)||!idle(s,j))return false
  const cells=members(s,i).concat(members(s,j))
  const xs=cells.map(k=>k%3), ys=cells.map(k=>Math.floor(k/3))
  return (Math.max(...xs)-Math.min(...xs)+1)*(Math.max(...ys)-Math.min(...ys)+1)===cells.length
}
export function join(s,i,j) {
  if(!joinable(s,i,j)||s.cash<240)return false
  book(s,-240,'Grenzen zusammenlegen')
  for(const k of members(s,j))s.fields[k].root=i
  s.joins++
  return true
}
export function split(s,i) {
  if(!idle(s,i)||members(s,i).length<2)return false
  for(const k of members(s,i))s.fields[k].root=k
  return true
}

export function rotation(f,crop) {
  if(f.last<0)return 0
  if(f.last===crop)return -1
  return after[crop]===f.last?3:2
}
export function yieldSize(f,crop=f.crop,bonus=f.bonus) {
  return f.area*Math.max(2,6+bonus+rotation(f,crop)+(f.soil>=85?1:f.soil<50?-1:0))
}
export function estimate(s,i,crop=s.fields[i].crop,bonus=s.fields[i].bonus) {
  return members(s,i).reduce((n,k)=>n+yieldSize(s.fields[k],crop,bonus),0)
}
export function maxKit(s,m) {
  return kits.reduce((best,k,i)=>s.build.kit>=i&&k.ps<=hp(m)?i:best,0)
}
export function ready(s,m) {
  return !!m&&m.wear<100&&!busy(s,m.id)
}
export function recommend(s) {
  return s.machines.filter(m=>ready(s,m)).sort((a,b)=>maxKit(s,b)-maxKit(s,a)||hp(b)-hp(a))[0]
}
export function canDo(s,f,t) {
  if(t===0)return f.stage===0
  if(t===1)return f.stage===1
  if(t===4)return f.stage===3
  if(t===5)return f.stage===4&&s.build.press
  if(f.stage!==2&&f.stage!==3)return false
  return t===2?s.build.spread&&!f.fed:t===3&&s.build.spray&&!f.clean
}

// Quote the complete order once. A plan reserves its tractor through crop growth.
export function quote(s,i,id,t,kit=0,crop=s.fields[i]?.crop,store=false) {
  const m=s.machines.find(a=>a.id===id)
  const f=s.fields[i]
  if(!m||!f||!kits[kit]||!crops[crop])return null
  const ha=area(s,i), harvest=t===4, own=harvest&&s.build.combine
  const width=harvest?1:kits[kit].speed
  const diesel=Math.ceil(ha*(17+3*m.id+kit*2)*(m.tires?.8:1))
  const supplies=[38,98+22*crop,73,58,own?24:123,31][t]
  const cost=diesel+ha*(supplies+s.workers*9)
  const speed=harvest?(own?1.54:1):width*(1+.14*m.id+.13*m.engine)
  const total=Math.max(2,Math.ceil((harvest?8:5)*(1+.78*(ha-1))/(speed*(1+.15*s.workers))))
  return {id,t,kit,crop,store,total,left:total,cost,diesel,own:!!own,
    wear:Math.ceil(ha*(m.tires?3:5)/width),started:false}
}

export function order(s,i,opts={}) {
  const {id=recommend(s)?.id,kit=0,crop=s.fields[i]?.crop,store=false,steps=[]}=opts
  const f=s.fields[i],m=s.machines.find(a=>a.id===id)
  if(!f?.area||!Number.isInteger(kit)||f.root!==i||f.plan.length||!ready(s,m)||!kits[kit]||kit>maxKit(s,m))return false
  if(!crops[crop]||!Number.isInteger(crop)||!steps.length||steps.length>6||store&&!s.build.silo)return false
  if(f.stage<=1?unlock[crop]>s.done:f.crop!==crop)return false
  const check={...f},plan=[]
  for(const t of steps) {
    if(t===4&&check.stage===2)check.stage=3
    if(!canDo(s,check,t))return false
    if(t===0)check.stage=1
    if(t===1)check.stage=2
    if(t===2)check.fed=true
    if(t===3)check.clean=true
    if(t===4)check.stage=s.build.press&&[0,5].includes(crop)?4:0
    if(t===5)check.stage=0
    plan.push(quote(s,i,id,t,kit,crop,store))
  }
  if(new Set(steps).size!==steps.length||steps.includes(0)&&steps[0]!==0)return false
  let credit=s.fuel
  for(const j of plan){
    j.fuelUsed=Math.min(credit,j.diesel)
    credit-=j.fuelUsed
    j.cost-=j.fuelUsed
  }
  const cost=plan.reduce((sum,j)=>sum+j.cost,0)
  if(cost>s.cash)return false
  s.fuel=credit
  book(s,-cost,steps.length===1?tasks[steps[0]]:'Arbeitsfolge')
  f.crop=crop
  f.plan=plan
  launch(s)
  return true
}
export function hire(s,i,t,store=false) {
  return order(s,i,{steps:[t],store})
}
export function cancel(s,i) {
  const f=s.fields[i]
  if(!f?.plan.length)return false
  const rest=f.plan.splice(f.plan[0].started?1:0)
  if(!rest.length)return false
  s.fuel+=rest.reduce((n,j)=>n+(j.fuelUsed||0),0)
  book(s,rest.reduce((n,j)=>n+j.cost,0),'Offene Schritte erstattet')
  return true
}
function launch(s) {
  let combineBusy=s.fields.some(f=>f.plan[0]?.own&&f.plan[0].started)
  for(const f of s.fields) {
    const j=f.plan[0]
    if(!j||j.started||j.t===4&&f.grow||j.own&&combineBusy)continue
    j.started=true
    if(j.own)combineBusy=true
  }
}
export function neighborJob(s,id) {
  const m=s.machines.find(a=>a.id===id)
  if(s.neighbor||!ready(s,m))return false
  s.neighbor={id,left:18,pay:350+id*65}
  return true
}

function harvestField(s,i,j) {
  const f=s.fields[i],crop=f.crop
  const n=estimate(s,i)
  const keep=j.store?Math.min(n,Math.max(0,freeSpace(s))):0
  const gain=(n-keep)*price(s,crop)
  s.stock[crop]+=keep
  if(gain)book(s,gain,'Ernte · '+crops[crop])
  s.sold+=gain
  s.done++
  s.variety[crop]=true
  let switched=false
  for(const k of members(s,i)) {
    const cell=s.fields[k]
    const change=rotation(cell,crop)
    s.bestSoil=Math.max(s.bestSoil,cell.soil)
    cell.soil=Math.max(20,Math.min(100,cell.soil+(change>0?change*4:change<0?-14:-4)+(f.fed?6:0)))
    if(change>0)switched=true
    cell.last=crop
    cell.crop=crop
  }
  if(switched) {
    s.rotations++
    if(s.contract?.i===crop)s.contract.rotated=true
  }
  s.harvests.unshift({crop,n,keep,gain,cost:f.spent,week:s.week})
  s.harvests.length=Math.min(12,s.harvests.length)
  f.stage=s.build.press&&[0,5].includes(crop)?4:0
  f.spent=0
  f.clean=f.fed=false
  f.bonus=0
  s.message=n+' t '+crops[crop]+' · '+gain+' € Erlös'+(keep?' · '+keep+' t eingelagert':'')
  recordHarvest(s,crop,n)
}

function finish(s,i,j) {
  const f=s.fields[i]
  const m=s.machines.find(a=>a.id===j.id)
  m.wear=Math.min(100,m.wear+j.wear)
  if(j.t!==5)f.spent+=j.cost
  if(j.t===0){f.stage=1;f.bonus=0;f.clean=f.fed=false}
  if(j.t===1){f.stage=2;f.grow=15+f.crop*3}
  if(j.t===2||j.t===3){f[j.t===2?'fed':'clean']=true;f.bonus+=2}
  if(j.t===4)harvestField(s,i,j)
  if(j.t===5) {
    f.stage=0
    const revenue=300*area(s,i)
    book(s,revenue,'Strohballen')
    s.sold+=revenue
    s.message='Strohballen verkauft · '+revenue+' €'
  }
}

export function tick(s) {
  s.time++
  s.message=''
  runBusiness(s)
  expireRequest(s)
  if(s.aid&&!--s.aid) {
    book(s,500,'Aushilfe')
    s.message='Aushilfe · 500 €'
  }
  if(s.neighbor&&!--s.neighbor.left) {
    const {id,pay}=s.neighbor
    const m=s.machines.find(a=>a.id===id)
    m.wear=Math.min(100,m.wear+6)
    book(s,pay,'Lohnarbeit')
    s.message='Nachbar bezahlt '+pay+' €'
    s.helped++
    s.neighbor=null
  }
  for(const [i,f] of s.fields.entries()) {
    if(f.grow&&!--f.grow)f.stage=3
    const j=f.plan[0]
    if(j?.started&&!--j.left) {
      f.plan.shift()
      finish(s,i,j)
    }
  }
  launch(s)
  awards(s)
  return s.message
}

export function migrate(old) {
  const s=start(old.mode)
  for(const key of ['cash','week','time','debt','done','sold','workers'])if(Number.isFinite(old[key]))s[key]=old[key]
  for(const [i,n] of old.stock.slice(0,6).entries())s.stock[i]=n
  Object.assign(s.build,{silo:old.silo||0,mill:old.mill||0,spread:+(old.tools>=1),spray:+(old.tools>=2),press:+(old.tools>=3)})
  s.machines=old.machines.map(m=>({id:m.id,wear:Math.min(100,m.wear),engine:0,tires:0,lease:false}))
  old.fields.forEach((f,i)=>{
    const dest=s.fields[i]
    for(const key of ['area','crop','stage','soil','last','bonus','grow','fed','clean'])if(key in f)dest[key]=f[key]
    if(f.last>=0)s.variety[f.last]=true
  })
  for(const m of old.machines)if(m.job) {
    const {i,t,store}=m.job
    s.fields[i].plan=[{...quote(s,i,m.id,t,0,s.fields[i].crop,store),...m.job,started:true}]
  }
  s.receipts=s.sold
  if(s.done)s.won=[0]
  return s
}

export function valid(s) {
  if(s?.version!==3||!Number.isFinite(s.cash)||!Number.isInteger(s.week)||!s.machines?.length)return false
  if(!s.stock||s.stock.length!==12||!s.stock.every(n=>Number.isInteger(n)&&n>=0))return false
  if(!s.build||!Object.keys(upgrades).every(k=>Number.isInteger(s.build[k])&&s.build[k]>=0))return false
  if(!s.machines.every(m=>fleet[m.id]&&Number.isFinite(m.wear)))return false
  if(!Array.isArray(s.won)||!Array.isArray(s.journal)||!Array.isArray(s.harvests)||!Array.isArray(s.processing))return false
  return s.fields?.length===6&&s.fields.every(f=>s.fields[f.root]?.root===f.root&&crops[f.crop]&&
    f.plan.every(j=>j.left>0&&tasks[j.t]&&s.machines.some(m=>m.id===j.id)))
}
