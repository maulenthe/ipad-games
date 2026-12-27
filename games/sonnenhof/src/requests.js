import {book} from './economy.js'
import {crops} from './catalog.js'

// Orders remain available for the whole season and are independent of stored stock.
export function requestFor(s) {
  const cycle=Math.floor((s.week-1)/3)
  const crop=cycle%2
  const types=[
    {title:'Das Dorffest',person:'Bäckerin Marie',text:'Für das Dorffest fehlt mir noch frisches Getreide.',crop,goal:crop?8:6,reward:crop?1100:850},
    {title:'Futter für den Nachbarhof',person:'Bauer Jan',text:'Meine Tiere brauchen dringend eine zuverlässige Lieferung.',crop,goal:crop?8:6,reward:crop?1200:950},
    {title:'Der Wochenmarkt',person:'Händlerin Greta',text:'Auf dem Markt suchen alle nach regionaler Ernte.',crop,goal:crop?8:6,reward:crop?1300:1050},
    {title:'Neue Saat fürs Dorf',person:'Saatguthändler Paul',text:'Ich suche einen Hof, der uns beim Aufbau hilft.',crop,goal:crop?8:6,reward:crop?1400:1100}
  ]
  return {...types[cycle%types.length],id:cycle,ends:cycle*3+3}
}
export function takeRequest(s) {
  if(s.request)return false
  const offer=requestFor(s)
  if(s.requestDone===offer.id)return false
  s.request={...offer,progress:0}
  return true
}
export function recordHarvest(s,crop,amount) {
  const r=s.request
  if(!r||r.crop!==crop)return false
  r.progress=Math.min(r.goal,r.progress+amount)
  if(r.progress<r.goal)return false
  book(s,r.reward,'Dorfauftrag · '+r.title)
  s.requestDone=r.id
  s.request=null
  s.message=r.person+' bedankt sich · +'+r.reward+' € Prämie'
  return true
}
export function expireRequest(s) {
  if(!s.request||s.week<=s.request.ends)return false
  s.message='Der Dorfauftrag ist abgelaufen. Ein neuer wartet auf dich.'
  s.request=null
  return true
}
export function requestDescription(r) {
  return r.goal+' t '+crops[r.crop]+' ernten · '+r.reward.toLocaleString('de-DE')+' € Prämie'
}
