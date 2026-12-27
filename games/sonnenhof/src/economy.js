import {base, goods, recipes, plants, upgrades, values, fleet, power} from './catalog.js'

export const hp = m => Math.round(power[m.id]*(1+m.engine*.2))
export const upkeep = s => Math.ceil(s.debt*.02) + 52*s.workers +
  s.machines.reduce((total,m)=>total+(m.lease?Math.ceil(values[m.id]*.045):0),0)
export const price = (s,i) => Math.round(base[i]*(1+.17*Math.sin(s.week*1.1+i*2)+.07*Math.cos(i+s.week*.55)))
export const freeSpace = s => s.build.silo*25-s.stock.slice(0,6).reduce((a,b)=>a+b,0)
export const upgradePrice = (s,key) => upgrades[key][1]*(1+s.build[key])
export const repairPrice = (s,m) => Math.ceil(m.wear*3*(1-.25*s.build.shop))
export const busy = (s,id) => s.fields.some(f=>f.plan.some(j=>j.id===id)) || s.neighbor?.id===id
export const land = s => s.fields.reduce((sum,f)=>sum+f.area,0)

export function book(s,amount,reason) {
  s.cash+=amount
  s.journal.unshift({amount,reason,week:s.week})
  s.journal.length=Math.min(25,s.journal.length)
  if(amount>0) s.receipts+=amount
  else s.costs-=amount
}

export function build(s,key) {
  if(!Object.hasOwn(upgrades,key))return false
  const [name,,limit,,need]=upgrades[key]
  const cost=upgradePrice(s,key)
  if(s.cash<cost||s.build[key]>=limit||(need&&!s.build[need]))return false
  book(s,-cost,name)
  s.build[key]++
  return true
}

export function acquire(s,id,lease=false) {
  if(!values[id]||s.machines.some(m=>m.id===id))return false
  const cost=lease?Math.ceil(values[id]*.15):values[id]
  if(s.cash<cost)return false
  book(s,-cost,(lease?'Leasing · ':'Kauf · ')+fleet[id])
  s.machines.push({id,wear:0,engine:0,tires:0,lease})
  return true
}

export function tunePrice(s,m,key) {
  if(key==='wear')return repairPrice(s,m)
  if(key==='engine')return 820*(m.engine+1)+150*m.id
  if(key==='tires')return 600+110*m.id
  return Infinity
}

export function tune(s,m,key) {
  if(!s.machines.includes(m)||busy(s,m.id))return false
  const cost=tunePrice(s,m,key)
  if(!cost||cost>s.cash||m.lease&&key!=='wear'||key==='engine'&&m.engine>=2||key==='tires'&&m.tires)return false
  book(s,-cost,key==='wear'?'Wartung':'Umbau')
  if(key==='wear')m.wear=0
  else m[key]++
  return true
}

export function giveBack(s,m) {
  if(!m.lease||!s.machines.includes(m)||busy(s,m.id))return false
  s.machines.splice(s.machines.indexOf(m),1)
  return true
}

export function loan(s,amount) {
  if(![3000,-1000].includes(amount)||s.debt+amount>15000||s.debt+amount<0||amount<0&&s.cash<1000)return false
  s.debt+=amount
  book(s,amount,amount>0?'Kredit':'Tilgung')
  return true
}

export function processBatch(s,i) {
  const r=recipes[i], level=s.build[plants[i]]
  if(!r||!level||s.processing[i]||s.stock[r.input]<2||s.cash<r.cost)return false
  s.stock[r.input]-=2
  book(s,-r.cost,r.name)
  s.processing[i]=Math.ceil(r.seconds/level)
  return true
}

export function sell(s,i,n) {
  if(!goods[i]||!Number.isInteger(n)||n<=0||s.stock[i]<n)return false
  const revenue=price(s,i)*n
  book(s,revenue,goods[i]+' · Markt')
  s.stock[i]-=n
  s.sold+=revenue
  return true
}

export function offer(s,i) {
  const qty=i>=6?2:6
  return {i,qty,rate:Math.round(base[i]*(1.11+.12*Math.sin(i+s.week))),end:s.week+3,rotation:i<6&&s.done>0}
}

export function accept(s,i) {
  if(s.contract||!goods[i]||!s.build.silo||s.lastContract===s.week)return false
  s.contract={...offer(s,i),rotated:false}
  s.lastContract=s.week
  return true
}

export function deliver(s) {
  const c=s.contract
  if(!c||s.stock[c.i]<c.qty)return false
  const reward=c.rate*c.qty+(c.rotation&&c.rotated?320:0)
  s.stock[c.i]-=c.qty
  s.sold+=reward
  book(s,reward,'Liefervertrag · '+goods[c.i])
  s.contract=null
  s.delivered++
  return true
}

export function runBusiness(s) {
  if(s.time%75===0) {
    s.week++
    const fixed=upkeep(s)
    if(fixed)book(s,-fixed,'Zins, Personal und Leasing')
    if(s.contract&&s.week>s.contract.end) {
      book(s,-180,'Vertragsstrafe')
      s.contract=null
      s.message='Lieferfrist verpasst · 180 € Vertragsstrafe'
    }
  }
  s.processing.forEach((left,i)=>{
    if(left&&!--s.processing[i]) {
      s.stock[i+6]+=2
      s.made[i]+=2
      s.message=recipes[i].name+' · 2 t '+goods[i+6]+' fertig'
    }
  })
}

export const milestones = [
  ['Erntezeit','Zum ersten Mal ernten',s=>s.done,1,500],
  ['Nachbarschaft','Lohnauftrag abschließen',s=>s.helped,1,230],
  ['Fruchtwechsel','Zweimal die Frucht wechseln',s=>s.rotations,2,440],
  ['Eigener Grund','3 ha bewirtschaften',land,3,650],
  ['Großer Schlag','Parzellen zusammenlegen',s=>s.joins,1,380],
  ['Schrauber','Einen Traktor umrüsten',s=>s.machines.some(m=>m.engine||m.tires)?1:0,1,300],
  ['Zugkraft','125 PS im Fuhrpark erreichen',s=>Math.max(...s.machines.map(hp)),125,550],
  ['Vorrat','50 t Lagerplatz bauen',s=>s.build.silo*25,50,700],
  ['Dorfbrötchen','Brot backen',s=>s.made[1],6,1200],
  ['Handschlag','Lieferverträge erfüllen',s=>s.delivered,4,1250],
  ['Guter Boden','Mit 90 Bodenpunkten ernten',s=>s.bestSoil,90,600],
  ['Selbstversorger','Biodiesel erzeugen',s=>s.made[3],8,1300],
  ['Kartoffelkönig','Pommes produzieren',s=>s.made[5],10,1500],
  ['Erntekolonne','Eigenen Drescher anschaffen',s=>s.build.combine,1,1200],
  ['Artenvielfalt','Jede Feldfrucht ernten',s=>s.variety.filter(Boolean).length,6,1300],
  ['Großbetrieb','Alle Parzellen kaufen',s=>s.fields.filter(f=>f.area>0).length,6,1700],
  ['Landhandel','100.000 € Warenumsatz erzielen',s=>s.sold,100000,2500],
  ['Hoflegende','100 Ernten einfahren',s=>s.done,100,5000]
]

export function awards(s) {
  const titles=[]
  milestones.forEach(([name,,measure,goal,reward],i)=>{
    if(!s.won.includes(i)&&measure(s)>=goal) {
      s.won.push(i)
      book(s,reward,'Meilenstein · '+name)
      titles.push(name+' +'+reward+' €')
    }
  })
  if(titles.length)s.message=titles.join(' · ')
}
