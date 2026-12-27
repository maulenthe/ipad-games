import {currentEvent,chooseEvent} from './events.js'
import { routes, buildings, start, limit, unlocked, report, tick, migrate, valid } from './sim.js'
import { storage } from './storage.js'
const $=q=>document.querySelector(q),modal=$('dialog'),map=$('#map'),side=$('aside')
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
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
 return dock+ '<div class="sky-badge">✈ <b>WOCHE '+s.week+'</b> · '+(s.flight?'FLUGBETRIEB':'FLUGPLANUNG')+'</div><div class="air-traffic" aria-hidden="true"><span>✈</span><span>✈</span><span>✈</span></div>'+list([[41,63],[29,32],[86,44],[12,44],[50,24],[87,25],[69,12]],([x,y],i)=>btn(buildings[i]+' '+(s.build[i]||'+'),()=>{tab=1;focusBuilding=i;side.scrollTop=0},'pin '+(tab===1&&focusBuilding===i?'selected':''),false,'left:'+x+'%;top:'+y+'%'))+
 (s.flight?'<svg class="jet" style="left:'+(100-s.flight*10)+'%;top:'+(s.flight<5?68+s.flight*3:77)+'%" viewBox="0 0 160 60"><path fill="ivory" stroke="#214059" stroke-width="2" d="M5 10H19L39 30H119Q147 30 153 41Q149 48 30 46Z"/><path fill="#d85331" d="M5 10H19L39 30H18Z M27 39H132V43H29Z"/><path fill="white" stroke="#204159" d="M96 40L55 58H38L69 40"/><path stroke="#204159" stroke-dasharray="3" stroke-width="4" d="M47 35H133"/></svg>':'')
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
 const hangar='<path fill="#f3ddb0" d="M5 22L38 8L90 18V50L57 62L5 52Z"/><path fill="#b3b0a1" d="M57 62V31L90 18V50Z"/><path fill="#557888" d="M10 31L51 39V56L10 48Z"/><path fill="#a2c6cd" d="M3 23L37 5L94 16L57 34Z"/><path stroke="#fef9dd" d="M20 33V50M31 35V52M42 37V54M10 39L51 47"/>'
 const silo='<path fill="#d2d3bb" d="M26 17H67V57Q47 67 26 57Z"/><path fill="#939f99" d="M52 17H67V57L52 61Z"/><path fill="#b7492c" d="M23 18L47 2L70 18Z"/><path fill="none" d="M26 24Q46 32 67 24M26 45Q46 53 67 45M33 20V58M38 20V60"/>'
 let levels=s.build.map((n,i)=>n-Number(i<2))
 return list(levels,(n,i)=>n>0?'<svg style="position:absolute;pointer-events:none;width:9%;left:'+(4+i*12)+'%;bottom:'+(1)+'%;filter:drop-shadow(3px 4px 2px #402a1455)" viewBox="0 0 100 70"><g stroke="#534737" stroke-width="1.5">'+(hangar)+'</g></svg>':'')
}
