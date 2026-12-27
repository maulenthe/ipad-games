export const routes=['Hamburg','Wien','Oslo','Paris','Mailand','Lissabon','Kairo','Dubai','Toronto','Tokio','Singapur','Sydney']
export const buildings=['Vorfeld','Terminal','Frachtzentrum','Catering','Lounges','Werkstatt','Fernhub']
export function start(mode=0){
 return {version:2,mode,cash:mode===2?3500:5000,debt:0,week:1,time:0,done:0,level:0,
 log:[],reward:0,build:[1,1,mode===1?1:0,0,0,0,0],staff:[2,1],price:1,
 lines:Array(12).fill(0),rep:75,flight:0,}
}
export function limit(s,i){
 const b=s.build
 return [2*b[0]+b[6]*4,b[1]*2,b[2]*2,s.staff[0],s.staff[1]*2][i]
}
export function unlocked(s,i){
 return s.done>=i*3 && (i<8||s.build[6]) && (i%2===0||s.build[2])
}
export function report(s){
 let used=[0,0,0,0,0],income=0,cost=0,miss=0,count=0,details=[]
 const b=s.build
 s.lines.forEach((n,i)=>{
 if(!n)return
 let cargo=i%2,need=[1,1-cargo,cargo,1,Number(i>=4)]
 for(let k=0;k<n;k++){
 if(need.some((v,j)=>used[j]+v>limit(s,j))){miss++;continue}
 used=used.map((v,j)=>v+need[j])
 let demand=Math.max(.22,Math.min(1,.79+.21*Math.sin(s.week*1.3+i)+.003*(s.rep-75)-.18*(s.price-1)+.04*s.staff[1]+(s.mode===1&&cargo?.12:0)))
 let gross=Math.round((900+i*120)*(1+.17*(s.price-1))*demand+65*b[3]+(cargo?0:b[4]*95))
 let expense=240+i*45-25*b[5]
 income+=gross;cost+=expense;count++
 details.push([i,Math.round(demand*100),gross-expense,gross,expense])
 }
 })
 if(s.eventWeek===s.week && s.eventDelay && count){ count--;miss++;const cancelled=details.pop();income-=cancelled[3];cost-=cancelled[4] }
 let pay=s.staff[0]*110+s.staff[1]*95, upkeep=b.reduce((a,v)=>a+v*45,0),interest=Math.ceil(s.debt*.03)
 return {used,details,income,cost,count,miss,pay,upkeep,interest,net:income-cost-miss*220-pay-upkeep-interest}
}
export function tick(s){
 if(s.flight&&!--s.flight){
 let r=report(s)
 s.log.unshift(r);s.log.length=Math.min(6,s.log.length)
 s.cash+=r.net;s.done+=r.count;s.rep=Math.max(0,Math.min(100,s.rep+(r.miss?-6*r.miss:2)+(s.eventReputation||0)));s.week++
 return 'Woche abgeschlossen · '+r.net+' €'
 }
 return ''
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
    && Array.isArray(s.lines) && s.lines.length === 12
}
