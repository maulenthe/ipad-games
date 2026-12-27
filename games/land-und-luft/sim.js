const routes=['Hamburg','Wien','Oslo','Paris','Mailand','Lissabon','Kairo','Dubai','Toronto','Tokio','Singapur','Sydney']
const buildings=['Vorfeld','Terminal','Frachtzentrum','Catering','Lounges','Werkstatt','Fernhub']
const fleet=['Favorit 3','MB-trac 800','Schlüter 1250','John Deere 6155R','Fendt 724 Vario','John Deere 8R','Fendt 1050']
const crops=['Weizen','Raps','Mais','Kartoffeln','Zuckerrüben','Dinkel']
const tasks=['Pflügen','Säen','Düngen','Pflanzenschutz','Ernten','Pressen']
function start(air,mode){
 return {air,mode,cash:mode===2?3500:5000,debt:0,week:1,time:0,done:0,level:0,
 log:[],reward:0,build:[1,1,mode===1?1:0,0,0,0,0],staff:[2,1],price:1,
 lines:Array(12).fill(0),rep:75,flight:0,
 fields:Array.from({length:6},(_,i)=>({area:i?0:1,stage:0,crop:0,last:-1,bonus:0,grow:0})),
 machines:[{id:0,wear:0}],stock:crops.map(()=>0),chosen:0,tools:0,
 silo:0,mill:0,workers:0,sold:0}
}
function limit(s,i){
 const b=s.build
 return [2*b[0]+b[6]*4,b[1]*2,b[2]*2,s.staff[0],s.staff[1]*2][i]
}
function unlocked(s,i){
 return s.done>=i*3 && (i<8||s.build[6]) && (i%2===0||s.build[2])
}
function report(s){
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
 details.push([i,Math.round(demand*100),gross-expense])
 }
 })
 let pay=s.staff[0]*110+s.staff[1]*95, upkeep=b.reduce((a,v)=>a+v*45,0),interest=Math.ceil(s.debt*.03)
 return {used,details,income,cost,count,miss,pay,upkeep,interest,net:income-cost-miss*220-pay-upkeep-interest}
}
function price(s,i){return Math.round((180+i*48)*(1+.24*Math.sin(s.week+i)))}
function yieldSize(f){return Math.round(f.area*(6+f.bonus+(f.last>=0&&f.last!==f.crop?2:0)))}
function hire(s,i,t,store=false){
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
function jobCost(s,f,t,m){return Math.ceil(f.area*([55,115+f.crop*22,90,75,140,48][t]+12*m.id+18*s.workers))}
function tick(s){
 if(s.air){
 if(s.flight&&!--s.flight){
 let r=report(s)
 s.log.unshift(r);s.log.length=Math.min(6,s.log.length)
 s.cash+=r.net;s.done+=r.count;s.week++;s.rep=Math.max(0,Math.min(100,s.rep+(r.miss?-6*r.miss:2)))
 return 'Woche abgeschlossen · '+r.net+' €'
 }
 return ''
 }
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
