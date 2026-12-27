import {villageLife} from './village.js'
import {requestFor,takeRequest,requestDescription} from './requests.js'
import {fleet,crops,tasks,gear,kits,unlock,plots,landPrice,modes,seasons,goods,values,recipes,plants,upgrades} from './catalog.js'
import {hp,book,price,upkeep,freeSpace,busy,build,upgradePrice,tunePrice,acquire,tune,giveBack,loan,processBatch,sell,offer,accept,deliver,milestones,awards} from './economy.js'
import {start,migrate,valid,tick,members,area,joinable,join,split,purchase,rotation,estimate,ready,recommend,maxKit,quote,order,cancel,neighborJob} from './sim.js'
import {storage} from './storage.js'
import {mapView,machine,yardView} from './art.js'

const $=q=>document.querySelector(q)
const side=$('aside'),modal=$('dialog'),fields=$('#plots')
const pauseVillage=villageLife($('#villageLife'))
const saves=storage('sonnenhof-v3','sonnenhof-v2',migrate,valid)
const loaded=saves.load()
let state=loaded.state||start(), tab=0, selected=0, speed=1, group=0, market=0
let manual=null, width=null, crop=0, fertilize=false, spray=false, store=false
let timeout, lastMap='', lastYard='', lastPanel='', modalAction=null, warned=false
const money=n=>n.toLocaleString('de-DE')+' €'
const tabs=['Felder','Fuhrpark','Hofbau','Produktion','Handel','Hofbuch']
const paths=[
 'M3 9L12 4L21 9L12 14Z M3 13L12 18L21 13M3 17L12 22L21 17',
 'M8 5H13L15 12H20V15M7 5V10M5 5H14M14 16H11M17 7V11M10 15A4 4 0 1 1 2 15A4 4 0 1 1 10 15M21 17A3 3 0 1 1 15 17A3 3 0 1 1 21 17',
 'M2 12L5 6L12 3L19 6L22 12M4 10V21H20V10M9 21V13H15V21M9 14L15 20M9 20L15 14M11 8H13',
 'M12 12L9 3H6L7 9ZM12 12L21 9V6L15 7ZM12 12L15 21H18L17 15ZM12 12L3 15V18L9 17ZM11 15L9 22H16',
 'M3 10L5 4H19L21 10Q19 14 15 10Q12 14 9 10Q5 14 3 10M5 12V21H19V12M10 21V15H14V21',
 'M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q18 3 12 6V20',
 'M4 5H20M4 12H20M4 19H20',
 'M7 4V20M17 4V20',
 'M6 4L19 12L6 20Z',
 'M7 3H17V9Q17 15 12 15Q7 15 7 9ZM7 5H3Q3 12 8 11M17 5H21Q21 12 16 11M12 15V20M7 21H17',
 'M12 22V10M12 18Q3 18 4 11Q12 12 12 18M12 18Q21 18 20 11Q12 12 12 18M12 11Q6 7 12 2Q18 7 12 11M4 7L6 8M20 7L18 8'
]
const icon=i=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`
const button=(text,cmd,disabled=false,cls='')=>`<button class="${cls}" data-cmd="${cmd}" ${disabled?'disabled':''}>${text}</button>`
const primary=(text,cmd,off=false)=>button(text,cmd,off,'primary')
const card=(name,body)=>`<article><h3>${name}</h3>${body}</article>`
const small=t=>'<small>'+t+'</small>'
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'
const hint=t=>'<p class="hint">'+t+'</p>'
const title=(a,b)=>'<div class="kicker">'+a+'</div><h2>'+b+'</h2>'
const list=(arr,fn)=>arr.map(fn).join('')
const toggle=(label,cmd,active)=>button((active?'✓ ':'')+label,cmd,false,active?'choice':'')
function select(label,key,options,value) {
  return `<label>${label}<select data-option="${key}">${list(options,([id,name,locked])=>
    `<option value="${id}" ${id===value?'selected':''} ${locked?'disabled':''}>${name}</option>`)}</select></label>`
}

function notify(text) {
  if(!text)return
  const toast=$('#toast')
  clearTimeout(timeout)
  toast.textContent=text
  toast.hidden=false
  timeout=setTimeout(()=>toast.hidden=true,4200)
}
function persist() {
  if(!saves.save(state)&&!warned) {
    warned=true
    notify('Speichern gesperrt. Bitte dieses Fenster geöffnet lassen.')
  }
}
function dialog(name,body,cb=null) {
  modalAction=cb
  modal.innerHTML='<div class="row"><h2>'+name+'</h2>'+button('✕','close',false,'iconButton')+'</div>'+body
  if(!modal.open)modal.showModal()
  pauseVillage(true)
  $('#map').classList.add('motion-paused')
  if($('#yard .turn'))$('#yard .turn').style.animationPlayState='paused'
  syncMap()
}
function confirmAction(name,description,cb) {
  dialog(name,'<p>'+description+'</p>'+primary('Bestätigen','confirm')+button('Abbrechen','close'),cb)
}
function menu() {
  dialog('Sonnenhof',small(modes[state.mode]+' · Freies Spiel')+
    '<p>Wähle ein Feld und starte die Arbeitsfolge. Im Fuhrpark kannst du Traktoren umrüsten. Baue ein Silo für Vorräte, Verträge und die Mühle.</p>'+
    primary('Weiterspielen','close')+button('Neue Partie','new')+
    button('Letzte Sicherung laden','restore',!saves.backup())+
    small(warned?'Speichern ist gesperrt.':'Automatische Sicherung · Zeit läuft nur im offenen Spiel.'))
}
function newGame(){
  dialog('Neuer Hof',list(modes,(name,i)=>button(name+small(['1 Feld · 5.000 €','2 Nachbarfelder · 5.000 €','1 Feld · 3.500 €'][i]),'reset '+i)))
}
function choose(i) {
  selected=state.fields[i].root
  const f=state.fields[selected]
  crop=f.stage<2&&unlock[f.crop]>state.done?0:f.crop
  manual=width=null
  fertilize=spray=false
  tab=0
  side.scrollTop=0
}

function settings(){
  const s=state,f=s.fields[selected]
  const m=s.machines.find(m=>m.id===manual&&ready(s,m))||recommend(s)
  const kit=m?Math.min(width??maxKit(s,m),maxKit(s,m)):0
  const seed=f.stage<2?crop:f.crop
  const opts={id:m?.id,kit,crop:seed,store:!!s.build.silo&&store}
  const steps=[]
  if(f.stage===0)steps.push(0)
  if(f.stage<=1)steps.push(1)
  if(f.stage<4) {
    if(s.build.spread&&!f.fed&&fertilize)steps.push(2)
    if(s.build.spray&&!f.clean&&spray)steps.push(3)
    steps.push(4)
  }else steps.push(5)
  return {m,opts,steps}
}

function fieldPanel(s){
  const i=selected,f=s.fields[i], cells=members(s,i)
  if(!f.area)return title('Grundstück · 1 ha',plots[i])+card('Landkauf',
    '<p>Unbestellt · 70 Bodenpunkte</p><p>Kaufe die Fläche und verbinde sie bei Bedarf mit benachbarten Äckern.</p>'+
    primary('Kaufen · '+money(landPrice[i]),'land',s.cash<landPrice[i]))
  const soil=Math.round(cells.reduce((n,k)=>n+s.fields[k].soil,0)/cells.length)
  const info=title(area(s,i)+' ha · Boden '+soil+'/100',plots[i])+
    small(cells.length>1?cells.map(k=>plots[k]).join(' + '):'Vorfrucht · '+(crops[f.last]||'Keine'))
  const j=f.plan[0]
  if(j){
    const waiting=f.grow&&j.t===4?'Wachstum · '+f.grow+' s':'Drescher belegt'
    const machineName=j.t===4?(j.own?'Eigener Drescher':'Mietdrescher'):fleet[j.id]
    return info+card(j.started?tasks[j.t]+' · '+j.left+' s':waiting,
      '<progress max="'+j.total+'" value="'+(j.total-j.left)+'"></progress>'+
      small(machineName+' · '+crops[f.crop]+(j.t===4?'':' · '+gear[j.t]+' '+kits[j.kit].width+' m'))+
      '<p>'+f.plan.map(a=>tasks[a.t]).join(' → ')+'</p>'+
      small('Vorausbezahlt · '+money(f.plan.reduce((n,a)=>n+a.cost,0)))+
      (j.store?small('Fürs Silo vorgesehen · Überschuss geht an den Markt.'):small('Direktverkauf bei Ernte zum aktuellen Preis.'))+
      (f.plan.length>Number(j.started)?button('Offene Schritte stornieren','cancel'):'')
    )+hint('Der Traktor bleibt für diesen Plan reserviert. Unbegonnene Schritte werden bei Storno erstattet.')
  }
  const {m,opts,steps}=settings()
  const plant=opts.crop
  const extra=steps.filter(t=>t===2||t===3).length*2
  const amount=estimate(s,i,plant,f.bonus+extra)
  const req=s.request||requestFor(s)
  let ui=info+card('Post vom Dorf', '<p><b>'+req.person+'</b> · '+req.title+'</p><p>'+req.text+'</p>'+small(requestDescription(req)+' · bis Ende Woche '+req.ends)+(s.request?'<progress max="'+req.goal+'" value="'+req.progress+'"></progress>'+small(req.progress+' / '+req.goal+' t geerntet'):s.requestDone===req.id?small('✓ Auftrag erfüllt. Ein neuer Auftrag erscheint in Woche '+(req.ends+1)+'.'):primary('Auftrag annehmen','request')))
  if(!s.done&&f.stage===0)ui+=hint('Erste Ernte · Starte die Arbeitsfolge für Weizen. Nach dem Wachstum fährt der Mietdrescher von selbst los.')
  if(f.stage<2){
    ui+=select('Saatgut','crop',crops.map((c,k)=>[k,c+(unlock[k]>s.done?' · ab Ernte '+unlock[k]:' · '+money(price(s,k))+'/t'),unlock[k]>s.done]),plant)
  }else if(f.stage<4)ui+='<p><b>'+crops[plant]+' · '+(f.grow?'reif in '+f.grow+' s':'erntereif')+'</b></p>'
  if(f.stage===4)ui+=button('Stroh einarbeiten · +5 Bodenpunkte','straw')
  if(!m)ui+=hint('Alle Traktoren sind belegt oder wartungsfällig.')+primary('Zum Fuhrpark','tab 1')
  else {
    ui+=select('Traktor','tractor',[[ -1,'Empfohlen · '+fleet[recommend(s).id]],...s.machines.map(a=>[a.id,fleet[a.id]+' · '+hp(a)+' PS'+(ready(s,a)?'':' · belegt / Service'),!ready(s,a)])],manual===null||manual!==m.id?-1:m.id)
    if(steps[0]!==4||s.build.spread||s.build.spray)
      ui+=select('Geräte','width',kits.map((g,k)=>[k,g.name+' · '+g.width+' m'+(k>s.build.kit?' · im Hofbau':g.ps>hp(m)?' · ab '+g.ps+' PS':''),k>maxKit(s,m)]),opts.kit)
    if(f.stage!==4){
      ui+='<div class="grid">'+(s.build.spread&&!f.fed?toggle('Düngen','feed',fertilize):'')+
        (s.build.spray&&!f.clean?toggle('Spritzen','spray',spray):'')+'</div>'
      if(s.build.silo) {
        ui+=toggle('Ernte lagern · '+freeSpace(s)+' t frei','store',store)
        ui+=small(store?'Nur freie Siloplätze zählen. Überschuss wird direkt verkauft.':'Direktverkauf zum Preis bei der Ernte.')
      }
    }
    const quotes=steps.map(t=>quote(s,i,m.id,t,opts.kit,plant,opts.store))
    const credit=Math.min(s.fuel,quotes.reduce((n,a)=>n+a.diesel,0))
    const total=quotes.reduce((n,a)=>n+a.cost,0)-credit
    const seconds=quotes.reduce((n,a)=>n+a.total,0)+Math.max(0,(f.stage<2?15+plant*3:f.grow)-quotes.filter(a=>[2,3].includes(a.t)).reduce((n,a)=>n+a.total,0))
    const gross=amount*price(s,plant)
    const plan=steps.length>1
    if(f.stage!==4)ui+='<div class="line">'+row('Ernteprognose',amount+' t · '+money(gross))+
      small('Nach Feldkosten '+money(gross-total-f.spent)+' zum heutigen Preis')+'</div>'
    if(plan)ui+='<p>'+steps.map(t=>tasks[t]).join(' → ')+'</p>'
    const wait=f.stage===2&&!plan
    ui+=primary((plan?'Arbeitsfolge starten':wait?'Ernte vormerken':tasks[steps[0]])+' · '+money(total),'run',total>s.cash)+
      small('ca. '+seconds+' s · inkl. '+money(quotes.reduce((n,a)=>n+a.diesel,0))+' Diesel'+(steps.includes(4)&&!s.build.combine?' und Miete':''))
    if(opts.kit>0)ui+=small(kits[opts.kit].name+' · '+kits[opts.kit].width+' m · benötigt '+kits[opts.kit].ps+' PS')
    if(credit)ui+=small('Bereits abgezogen · '+money(credit)+' Dieselguthaben')
    if(total>s.cash)ui+=hint('Dir fehlen '+money(total-s.cash)+'. Im Fuhrpark kannst du Lohnarbeit übernehmen.')
    if(plan||f.stage===2||f.stage===3){
      const singles=f.stage===0?[0]:f.stage===1?[1]:[...(s.build.spread&&!f.fed?[2]:[]),...(s.build.spray&&!f.clean?[3]:[]),...(f.stage===3&&plan?[4]:[])]
      if(singles.length)ui+=card('Einzelschritte',list(singles,t=>{
        const q=quote(s,i,m.id,t,opts.kit,plant,opts.store)
        const due=q.cost-Math.min(s.fuel,q.diesel)
        return button(tasks[t]+' · '+money(due),'single '+t,s.cash<due)
      }))
    }
  }
  ui+=card('Fruchtfolge',list(cells,k=>{
    const a=s.fields[k],delta=rotation(a,plant)
    return '<p>'+plots[k]+' · '+a.soil+'/100</p>'+small((crops[a.last]||'Brache')+' → '+crops[plant]+' · '+(delta>0?'+':'')+delta+' t/ha')
  })+small('Wechsel +2, passende Vorfrucht +3, Wiederholung −1 t/ha. Ab 85 Bodenpunkten +1, unter 50 −1 t/ha.'))
  if(f.stage===0)ui+=card('Flächen verbinden',
    list(s.fields,(_,k)=>joinable(s,i,k)?button(plots[k]+' dazunehmen · 240 €','join '+k,s.cash<240):'')+
    (cells.length>1?button('Parzellen trennen','split'):'')+small('Zwei brachliegende Flächen müssen zusammen ein Rechteck bilden. Gemeinsame Fahrten sparen Zeit.'))
  return ui
}

function garage(s) {
  const best=recommend(s)
  return title(s.machines.length+(s.machines.length===1?' Traktor':' Traktoren'),'Fuhrpark')+
    card('Nachbarschaft',s.neighbor?'<p>'+fleet[s.neighbor.id]+' arbeitet noch '+s.neighbor.left+' s.</p>':
      best?small('18 s · 6 % Verschleiß · Auszahlung nach Diesel')+
        primary(fleet[best.id]+' · +'+money(350+65*best.id),'neighbor '+best.id):small('Kein freier Traktor'))+
    list(s.machines,m=>{
      const active=busy(s,m.id)
      const action=(key,label)=>{
        const cost=tunePrice(s,m,key)
        return button(label+' · '+money(cost),'tune '+m.id+' '+key,active||cost>s.cash||!cost)
      }
      return card(fleet[m.id],machine(m.id)+row(hp(m)+' PS · '+kits[maxKit(s,m)].width+' m',active?'Reserviert':m.wear>=100?'Service fällig':'Frei')+
        small('Verschleiß '+m.wear+' % · Motor '+m.engine+'/2'+(m.tires?' · Breitreifen':''))+
        (m.lease?small('Leasing · '+money(Math.ceil(values[m.id]*.045))+' pro Woche'):'')+
        (m.wear?action('wear','Warten'):'')+
        (m.lease?button('Leasing beenden','return '+m.id,active):
          (m.engine<2?action('engine','Motor auf '+hp({...m,engine:m.engine+1})+' PS'):'')+
          (!m.tires?action('tires','Breitreifen · −20 % Diesel'):'')))
    })+title('Kauf oder Leasing','Maschinenmarkt')+small('Leasing bindet 15 % bei Abholung und kostet 4,5 % pro Woche. Rückgabe jederzeit nach dem Einsatz. Umbauten nur bei Eigentum.')+
    list(fleet,(name,id)=>s.machines.some(m=>m.id===id)?'':card(name,machine(id)+
      row(hp({id,engine:0})+' PS','bis '+kits[maxKit({build:{kit:3}},{id,engine:0})].width+' m')+
      primary('Kaufen · '+money(values[id]),'buy '+id,s.cash<values[id])+
      button('Leasen · '+money(Math.ceil(values[id]*.15))+' + '+money(Math.ceil(values[id]*.045))+'/Woche','lease '+id,s.cash<Math.ceil(values[id]*.15))))
}

function upgrade(s,key){
  const [name,,limit,hintText,need]=upgrades[key],level=s.build[key]
  const cost=upgradePrice(s,key)
  const desc=key==='kit'&&level<limit?kits[level+1].width+' m Arbeitsbreite · ab '+kits[level+1].ps+' PS':hintText
  return card(name+' · '+level+'/'+limit,small(desc)+
    (key==='combine'&&!level?small('Spart 99 €/ha Miete. Nur ein Feld kann ihn gleichzeitig nutzen.'):'')+
    (key==='kit'&&level<limit&&!s.machines.some(m=>hp(m)>=kits[level+1].ps)?hint('Noch kein Traktor mit genug Leistung im Fuhrpark.'):'')+
    (level>=limit?'<p class="pill">Voll ausgebaut</p>':need&&!s.build[need]?small('Zuerst '+upgrades[need][0]+' bauen'):
      button((level?'Ausbauen':'Anschaffen')+' · '+money(cost),'build '+key,s.cash<cost))+
      (plants.includes(key)&&level===1?small('Stufe 2 halbiert die Verarbeitungszeit.'):''))
}
function construction(s) {
  const filters=[['silo','spread','spray','press','kit','combine','shop'],plants]
  return title('Investitionen','Hofbau')+'<div class="row">'+toggle('Landtechnik','group 0',group===0)+toggle('Verarbeitung','group 1',group===1)+'</div>'+
    list(filters[group],key=>upgrade(s,key))+
    card('Hofteam · '+s.workers,small('Je Kraft +15 % Tempo, 52 €/Woche und 9 €/ha pro Schritt.')+
      '<div class="row">'+button('Entlassen','worker -1',!s.workers)+button('Einstellen','worker 1',s.workers>=4)+'</div>')
}

function production(s) {
  return title('Vom Acker zum Produkt','Produktion')+small('Dieselguthaben · '+money(s.fuel))+
    (!s.build.silo?hint('Baue zuerst ein Silo. Wähle auf dem Feld „Ernte lagern“, bevor du erntest.')+button('Zum Hofbau','tab 2'):'')+
    list(recipes,(r,i)=>{
      const left=s.processing[i],key=plants[i],lv=s.build[key]
      const text=goods[r.input]+' → '+goods[i+6]
      const seconds=Math.ceil(r.seconds/(lv||1))
      return card(r.name, '<p>'+text+'</p>'+small('Vorrat · '+s.stock[r.input]+' t → '+s.stock[i+6]+' t')+
        (!lv?button('Im Hofbau freischalten','group 1'):left?'<progress max="'+seconds+'" value="'+Math.max(0,seconds-left)+'"></progress>'+small('Fertig in '+left+' s'):
          primary('2 t verarbeiten · '+money(r.cost),'process '+i,s.stock[r.input]<2||s.cash<r.cost)+small(seconds+' s · Mehrwert zum Marktpreis '+money(2*(price(s,i+6)-price(s,r.input))-r.cost)))+
        (i===3&&s.stock[9]?button('1 t tanken · 640 € Dieselguthaben','fuel'):''))
    })
}

function trading(s){
  const c=s.contract,o=offer(s,market)
  return title(freeSpace(s)+' t frei · Woche '+s.week,'Handel')+
    (c?card('Festpreisvertrag',row(c.qty+' t '+goods[c.i],money(c.rate*c.qty))+
      small('Bis Ende Woche '+c.end+' · 180 € Strafe bei Verzug')+
      (c.rotation?small(c.rotated?'✓ 320 € Wechselprämie gesichert':'Noch 320 € extra bei Fruchtwechsel zu '+goods[c.i]):'')+
      primary('Vertrag beliefern','deliver',s.stock[c.i]<c.qty)):
      card('Festpreis sichern',!s.build.silo?small('Ein Silo schaltet Lieferverträge frei.'):
        select('Ware','market',goods.map((name,i)=>[i,name,i<6?s.done<unlock[i]:!s.build[plants[i-6]]]),market)+
        row(o.qty+' t · '+money(o.rate)+'/t',money(o.qty*o.rate))+
        small('Markt heute '+money(price(s,market))+'/t · bis Woche '+o.end+' · Verzug 180 €')+
        (o.rotation?small('320 € extra für einen Wechsel auf diese Frucht vor Lieferung.'):'')+
        primary(s.lastContract===s.week?'Neues Angebot nächste Woche':'Vertrag annehmen','accept',s.lastContract===s.week)))+
    title('Tagespreise','Freier Markt')+small('Preise ändern sich jede Spielwoche. Fertigwaren haben ein eigenes Lager.')+
    list(goods,(name,i)=>card(name,row(s.stock[i]+' t im Lager',money(price(s,i))+'/t')+
      (s.stock[i]?button('Alles verkaufen · '+money(price(s,i)*s.stock[i]),'sell '+i):'')))
}

function ledger(s){
  const fixed=upkeep(s)
  return title('Freies Spiel · '+s.won.length+'/'+milestones.length,'Hofbuch')+
    '<div class="row">'+toggle('Meilensteine','book 0',group===0)+toggle('Finanzen','book 1',group===1)+'</div>'+
    (group===0?list(milestones,([name,h,fn,n,p],k)=> {
      const have=s.won.includes(k),v=have?n:Math.min(n,fn(s))
      return card((have?'✓ ':'')+name,small(h)+'<progress max="'+n+'" value="'+v+'"></progress>'+row(v+' / '+n,have?'Erreicht':'+'+money(p)))
    }):card('Wochenkosten',row('Kredit offen',money(s.debt))+row('Fixkosten',money(fixed))+small('Zinsen '+money(Math.ceil(s.debt*.02))+' · Personal '+money(52*s.workers)+' · Leasing '+money(fixed-Math.ceil(s.debt*.02)-52*s.workers))+
      small('2 % Kreditzins, Löhne und Leasing · Abbuchung in '+(75-s.time%75)+' s')+
      button('3.000 € aufnehmen','loan 3000',s.debt>12000)+button('1.000 € tilgen','loan -1000',!s.debt||s.cash<1000)+
      (s.cash<500?button('Aushilfe · +500 € für 15 s','aid',!!s.aid):''))+
      card('Ernteabrechnungen',s.harvests.length?list(s.harvests,h=>
        '<p>'+h.n+' t '+crops[h.crop]+' · Woche '+h.week+'</p>'+
        small(money(h.gain)+' Erlös − '+money(h.cost)+' Feldkosten')+
        row('Saldo · '+h.keep+' t im Lager',money(h.gain-h.cost))):'Noch keine Ernte')+
      card('Kontobewegungen',row('Zuflüsse',money(s.receipts))+row('Abflüsse',money(s.costs))+
        '<div class="line">'+list(s.journal,e=>row('W'+e.week+' · '+e.reason,money(e.amount)))+'</div>'))
}

function syncMap(){
  const s=state
  const hash=JSON.stringify([selected,speed,modal.open,s.fields.map(f=>[f.root,f.area,f.stage,f.crop,f.plan[0]?.t,f.plan[0]?.started,f.plan[0]?.id])])
  if(lastMap===hash)return
  lastMap=hash
  fields.innerHTML=mapView(s,selected)
  fields.querySelectorAll('.rig').forEach(el=>{
    const j=s.fields[el.parentElement.dataset.plot].plan[0]
    const end=el.parentElement.clientWidth-el.offsetWidth
    const down=Math.max(0,el.parentElement.clientHeight-el.offsetWidth*.475)
    const frames=[]
    for(let n=0;n<4;n++){
      const flip=n%2?-1:1
      for(const edge of [0,1]) {
        const x=(edge===n%2?0:end)
        frames.push({transform:'translate('+x+'px,'+down*n/3+'px) scaleX('+flip+')',offset:(n+edge*.94)/4})
      }
    }
    const duration=j.total*1000/(speed||1)
    const motion=el.animate(frames,{duration,fill:'both'})
    const trailFrames=[]
    for(let n=0;n<4;n++){
      const y=n*25,bottom=y+25
      for(const edge of [0,1]){
        const left=n%2?100-edge*100:0
        const right=n%2?100:edge*100
        const clipPath='polygon(0 0,100% 0,100% '+y+'%,'+right+'% '+y+'%,'+right+'% '+bottom+'%,'+left+'% '+bottom+'%,'+left+'% '+y+'%,0 '+y+'%)'
        trailFrames.push({clipPath,offset:(n+edge*.94)/4})
        if(edge&&n!==3)trailFrames.push({clipPath,offset:(n+1)/4})
      }
    }
    const trail=el.previousElementSibling.animate(trailFrames,{duration,fill:'both'})
    for(const a of [motion,trail]){
      a.currentTime=duration*(1-j.left/j.total)
      if(!speed||modal.open||matchMedia('(prefers-reduced-motion: reduce)').matches)a.pause()
    }
  })
}
function render(){
  const s=state
  pauseVillage(!speed||modal.open||document.hidden)
  $('#map').classList.toggle('motion-paused',!speed||modal.open||document.hidden)
  const scroll=side.scrollTop
  $('header').innerHTML=button(icon(6),'menu').replace('<button','<button aria-label="Menü"')+
    '<div class="brand">'+icon(10)+'<h1>Sonnenhof</h1></div>'+
    button(small(seasons[Math.floor((s.week-1)/4)%4]+' · Woche '+s.week)+money(s.cash),'book 1',false,'account')+
    button(icon(9)+'<span>'+small('Meilensteine')+s.won.length+' / '+milestones.length+'</span>','book 0',false,'progress')+
    '<div class="time row">'+button(icon(speed?7:8),'pause').replace('<button','<button aria-label="'+(speed?'Pause':'Fortsetzen')+'"')+button((speed||1)+'×','speed')+'</div>'
  $('footer').innerHTML=list(tabs,(name,i)=>button(icon(i)+name,'tab '+i,false,tab===i?'active':''))
  const best=recommend(s)
  const yard=button(machine(best?.id??0)+(best?fleet[best.id]:'Fuhrpark'),'tab 1')+yardView(s)+
    (s.build.silo?button(icon(3)+' '+(25*s.build.silo-freeSpace(s))+' / '+25*s.build.silo+' t','tab 3',false,'store'):'')
  if(yard!==lastYard){
    $('#yard').innerHTML=yard
    lastYard=yard
  }
  const rotor=$('#yard .turn')
  if(rotor)rotor.style.animationPlayState=speed&&!modal.open?'running':'paused'
  syncMap()
  const f=s.fields[selected]
  const {m,opts,steps}=settings()
  let quick=''
  if(f.area&&f.root===selected&&!f.plan.length&&m) {
    const cost=steps.reduce((n,t)=>n+quote(s,selected,m.id,t,opts.kit,opts.crop,opts.store).cost,0)
    quick=button((f.stage===4?'Stroh pressen':'▶ '+(steps.length>1?'Feld bestellen':tasks[steps[0]]))+' · '+money(Math.max(0,cost-Math.min(s.fuel,steps.reduce((n,t)=>n+quote(s,selected,m.id,t,opts.kit,opts.crop,opts.store).diesel,0)))),'run',cost-Math.min(s.fuel,cost)>s.cash,'primary')
  } else if(!f.area)quick=button('＋ Feld kaufen · '+money(landPrice[selected]),'land',s.cash<landPrice[selected],'primary')
  else if(f.plan.length)quick='<span>🚜 '+tasks[f.plan[0].t]+' · '+(f.plan[0].started?f.plan[0].left+' s':'wartet')+'</span>'
  const offer=s.request||requestFor(s)
  const quest=s.request?'Dorfauftrag · '+offer.progress+'/'+offer.goal+' t':'Dorfauftrag · '+(s.requestDone===offer.id?'erfüllt':money(offer.reward)+' Prämie')
  $('#mapAction').innerHTML=(s.request||s.requestDone===offer.id?'<div class="map-status"><strong>'+plots[selected]+'</strong><small>'+quest+'</small></div>':button('<strong>✉ Post vom Dorf</strong><small>'+money(offer.reward)+' · '+offer.goal+' t '+crops[offer.crop]+'</small>','request',false,'map-request'))+quick
  const panel=(s.cash<500?button(s.aid?'Aushilfe · '+s.aid+' s':'Geld knapp? Zur Bank','book 1'):'')+
    [fieldPanel,garage,construction,production,trading,ledger][tab](s)
  if(panel!==lastPanel) {
    side.innerHTML=panel
    lastPanel=panel
    side.scrollTop=scroll
  }
}

function act(cmd) {
  const [op,n,k]=cmd.split(' '),i=Number(n),s=state
  const m=s.machines.find(a=>a.id===i)
  const f=s.fields[selected]
  switch(op) {
    case 'menu': return menu()
    case 'close': return modal.close()
    case 'new': return newGame()
    case 'reset': return confirmAction('Neuer Betrieb','Dieser Hof wird durch „'+modes[i]+'“ ersetzt.',()=>{
      state=start(i);speed=1;market=0;store=false;choose(0)
    })
    case 'restore': return confirmAction('Sicherung laden','Der letzte gespeicherte Zwischenstand wird geöffnet.',()=>{
      state=saves.backup()||state;market=0;choose(0)
    })
    case 'confirm': {
      const action=modalAction
      modal.close()
      return action?.()
    }
    case 'pause': speed=speed?0:1;break
    case 'speed': speed=speed===1?2:speed===2?4:1;break
    case 'tab': tab=i;group=0;side.scrollTop=0;break
    case 'group': tab=2;group=i;side.scrollTop=0;break
    case 'book': tab=5;group=i;side.scrollTop=0;break
    case 'request': return takeRequest(s)
    case 'land': return purchase(s,selected)
    case 'join': return join(s,selected,i)
    case 'split': return split(s,selected)
    case 'straw':
      if(f.stage!==4||f.plan.length)return false
      for(const idx of members(s,selected))s.fields[idx].soil=Math.min(100,s.fields[idx].soil+5)
      f.stage=0
      break
    case 'feed': fertilize=!fertilize;break
    case 'spray': spray=!spray;break
    case 'store': store=!store;break
    case 'run':
    case 'single': {
      const {steps,opts}=settings()
      const ok=order(s,selected,{...opts,steps:op==='run'?steps:[i]})
      if(ok)side.scrollTop=0
      return ok
    }
    case 'cancel': return cancel(s,selected)
    case 'neighbor': return neighborJob(s,i)
    case 'tune': return tune(s,m,k)
    case 'buy': return acquire(s,i)
    case 'lease': return confirmAction('Leasing abschließen',fleet[i]+' kostet einmalig '+money(Math.ceil(values[i]*.15))+' und '+money(Math.ceil(values[i]*.045))+' pro Woche.',()=>acquire(s,i,true))
    case 'return': return giveBack(s,m)
    case 'build': return build(s,n)
    case 'process': return processBatch(s,i)
    case 'sell': return sell(s,i,s.stock[i])
    case 'worker': s.workers=Math.max(0,Math.min(4,s.workers+i));break
    case 'accept': return confirmAction('Lieferung zusagen','Bei Verzug zahlst du 180 €. Reserviere die vereinbarte Menge im Lager.',()=>accept(s,market))
    case 'deliver': return deliver(s)
    case 'loan': return i>0?confirmAction('Kredit aufnehmen','3.000 € sofort, 60 € Zinsen pro Woche bis zur Tilgung.',()=>loan(s,i)):loan(s,i)
    case 'fuel':
      if(s.stock[9]<1)return false
      s.stock[9]--;s.fuel+=640;notify('Dieselguthaben · '+money(s.fuel));break
    case 'aid': if(!s.aid&&s.cash<500)s.aid=15;break
  }
}
function refresh(result) {
  if(modal.open)return
  if(result===false)notify('Auftrag nicht möglich. Prüfe Budget und Verfügbarkeit.')
  awards(state)
  notify(state.message)
  state.message=''
  persist()
  render()
}
document.addEventListener('click',e=>{
  const plot=e.target.closest('[data-plot]')
  const b=e.target.closest('[data-cmd]')
  if(plot){choose(Number(plot.dataset.plot));render()}
  else if(b&&!b.disabled) {
    const balance=state.cash
    const action=act(b.dataset.cmd)
    if(!modal.open&&balance>state.cash&&!state.message&&b.dataset.cmd!=='confirm')notify('Ausgabe · '+money(balance-state.cash))
    refresh(action)
  }
})
document.addEventListener('change',e=>{
  const value=Number(e.target.value)
  switch(e.target.dataset.option) {
    case 'crop':crop=value;break
    case 'tractor':manual=value<0?null:value;width=null;break
    case 'width':width=value;break
    case 'market':market=value;break
    default:return
  }
  render()
})
modal.addEventListener('close',()=>{lastMap='';render()})
modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)persist()
  pauseVillage(document.hidden||!speed||modal.open)
  $('#map').classList.toggle('motion-paused',document.hidden||!speed||modal.open)
  if(!document.hidden){lastMap='';syncMap()}
})
window.addEventListener('pagehide',persist)
window.addEventListener('resize',()=>{lastMap='';syncMap()})
function recover(){
  speed=0
  dialog('Spiel pausiert','<p>Beim Spielen ist ein Fehler aufgetreten. Du kannst einen gespeicherten Stand laden.</p>'+button('Neu laden','reload'))
  modal.querySelector('[data-cmd="reload"]').onclick=()=>location.reload()
}
window.addEventListener('error',recover)
window.addEventListener('unhandledrejection',recover)
setInterval(()=>{
  if(!speed||document.hidden||modal.open)return
  let message=''
  for(let n=0;n<speed;n++)message=tick(state)||message
  if(message)notify(message)
  state.message=''
  if(message||state.time%5<speed)persist()
  if(!$('button:active')) {
    if($('select:focus'))syncMap()
    else render()
  }
},1000)
choose(0)
render()
notify(loaded.message)
