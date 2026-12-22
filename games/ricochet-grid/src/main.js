// Wires everything together: state, loop, renderer, DOM layer, save.
import { CONFIG } from './config.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { createState, makeUnit } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { recalc } from './sim/mods.js';
import { respaceOrbit, starTarget, boardBlock } from './sim/shop.js';
import { step, beginWave } from './sim/step.js';
import { setEmitter } from './sim/events.js';
import { finishRun, coreOpen, dangerOpen, menuOpen } from './sim/meta.js';
import { createRenderer } from './render.js';
import { createFx } from './fx.js';
import { createUi } from './ui.js';
import { createSound } from './sound.js';
import { createBuzz } from './haptics.js';
import { bossAhead, edgePoint } from './sim/waves.js';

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
// Every event of the sim goes to the picture; in a real run also to the sound and the haptics (the title stays quiet).
function on(kind, x, y, a, b) {
  fx.on(kind, x, y, a, b);
  if (mode !== 'game') return;
  sound.on(kind, x, y, a, b);
  buzz(kind);
}
setEmitter(on);
const WARN_TICKS = Math.round(CONFIG.feel.warn * CONFIG.tickRate), gate = { x: 0, y: 0 };
let warned = -1; // spawn index of the boss that was announced

const meta = saver.loadMeta();        // lasting progress: open cores, records
const pick = { ...meta.last };        // core and danger level of the next run
const NONE = { cores: [], danger: -1, record: false };
let state = null;
let mode = 'title';      // title | game
let speed = 1, paused = false, time = 0, lastFrame = performance.now(), endTimer = 0, slowFrames = 0;
let endShow = null; // the end scene is running: shows the end sheet at once
// What the workshop shows: the selected unit (id) or the selected offer (index), the tree.
const view = { shop: false, selected: null, offer: -1, tree: false, guide: false,
  say: null,     // guided first run, workshop: { text, to: 'unit' | 'start' | 'card' | 'tree' }
  step: '',      // guided first run, wave: the gesture the wave waits for ('flick' | 'pulse' | '')
  flick: null,   // a steer in the making: { id, x, y (target, field px), ok }
  aim: null,     // workshop: where the target is while the finger aims a unit
  hint: null };  // a ring that shows a gesture: { x0, y0, x1, y1 }
const teach = { aim: true, flick: true, pulse: true }; // gestures the player has made once (the first run waits for each)
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2, HINT = { x0: 0, y0: 0, x1: 0, y1: 0 };

const ui = createUi(document.getElementById('ui'), { iconUrl: renderer.iconUrl, drawMini: renderer.drawMini, act });
ui.sound(sound.muted);

/** A quiet show match behind the title: the core cannot fall, the wave repeats. */
function demoState() {
  const s = createState((Math.random() * 1e9) | 0, { demo: true });
  s.units = [];
  for (const t of CONFIG.demo.units) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  recalc(s);
  s.wave = CONFIG.demo.wave;
  beginWave(s);
  return s;
}

function toTitle() {
  clearTimeout(endTimer); endShow = null;
  mode = 'title'; paused = false; speed = 1; fx.thin = false; view.selected = null; view.offer = -1; view.tree = false;
  fx.reset();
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
  state = loaded ?? createState((Math.random() * 1e9) | 0, { core: pick.core, danger: pick.danger, intro: meta.runs === 0 });
  view.guide = state.intro; // the first run opens the game step by step: the player makes every gesture once
  teach.aim = teach.flick = teach.pulse = !state.intro || state.wave > 1;
  view.step = ''; view.flick = null; view.hint = null;
  ui.clear();
  if (state.phase === 'won') { ui.setMode('end'); ui.end(state, NONE); } // a won run waits for "Endlos" or a new run
  else enterShop();
}

function enterShop() {
  fx.finaleOn = false;
  view.selected = null; view.offer = -1; view.tree = false;
  saver.save(state);
  ui.clear();
  showShop(true);
  ui.setMode('shop', speed);
}

/** Draws the workshop. First run: one sentence at the one thing that is new in this workshop. */
function showShop(fresh) {
  const G = CONFIG.guide, I = CONFIG.intro, w = state.wave;
  view.say = !view.guide ? null
    : w < I.shop ? (teach.aim ? { text: G.go, to: 'start' } : { text: G.aim, to: 'unit' })
      : w === I.shop && state.units.length < 2 && view.offer < 0 ? { text: G.shop, to: 'card' }
        : w >= I.tree && state.points > 0 && !Object.keys(state.tree).length ? { text: G.tree, to: 'tree' } : null;
  ui.shop(state, view, fresh);
}

/**
 * Guided first run: the wave stands still until the player has made the gesture it is about – one steer, one core pulse.
 * Returns the gesture it waits for, or ''.
 */
function lesson() {
  const rt = state.rt;
  let want = '';
  if (view.guide && rt.held < 0 && rt.alive > 0) {
    if (!teach.flick) { if (rt.waveTick >= 110) want = 'flick'; }
    else if (!teach.pulse && rt.pulseCd <= 0) {
      const reach = CONFIG.pulse.radius * 0.55;
      for (let i = 0; i < rt.top && !want; i++) { const e = rt.enemies[i]; if (e.alive && Math.hypot(e.x - CX, e.y - CY) < reach) want = 'pulse'; }
    }
  }
  if (want === view.step) return want;
  view.step = want;
  const u = state.units[0];
  if (want === 'flick') { // the ring drags from the unit towards the enemy nearest to the core
    let near = null, nd = Infinity;
    for (let i = 0; i < rt.top; i++) { const e = rt.enemies[i], d = e.alive ? Math.hypot(e.x - CX, e.y - CY) : Infinity; if (d < nd) { nd = d; near = e; } }
    const a = Math.atan2(near.y - u.y, near.x - u.x);
    view.hint = Object.assign(HINT, { x0: u.x, y0: u.y, x1: u.x + Math.cos(a) * 170, y1: u.y + Math.sin(a) * 170 });
    ui.say(CONFIG.guide.flick, u.x, u.y);
  } else if (want === 'pulse') {
    view.hint = Object.assign(HINT, { x0: CX, y0: CY, x1: CX, y1: CY });
    ui.say(CONFIG.guide.pulse, CX, CY);
  } else { view.hint = null; ui.say(null); }
  return want;
}

function dispatch(action) {
  const ok = applyAction(state, action);
  if (ok && action.type !== 'startWave') saver.save(state); // a save always holds the workshop before a wave
  return ok;
}

/** Buys offer `i`; the card flies to its slot. */
function buyOffer(i) {
  const card = document.querySelector(`.card[data-arg="${i}"]`), from = card?.getBoundingClientRect(), html = card?.innerHTML;
  const offer = state.shop.offers[i], twin = offer?.kind === 'unit' ? starTarget(state, offer.type) : null;
  if (!dispatch({ type: 'buy', i })) { if (offer && !offer.sold && boardBlock(state, offer) === 'slots') ui.deny(); return; }
  sound.play(twin ? 'star' : 'buy');
  if (twin) buzz('star');
  const slot = offer.kind === 'mod' ? -1 : twin ? state.units.indexOf(twin) : state.units.length - 1;
  if (twin) fx.merge(slot, true);
  view.offer = -1;
  showShop(false);
  if (from) ui.flyToSlot(from, html, slot);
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
    // A tap on a card shows what it brings; a second tap (or "Kaufen") buys it.
    case 'offer':
      if (view.offer === arg) { buyOffer(arg); break; }
      view.offer = arg; view.selected = null; showShop(false);
      break;
    case 'buy': buyOffer(arg); break;
    case 'sell': if (dispatch({ type: 'sell', id: arg })) { view.selected = null; showShop(false); } break;
    case 'reroll': if (dispatch({ type: 'reroll' })) { view.offer = -1; showShop(true); } break;
    case 'select': view.selected = view.selected === arg ? null : arg; view.offer = -1; showShop(false); break;
    case 'tree': view.tree = true; ui.tree(state); break;
    case 'node': if (dispatch({ type: 'tree', id: arg })) { sound.play('buy'); ui.tree(state); } break;
    case 'sound': sound.unlock(); sound.setMuted(!sound.muted); ui.sound(sound.muted); break;
    case 'closeTree': view.tree = false; ui.clear(); showShop(false); break;
    case 'start':
      if (view.guide && !teach.aim) break; // first run: aim once before the first wave
      if (!dispatch({ type: 'startWave' })) break;
      view.selected = null; view.offer = -1; view.hint = null;
      ui.say(null);
      ui.setMode('wave', speed);
      ui.banner(state);
      break;
    case 'speed': speed = speed === 1 ? 2 : 1; fx.thin = speed === 2; ui.setMode('wave', speed); break;
    case 'pause':
      if (mode !== 'game' || state.phase !== 'wave') break;
      paused = !paused;
      if (paused) ui.pause(state); else ui.clear();
      break;
  }
}

function phaseChanged() {
  view.flick = null; view.hint = null; view.step = '';
  if (mode === 'title') { beginWave(state); return; }
  if (state.phase === 'shop') { enterShop(); return; }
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

const loop = createLoop({
  tickRate: CONFIG.tickRate,
  getSpeed: () => (paused ? 0 : state.rt.held >= 0 ? 1 : speed), // a steer is aimed at normal speed
  update() {
    if (state.phase !== 'wave' || fx.freeze > 0) return;
    if (mode === 'game' && lesson()) return;
    const tick = state.rt.waveTick;
    if (tick === 0) warned = -1;
    step(state);
    // A boss is about to arrive: one second of warning at its gate.
    const b = state.phase === 'wave' ? bossAhead(state, WARN_TICKS) : -1;
    if (b >= 0 && b !== warned) { warned = b; const p = state.rt.spawns[b]; edgePoint(p.edge, p.t, gate); on('bossWarn', gate.x, gate.y, p.edge, 0); }
    if (state.rt.waveTick !== tick) fx.tick(state); // slow motion skips sim ticks: the trails keep their length
    if (state.phase !== 'wave') phaseChanged();
  },
  render(alpha) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    // Slow frames in a running wave, many in a row: the canvas draws with fewer pixels from now on.
    if (state.phase === 'wave' && !paused && dt * 1000 > CONFIG.render.slow) { if (++slowFrames >= CONFIG.render.frames) { slowFrames = 0; if (renderer.lower()) ui.layout(renderer.view); } }
    else slowFrames = 0;
    if (fx.freeze > 0) fx.freeze -= dt; // a boss falls: the picture holds its breath for 90 ms
    else if (!paused) { time += dt; fx.update(dt * (state.phase === 'wave' ? (state.rt.held >= 0 ? state.rt.pace : speed) : 1)); }
    view.shop = mode === 'game' && state.phase === 'shop';
    // First workshop of the first run: a ring shows the drag that aims the unit.
    if (view.shop && view.say && view.say.to === 'unit' && !view.aim) {
      const u = state.units[0], a = u.ha + 0.9;
      view.hint = Object.assign(HINT, { x0: u.x, y0: u.y, x1: u.x + Math.cos(a) * 170, y1: u.y + Math.sin(a) * 170 });
    } else if (view.shop) view.hint = null;
    // Slow motion runs fractions of a sim tick: the picture blends with the clock of the sim.
    const rt = state.rt, run = state.phase === 'wave' && !paused && !view.step;
    renderer.render(state, fx, !run ? 1 : rt.pace < 1 ? Math.min(1, rt.clock + alpha * rt.pace) : alpha, time, view);
    if (mode === 'game') ui.frame(state, fx, time);
    // The ground swells with the wave (how much of it has arrived); a held unit muffles every tone.
    const loud = mode === 'game' && state.phase === 'wave' && !paused, D = CONFIG.sound.drone;
    sound.frame(loud ? D.base + D.swell * Math.min(1, rt.spawnAt / Math.max(1, rt.spawns.length)) : 0, loud && rt.held >= 0);
  },
});

function resize() { renderer.resize(); ui.layout(renderer.view); }
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// The field under the finger. A finger takes the nearest unit within reach (CONFIG.flick.catch, screen px) – it does
// not have to hit the sign. Dragging moves a target point with the finger, starting at the unit: the unit is steered
// towards that point (sim/place.js). Workshop: that is its start; a tap selects it. Wave: time slows while the finger
// holds, letting go steers the unit and gives it a push; a tap on the core fires the core pulse.
let grab = null; // workshop: { id, x, y (finger down), ux, uy (unit there), moved }
function fieldPoint(e) {
  const v = renderer.view;
  return { x: (e.clientX - v.x) / v.scale, y: (e.clientY - v.y) / v.scale };
}
const reach = (px) => px / renderer.view.scale; // screen px -> field px
function nearestUnit(p, r) {
  let best = null;
  for (const u of state.units) { const d = Math.hypot(u.x - p.x, u.y - p.y); if (d < r) { r = d; best = u; } }
  return best;
}
function waveDown(p) {
  const core = Math.hypot(p.x - CX, p.y - CY), u = view.step === 'pulse' ? null : nearestUnit(p, reach(CONFIG.flick.catch));
  // The core itself wins when the finger is on it; around it, a unit in reach goes first.
  if (core < CONFIG.core.r + (u && Math.hypot(u.x - p.x, u.y - p.y) < core ? 4 : 44)) {
    if (view.step !== 'flick' && applyAction(state, { type: 'pulse' })) teach.pulse = true;
    return;
  }
  if (!u) return;
  if (!applyAction(state, { type: 'grab', id: u.id })) { fx.denied = 0; return; }
  view.flick = { id: u.id, x: u.x, y: u.y, ok: false, x0: p.x, y0: p.y };
}
canvas.addEventListener('pointerdown', (e) => {
  if (endShow) { endShow(); return; } // a tap skips the end scene
  if (mode !== 'game' || paused || view.tree) return;
  const p = fieldPoint(e);
  try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  if (state.phase === 'wave') { waveDown(p); return; }
  if (state.phase !== 'shop') return;
  const u = nearestUnit(p, reach(CONFIG.aim.catch));
  grab = { id: u ? u.id : null, x: p.x, y: p.y, ux: u ? u.x : 0, uy: u ? u.y : 0, moved: false };
});
canvas.addEventListener('pointermove', (e) => {
  const p = fieldPoint(e);
  if (view.flick) { // the target is the finger, shifted onto the unit: nothing eases, nothing lags
    const f = view.flick, u = state.units.find(o => o.id === f.id), dx = p.x - f.x0, dy = p.y - f.y0;
    if (!u) return;
    f.x = u.x + dx; f.y = u.y + dy;
    f.ok = Math.hypot(dx, dy) >= reach(CONFIG.flick.min);
    return;
  }
  if (!grab || grab.id === null || state.phase !== 'shop') return;
  const dx = p.x - grab.x, dy = p.y - grab.y;
  if (!grab.moved && Math.hypot(dx, dy) < reach(8)) return;
  grab.moved = true;
  // The start follows the finger: every move goes straight into the state (the save follows when the finger lifts).
  view.aim = { x: grab.ux + dx, y: grab.uy + dy };
  applyAction(state, { type: 'place', id: grab.id, x: view.aim.x, y: view.aim.y });
  if (view.selected !== grab.id) { view.selected = grab.id; view.offer = -1; showShop(false); }
  if (view.say && view.say.to === 'unit') ui.say(null); // the sentence steps aside for the finger
});
function release(e) {
  if (view.flick) { // let go: a drag steers, a touch without a drag costs nothing
    const f = view.flick;
    view.flick = null;
    if (state.phase !== 'wave') return;
    if (e.type === 'pointerup' && f.ok && applyAction(state, { type: 'flick', x: f.x, y: f.y })) teach.flick = true;
    else applyAction(state, { type: 'drop' });
    return;
  }
  if (!grab) return;
  const g = grab;
  grab = null; view.aim = null;
  if (mode !== 'game' || state.phase !== 'shop') return;
  if (g.moved) {
    saver.save(state);
    if (!teach.aim) { teach.aim = true; showShop(false); }
    return;
  }
  if (g.id !== null || view.selected !== null) act('select', g.id ?? view.selected);
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// The app goes to the background: pause a running wave (the save already holds the workshop before it).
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

resize();
toTitle();
loop.start();

// Debug and smoke hook (scripts/smoke.mjs). Side-effect free for players.
window.__game = { get state() { return state; }, act, fx, ui, meta, pick, view, sound, get paused() { return paused; } };
window.__smoke = () => {
  const fail = (text) => { throw new Error(text); };
  const touch = (type, x, y) => { const v = renderer.view; canvas.dispatchEvent(new PointerEvent(type, { clientX: v.x + x * v.scale, clientY: v.y + y * v.scale, pointerId: 1, bubbles: true })); };
  const words = (el) => el.textContent.split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
  // Layout box in the window (offsets, so an entrance animation in flight does not count).
  const inside = (el) => { let x = 0, y = 0; for (let o = el; o; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; }
    return x >= 0 && y >= 0 && x + el.offsetWidth <= innerWidth + 0.5 && y + el.offsetHeight <= innerHeight + 0.5; };
  const off = 100 / renderer.view.scale; // 100 screen px in field px: a finger near the unit, not on it
  // The first run: the title is one button; the first workshop is the field, the unit and the way into the wave.
  if (document.querySelector('.core') || !document.querySelector('[data-act="new"]')) fail('The first title must show nothing but "Spielen"');
  document.querySelector('[data-act="new"]').click();
  if (!state.intro || !document.querySelector('.dock.bare') || document.querySelector('.card')) fail('The first workshop must not show a shop');
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'shop') fail('The first wave must wait until the player has aimed once');
  // Aiming: the finger lands 100 px beside the unit and drags – the start direction follows the drag.
  const first = state.units[0];
  touch('pointerdown', first.x + off, first.y); touch('pointermove', first.x + off + 60, first.y + 120); touch('pointerup', first.x + off + 60, first.y + 120);
  if (Math.abs(first.ha - Math.atan2(120, 60)) > 1e-6) fail('Dragging near a unit did not aim it');
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'wave') fail('The wave did not start after aiming');
  // In the wave: touch near a unit and drag steers it (time slows while the finger holds), a tap on the core is the core pulse.
  for (let i = 0; i < 120; i++) step(state);
  const x0 = first.x - off * 0.7, y0 = first.y + off * 0.7;
  touch('pointerdown', x0, y0);
  if (state.rt.held !== first.id) fail('Touching near a unit in a wave did not take it');
  for (let i = 0; i < 20; i++) step(state);
  if (state.rt.pace > 0.3) fail('Time did not slow down while the finger held a unit');
  touch('pointermove', x0 + 150, y0); touch('pointerup', x0 + 150, y0);
  if (!(first.kick > 0) || state.rt.focus > CONFIG.focus.max - 0.9 || state.rt.held !== -1 || Math.abs(first.ang) > 1e-6) fail('Letting go did not steer the unit along the drag');
  touch('pointerdown', first.x, first.y); touch('pointerup', first.x, first.y);
  if (state.rt.focus < 1.9 || state.rt.held !== -1) fail('A touch without a drag must cost nothing');
  touch('pointerdown', CX, CY); touch('pointerup', CX, CY);
  if (!(state.rt.pulseCd > 0)) fail('A tap on the core did not fire the core pulse');
  // The second workshop of the first run: four offers, no tree yet; everything fits the window.
  state.rt.spawns.length = state.rt.spawnAt;
  for (const e of state.rt.enemies) e.alive = false;
  state.rt.alive = 0;
  for (let i = 0; i < 40 && state.phase === 'wave'; i++) step(state);
  phaseChanged();
  if (state.phase !== 'shop' || document.querySelectorAll('.card').length !== 4) fail('The second workshop must show four offers');
  if (document.querySelector('[data-act="tree"]')) fail('The tree must wait in the first run');
  for (const el of document.querySelectorAll('.dock, .dock .btn, .card, .info, .hud .stat')) if (!inside(el)) fail(`${el.className} runs out of the window (${innerWidth} × ${innerHeight})`);
  const said = words(document.querySelector('.dock')) + words(document.querySelector('.hud')) + words(document.querySelector('.info'));
  if (said > 40) fail(`The workshop has ${said} words (at most 40)`);
  // After three runs the title opens: six cores, six danger levels.
  meta.runs = 3;
  act('quit');
  if (document.querySelectorAll('.core').length !== 6 || document.querySelectorAll('.lvl').length !== 6) fail('The title does not show six cores and six danger levels');
  pick.core = 'prisma'; pick.danger = 0;
  act('new');
  if (state.phase !== 'shop' || state.units.length !== 1) fail('A new run must open the workshop with one unit');
  // A card: sign, name, one sentence, price – no marks. A tap shows the numbers, a second tap buys.
  const plain = document.querySelector('.card:not(.up):not(.poor)');
  if (!plain || plain.querySelector('.tags, .role, .lock') || plain.querySelectorAll('p').length !== 1) fail('A card must show sign, name, one sentence and price only');
  const units = state.units.length, i0 = Number(plain.dataset.arg);
  plain.click();
  if (state.units.length !== units || !document.querySelector('.info [data-act="buy"]')) fail('The first tap on a card must show it, not buy it');
  document.querySelector(`.card[data-arg="${i0}"]`).click();
  if (state.units.length !== units + 1) fail('The second tap on a card did not buy it');
  // One more of a unit the player owns: the card says ★★ and one sentence; buying makes the unit stronger.
  state.light = 99;
  const up = document.querySelector('.card.up');
  if (!up || !up.textContent.includes('★★') || /verschmel/i.test(document.body.textContent)) fail('The card of an owned unit must say ★★ (and never "verschmelzen")');
  up.click(); document.querySelector('.info [data-act="buy"]').click();
  if (!state.units.some(u => u.tier === 2)) fail('Buying an owned unit did not give it a star');
  // No card cuts its content or talks too much: every unit and every boost.
  const kept = state.shop.offers, all = [...Object.keys(CONFIG.units).map(type => ({ kind: 'unit', type })), ...Object.keys(CONFIG.modules).map(type => ({ kind: 'mod', type }))];
  for (let i = 0; i < all.length; i += 4) {
    state.shop.offers = Array.from({ length: 4 }, (_, k) => ({ ...all[(i + k) % all.length], price: 188, sold: false }));
    ui.shop(state, view, false);
    for (const c of document.querySelectorAll('.card')) {
      if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) fail(`The card of ${c.querySelector('h3').textContent} cuts its content (${c.scrollWidth}/${c.clientWidth} × ${c.scrollHeight}/${c.clientHeight})`);
      if (words(c) > 7) fail(`The card of ${c.querySelector('h3').textContent} has ${words(c)} words (at most 7)`);
    }
  }
  state.shop.offers = kept;
  // A full board: a new unit says why it cannot be bought, and a tap lets the slots answer.
  const squad = state.units;
  state.units = Array.from({ length: 6 }, (_, k) => ({ ...squad[0], id: 900 + k, type: Object.keys(CONFIG.units)[k], tier: 1 }));
  state.shop.offers = [{ kind: 'unit', type: Object.keys(CONFIG.units)[7], price: 1, sold: false }];
  view.offer = -1; ui.shop(state, view, false);
  if (!document.querySelector('.card.blocked .warn')) fail('A new unit on a full board does not say why it cannot be bought');
  act('buy', 0);
  if (state.units.length !== 6 || !document.querySelector('.slots.deny')) fail('A tap on a blocked card must change nothing and let the slots answer');
  state.units = squad; state.shop.offers = kept;
  // The tree: three branches of four nodes; a free point takes the first node of a branch.
  state.points = 1;
  showShop(false);
  document.querySelector('[data-act="tree"]').click();
  if (document.querySelectorAll('.node').length !== 12 || document.querySelectorAll('.node.can').length !== 3) fail('The tree must show 12 nodes, 3 of them open');
  document.querySelector('.node.can').click();
  if (state.points !== 0 || Object.keys(state.tree).length !== 1) fail('Taking a node did not spend the point');
  document.querySelector('[data-act="closeTree"]').click();
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'wave') fail('The wave did not start');
  act('speed');
};
