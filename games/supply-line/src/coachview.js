// Tutorial spotlight, gate frame and coach card (moved from ui.js, Code-Umbau Scheibe 12).
import { CONFIG } from './config.js';
import { keyParts } from './tutorial.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { iconCanvas, enemyIcon, rectsMeet } from './uiparts.js';

/** Builds the coach elements into root. handlers: onCoachNext, onCoachSkip. */
export function createCoach(root, handlers) {
  // --- Tutorial: spotlight + coach card (STANDARDS §7, ART.md) ---------------------------
  // The spotlight dims everything but one rectangle; it never takes taps (pointer-events: none).
  // ART H4.1: the finder – 4 brass corners that breathe, glides to the next target (CONFIG.anim.tutorial).
  const corners = () => ['tl', 'tr', 'bl', 'br'].map((c) => el('i', { class: c }));
  const AT = CONFIG.anim.tutorial;
  const spot = el('div', { class: 'spot hidden' }, el('div', { class: 'spot-in' }, ...corners()));
  spot.style.setProperty('--spot-glide', `${AT.glide}s`);
  spot.style.setProperty('--spot-breathe', String(AT.breathe));
  spot.style.setProperty('--spot-breathe-s', `${AT.breatheS}s`);
  const coachLamps = el('div', { class: 'coach-lamps' }); // ART H4.2: one signal lamp per step
  coachLamps.style.setProperty('--lamp-snap', `${AT.snap}s`);
  const coachStep = el('span', { class: 'coach-step' });
  const coachSign = el('div', { class: 'coach-sign hidden' });
  const coachTitle = el('b', { class: 'coach-title hidden' }); // Erstspieler-Pass: praise („Welle 1 geschafft!“)
  const coachText = el('p', {});
  const coachNext = el('button', { class: 'btn coach-next', onclick: () => handlers.onCoachNext?.() });
  // Erstspieler-Pass (CEO 03.12., POLISH 1): one stray tap left a newcomer without a task. Two taps (like „Abriss“):
  // the first asks „Wirklich? Nochmal tippen“, the second skips; after CONFIG.panel.demolishArmSeconds it disarms.
  let skipArmed = 0;
  const skipLabel = t('Überspringen');
  const coachSkip = el('button', { class: 'btn coach-skip', onclick: () => {
    if (skipArmed) { clearTimeout(skipArmed); skipArmed = 0; coachSkip.textContent = skipLabel; coachSkip.classList.remove('armed'); handlers.onCoachSkip?.(); return; }
    coachSkip.textContent = t('Wirklich? Nochmal tippen');
    coachSkip.classList.add('armed');
    skipArmed = setTimeout(() => { skipArmed = 0; coachSkip.textContent = skipLabel; coachSkip.classList.remove('armed'); }, CONFIG.panel.demolishArmSeconds * 1000);
  } }, skipLabel);
  const coachRow = el('div', { class: 'coach-row' }, coachSkip, coachNext);
  const coach = el('div', { class: 'coach hidden' },
    el('div', { class: 'coach-head' }, coachLamps, coachStep),
    el('div', { class: 'coach-body' }, coachSign, el('div', { class: 'coach-main' }, coachTitle, coachText)),
    coachRow);
  // Art 2026-12-01: a second frame marks the exit gate (tutorial step 1), so the player sees where the path ends.
  const gateSpotEl = el('div', { class: 'spot-gate hidden' }, ...corners(), el('span', {}, `♥ ${CONFIG.gateSign.name}`));
  root.append(spot, gateSpotEl, coach);
  let lastGate = '';
  /** Places the gate frame at rect (screen px) or hides it (null). */
  function placeGate(r) {
    const key = r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)}` : '';
    if (key === lastGate) return;
    lastGate = key;
    gateSpotEl.classList.toggle('hidden', !r);
    if (!r) return;
    const s = Math.max(r.w, CONFIG.tutorial.gateMinPx);
    gateSpotEl.style.transform = `translate(${r.x + r.w / 2 - s / 2}px, ${r.y + r.h / 2 - s / 2}px)`;
    gateSpotEl.style.width = gateSpotEl.style.height = `${s}px`;
    gateSpotEl.style.setProperty('--arm', `${armPx(s, s)}px`);
  }
  let lastCoach = '';
  let lastSpot = '';
  // QA 2026-11-30: the target of a step is never hidden by the card. The card sits bottom left;
  // when the spotlight would fall under it, the card moves to the top left (class `up`).
  let lastDodge = '';
  let downRect = null;
  function dodgeCoach(r) {
    if (coach.classList.contains('hidden')) return;
    if (!coach.classList.contains('up')) {
      const b = coach.getBoundingClientRect();
      downRect = { x: b.left, y: b.top, w: b.width, h: b.height };
    }
    coach.classList.toggle('up', !!(r && downRect && rectsMeet(r, downRect, 12)));
  }
  /** model: { step, text, next, rect } or null. rect in screen px (null = no spotlight). */
  function setCoach(model) {
    const key = model ? `${model.step}|${model.title}|${model.text}|${model.next}` : '';
    if (key !== lastCoach) {
      lastCoach = key;
      clearTimeout(finaleTimer);
      coachLamps.classList.remove('blink');
      if (!model && lampCount && lampIndex === lampCount - 1 && !coach.classList.contains('hidden')) finale();
      else {
        coach.classList.toggle('hidden', !model);
        root.classList.toggle('coaching', !!model); // the coach card replaces the tool info line
      }
      if (model) {
        coachStep.textContent = model.count ? `${model.index + 1} / ${model.count}` : model.step;
        drawLamps(model);
        drawSign(model.sign);
        coachTitle.textContent = model.title ?? '';
        coachTitle.classList.toggle('hidden', !model.title);
        coachText.replaceChildren(...keyParts(model.text).map((x) => (x.key ? el('b', {}, x.text) : x.text)));
        coachNext.textContent = model.next ?? '';
        coachNext.classList.toggle('hidden', !model.next);
        coachSkip.classList.toggle('hidden', !!model.last);
      }
    }
    placeGate(model?.gate ?? null);
    spot.classList.toggle('tap', !!model?.tap); // a pulsing ring: „tap here“
    const r = model?.rect;
    const pad = 6;
    const skey = r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}` : '';
    if (skey === lastSpot && key === lastDodge) return;
    lastDodge = key;
    dodgeCoach(r);
    if (skey === lastSpot) return;
    lastSpot = skey;
    const shown = !spot.classList.contains('hidden');
    spot.classList.toggle('hidden', !r);
    if (!r) return;
    if (!shown) spot.style.transition = 'none'; // a new finder appears in place, a shown one glides (ART H4.1)
    spot.style.transform = `translate(${r.x - pad}px, ${r.y - pad}px)`;
    spot.style.width = `${r.w + pad * 2}px`;
    spot.style.height = `${r.h + pad * 2}px`;
    spot.style.setProperty('--arm', `${armPx(r.w + pad * 2, r.h + pad * 2)}px`);
    if (!shown) { void spot.offsetWidth; spot.style.transition = ''; }
    spotCentre = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  /** ART H4.1: corner legs 30 % of the short side, 16–28 px. */
  function armPx(w, h) {
    return Math.round(Math.max(AT.armMin, Math.min(AT.armMax, Math.min(w, h) * AT.armShare)));
  }
  // ART H4.2/H4.3: lamps (done = lit, current = ring); a step just done snaps its lamp and throws sparks at its target.
  let lampIndex = -1;
  let lampCount = 0;
  let spotCentre = null;
  let finaleTimer = 0;
  /** ART H4.3: after the last step all lamps blink once together (on, off, on), then the card closes. */
  function finale() {
    for (const i of coachLamps.children) i.className = 'on';
    coachLamps.style.setProperty('--lamp-blink', `${AT.blink * 3}s`);
    void coachLamps.offsetWidth;
    coachLamps.classList.add('blink');
    coachRow.classList.add('hidden');
    lampIndex = -1;
    finaleTimer = setTimeout(() => {
      coach.classList.add('hidden');
      coachRow.classList.remove('hidden');
      coachLamps.classList.remove('blink');
      root.classList.remove('coaching');
    }, AT.blink * 3 * 1000 + AT.blinkHold * 1000);
  }
  function drawLamps(model) {
    coachLamps.classList.toggle('hidden', !model.count);
    lampCount = model.count ?? 0;
    if (!model.count) { lampIndex = -1; return; }
    const done = lampIndex >= 0 && model.index > lampIndex;
    coachLamps.replaceChildren(...Array.from({ length: model.count }, (_, i) => el('i', {
      class: i < model.index ? (done && i === model.index - 1 ? 'on snap' : 'on') : i === model.index ? 'now' : '',
    })));
    if (done && spotCentre) sparks(spotCentre);
    lampIndex = model.index;
  }
  function sparks(at) {
    const box = el('div', { class: 'spot-sparks' });
    box.style.transform = `translate(${at.x}px, ${at.y}px)`;
    box.style.setProperty('--spark-life', `${AT.sparkLife}s`);
    for (let i = 0; i < AT.sparks; i++) {
      const a = (i / AT.sparks) * Math.PI * 2 - Math.PI / 2;
      const dot = el('i', {});
      dot.style.setProperty('--dx', `${Math.round(Math.cos(a) * AT.sparkPx)}px`);
      dot.style.setProperty('--dy', `${Math.round(Math.sin(a) * AT.sparkPx)}px`);
      box.append(dot);
    }
    root.append(box);
    setTimeout(() => box.remove(), AT.sparkLife * 1000 + 50);
  }
  function drawSign(sign) {
    const pic = sign?.kind === 'building' || sign?.kind === 'enemy'; // a drawn picture; other kinds are CSS signs
    coachSign.className = `coach-sign${sign ? (pic ? '' : ` ${sign.kind}`) : ' hidden'}`;
    coachSign.replaceChildren(...(sign?.kind === 'building' ? [iconCanvas(sign.type, 22)] : sign?.kind === 'enemy' ? [enemyIcon(sign.type, 22)] : []));
  }
  return { coach, setCoach, corners, armPx, AT };
}
