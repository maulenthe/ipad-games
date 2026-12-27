import {currentEvent,chooseEvent} from './events.js'
import { routes, buildings, start, limit, unlocked, report, tick, migrate, valid } from './sim.js'
import { storage } from './storage.js'
import { createAirportScene } from './scene.js'
const $=q=>document.querySelector(q),modal=$('dialog'),map=$('#mapView'),side=$('aside')
const scene=createAirportScene($('#airportLife'))
let s, tab=0, field=0, speed=1, note='', timer, actions=[], writable=true
const slots=storage('rheinflughafen-v2','luft-v1',migrate,valid)
const euros=v=>v.toLocaleString('de-DE')+' €'
const list=(a,fn)=>a.map(fn).join('')
const card=(title,body)=>'<article><h3>'+title+'</h3>'+body+'</article>'
const sub=t=>'<small>'+t+'</small>'
function btn(title,fn,cls='',off=false,style=''){
 return '<button style="'+style+'" class="'+cls+'" '+(off?'disabled':'')+' data-id="'+(actions.push(fn)-1)+'">'+title+'</button>'
}
function buy(title,cost,fn,off=false){
 return btn(title+' · '+euros(cost),()=>{s.cash-=cost;fn();flash(title+' · −'+euros(cost))},'primary',off||cost>s.cash||s.flight)
}
function flash(t){note=t;clearTimeout(timer);timer=setTimeout(()=>{note='';$('#note')?.remove()},3600)}

function save(){
 writable=slots.save(s)
 if(!writable) flash('Speichern gesperrt. Dein Fortschritt bleibt nur bis zum Schließen.')
}
function load(){
 const {state,message}=slots.load()
 s=state || start()
 if(message)flash(message)
 render()
 if(!state)menu(true)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();scene.update(s.flight,speed,modal.open||document.hidden)})
window.addEventListener('pagehide',save)

const scenarios = [
  [
    "Stadtflughafen",
    "Regulärer Betrieb mit 5.000 €"
  ],
  [
    "Frachtboom",
    "Frachtzentrum ab Start und höhere Nachfrage"
  ],
  [
    "Sanierung",
    "Nur 3.500 € Startkapital"
  ]
]
function menu(first=false) {
  const close=()=>modal.close()
  const resume=btn(first?'Karriere starten':'Weiterspielen',close,'primary')
  modal.innerHTML='<div class="eyebrow">Flughafen-Tycoon</div><h2>Rheinflughafen</h2><p>Buche Hamburg, prüfe die Wochenprognose und starte deinen Flugplan. Das erste Ziel sind zwei abgefertigte Flüge.</p>'+resume+
    btn('Szenario wählen',selectScenario)+
    sub(writable?'Fortschritt wird auf diesem Gerät gespeichert.':'Speichern ist in diesem Browser gesperrt.')
  if(!modal.open) modal.showModal()
  scene.update(s.flight,speed,true)
}
function selectScenario(){
  modal.innerHTML='<h2>Szenarien</h2>'+list(scenarios,([name,hint],i)=>
    btn(name+sub(hint),()=>confirmNew(i)))+btn('Zurück',()=>menu())
}
function confirmNew(i) {
  modal.innerHTML='<h2>'+scenarios[i][0]+'</h2><p>Der bisherige Spielstand in Rheinflughafen wird ersetzt.</p>'+
    btn('Neu beginnen',()=>{
      s=start(i)
      tab=field=0
      speed=1
      note=''
      side.scrollTop=0
      modal.close()
    },'primary')+btn('Zurück',selectScenario)
}
modal.addEventListener('close',()=>scene.update(s.flight,speed,false))
modal.addEventListener('click',event=>{
  if(event.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close()
})
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(!b||b.disabled||!b.hasAttribute("data-id"))return
 let old=tab
 actions[b.dataset.id]()
 if(!modal.open){save();render();if(old!==tab)side.scrollTop=0}
})
let focusBuilding=0
function staff(i){
 let n=s.staff[i]
 function change(v){s.staff[i]+=v}
 return '<div class="row">'+btn('−',()=>change(-1),'',!n||s.flight)+btn('+',()=>change(1),'primary',n>=12||s.flight)+'</div>'
}
function finance(){
 return card('Kredit · '+euros(s.debt),sub((3)+' % Zinsen pro Woche · Limit 15.000 €')+btn('3.000 € aufnehmen',()=>{s.cash+=3000;s.debt+=3000},'primary',s.flight||s.debt>=15000)+buy('Tilgen',1000,()=>s.debt-=1000,!s.debt))+
 (card('Wochengewinne',list(s.log,(r,i)=>'<p>Woche '+(s.week-i-1)+' · '+euros(r.net)+'</p>')||'Noch keine Abrechnung'))+
 card('Sanierung',sub('Bei Zahlungsnot kannst du für 1.000 € aushelfen. Das kostet einen Fortschrittspunkt.')+btn('Aushilfsauftrag',()=>{s.cash+=1000;s.done=Math.max(0,s.done-1)},'',s.flight||s.cash>=500))
}
function airportMap(){
 const ev=currentEvent(s), pending=ev&&s.eventWeek!==s.week
 const dock=pending?'<div class="airport-dock"><strong>⚑ '+ev.title+'</strong><span>Entscheide über den nächsten Flugtag</span>'+btn('Entscheidung ansehen',()=>{tab=0;side.scrollTop=0},'primary')+'</div>':
 '<div class="airport-dock"><strong>✈ '+(s.flight?'Flugtag läuft':'Bereit zum Abflug')+'</strong><span>'+report(s).count+' Flüge · '+euros(report(s).net)+' erwartet</span>'+btn(s.flight?'In Betrieb · '+s.flight+' s':'Flugtag starten',()=>s.flight=10,'primary',s.flight||!s.lines.some(Boolean))+'</div>'
 return dock+ '<div class="sky-badge">✈ <b>WOCHE '+s.week+'</b> · '+(s.flight?'FLUGBETRIEB':'FLUGPLANUNG')+'</div>'+list([[41,63],[29,32],[86,44],[12,44],[50,24],[87,25],[69,12]],([x,y],i)=>btn(buildings[i]+' '+(s.build[i]||'+'),()=>{tab=1;focusBuilding=i;side.scrollTop=0},'pin '+(tab===1&&focusBuilding===i?'selected':''),false,'left:'+x+'%;top:'+y+'%'))
}
function airport(){
 let r=report(s)
 if(tab===0)return (currentEvent(s)?card(currentEvent(s).title,
 '<p>'+currentEvent(s).detail+'</p>'+ (s.eventWeek===s.week?sub('✓ Entscheidung getroffen. Rufänderung nach der Woche '+(s.eventReputation>0?'+':'')+s.eventReputation):
 list(['a','b'],choice=>{const [label,cost,delay,rep]=currentEvent(s)[choice];return btn(label+' · '+euros(cost)+'<small>'+(delay?'Ein Flug fällt aus · ':'')+'Ruf '+(rep>0?'+':'')+rep+'</small>',()=>{chooseEvent(s,choice);flash('Entscheidung getroffen')},'',cost>0&&s.cash<cost||s.flight)}))):'')+card('Woche '+s.week+' · '+euros(r.net),sub(r.count+' Flüge · '+r.miss+' Ausfälle · Ruf '+s.rep+' %')+
 (!r.count?'<p>Buche unten die erste Linie nach Hamburg.</p>':'')+(currentEvent(s)&&s.eventWeek!==s.week?'<p>Triff zuerst deine Entscheidung zum Ereignis.</p>':'')+
 btn(s.flight?'In Betrieb · '+s.flight+' s':'Flugplan starten',()=>s.flight=10,'primary',s.flight||!s.lines.some(Boolean)||(currentEvent(s)&&s.eventWeek!==s.week))+
 (r.miss?'<p>Engpass! Die ersten Linien haben Vorrang. Jeder Ausfall kostet 220 €.</p>':'')+
 sub(list(['Plätze','Terminal','Fracht','Boden','Service'],(n,i)=>n+' '+r.used[i]+'/'+limit(s,i)+'  ')))+
 list(routes,(name,i)=>{
 let n=s.lines[i],open=unlocked(s,i)
 return card(name+' · '+n,sub((i%2?'Fracht':'Passagiere')+(i>=4?' · mit Service':'')+' · '+(900+120*i)+' € Basis')+
 (open||n?'<div class="row">'+btn('−',()=>s.lines[i]--,'',!n||s.flight)+buy('+ Flug',300+100*i,()=>s.lines[i]++,n>=4||!open)+'</div>':sub('Ab '+3*i+' Flügen'+(i%2?' + Frachtzentrum':'')+(i>=8?' + Fernhub':''))))
 })
 if(tab===1)return list([focusBuilding,...buildings.map((_,i)=>i).filter(i=>i!==focusBuilding)],i=>{
 let n=s.build[i],cost=[1800,1400,1300,1600,2000,1900,9500][i]*(n+1)
 return card(buildings[i]+' · '+n,sub(['+2 Plätze','+2 Passagierflüge','+2 Frachtflüge','+65 € je Flug','+95 € je Passagierflug','−25 € je Flug','+4 Plätze und Fernziele'][i]+' · 45 €/Woche')+(n===(i===6?1:5)?'Voll ausgebaut':buy('Ausbauen',cost,()=>s.build[i]++)))
 })
 if(tab===2)return list(['Bodencrew','Service'],(name,i)=>card(name+' · '+s.staff[i],sub(i?'95 € je Team · betreut 2 Fernflüge und erhöht die Nachfrage um 4 Prozentpunkte':'110 € je Team · fertigt einen Flug ab')+staff(i)))+card('Tarif',sub('Höhere Preise senken die Nachfrage.')+list(['Sparpreis','Standard','Premium'],(name,i)=>btn(name,()=>s.price=i,s.price===i?'on':'',s.flight)))
 if(tab===3)return card('Prognose · '+euros(r.net),list(['Erlöse','Flugbetrieb','Löhne','Gebäude','Ausfälle','Zinsen'],(n,i)=>'<p class="row">'+n+'<b>'+euros([r.income,-r.cost,-r.pay,-r.upkeep,-220*r.miss,-r.interest][i])+'</b></p>'))+card('Auslastung',sub('Deckungsbeitrag vor Fixkosten')+list(r.details,([i,d,v])=>'<p>'+routes[i]+' · '+d+' % · '+euros(v)+'</p>'))
 return finance()
}
function goal(){return ([2,8,20,45,100])[s.level]|| (100)*(s.level-3)}
function render(){
 actions=[]
 scene.update(s.flight,speed,modal.open||document.hidden)
 let tabs=['Flugplan','Ausbau','Personal','Bilanz','Bank']
 $('header').innerHTML=btn('☰',()=>menu())+'<h1>'+('Rheinflughafen')+'</h1><div>'+sub('Woche '+s.week)+'<b>'+euros(s.cash)+'</b></div><div>'+sub('Auftrag · '+('Flüge'))+'<b>'+s.done+' / '+goal()+'</b></div>'+btn(speed?'Ⅱ':'▶',()=>speed=speed?0:1)+btn((speed||1)+'×',()=>speed=speed===1?2:speed===2?4:1)
 map.innerHTML=extensions()+(airportMap())+(note?'<div id="note">'+note+'</div>':'')
 let scroll=side.scrollTop
 side.innerHTML=sub((['STADTFLUGHAFEN','FRACHTBOOM','SANIERUNG'])[s.mode]+'  /  STUFE '+(s.level+1))+'<h2>'+tabs[tab]+'</h2>'+(airport())
 side.scrollTop=scroll
 $('footer').innerHTML=list(tabs,(n,i)=>btn(n,()=>{tab=i;side.scrollTop=0},tab===i?'on':''))
}
setInterval(()=>{
 if(document.querySelector('button:active')||!speed||document.hidden||modal.open||!s.flight)return
 let message=''
 for(let i=0;i<speed;i++)message=tick(s)||message
 if(s.done>=goal()){let bonus=500*(++s.level);s.cash+=bonus;message='Auftrag geschafft · +'+euros(bonus)}
 if(message)flash(message)
 save();render()
},1000)
load()

function extensions(){
 const designs=[
  '<path d="M3 42L20 34H97L113 42V65H3Z" fill="#d5c7a2"/><path d="M4 51H112M18 45V62M30 45V62M42 45V62M54 45V62M66 45V62M78 45V62M90 45V62" stroke="#e9e1d1"/><path d="M8 57H105" stroke="#e9bd57" stroke-dasharray="5 5"/>',
  '<path d="M6 35L33 17L103 27V63H6Z" fill="#ebe1c4"/><path d="M4 35L32 14L106 24L103 31Z" fill="#a2b9ae"/><path d="M13 40H96V58H13Z" fill="#6c969b"/><path d="M24 39V58M38 39V58M52 39V58M66 39V58M80 39V58" stroke="#f8eaca"/>',
  '<path d="M8 34L29 18H89L108 34V64H8Z" fill="#d5c09b"/><path d="M4 34L29 15H89L112 34Z" fill="#718d8a"/><path d="M22 42H54V64H22Z M65 42H96V64H65Z" fill="#738681"/><path d="M16 66H104" stroke="#ca9d5a" stroke-width="4"/>',
  '<path d="M13 31H94V62H13Z" fill="#f2dcad"/><path d="M8 32L19 17H89L100 32Z" fill="#c6653a"/><path d="M20 39H88V47H20Z" fill="#ebbd6c"/><path d="M23 51h20v11H23zM51 51h29v11H51z" fill="#92bdb8"/>',
  '<path d="M11 33H99V62H11Z" fill="#e6dabc"/><path d="M8 33Q17 15 53 15Q89 15 102 33Z" fill="#a5c4bc"/><path d="M16 37H94V57H16Z" fill="#7ba6a2"/><path d="M26 37V57M42 37V57M58 37V57M74 37V57" stroke="#faf3dc"/>',
  '<path d="M12 32L27 17H90L105 32V64H12Z" fill="#e2d3ac"/><path d="M9 32L27 15H90L108 32Z" fill="#a77a57"/><path d="M22 39H71V64H22Z" fill="#7a9a96"/><path d="M22 45H71M22 52H71M22 59H71" stroke="#d5e0d1"/><path d="M79 45H97V59H79Z" fill="#f4c968"/>',
  '<path d="M8 40L30 20H90L110 40V63H8Z" fill="#e7ddc6"/><path d="M5 40L30 16H90L113 40Z" fill="#679395"/><path d="M19 44H96V58H19Z" fill="#89b7b2"/><path d="M32 44V58M47 44V58M62 44V58M77 44V58" stroke="#f9f0d7"/>'
 ]
 const places=[[8,77],[19,35],[74,47],[4,43],[45,22],[77,27],[63,13]]
 return list(s.build,(n,i)=>n>(i<2?1:0)?'<div class="airport-building" style="left:'+places[i][0]+'%;top:'+places[i][1]+'%"><svg viewBox="0 0 120 74" aria-hidden="true"><g stroke="#554b39" stroke-width="1.7" stroke-linejoin="round">'+designs[i]+'</g></svg><b>'+buildings[i]+' '+n+'</b></div>':'')
}
