// Wires everything together: state, loop, finger, renderer, DOM layer, save.
import { CONFIG } from './config.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { createStick } from './engine/stick.js';
import { createState, addUnit } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { recalc } from './sim/mods.js';
import { owned, boardBlock } from './sim/shop.js';
import { step, beginWave } from './sim/step.js';
import { setEmitter } from './sim/events.js';
import { finishRun, coreOpen, dangerOpen, menuOpen } from './sim/meta.js';
import { bossAhead, secondsLeft } from './sim/waves.js';
import { createRenderer } from './render.js';
import { createFx } from './fx.js';
import { createUi } from './ui.js';
import { createSound } from './sound.js';
import { createBuzz } from './haptics.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const fx = createFx();
const saver = createSaver(CONFIG.save.slug);
const store = (() => { try { return window.localStorage; } catch { return null; } })();
const sound = createSound({ storage: store, makeContext: () => {
  const C = window.AudioContext || window.webkitAudioContext;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ } // the ring switch silences it
  return C ? new C() : null;
} });
const buzz = createBuzz();
const stick = createStick(CONFIG.stick);
// Every event of the sim goes to the picture; in a real run also to the sound and the haptics (the title stays quiet).
function on(kind, x, y, a, b) {
  fx.on(kind, x, y, a, b);
  if (mode !== 'game') return;
  sound.on(kind, x, y, a, b);
  buzz(kind);
}
setEmitter(on);
const WARN_TICKS = Math.round(CONFIG.feel.warn * CONFIG.tickRate);
let warned = -1, ticked = 0; // spawn index of the boss that was announced · last second of the clock that ticked

const meta = saver.loadMeta();        // lasting progress: open cores, records
const pick = { ...meta.last };        // core and danger level of the next run
const NONE = { cores: [], danger: -1, record: false };
let state = null;
let mode = 'title';      // title | game
let paused = false, time = 0, lastFrame = performance.now(), endTimer = 0, slowFrames = 0;
let endShow = null; // the end scene is running: shows the end sheet at once
// What the shop shows (selected unit id, selected offer) and what the first run still teaches: '' = nothing.
const view = { selected: null, offer: -1, say: null, lesson: '', stick, hint: false, inShop: false };

const ui = createUi(document.getElementById('ui'), { iconUrl: renderer.iconUrl, drawMini: renderer.drawMini, act });
ui.sound(sound.muted);

/** A quiet show match behind the title: the core cannot fall, it draws slow curves, the wave repeats. */
function demoState() {
  const s = createState((Math.random() * 1e9) | 0, { demo: true });
  s.units = [];
  for (const t of CONFIG.demo.units) addUnit(s, t);
  recalc(s);
  s.wave = CONFIG.demo.wave;
  beginWave(s);
  return s;
}

function toTitle() {
  clearTimeout(endTimer); endShow = null;
  mode = 'title'; paused = false; view.selected = null; view.offer = -1; view.hint = view.inShop = false; view.lesson = '';
  stick.clear(); fx.reset();
  state = demoState();
  ui.setMode('title');
  ui.title(!!saver.load(), meta, pick);
}

function startGame(loaded) {
  clearTimeout(endTimer); endShow = null;
  mode = 'game'; paused = false;
  fx.reset();
  if (!loaded) { // the choice on the title is the start of the next run, too
    if (!menuOpen(meta)) { pick.core = 'prisma'; pick.danger = 0; }
    if (!coreOpen(meta, pick.core)) pick.core = 'prisma';
    pick.danger = Math.min(pick.danger, dangerOpen(meta, pick.core));
    meta.last = { ...pick };
    saver.saveMeta(meta);
  }
  state = loaded ?? createState((Math.random() * 1e9) | 0, { core: pick.core, danger: pick.danger });
  view.lesson = meta.runs === 0 ? (state.wave === 1 ? 'move' : 'shop') : ''; // the first run ever teaches three things
  ui.clear();
  if (state.phase === 'won') { ui.setMode('end'); ui.end(state, NONE); } // a won run waits for "Endlos" or a new run
  else if (state.wave === 1) { saver.save(state); startWave(); } // a run begins on the field, not in the shop
  else enterShop();
}

function enterShop() {
  fx.finaleOn = false;
  view.selected = null; view.offer = -1;
  if (view.lesson === 'light') view.lesson = 'shop';
  saver.save(state);
  ui.clear();
  showShop(true);
  ui.setMode('shop');
  if (view.say) ui.say(view.say, 'low');
}

function showShop(fresh) {
  view.say = view.lesson === 'shop' ? CONFIG.guide.shop : null;
  view.inShop = true;
  ui.shop(state, view, fresh);
}

function startWave() {
  if (!applyAction(state, { type: 'startWave' })) return; // not saved: a save always holds the shop before a wave
  view.selected = null; view.offer = -1; view.inShop = false; warned = -1; ticked = 0;
  stick.clear();
  ui.setMode('wave');
  ui.banner(state);
}

/** First run: the wave waits until the finger has pulled the core once; then one sentence about light. */
function lesson() {
  if (view.lesson === 'move') {
    if (!stick.vx && !stick.vy) { if (!view.hint) { view.hint = true; ui.say(CONFIG.guide.move); } return true; }
    view.hint = false; view.lesson = 'light'; ui.say(null);
  } else if (view.lesson === 'light') {
    if (state.last.collected >= 3 || state.wave > 1) { view.lesson = 'shop'; ui.say(null); }
    else if (state.rt.shardTop && !view.say) { view.say = CONFIG.guide.light; ui.say(view.say); }
  }
  return false;
}

function dispatch(action) {
  const ok = applyAction(state, action);
  if (ok) saver.save(state);
  return ok;
}

/** Buys offer `i`; the card flies to its slot (an item: to the values). */
function buyOffer(i) {
  const card = document.querySelector(`.card[data-arg="${i}"]`), from = card?.getBoundingClientRect(), html = card?.innerHTML;
  const offer = state.shop.offers[i];
  if (!offer || offer.sold) return;
  const twin = offer.kind === 'unit' && owned(state, offer.type);
  if (!dispatch({ type: 'buy', i })) { ui.deny(boardBlock(state, offer) ? '.slots' : '.purse'); return; }
  sound.play(twin ? 'star' : 'buy');
  if (twin) buzz('star');
  if (view.lesson === 'shop') view.lesson = '';
  view.offer = -1;
  showShop(false);
  if (from) ui.flyToSlot(from, html, offer.kind === 'item' ? -1 : state.units.indexOf(owned(state, offer.type)));
}

function act(name, arg) {
  switch (name) {
    case 'new': if (!coreOpen(meta, pick.core)) break; saver.clear(); startGame(null); break;
    // Title: core and danger of the next run.
    case 'core': pick.core = arg; pick.danger = Math.min(pick.danger, coreOpen(meta, arg) ? dangerOpen(meta, arg) : 0); ui.title(!!saver.load(), meta, pick); break;
    case 'danger': if (arg <= dangerOpen(meta, pick.core)) { pick.danger = arg; ui.title(!!saver.load(), meta, pick); } break;
    case 'endless': if (dispatch({ type: 'endless' })) enterShop(); break;
    case 'resume': startGame(saver.load()); break;
    case 'quit': toTitle(); break;
    case 'reload': location.reload(); break;
    // A tap on a card chooses it (its button and the values answer); the button on it buys.
    case 'offer': if (view.lesson === 'shop') view.lesson = ''; view.offer = view.offer === arg ? -1 : arg; view.selected = null; showShop(false); break;
    case 'buy': buyOffer(arg); break;
    case 'select': view.selected = view.selected === arg ? null : arg; view.offer = -1; showShop(false); break;
    case 'sell': if (dispatch({ type: 'sell', id: arg })) { view.selected = null; showShop(false); } break;
    case 'reroll': if (dispatch({ type: 'reroll' })) { view.offer = -1; showShop(true); } else ui.deny('.purse'); break;
    case 'sound': sound.unlock(); sound.setMuted(!sound.muted); ui.sound(sound.muted); break;
    case 'start': if (state.phase === 'shop') startWave(); break;
    case 'pause':
      if (mode !== 'game' || state.phase !== 'wave') break;
      paused = !paused;
      stick.clear();
      if (paused) ui.pause(state); else ui.clear();
      break;
  }
}

function phaseChanged() {
  stick.clear();
  if (mode === 'title') { beginWave(state); return; }
  view.say = null;
  if (state.phase === 'shop') { // a breath: the light flies home before the shop opens
    ui.setMode('end'); clearTimeout(endTimer);
    endTimer = setTimeout(enterShop, 420);
    return;
  }
  // The run is over (or won). A won run stays saved – it may go on.
  const result = finishRun(meta, state);
  saver.saveMeta(meta);
  if (state.phase === 'won') saver.save(state); else saver.clear();
  ui.setMode('end');
  // A short scene (CONFIG.finale) before the end sheet; a tap skips it.
  const won = state.phase === 'won';
  if (won) sound.play('won');
  fx.finale = 0; fx.finaleWon = won; fx.finaleOn = true;
  endShow = () => { clearTimeout(endTimer); endShow = null; fx.finale = Math.max(fx.finale, 1.4); ui.end(state, result); };
  endTimer = setTimeout(endShow, CONFIG.finale[won ? 'won' : 'lost'] * 1000);
}

const pull = { type: 'move', x: 0, y: 0 }; // reused: nothing is allocated per tick
function update() {
  if (state.phase !== 'wave' || fx.freeze > 0) return;
  if (mode === 'game') {
    if (lesson()) return;
    pull.x = stick.vx; pull.y = stick.vy;
  } else { pull.x = Math.cos(time * 0.9) * 0.55; pull.y = Math.sin(time * 1.35) * 0.55; }
  applyAction(state, pull);
  step(state);
  if (state.phase === 'wave') {
    const b = bossAhead(state, WARN_TICKS); // one second of warning before a boss
    if (b >= 0 && b !== warned) { warned = b; on('bossWarn', state.rt.me.x, state.rt.me.y, 0, 0); }
    const left = secondsLeft(state);
    if (left <= CONFIG.feel.tick && left > 0 && left !== ticked) { ticked = left; on('tick', state.rt.me.x, 0, 0, 0); }
    fx.tick(state);
  } else phaseChanged();
}

const loop = createLoop({
  tickRate: CONFIG.tickRate,
  getSpeed: () => (paused ? 0 : 1),
  update,
  render(alpha) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastFrame) / 1000), run = state.phase === 'wave' && !paused;
    lastFrame = now;
    // Slow frames in a running wave, many in a row: the canvas draws with fewer pixels from now on.
    if (run && dt * 1000 > CONFIG.render.slow) { if (++slowFrames >= CONFIG.render.frames) { slowFrames = 0; renderer.lower(); } } else slowFrames = 0;
    if (fx.freeze > 0) fx.freeze -= dt; // a boss falls: the picture holds its breath for 90 ms
    else if (!paused) { time += dt; fx.update(dt); }
    renderer.render(state, fx, run && !view.hint ? alpha : 1, time, view);
    if (mode === 'game') ui.frame(state, fx, time, state.phase === 'wave' && state.rt.me.y < 130);
    // The ground swells with the wave.
    const D = CONFIG.sound.drone;
    sound.frame(run && mode === 'game' ? D.base + D.swell * Math.min(1, state.rt.waveTick / Math.max(1, state.rt.endTick)) : 0);
  },
});

window.addEventListener('resize', renderer.resize);
window.addEventListener('orientationchange', renderer.resize);

// The finger: anywhere on the glass, a stick appears under it and pulls the core (engine/stick.js).
canvas.addEventListener('pointerdown', (e) => {
  if (endShow) { endShow(); return; } // a tap skips the end scene
  if (mode !== 'game' || paused || state.phase !== 'wave') return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  stick.down(e.pointerId, e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', (e) => stick.move(e.pointerId, e.clientX, e.clientY));
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (e) => stick.up(e.pointerId));
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// The app goes to the background: pause a running wave (the save already holds the shop before it).
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.suspend();
  if (document.hidden && mode === 'game' && state.phase === 'wave' && !paused) act('pause');
});
// Audio may only start inside a touch (iOS): every touch makes sure it runs.
for (const type of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(type, () => sound.unlock(), { capture: true, passive: true });

// No unhandled errors (STANDARDS §2): pause, tell the player, offer the last save.
let failed = false;
function fail(err) {
  if (failed) return;
  failed = true; paused = true;
  console.error(err);
  ui.error();
}
window.addEventListener('error', (e) => fail(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => fail(e.reason));

toTitle();
loop.start();

// Debug and smoke hook (scripts/smoke.mjs, scenes.mjs). Side-effect free for players.
window.__game = { get state() { return state; }, act, fx, ui, meta, pick, view, sound, stick, showShop, get paused() { return paused; } };
window.__smoke = () => {
  const fail = (text) => { throw new Error(text); };
  const touch = (type, x, y, id = 1) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, bubbles: true }));
  const words = (el) => el.textContent.split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
  // Layout box in the window (offsets, so an entrance animation in flight does not count).
  const inside = (el) => { let x = 0, y = 0; for (let o = el; o; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; }
    return x >= 0 && y >= 0 && x + el.offsetWidth <= innerWidth + 0.5 && y + el.offsetHeight <= innerHeight + 0.5; };
  const run = (ticks) => { for (let i = 0; i < ticks && state.phase === 'wave'; i++) update(); };
  const skip = () => { state.rt.waveTick = state.rt.endTick - 1; update(); clearTimeout(endTimer); enterShop(); };
  // The first run: the title is one button; it leads straight into wave 1, which waits for the finger.
  if (document.querySelector('.core') || !document.querySelector('[data-act="new"]')) fail('The first title must show nothing but "Spielen"');
  document.querySelector('[data-act="new"]').click();
  if (state.phase !== 'wave' || state.wave !== 1) fail('A new run must start on the field');
  run(30);
  if (state.rt.waveTick !== 0 || document.querySelector('.coach').hidden) fail('The first wave must wait for the finger and say so');
  // Pull right anywhere: the core runs at once; a second finger changes nothing; let go: it stands.
  const me = state.rt.me, x0 = me.x;
  touch('pointerdown', 200, 500); touch('pointermove', 260, 500);
  run(6);
  if (me.x - x0 < 15) fail(`The core does not follow at once (${(me.x - x0).toFixed(1)} px after 6 ticks)`);
  touch('pointerdown', 900, 300, 2); touch('pointermove', 850, 200, 2); touch('pointerup', 850, 200, 2);
  if (!(stick.vx > 0.9) || Math.abs(stick.vy) > 0.01) fail('A second finger must not change the course');
  touch('pointerup', 260, 500);
  run(8);
  if (Math.abs(me.vx) > 2) fail('The core must stand when the finger lets go');
  // The shop: four cards, six slots, six values; everything fits; at most 40 words.
  skip();
  if (state.phase !== 'shop' || document.querySelectorAll('.card').length !== 4 || document.querySelectorAll('.value').length !== 6 || document.querySelectorAll('.slot').length !== 6) fail('The shop must show four cards, six slots, six values');
  const shop = document.querySelector('.shop');
  for (const el of shop.querySelectorAll('header, footer, .card, .btn, .slot, .value')) if (!inside(el)) fail(`${el.className || el.tagName} runs out of the window (${innerWidth} × ${innerHeight})`);
  if (words(shop) > 40) fail(`The shop has ${words(shop)} words (at most 40)`);
  // One tap chooses (nothing is bought, an item moves its value), the button on the card buys.
  state.light = 99;
  const at = state.shop.offers.findIndex(o => o.kind === 'item'), uAt = state.shop.offers.findIndex(o => o.kind === 'unit');
  document.querySelector(`.card[data-arg="${at}"]`).click();
  if (state.items.length || !document.querySelector('.value.better')) fail('Choosing an item must show before → after in the values and buy nothing');
  document.querySelector('.card.sel .buy').click();
  if (state.items.length !== 1) fail('The button on the card did not buy the item');
  document.querySelector(`.card[data-arg="${uAt}"]`).click(); document.querySelector('.card.sel .buy').click();
  if (state.units.length !== 2) fail('The button on the card did not buy the unit');
  // No card cuts its content: every unit (new and ★★★★) and every item; the words of any shop stay under 40.
  const kept = state.shop.offers, squad = state.units;
  const all = [...Object.keys(CONFIG.units).map(type => ({ kind: 'unit', type })), ...Object.keys(CONFIG.items).map(type => ({ kind: 'item', type }))];
  for (const tier of [0, 3]) for (let i = 0; i < all.length; i += 4) {
    if (tier) state.units = Object.keys(CONFIG.units).slice(0, 6).map((type, k) => ({ ...squad[0], id: 900 + k, type, tier }));
    state.shop.offers = Array.from({ length: 4 }, (_, k) => ({ ...all[(i + k) % all.length], price: 188, sold: false }));
    view.offer = i % 3; showShop(false);
    for (const c of document.querySelectorAll('.card')) if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || [...c.children].some(o => o.scrollWidth > o.clientWidth + 1)) fail(`The card of ${c.querySelector('h3').textContent} cuts its content`);
    if (words(shop) > 44) fail(`The shop has ${words(shop)} words with ${state.shop.offers.map(o => o.type)}`);
  }
  // A full board: a new unit says why, a tap on its button changes nothing.
  state.shop.offers = [{ kind: 'unit', type: Object.keys(CONFIG.units)[7], price: 1, sold: false }];
  view.offer = 0; showShop(false);
  if (!document.querySelector('.card.blocked .warn')) fail('A new unit on a full board does not say why it cannot be bought');
  act('buy', 0);
  if (state.units.length !== 6 || !document.querySelector('.slots.deny')) fail('A blocked card must change nothing and let the slots answer');
  state.units = squad; state.shop.offers = kept; view.offer = -1; showShop(false);
  // After three runs the title opens: six cores, six danger levels.
  meta.runs = 3;
  act('quit');
  if (document.querySelectorAll('.core').length !== 6 || document.querySelectorAll('.lvl').length !== 6) fail('The title does not show six cores and six danger levels');
  pick.core = 'prisma'; pick.danger = 0;
  act('new');
  run(200);
  if (!state.rt.alive) fail('No enemies after three seconds');
};
