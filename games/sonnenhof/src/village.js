// A small cast moves over the village while the actual field simulation runs separately.
const walker=(coat,hat)=>`<svg viewBox="0 0 24 48" aria-hidden="true"><g stroke="#574331" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5" fill="#edc497"/><path d="M6 6Q7 0 13 1Q18 1 19 6Z" fill="${hat}"/><path d="M8 16Q12 13 16 16L19 30H5Z" fill="${coat}"/><path d="M7 17L3 28M17 17L21 26" fill="none" stroke-width="3"/><path class="step-a" d="M9 29L6 43" fill="none" stroke-width="3"/><path class="step-b" d="M15 29L18 43" fill="none" stroke-width="3"/></g></svg>`
const dog=`<svg viewBox="0 0 44 24" aria-hidden="true"><g fill="#a96e3f" stroke="#574331" stroke-width="1.5" stroke-linejoin="round"><path d="M8 9Q16 3 28 9L34 7L38 13L33 17H27L26 22H22L21 17H14L12 22H8L9 16L5 12L2 8"/><path d="M30 8l2-4 4 5" fill="#704f39"/><circle cx="35" cy="11" r="1" fill="#222"/></g></svg>`
const bird=`<svg viewBox="0 0 28 14" aria-hidden="true"><path d="M1 7Q7 0 14 7Q21 0 27 7" fill="none" stroke="#5d5547" stroke-width="2" stroke-linecap="round"/></svg>`
export function villageLife(root) {
 root.innerHTML=`<div class="villager village-one">${walker('#bc613f','#bca25c')}</div><div class="villager village-two">${walker('#4d7980','#f0ddaa')}</div><div class="village-dog">${dog}</div><div class="village-bird">${bird}</div><div class="village-smoke"><i></i><i></i><i></i></div>`
 return paused=>root.classList.toggle('is-paused',paused)
}
