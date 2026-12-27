export const fleet=['Favorit 3','MB-trac 800','Schlüter 1250','John Deere 6155R','Fendt 724 Vario','John Deere 8R','Fendt 1050']
export const crops=['Weizen','Raps','Mais','Kartoffeln','Zuckerrüben','Dinkel']
export const tasks=['Pflügen','Säen','Düngen','Pflanzenschutz','Ernten','Pressen']
export function start(mode=0){
 return {version:2,mode,cash:mode===2?3500:5000,debt:0,week:1,time:0,done:0,level:0,
 fields:Array.from({length:6},(_,i)=>({area:i?0:1,stage:0,crop:0,last:-1,bonus:0,grow:0})),
 machines:[{id:0,wear:0}],stock:crops.map(()=>0),chosen:0,tools:0,
 silo:0,mill:0,workers:0,sold:0}
}
export function price(s,i){return Math.round((180+i*48)*(1+.24*Math.sin(s.week+i)))}
export function yieldSize(f){return Math.round(f.area*(6+f.bonus+(f.last>=0&&f.last!==f.crop?2:0)))}
export function hire(s,i,t,store=false){
 let f=s.fields[i],m=s.machines.filter(m=>!m.job&&m.wear<100).sort((a,b)=>b.id-a.id)[0]
 if(!m||!f.area||s.fields.some((_,j)=>j===i&&s.machines.some(a=>a.job?.i===j)))return false
 if(![ [0],[1],[2,3],[2,3],[3],[4] ][t].includes(f.stage)||((t===2||t===3||t===5)&&s.tools<({2:1,3:2,5:3})[t])||(t===2&&f.fed)||(t===3&&f.clean))return false
 let cost=jobCost(s,f,t,m)
 if(cost>s.cash)return false
 s.cash-=cost
 let total=Math.ceil((t===4?8:5)*f.area/(1+.38*m.id+.2*s.workers))
 m.job={i,t,store,total,left:total,cost}
 return true
}
export function jobCost(s,f,t,m){return Math.ceil(f.area*([55,115+f.crop*22,90,75,140,48][t]+12*m.id+18*s.workers))}
export function tick(s){
 let msg=''
 if(++s.time%60===0){s.week++;s.cash-=Math.ceil(.02*s.debt)+45*s.workers}
 for(let f of s.fields)if(f.grow&&!--f.grow)f.stage=3
 for(let m of s.machines){
 let j=m.job
 if(!j||--j.left)continue
 let f=s.fields[j.i],t=j.t
 m.wear+=Math.ceil(5*f.area);m.job=null
 if(t===0){f.stage=1;f.bonus=0;f.clean=f.fed=false}
 if(t===1){f.stage=2;f.grow=15+f.crop*3}
 if(t===2||t===3){f[t===2?'fed':'clean']=true;f.bonus+=2}
 if(t===4){
 let n=yieldSize(f),keep=j.store?Math.min(n,s.silo*25-s.stock.reduce((a,b)=>a+b,0)):0
 s.stock[f.crop]+=keep
 let gain=(n-keep)*price(s,f.crop);s.cash+=gain;s.sold+=gain;s.done++
 f.last=f.crop;f.stage=s.tools>=3&&[0,5].includes(f.crop)?4:0
 msg='Ernte · '+gain+' € · '+keep+' t eingelagert'
 }
 if(t===5){f.stage=0;s.cash+=300*f.area;msg='Ballen verkauft'}
 }
 return msg
}

export function migrate(old) {
  const state = start(old.mode)
  for (const key of Object.keys(state)) {
    if (key !== 'version' && Object.hasOwn(old,key)) state[key] = old[key]
  }
  return state
}
export function valid(s) {
  return s?.version === 2 && Number.isFinite(s.cash) && Number.isInteger(s.week)
    && Array.isArray(s.fields) && s.fields.length === 6
}
