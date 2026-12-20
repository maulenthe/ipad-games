// Wires everything together: state, loop, renderer, DOM layer, save.
import { CONFIG } from './config.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { createState, makeUnit } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { recalc, placeable } from './sim/mods.js';
import { respaceOrbit, mergeTarget, boardBlock } from './sim/shop.js';
import { step, beginWave } from './sim/step.js';
import { setEmitter } from './sim/events.js';
import { finishRun, coreOpen, dangerOpen, buyArchive, menuOpen } from './sim/meta.js';
import { createRenderer, HANDLE } from './render.js';
import { createFx } from './fx.js';
import { createUi } from './ui.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const fx = createFx();
const saver = createSaver(CONFIG.save.slug);
setEmitter(fx.on);

const meta = saver.loadMeta();        // lasting progress: archive, open cores, records
const pick = { ...meta.last };        // core and danger level of the next run
const NONE = { gain: 0, cores: [], danger: -1, record: false };
let state = null;
let mode = 'title';      // title | game
let speed = 1, paused = false, time = 0, lastFrame = performance.now(), endTimer = 0, slowFrames = 0;
// What the workshop shows: selected unit (id), tab, selected module (index).
const view = { shop: false, selected: null, tab: 'shop', module: -1, node: 'tempo', guide: false,
  say: null,     // guided first run, workshop: { text, to: 'unit' | 'start' | 'card' | 'tab-tree' | 'tab-loadout' }
  step: '',      // guided first run, wave: the gesture the wave waits for ('flick' | 'pulse' | '')
  flick: null,   // a flick in the making: { id, x, y (finger, field px), ok }
  aim: null,     // workshop: where the finger is while it aims a unit
  hint: null };  // a ring that shows a gesture: { x0, y0, x1, y1 }
const teach = { aim: true, flick: true, pulse: true }; // gestures the player has made once (the first run waits for each)
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2, HINT = { x0: 0, y0: 0, x1: 0, y1: 0 };

const ui = createUi(document.getElementById('ui'), { iconUrl: renderer.iconUrl, act });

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
  clearTimeout(endTimer);
  mode = 'title'; paused = false; speed = 1; fx.thin = false; view.selected = null;
  fx.reset();
  state = demoState();
  ui.setMode('title');
  ui.title(!!saver.load(), meta, pick);
}

function startGame(loaded) {
  clearTimeout(endTimer);
  mode = 'game'; paused = false;
  fx.reset();
  if (!loaded) { // the choice on the title is the start of the next run, too
    if (!menuOpen(meta)) { pick.core = 'prisma'; pick.danger = 0; }
    if (!coreOpen(meta, pick.core)) pick.core = 'prisma';
    pick.danger = Math.min(pick.danger, dangerOpen(meta, pick.core));
    meta.last = { ...pick };
    saver.saveMeta(meta);
  }
  state = loaded ?? createState((Math.random() * 1e9) | 0, { core: pick.core, danger: pick.danger, archive: meta.archive, intro: meta.runs === 0 });
  view.guide = state.intro; // the first run opens the game step by step: the player makes every gesture once
  teach.aim = teach.flick = teach.pulse = !state.intro || state.wave > 1;
  view.step = ''; view.flick = null; view.hint = null;
  ui.clear();
  if (state.phase === 'won') { ui.setMode('end'); ui.end(state, NONE); } // a won run waits for "Endlos" or a new run
  else if (state.phase === 'level') enterLevel(); else enterShop();
}

function enterShop() {
  view.selected = null; view.module = -1; view.tab = 'shop';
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
      : w === I.shop && state.units.length < 2 ? { text: G.shop, to: 'card' }
        : w === I.mods && !state.modules.length ? { text: G.mods, to: 'tab-loadout' }
          : w === I.tree && !Object.keys(state.tree).length ? { text: G.tree, to: 'tab-tree' } : null;
  ui.shop(state, view, fresh);
}

/**
 * Guided first run: the wave stands still until the player has made the gesture it is about – one flick, one core pulse.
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

function enterLevel() {
  saver.save(state);
  ui.setMode('level', speed);
  ui.level(state);
}

function dispatch(action) {
  const ok = applyAction(state, action);
  if (ok && action.type !== 'startWave') saver.save(state); // a save always holds the workshop before a wave
  return ok;
}

function act(name, arg, el) {
  switch (name) {
    case 'new': if (!coreOpen(meta, pick.core)) break; saver.clear(); startGame(null); break;
    // Title: core and danger of the next run, the archive.
    case 'core': pick.core = arg; pick.danger = Math.min(pick.danger, coreOpen(meta, arg) ? dangerOpen(meta, arg) : 0); ui.title(!!saver.load(), meta, pick); break;
    case 'danger': if (arg <= dangerOpen(meta, pick.core)) { pick.danger = arg; ui.title(!!saver.load(), meta, pick); } break;
    case 'archive': ui.archive(meta); break;
    case 'buyArchive': if (buyArchive(meta, arg)) { saver.saveMeta(meta); ui.archive(meta); } break;
    case 'back': ui.title(!!saver.load(), meta, pick); break;
    case 'endless':
      if (!dispatch({ type: 'endless' })) break;
      if (state.phase === 'level') enterLevel(); else enterShop();
      break;
    case 'resume': startGame(saver.load()); break;
    case 'quit': toTitle(); break;
    case 'reload': location.reload(); break;
    case 'buy': {
      const from = el?.getBoundingClientRect(), html = el?.innerHTML, offer = state.shop.offers[arg];
      const twin = offer?.kind === 'unit' ? mergeTarget(state, offer.type) : null, tier = twin ? twin.tier : 0;
      if (!dispatch({ type: 'buy', i: arg })) { if (offer && !offer.sold && boardBlock(state, offer) === 'slots') ui.deny(); break; }
      const slot = offer.kind === 'mod' ? -1 : twin ? state.units.indexOf(twin) : state.units.length - 1;
      if (twin) fx.merge(slot, twin.tier > tier);
      showShop(false);
      if (from) ui.flyToSlot(from, html, slot);
      break;
    }
    case 'sell': if (dispatch({ type: 'sell', id: arg })) { view.selected = null; ui.shop(state, view, false); } break;
    case 'sellModule': if (dispatch({ type: 'sellModule', i: arg })) { view.module = -1; ui.shop(state, view, false); } break;
    case 'reroll': if (dispatch({ type: 'reroll' })) showShop(true); break;
    case 'lock': if (dispatch({ type: 'lock', i: arg })) ui.shop(state, view, false); break;
    case 'wager': if (dispatch({ type: 'wager', on: !state.wager })) ui.shop(state, view, false); break;
    case 'select': view.selected = view.selected === arg ? null : arg; view.module = -1; ui.shop(state, view, false); break;
    case 'module': view.module = view.module === arg ? -1 : arg; view.selected = null; ui.shop(state, view, false); break;
    case 'tab': view.tab = arg; view.module = -1; showShop(false); break;
    case 'node': view.node = arg; ui.shop(state, view, false); break;
    case 'upgrade': if (dispatch({ type: 'tree', id: arg })) showShop(false); break;
    case 'pick':
      if (!dispatch({ type: 'pick', i: arg })) break;
      if (state.phase === 'level') ui.level(state); else enterShop();
      break;
    case 'start':
      if (view.guide && !teach.aim) break; // first run: aim once before the first wave
      if (!dispatch({ type: 'startWave' })) break;
      view.selected = null; view.hint = null;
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
  if (state.phase === 'level') { enterLevel(); return; }
  // The run is over (or won): its core splinters go to the archive at once. A won run stays saved – it may go on.
  const result = finishRun(meta, state);
  saver.saveMeta(meta);
  if (state.phase === 'won') saver.save(state); else saver.clear();
  ui.setMode('end');
  endTimer = setTimeout(() => ui.end(state, result), state.phase === 'lost' ? 900 : 400);
}

const loop = createLoop({
  tickRate: CONFIG.tickRate,
  getSpeed: () => (paused ? 0 : state.rt.held >= 0 ? 1 : speed), // a flick is aimed at normal speed
  update() {
    if (state.phase !== 'wave' || fx.freeze > 0) return;
    if (mode === 'game' && lesson()) return;
    const tick = state.rt.waveTick;
    step(state);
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
    if (mode === 'game') ui.frame(state, fx);
  },
});

function resize() { renderer.resize(); ui.layout(renderer.view); }
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// The field under the finger. Workshop: dragging at a unit aims it (the path follows the finger); a tap selects it.
// In the tab "Aufstellung" the player also moves the units the Leitstand has freed and the mirror walls (a tap turns
// a wall by one step). Wave: touching a unit and dragging is a flick (time slows while the finger holds), a tap
// on the core fires the core pulse.
let grab = null; // { kind: 'turn' | 'unit' | 'aim' | 'band' | 'none', id, i, x, y, moved }
function fieldPoint(e) {
  const v = renderer.view;
  return { x: (e.clientX - v.x) / v.scale, y: (e.clientY - v.y) / v.scale };
}
function nearestUnit(p, reach) {
  let best = null;
  for (const u of state.units) { const d = Math.hypot(u.x - p.x, u.y - p.y); if (d < reach) { reach = d; best = u; } }
  return best;
}
function waveDown(p) {
  const core = Math.hypot(p.x - CX, p.y - CY), u = view.step === 'pulse' ? null : nearestUnit(p, CONFIG.flick.catch);
  if (core < CONFIG.core.r + (u ? 12 : 44)) { // the core itself always wins; around it, a unit in reach goes first
    if (view.step !== 'flick' && applyAction(state, { type: 'pulse' })) teach.pulse = true;
    return;
  }
  if (!u) return;
  if (!applyAction(state, { type: 'grab', id: u.id })) { fx.denied = 0; return; }
  view.flick = { id: u.id, x: p.x, y: p.y, ok: false };
}
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'game' || paused) return;
  const p = fieldPoint(e);
  try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  if (state.phase === 'wave') { waveDown(p); return; }
  if (state.phase !== 'shop') return;
  grab = { kind: 'none', id: null, i: -1, x: p.x, y: p.y, moved: false };
  if (view.tab === 'loadout') {
    const i = state.bands.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < 40);
    if (i >= 0) { grab.kind = 'band'; grab.i = i; }
    else {
      for (let k = 0; k < Math.min(placeable(state), state.units.length); k++) {
        const u = state.units[k], path = CONFIG.units[u.type].path;
        const aim = path === 'bounce' && Math.hypot(u.x + Math.cos(u.ha) * HANDLE - p.x, u.y + Math.sin(u.ha) * HANDLE - p.y) < 34;
        if (aim || Math.hypot(u.x - p.x, u.y - p.y) < 44) { grab.kind = aim ? 'aim' : 'unit'; grab.id = u.id; break; }
      }
    }
  }
  if (grab.kind === 'none') { const u = nearestUnit(p, CONFIG.aim.catch); if (u) { grab.kind = 'turn'; grab.id = u.id; } }
});
canvas.addEventListener('pointermove', (e) => {
  const p = fieldPoint(e);
  if (view.flick) { // the arrow is the finger: nothing eases, nothing lags
    const u = state.units.find(o => o.id === view.flick.id);
    view.flick.x = p.x; view.flick.y = p.y;
    view.flick.ok = !!u && Math.hypot(p.x - u.x, p.y - u.y) >= CONFIG.flick.min;
    return;
  }
  if (!grab || grab.kind === 'none' || state.phase !== 'shop') return;
  if (!grab.moved && Math.hypot(p.x - grab.x, p.y - grab.y) < 8) return;
  grab.moved = true;
  // The thing is the finger: every move goes straight into the state (the save follows when the finger lifts).
  const u = state.units.find(o => o.id === grab.id);
  if (grab.kind === 'band') applyAction(state, { type: 'band', i: grab.i, x: p.x, y: p.y });
  else if (grab.kind === 'unit') applyAction(state, { type: 'place', id: grab.id, x: p.x, y: p.y });
  else if (grab.kind === 'aim' || CONFIG.units[u.type].path === 'bounce') applyAction(state, { type: 'place', id: grab.id, a: Math.atan2(p.y - u.hy, p.x - u.hx) });
  else applyAction(state, { type: 'place', id: grab.id, x: p.x, y: p.y });
  view.aim = grab.kind === 'turn' ? p : null;
  if (grab.id !== null && view.selected !== grab.id) { view.selected = grab.id; view.module = -1; ui.shop(state, view, false); }  if (view.aim && view.say && view.say.to === 'unit') ui.say(null); // the sentence steps aside for the finger
});
function release(e) {
  if (view.flick) { // let go: far enough from the unit it is a flick, else nothing happens and nothing is spent
    const f = view.flick, u = state.units.find(o => o.id === f.id);
    view.flick = null;
    if (state.phase !== 'wave') return;
    if (e.type === 'pointerup' && f.ok && u && applyAction(state, { type: 'flick', a: Math.atan2(f.y - u.y, f.x - u.x) })) teach.flick = true;
    else applyAction(state, { type: 'drop' });
    return;
  }
  if (!grab) return;
  const g = grab;
  grab = null; view.aim = null;
  if (mode !== 'game' || state.phase !== 'shop') return;
  if (g.moved) {
    saver.save(state);
    if (g.kind === 'turn' && !teach.aim) { teach.aim = true; showShop(false); }
    return;
  }
  if (g.kind === 'band') { dispatch({ type: 'band', i: g.i, a: state.bands[g.i].a + 1 }); return; }
  const hit = nearestUnit(g, 44);
  if (hit || view.selected !== null) act('select', hit ? hit.id : view.selected);
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// The app goes to the background: pause a running wave (the save already holds the workshop before it).
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'game' && state.phase === 'wave' && !paused) act('pause');
});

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
window.__game = { get state() { return state; }, act, fx, ui, meta, pick, get paused() { return paused; } };
window.__smoke = () => {
  const fail = (text) => { throw new Error(text); };
  const touch = (type, x, y) => { const v = renderer.view; canvas.dispatchEvent(new PointerEvent(type, { clientX: v.x + x * v.scale, clientY: v.y + y * v.scale, pointerId: 1, bubbles: true })); };
  const words = (el) => el.textContent.split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
  // The first run: the title is one button; the first workshop is the field, the unit and the way into the wave.
  if (document.querySelector('.core') || document.querySelector('[data-act="archive"]') || !document.querySelector('[data-act="new"]')) fail('The first title must show nothing but "Spielen"');
  document.querySelector('[data-act="new"]').click();
  if (!state.intro || !document.querySelector('.dock.bare') || document.querySelector('.card') || document.querySelector('.tab')) fail('The first workshop must not show a shop');
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'shop') fail('The first wave must wait until the player has aimed once');
  const first = state.units[0], was = first.ha;
  touch('pointerdown', first.x, first.y); touch('pointermove', first.x + 60, first.y + 120); touch('pointerup', first.x + 60, first.y + 120);
  if (first.ha === was || Math.abs(first.ha - Math.atan2(120, 60)) > 1e-6) fail('Dragging at a unit did not aim it');
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'wave') fail('The wave did not start after aiming');
  // In the wave: touch and drag is a flick (time slows while the finger holds), a tap on the core is the core pulse.
  for (let i = 0; i < 120; i++) step(state);
  touch('pointerdown', first.x + 20, first.y + 20);
  if (state.rt.held !== first.id) fail('Touching a unit in a wave did not take it');
  for (let i = 0; i < 20; i++) step(state);
  if (state.rt.pace > 0.3) fail('Time did not slow down while the finger held a unit');
  touch('pointermove', first.x + 150, first.y); touch('pointerup', first.x + 150, first.y);
  if (!(first.kick > 0) || state.rt.focus > CONFIG.focus.max - 0.9 || state.rt.held !== -1) fail('Letting go did not flick the unit');
  touch('pointerdown', first.x, first.y); touch('pointerup', first.x, first.y);
  if (state.rt.focus < 1.9 || state.rt.held !== -1) fail('A touch without a drag must cost nothing');
  touch('pointerdown', CX, CY); touch('pointerup', CX, CY);
  if (!(state.rt.pulseCd > 0)) fail('A tap on the core did not fire the core pulse');
  // The second workshop of the first run: units only, one offer carries the mark, no tree, no wager.
  state.rt.spawns.length = state.rt.spawnAt;
  for (const e of state.rt.enemies) e.alive = false;
  state.rt.alive = 0;
  for (let i = 0; i < 40 && state.phase === 'wave'; i++) step(state);
  phaseChanged();
  if (state.phase !== 'shop' || document.querySelectorAll('.card').length !== 4 || document.querySelectorAll('.card.fits').length !== 1) fail('The second workshop must show four offers, one of them marked');
  if (document.querySelector('[data-tab="tree"]') || document.querySelector('[data-tab="loadout"]') || document.querySelector('[data-act="wager"]')) fail('Tree, modules and wager must wait in the first run');
  if (!document.querySelector('.card .role img')) fail('A unit card must show the role of the unit');
  // After three runs the title opens: six cores, six danger levels; the archive lists its eight items and leads back.
  meta.runs = 3;
  act('quit');
  if (document.querySelectorAll('.core').length !== 6 || document.querySelectorAll('.lvl').length !== 6) throw new Error('The title does not show six cores and six danger levels');
  document.querySelector('[data-act="archive"]').click();
  if (document.querySelectorAll('.item').length !== 8) throw new Error('The archive does not show eight items');
  document.querySelector('[data-act="back"]').click();
  if (!document.querySelector('.title')) throw new Error('The archive does not lead back to the title');
  pick.core = 'prisma'; pick.danger = 0;
  act('new');
  if (state.phase !== 'shop' || state.units.length !== 1) throw new Error('A new run must open the workshop with one unit');
  // The first offers hold a twin of the start unit: its card must show the merge with before -> after.
  const merge = document.querySelector('.card.merge .gain');
  if (!merge || !merge.textContent.includes('→')) throw new Error('The merge card does not show before and after');
  const card = document.querySelector('.card:not(.poor):not(.merge)');
  if (!card) throw new Error('The first workshop shows nothing the player can pay');
  card.click();
  if (state.units.length !== 2) throw new Error('Buying a unit did not fill a slot');
  state.light = 99;
  document.querySelector('.card.merge').click();
  if (state.units.length !== 2 || !state.units.some(u => u.tier === 2)) throw new Error('Buying a twin did not merge');
  // A module: the card names its keyword with the new size of the set; the tab "Aufstellung" lists it.
  state.shop.offers[0] = { kind: 'mod', type: 'spring', price: 1, sold: false };
  ui.shop(state, view, false);
  if (!document.querySelector('.card .tags')?.textContent.includes('Abprall')) throw new Error('The module card does not name its keyword');
  document.querySelector('.card').click();
  if (state.modules.length !== 1) throw new Error('Buying a module did not add it');
  // The tree: 24 nodes, the first node shows before -> after and can be bought.
  document.querySelectorAll('.tab')[1].click();
  if (document.querySelectorAll('.node').length !== 24 || !document.querySelector('.detail .delta')?.textContent.includes('→')) throw new Error('The tree does not show 24 nodes and the gain of the selected one');
  document.querySelector('.detail [data-act="upgrade"]').click();
  if (!state.tree.tempo) throw new Error('Buying a tree level did not work');
  document.querySelectorAll('.tab')[2].click();
  if (document.querySelectorAll('.set').length !== 6 || document.querySelectorAll('.chip').length !== 1) throw new Error('The tab "Aufstellung" does not show six sets and the module');
  document.querySelectorAll('.tab')[0].click();
  // No card cuts its content: every unit and every module, with four and with five offers.
  const kept = state.shop.offers, all = [...Object.keys(CONFIG.units).map(type => ({ kind: 'unit', type })), ...Object.keys(CONFIG.modules).map(type => ({ kind: 'mod', type }))];
  for (const n of [4, 5]) for (let i = 0; i < all.length; i += n) {
    state.shop.offers = Array.from({ length: n }, (_, k) => ({ ...all[(i + k) % all.length], price: 188, sold: false }));
    ui.shop(state, view, false);
    for (const c of document.querySelectorAll('.card')) {
      if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) fail(`The card of ${c.querySelector('h3').textContent} cuts its content with ${n} offers (${c.scrollWidth}/${c.clientWidth} × ${c.scrollHeight}/${c.clientHeight})`);
      if (words(c) > 12) fail(`The card of ${c.querySelector('h3').textContent} has ${words(c)} words (at most 12)`);
    }
  }
  state.shop.offers = kept;
  ui.shop(state, view, false);
  // A full board: a new unit says "Plätze voll", its price is not struck, and a tap lets the slots answer.
  const squad = state.units;
  state.units = Array.from({ length: 6 }, (_, k) => ({ ...squad[0], id: 900 + k, type: Object.keys(CONFIG.units)[k], tier: 1, copies: 1 }));
  state.shop.offers = [{ kind: 'unit', type: Object.keys(CONFIG.units)[7], price: 1, sold: false }];
  ui.shop(state, view, false);
  const full = document.querySelector('.card.blocked:not(.poor) .warn');
  if (!full || full.textContent !== 'Plätze voll') throw new Error('A new unit on a full board does not say why it cannot be bought');
  document.querySelector('.card').click();
  if (state.units.length !== 6 || !document.querySelector('.slots.deny')) throw new Error('A tap on a blocked card must change nothing and let the slots answer');
  state.units = squad; state.shop.offers = kept;
  ui.shop(state, view, false);
  // Level-up: every card shows its value now -> after the pick.
  ui.level({ ...state, cards: ['hull', 'cash', 'dmg'] });
  if ([...document.querySelectorAll('.perk .delta')].filter(d => d.textContent.includes('→')).length !== 3) throw new Error('The level-up cards do not show before and after');
  ui.clear();
  document.querySelector('[data-act="wager"]').click();
  if (!state.wager) throw new Error('The wager did not switch on');
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'wave') throw new Error('The wave did not start');
  act('speed');
};
