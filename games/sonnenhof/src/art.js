import {plots,crops,tasks,landPrice} from './catalog.js'
import {members,area} from './sim.js'

const paint=['#7b9640','#a4b83a','#b13d29','#338047','#58983f','#257044','#668a37']
function wheel(cx,r,rim) {
  const spokes=Array.from({length:8},(_,i)=>'<circle transform="rotate('+45*i+')" cy="-'+r*.24+'" r="1" fill="#534733"/>').join('')
  return `<g transform="translate(${cx} ${100-r})"><g class="wheel-turn">
    <circle r="${r}" fill="#242c2a" stroke="#181e1c" stroke-width="4" stroke-dasharray="4 2"/>
    <circle r="${r*.77}" stroke="#48514b" stroke-width="3" fill="none"/>
    <circle r="${r*.6}" fill="${rim}" stroke="#e6c187" stroke-width="2"/>
    <circle r="${r*.36}" fill="#aa522c"/>${spokes}<circle r="${r*.15}" fill="#ebcf94"/>
    <path d="M${-r*.75} -3 Q-12 ${-r} 5 ${-r*.72}" fill="none" stroke="#fff" opacity=".23" stroke-width="3"/>
  </g></g>`
}

const attachments=[
  'M4 75H72V80H4Z M8 80q-6 13 10 18l7-9-9-9 M32 80q-6 13 10 18l7-9-9-9',
  'M4 52H51L43 76H17Z M8 50H53V56H8Z M12 76H70V80H12Z M20 80v14h2V80 M30 80v14h2V80 M40 80v14h2V80',
  'M23 45H62L53 72H36Z M34 73H68V79H30Z M23 85L1 90M26 87L8 98',
  'M12 72V53Q12 43 23 43H48V72Z M1 76H70V79H1Z M8 80v12M19 80v12M30 80v12',
  '',
  'M5 78V46L19 32H52L59 69L72 74V78Z M12 50H46V65H12Z',
  'M3 73H72V77H3Z M9 78l6 17M21 78l6 17M33 78l6 17M45 78l6 17'
]

export function machine(id,task=-1) {
  const combine=task===4,classic=id===0,mb=id===1
  const rim=id===3||id===5?'#f2bb2e':'#d85133'
  const color=paint[id],r=classic?23:mb?21:26+id*.7
  const front=mb?21:classic?13:15+id
  const tool=task>=0&&!combine?`<path d="${attachments[task]}" fill="${task===2||task===3?'#ffc644':'#c44c27'}"/>${[1,5].includes(task)?wheel(29,12,'#ffb728'):''}`:''
  const cab=`<path fill="#8bbec6" d="M86 51L89 13H121L131 52Z"/>
    <path fill="#cfe5de" d="M92 16H115L91 35Z" stroke="none"/>
    <path d="M112 13V51M125 30L137 27V34" fill="none"/>
    <circle cx="102" cy="27" r="6" fill="#dfad72"/><path d="M95 25Q96 17 106 21L111 25Z" fill="#b73920"/>
    <path d="M95 46V36Q102 29 107 36L117 41" fill="#234457"/>
    <path fill="${mb?'#8abe45':'#fff3cf'}" d="M83 13L86 7H125L130 14Z"/>
    <path fill="#ffa72b" d="M89 7V2H96V7Z"/>`
  return `<svg class="machine" viewBox="${task<0?'58 0 147 106':'0 0 224 106'}" aria-hidden="true">
    <ellipse cx="126" cy="97" rx="72" ry="7" fill="#34220d" opacity=".25"/>
    <g stroke="#29342d" stroke-linejoin="round" stroke-width="1.8" fill="${color}">
    ${combine?`<path d="M42 20H125L144 39V76H43L24 45Z" fill="#e1ae28"/>
    <path d="M36 28H138M49 32H120M50 39H110" stroke="#f8de93" stroke-width="4"/>
    <path d="M57 44L13 14H4V23L55 52Z" fill="#b7be86"/>
    <g transform="translate(40 0)">${cab}</g>
    <path d="M151 62L195 83H218V94H182L143 80Z" fill="#b73925"/>
    <path d="M176 68H221M176 76H221M179 61V84M190 61V84M201 61V84M212 61V84" stroke="#553928" stroke-width="3"/>
    ${wheel(60,16,'#c53f22')}${wheel(136,25,'#c53f22')}`:
    `${tool}<path fill="#43483d" d="M64 65H186V83H69Z"/>
    <g transform="translate(${mb?15:0} ${classic?4:0})">${cab}</g>
    <path d="M67 43H124L136 47L${classic?174:188} 51V73H70Z"/>
    <path d="M127 51L177 55" stroke="#f0cd67" stroke-width="4"/>
    <path d="M141 42V20L146 17V47H141Z" fill="#47433d"/>
    <path d="M150 59H170M150 63H170M150 67H170M122 72V86H145V72M122 80H145"/>
    <path d="M63 56Q85 24 118 46L127 57" fill="none" stroke="${color}" stroke-width="6"/>
    <path fill="#fff3ac" d="M172 53H181V59H172Z"/>
    ${wheel(92,r,rim)}${wheel(168,front,rim)}`}
    </g></svg>`
}

const fieldColor=['#e7b036','#ffe336','#669638','#779630','#718638','#db9834']
function surface(i,stage,crop) {
  const green=stage===2,ripe=stage===3
  const tone=green?'#55802d':ripe?fieldColor[crop]:['#aa7344','#824220','','','#bb903b'][stage]
  const plants=green||ripe
  const stalk=green?'#99bf46':crop===1?'#fff269':crop===2?'#b8bd37':crop===3||crop===4?'#aace60':'#f9d56e'
  return `<svg class="earth" width="100%" height="100%"><defs>
    <pattern id="soil${i}" patternUnits="userSpaceOnUse" width="18" height="19" patternTransform="skewX(-11)">
    <rect width="18" height="19" fill="${tone}" opacity=".79"/>
    <path d="M1 0V19M10 0V19" stroke="#4b3218" opacity=".38" stroke-width="3"/>
    <path d="M4 0V19M13 0V19" stroke="#fff2b0" opacity=".36" stroke-width="1.7"/>
    ${plants?`<path d="M4 18V4M4 13L0 9M4 10L8 6M13 19V2M13 9L10 6M13 14L17 10" stroke="${stalk}" stroke-width="2"/>
    ${ripe?'<path d="M3 3l2 3M13 1l2 3" stroke="#fff2af" stroke-width="2"/>':''}`:
    '<path d="M4 7l2 3M13 14l2 2M8 16l2 1" stroke="#452912" opacity=".5"/>'}
    </pattern></defs><rect width="100%" height="100%" fill="url(#soil${i})"/></svg>`
}

export function mapView(s,selected) {
  return s.fields.map((f,i)=>{
    if(f.root!==i)return ''
    const cells=members(s,i)
    const xs=cells.map(k=>k%3),ys=cells.map(k=>Math.floor(k/3))
    const col=Math.min(...xs),row=Math.min(...ys)
    const w=Math.max(...xs)-col+1,h=Math.max(...ys)-row+1
    const position='grid-area:'+(row+1)+' / '+(col+1)+' / span '+h+' / span '+w
    const j=f.plan[0],active=j?.started
    const label=active?tasks[j.t]:['Brache','Saatbereit',crops[f.crop],'Erntereif','Stroh'][f.stage]
    const terrain=f.area?surface(i,f.stage,f.crop):''
    const tractor=j?.id===0&&j?.t===0?'<img class="painted-tractor" src="./assets/feldschlepper.png" alt="">':machine(j?.id??0,j?.t??-1)
    const unit=active?`<div class="tracks t${j.t}"></div><div class="rig"><div class="dust"><i></i><i></i><i></i></div>${tractor}</div>`:''
    return `<button class="plot ${f.area?'owned':''} ${selected===i?'selected':''}" data-plot="${i}" style="${position}">
      ${terrain}${unit}<span>${f.area?plots[i]+' · '+area(s,i)+' ha':'＋ '+plots[i]}<small>${f.area?label:landPrice[i].toLocaleString('de-DE')+' €'}</small></span></button>`
  }).join('')
}

// Farmyard miniatures share the ink and ochre palette of the village.
export function yardView(s) {
  const b=s.build
  if(!b.silo&&!b.shop&&!b.combine)return ''
  let buildings=''
  if(b.silo)for(let k=0;k<b.silo;k++)buildings+=`<g transform="translate(${12+k*9} 0)">
    <path d="M1 30V76Q17 84 32 76V30Z" fill="#b3bfc1"/>
    <path d="M6 33V75M11 33V78" stroke="#fffce8" stroke-width="3"/>
    <path d="M27 33V76" stroke="#728b8b" stroke-width="5"/>
    <path d="M0 30L15 14L34 30Q17 38 0 30Z" fill="#68736d"/>
    <path d="M1 44Q17 51 32 44M1 59Q17 65 32 59" fill="none"/></g>`
  if(b.mill)buildings+=`<g transform="translate(88 0)">
    <path fill="#f3deb1" d="M-19 76L-10 29H10L21 76Z"/>
    <path fill="#b14c2b" d="M-15 30L0 13L16 30Z"/>
    <path d="M-5 76V65Q0 57 5 65V76" fill="#705842"/>
    <g class="${s.processing[0]?'turn':''}">
    ${[20,110,200,290].map(a=>'<path transform="rotate('+a+' 0 37)" d="M0 37V2H7V28H0M0 8H7M0 16H7M0 22H7" fill="#ffefc3"/>').join('')}
    <circle cy="37" r="3" fill="#413c2c"/></g></g>`
  for(const [k,type] of ['bakery','oil','sorter','shop','combine'].entries()){
    if(!b[type])continue
    buildings+=`<g transform="translate(${125+k*28} ${k%2?7:0})">
      <path d="M21 45V20H28V41" fill="#bd7745"/><path d="M-1 48H37V73H-1Z" fill="#f0c781"/>
      <path d="M-5 49L8 30H30L40 49Z" fill="${k>2?'#627d76':'#b85026'}"/>
      <path d="M8 73V55H24V73" fill="#624533"/><path d="M27 55H34V62H27Z" fill="#bcd6d4"/>
      <path d="M-1 49L9 33H29" stroke="#ffe0a2" fill="none"/></g>`
  }
  return '<svg class="farmyard" viewBox="0 0 280 90" aria-hidden="true"><g stroke="#514331" stroke-width="1.6" stroke-linejoin="round">'+buildings+'</g></svg>'
}
