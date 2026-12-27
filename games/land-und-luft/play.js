const $=q=>document.querySelector(q),modal=$('dialog'),map=$('#map'),side=$('aside')
let air=location.hash!=='#hof',s,tab=0,field=0,speed=1,note='',timer,actions=[],storage=true
const key=()=>air?'luft-v1':'land-v1'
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
function save(){try{localStorage.setItem(key(),JSON.stringify(s))}catch{storage=false}}
function load(){
 try{s=JSON.parse(localStorage.getItem(key()))}catch{storage=false;s=null}
 let fresh=!s
 s=s||start(air,0);tab=field=0;note='';speed=1
 document.body.className=air?'air':''
 map.style.backgroundImage='url('+(air?'flug':'hof')+'.png)'
 render()
 if(fresh)menu(true)
}
function menu(first=false){
 modal.innerHTML='<h2>'+(air?'Flughafen-Tycoon':'Bauernhof-Simulator')+'</h2><p>'+(air?'Buche Hamburg, prüfe die Wochenprognose und starte den Flugplan. Jede zweite Linie transportiert Fracht. Mit mehr Teams und Gebäuden erreichst du die Fernziele.':'Tippe Feld 1 an. Pflüge, säe Weizen und ernte mit dem Mietdrescher. Wechsle später die Frucht für 2 t mehr je Hektar. Nur im offenen Spiel vergeht Zeit.')+'</p>'+sub(storage?'Beide Spiele speichern getrennt auf diesem Gerät.':'Speichern ist in diesem Browser gesperrt.')+
 btn(first?'Karriere starten':'Weiterspielen',()=>modal.close(),'primary')+
 btn(air?'Zum Bauernhof':'Zum Flughafen',()=>{save();modal.close();air=!air;history.replaceState(null,'',air?'#flug':'#hof');load()})+
 '<p>Neue Partie</p>'+list(air?['Karriere · Stadtflughafen','Frachtboom · höhere Nachfrage','Sanierung · kleines Budget']:['Karriere · feste Felder','Flurbereinigung · erweiterbar','Pachthof · kleines Budget'],(name,i)=>btn(name,()=>{
 modal.innerHTML='<h2>Spielstand ersetzen?</h2><p>'+name+'</p>'+btn('Neu beginnen',()=>{s=start(air,i);tab=field=0;speed=1;modal.close()},'primary')+btn('Zurück',()=>menu())
 }))
 modal.showModal()
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(!b||b.disabled)return
 let old=tab
 actions[b.dataset.id]()
 if(!modal.open){save();render();if(old!==tab)side.scrollTop=0}
})
function tractor(id,t){
 let color=['#698843','#a2b743','#c7472e','#348340','#689735','#247034','#517833'][id]
 let wheel=(x,r)=>'<circle cx="'+x+'" cy="'+(65-r)+'" r="'+r+'" fill="#252729" stroke="#484139" stroke-width="4" stroke-dasharray="3 2"/><circle cx="'+x+'" cy="'+(65-r)+'" r="'+r*.58+'" fill="'+([3,5].includes(id)?'#ffcd39':'#d55232')+'"/><circle cx="'+x+'" cy="'+(65-r)+'" r="4" fill="#ddd"/>'
 return '<svg viewBox="0 0 135 72" style="max-width:170px"><g stroke="#342e26" stroke-width="1.6" fill="'+color+'">'+
 (t===4?'<path fill="#edb630" d="M25 12H79V40H25Z M90 46H130V62H90Z"/><path d="M98 39H130M100 37V55M110 37V55M120 37V55"/>':'<path fill="#b14b35" d="M42 45H5L10 61H25L28 50H42Z"/>')+
 '<path d="M36 47V30H72L102 34V51H45Z"/><path fill="#a9d8db" d="M41 32L43 9H68L74 32Z"/><path d="M57 9V32M85 33V14H88V33M38 26H67V30H38Z"/><path fill="#fff3cd" d="M39 6H71V10H39Z M97 35H103V40H97Z"/><path d="M78 38H94M78 41H94M78 44H94"/>'+wheel(51,15+id*.6)+wheel(92,id===1?15:10+id*.6)+'</g></svg>'
}
function farmMap(){
 return list(s.fields,(f,i)=>{
 let m=s.machines.find(m=>m.job?.i===i),j=m?.job,p=j?1-j.left/j.total:0
 let hue=['#d29d29','#efc91a','#849432','#708133','#7a884c','#c68c39'][f.crop]
 let soil=['#985728','#69391d','#71a041',hue,'#b4843b'][f.stage]
 let size=s.mode===1&&f.area?20+3*f.area:29
 let style='top:'+(42+Math.floor(i/3)*26)+'%;left:'+(4+i%3*31)+'%;width:'+size+'%;height:24%;'
 if(f.area)style+='background:repeating-linear-gradient(105deg,transparent 0 4px,#371f1233 5px 7px,#fff2 8px 9px),'+soil+'bb'
 let icon=m?tractor(m.id,j.t).replace('max-width:170px','left:'+(31-31*Math.cos(p*4*Math.PI))+'%;bottom:'+p*43+'%'):''
 return btn('<span>'+(i+1)+' · '+(!f.area?'Kaufen':j?tasks[j.t]:['Brache','Saatbereit',crops[f.crop]+' '+f.grow+' s','Reif','Stroh'][f.stage])+'</span>'+icon,()=>{field=i;tab=0;side.scrollTop=0},'plot '+(field===i?'selected':''),false,style)
 })
}
function farm(){
 let f=s.fields[field],m=s.machines.filter(m=>!m.job&&m.wear<100).sort((a,b)=>b.id-a.id)[0],job=s.machines.find(a=>a.job?.i===field)?.job
 if(tab===0){
 if(!f.area)return card('Feld '+(field+1),'<p>1 ha Ackerland</p>'+buy('Land kaufen',1500+field*500,()=>f.area=1))
 let ui=sub(f.area+' ha · '+(f.last<0?'Erste Saison':'Zuletzt '+crops[f.last]))
 if(job)return card(tasks[job.t],ui+'<progress value="'+(job.total-job.left)+'" max="'+job.total+'"></progress>'+job.left+' s verbleiben')
 if(f.stage===1)ui+=list(crops,(name,i)=>btn(name+' · '+(s.done<i*2?'ab Ernte '+2*i:price(s,i)+' €/t'),()=>f.crop=i,f.crop===i?'on':'',s.done<i*2))
 if(f.stage===2||f.stage===3)ui+='<p>'+crops[f.crop]+' · '+yieldSize(f)+' t · '+euros(yieldSize(f)*price(s,f.crop))+'</p>'+sub(f.grow?'Reif in '+f.grow+' s':'Erntereif')
 ui+='<p>'+(m?fleet[m.id]:'Keine freie Maschine')+'</p>'
 function work(t,store=false){
 if(!m)return ''
 return btn((store?'Ins Silo ernten':tasks[t])+' · '+euros(jobCost(s,f,t,m)),()=>{if(!hire(s,field,t,store))flash('Budget reicht nicht')},'primary')
 }
 if(!f.stage)ui+=work(0)
 if(f.stage===1)ui+=work(1)
 if([2,3].includes(f.stage)){
 if(f.stage===3)ui+=work(4)+(s.silo?work(4,true):'')
 if(s.tools&&!f.fed)ui+=work(2)
 if(s.tools>=2&&!f.clean)ui+=work(3)
 ui+=sub('Dünger und Pflanzenschutz bringen je 2 t/ha. Geräte gibt es im Hofladen.')
 }
 if(f.stage===4)ui+=work(5)+btn('Stroh einarbeiten',()=>f.stage=0)
 if(!f.stage&&s.mode===1&&f.area<3)ui+=buy('Um 1 ha vergrößern',2100,()=>f.area++)
 return card('Feld '+(field+1),ui)+sub('Aufträge enthalten Diesel, Material und ggf. Dreschermiete. Die stärkste freie Maschine fährt zuerst.')
 }
 if(tab===1)return list(s.machines,m=>card(fleet[m.id],tractor(m.id)+sub('Verschleiß '+m.wear+' % · '+(m.job?'Feld '+(m.job.i+1):'Standplatz'))+buy('Warten',m.wear*3,()=>m.wear=0,m.job||!m.wear)))+
 list(fleet,(name,i)=>s.machines.some(m=>m.id===i)?'':card(name,tractor(i)+sub([48,75,125,155,240,340,517][i]+' PS · Tempo ×'+(1+.38*i).toFixed(1))+buy('Kaufen',2000+i*i*650,()=>s.machines.push({id:i,wear:0}))))
 if(tab===2)return (s.tools<3?card('Anbaugeräte',buy(['Düngerstreuer','Feldspritze','Ballenpresse'][s.tools],1200+s.tools*900,()=>s.tools++)):'')+
 card('Speicher · '+s.silo*25+' t',buy('Silo +25 t',2600,()=>s.silo++))+
 card('Verarbeitung',sub('Verkauf mit 35 % Aufschlag ab Silo')+(s.mill?'In Betrieb':buy('Verarbeitung bauen',5800,()=>s.mill++,!s.silo)))+
 card('Hofteam · '+s.workers,sub('Je Kraft +20 % Tempo · 45 €/Woche und 18 €/ha pro Einsatz')+staff(0,true))
 if(tab===3)return sub('Neue Preise jede Minute. Überschuss im Silo wird direkt verkauft.')+list(crops,(name,i)=>card(name,sub(price(s,i)+' €/t · '+s.stock[i]+' t im Silo')+btn('Verkaufen · '+euros(Math.round(s.stock[i]*price(s,i)*(s.mill?1.35:1))),()=>{let v=Math.round(s.stock[i]*price(s,i)*(s.mill?1.35:1));s.cash+=v;s.sold+=v;s.stock[i]=0},'',!s.stock[i])))
 return finance()
}
let focusBuilding=0
function staff(i,farm=false){
 let n=farm?s.workers:s.staff[i]
 function change(v){if(farm)s.workers+=v;else s.staff[i]+=v}
 return '<div class="row">'+btn('−',()=>change(-1),'',!n||s.flight)+btn('+',()=>change(1),'primary',n>=12||s.flight)+'</div>'
}
function finance(){
 return card('Kredit · '+euros(s.debt),sub((air?3:2)+' % Zinsen pro Woche · Limit 15.000 €')+btn('3.000 € aufnehmen',()=>{s.cash+=3000;s.debt+=3000},'primary',s.flight||s.debt>=15000)+buy('Tilgen',1000,()=>s.debt-=1000,!s.debt))+
 (air?card('Wochengewinne',list(s.log,(r,i)=>'<p>Woche '+(s.week-i-1)+' · '+euros(r.net)+'</p>')||'Noch keine Abrechnung'):card('Ernteumsatz',euros(s.sold)+sub('Ohne Stroh · '+s.done+' Ernten')))+
 card('Sanierung',sub('Bei Zahlungsnot kannst du für 1.000 € aushelfen. Das kostet einen Fortschrittspunkt.')+btn('Aushilfsauftrag',()=>{s.cash+=1000;s.done=Math.max(0,s.done-1)},'',s.flight||s.cash>=500))
}
function airportMap(){
 return list([[41,63],[29,32],[86,44],[12,44],[50,24],[87,25],[69,12]],([x,y],i)=>btn(buildings[i]+' '+(s.build[i]||'+'),()=>{tab=1;focusBuilding=i;side.scrollTop=0},'pin '+(tab===1&&focusBuilding===i?'selected':''),false,'left:'+x+'%;top:'+y+'%'))+
 (s.flight?'<svg class="jet" style="left:'+(100-s.flight*10)+'%;top:'+(s.flight<5?68+s.flight*3:77)+'%" viewBox="0 0 160 60"><path fill="ivory" stroke="#214059" stroke-width="2" d="M5 10H19L39 30H119Q147 30 153 41Q149 48 30 46Z"/><path fill="#d85331" d="M5 10H19L39 30H18Z M27 39H132V43H29Z"/><path fill="white" stroke="#204159" d="M96 40L55 58H38L69 40"/><path stroke="#204159" stroke-dasharray="3" stroke-width="4" d="M47 35H133"/></svg>':'')
}
function airport(){
 let r=report(s)
 if(tab===0)return card('Woche '+s.week+' · '+euros(r.net),sub(r.count+' Flüge · '+r.miss+' Ausfälle · Ruf '+s.rep+' %')+
 (!r.count?'<p>Buche unten die erste Linie nach Hamburg.</p>':'')+
 btn(s.flight?'In Betrieb · '+s.flight+' s':'Flugplan starten',()=>s.flight=10,'primary',s.flight||!r.count)+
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
function goal(){return (air?[2,8,20,45,100]:[1,3,7,15,30])[s.level]|| (air?100:30)*(s.level-3)}
function render(){
 actions=[]
 let tabs=air?['Flugplan','Ausbau','Personal','Bilanz','Bank']:['Felder','Fuhrpark','Hofladen','Markt','Bank']
 $('header').innerHTML=btn('☰',()=>menu())+'<h1>'+(air?'Rheinflughafen':'Sonnenhof')+'</h1><div>'+sub('Woche '+s.week)+'<b>'+euros(s.cash)+'</b></div><div>'+sub('Auftrag · '+(air?'Flüge':'Ernten'))+'<b>'+s.done+' / '+goal()+'</b></div>'+btn(speed?'Ⅱ':'▶',()=>speed=speed?0:1)+btn((speed||1)+'×',()=>speed=speed===1?2:speed===2?4:1)
 map.innerHTML=extensions()+(air?airportMap():farmMap())+(note?'<div id="note">'+note+'</div>':'')
 let scroll=side.scrollTop
 side.innerHTML=sub((air?['STADTFLUGHAFEN','FRACHTBOOM','SANIERUNG']:['FESTE FELDER','FLURBEREINIGUNG','PACHTHOF'])[s.mode]+'  /  STUFE '+(s.level+1))+'<h2>'+tabs[tab]+'</h2>'+(air?airport():farm())
 side.scrollTop=scroll
 $('footer').innerHTML=list(tabs,(n,i)=>btn(n,()=>{tab=i;side.scrollTop=0},tab===i?'on':''))
}
setInterval(()=>{
 if(document.querySelector('button:active')||!speed||document.hidden||modal.open||air&&!s.flight)return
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
 let levels=air?s.build.map((n,i)=>n-Number(i<2)):[s.silo,s.mill,s.tools]
 return list(levels,(n,i)=>n>0?'<svg style="position:absolute;pointer-events:none;width:9%;left:'+(air?4+i*12:69+i*9)+'%;bottom:'+(air?1:60)+'%;filter:drop-shadow(3px 4px 2px #402a1455)" viewBox="0 0 100 70"><g stroke="#534737" stroke-width="1.5">'+(!air&&!i?silo:hangar)+'</g></svg>':'')
}
