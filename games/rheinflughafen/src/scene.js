// Decorative actors use their own layer so interface updates never restart their motion.
const planePath = './assets/regionalflugzeug.png'
const car = `<svg viewBox="0 0 100 48" aria-hidden="true"><g stroke="#493e33" stroke-width="2" stroke-linejoin="round"><path d="M5 22h52v15H5z" fill="#ebbd51"/><path d="M49 13h20l13 9h10v15H49z" fill="#e2ad36"/><path d="M55 16h12l9 8H55z" fill="#b9dad5"/><path d="M9 18h29v5H9z" fill="#fff2bd"/><circle cx="21" cy="37" r="7" fill="#2e3430"/><circle cx="75" cy="37" r="7" fill="#2e3430"/><circle cx="21" cy="37" r="3" fill="#d5c9a5"/><circle cx="75" cy="37" r="3" fill="#d5c9a5"/></g></svg>`
const passenger = `<svg viewBox="0 0 24 48" aria-hidden="true"><g stroke="#4b3b2c" stroke-width="1.3" stroke-linecap="round"><circle cx="12" cy="8" r="5" fill="#e9bb86"/><path d="M8 5q2-7 8-2l1 3" fill="#75523a"/><path d="M7 16q5-4 10 0l2 13H5z" fill="#d5844f"/><path d="M8 29l-2 14M15 29l3 14M7 17L3 27M17 17l4 9" fill="none" stroke-width="3"/></g></svg>`
export function createAirportScene(root) {
  root.innerHTML=`<div class="apron-cart">${car}</div><div class="terminal-passenger person-one">${passenger}</div><div class="terminal-passenger person-two">${passenger}</div><div class="runway-flight"><img src="${planePath}" alt=""></div>`
  const aircraft=root.querySelector('.runway-flight')
  let animation=null,lastKey=''
  return {update(flight,speed,paused){
    const running=flight>0
    root.classList.toggle('is-paused',paused||!speed)
    root.classList.toggle('is-operating',running)
    const key=[running,speed,paused].join(':')
    if(key===lastKey)return
    lastKey=key
    if(animation){animation.cancel();animation=null}
    if(!running)return
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration=10000/(speed||1)
    animation=aircraft.animate([
      {transform:'translate(-28%, 0) rotate(0deg)',offset:0},
      {transform:'translate(205%, 0) rotate(0deg)',offset:.65},
      {transform:'translate(365%, -105%) rotate(-7deg)',offset:1}
    ],{duration,fill:'both',easing:'linear'})
    animation.currentTime=(10-flight)*duration/10
    if(paused||!speed||reduced)animation.pause()
  }}
}
