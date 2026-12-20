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
import { finishRun, coreOpen, dangerOpen, buyArchive } from './sim/meta.js';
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
const view = { shop: false, selected: null, tab: 'shop', module: -1, node: 'tempo', guide: false };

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
    if (!coreOpen(meta, pick.core)) pick.core = 'prisma';
    pick.danger = Math.min(pick.danger, dangerOpen(meta, pick.core));
    meta.last = { ...pick };
    saver.saveMeta(meta);
  }
  state = loaded ?? createState((Math.random() * 1e9) | 0, { core: pick.core, danger: pick.danger, archive: meta.archive });
  view.guide = meta.runs === 0; // the first run explains path, shop and merging
  ui.clear();
  if (state.phase === 'won') { ui.setMode('end'); ui.end(state, NONE); } // a won run waits for "Endlos" or a new run
  else if (state.phase === 'level') enterLevel(); else enterShop();
}

function enterShop() {
  view.selected = null; view.module = -1; view.tab = 'shop';
  saver.save(state);
  ui.clear();
  ui.shop(state, view, true);
  ui.setMode('shop', speed);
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
      ui.shop(state, view, false);
      if (from) ui.flyToSlot(from, html, slot);
      break;
    }
    case 'sell': if (dispatch({ type: 'sell', id: arg })) { view.selected = null; ui.shop(state, view, false); } break;
    case 'sellModule': if (dispatch({ type: 'sellModule', i: arg })) { view.module = -1; ui.shop(state, view, false); } break;
    case 'reroll': if (dispatch({ type: 'reroll' })) ui.shop(state, view, true); break;
    case 'lock': if (dispatch({ type: 'lock', i: arg })) ui.shop(state, view, false); break;
    case 'wager': if (dispatch({ type: 'wager', on: !state.wager })) ui.shop(state, view, false); break;
    case 'select': view.selected = view.selected === arg ? null : arg; view.module = -1; ui.shop(state, view, false); break;
    case 'module': view.module = view.module === arg ? -1 : arg; view.selected = null; ui.shop(state, view, false); break;
    case 'tab': view.tab = arg; view.module = -1; ui.shop(state, view, false); break;
    case 'node': view.node = arg; ui.shop(state, view, false); break;
    case 'upgrade': if (dispatch({ type: 'tree', id: arg })) ui.shop(state, view, false); break;
    case 'pick':
      if (!dispatch({ type: 'pick', i: arg })) break;
      if (state.phase === 'level') ui.level(state); else enterShop();
      break;
    case 'start':
      if (!dispatch({ type: 'startWave' })) break;
      view.selected = null;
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
  getSpeed: () => (paused ? 0 : speed),
  update() {
    if (state.phase !== 'wave' || fx.freeze > 0) return;
    step(state);
    fx.tick(state);
    if (state.phase !== 'wave') phaseChanged();
  },
  render(alpha) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    // Slow frames in a running wave, many in a row: the canvas draws with fewer pixels from now on.
    if (state.phase === 'wave' && !paused && dt * 1000 > CONFIG.render.slow) { if (++slowFrames >= CONFIG.render.frames) { slowFrames = 0; if (renderer.lower()) ui.layout(renderer.view); } }
    else slowFrames = 0;
    if (fx.freeze > 0) fx.freeze -= dt; // a boss falls: the picture holds its breath for 90 ms
    else if (!paused) { time += dt; fx.update(dt * (state.phase === 'wave' ? speed : 1)); }
    view.shop = mode === 'game' && state.phase === 'shop';
    renderer.render(state, fx, state.phase === 'wave' && !paused ? alpha : 1, time, view);
    if (mode === 'game') ui.frame(state, fx);
  },
});

function resize() { renderer.resize(); ui.layout(renderer.view); }
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// Workshop: a tap on a unit on the field selects it (its path lights up). In the tab "Aufstellung" the player
// drags the units the Leitstand has freed, their aim grips and the mirror walls; a tap turns a wall by one step.
let grab = null; // { kind: 'unit' | 'aim' | 'band' | 'none', id, i, x, y, moved }
function fieldPoint(e) {
  const v = renderer.view;
  return { x: (e.clientX - v.x) / v.scale, y: (e.clientY - v.y) / v.scale };
}
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'game' || state.phase !== 'shop') return;
  const p = fieldPoint(e);
  grab = { kind: 'none', id: null, i: -1, x: p.x, y: p.y, moved: false };
  if (view.tab === 'loadout') {
    const i = state.bands.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < 36);
    if (i >= 0) { grab.kind = 'band'; grab.i = i; }
    else {
      for (let k = 0; k < Math.min(placeable(state), state.units.length); k++) {
        const u = state.units[k], path = CONFIG.units[u.type].path;
        const aim = path === 'bounce' && Math.hypot(u.x + Math.cos(u.ha) * HANDLE - p.x, u.y + Math.sin(u.ha) * HANDLE - p.y) < 30;
        if (aim || Math.hypot(u.x - p.x, u.y - p.y) < 34) { grab.kind = aim ? 'aim' : 'unit'; grab.id = u.id; break; }
      }
    }
  }
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!grab || grab.kind === 'none' || state.phase !== 'shop') return;
  const p = fieldPoint(e);
  if (!grab.moved && Math.hypot(p.x - grab.x, p.y - grab.y) < 8) return;
  grab.moved = true;
  // The thing is the finger: every move goes straight into the state (the save follows when the finger lifts).
  if (grab.kind === 'band') applyAction(state, { type: 'band', i: grab.i, x: p.x, y: p.y });
  else if (grab.kind === 'unit') applyAction(state, { type: 'place', id: grab.id, x: p.x, y: p.y });
  else {
    const u = state.units.find(o => o.id === grab.id);
    applyAction(state, { type: 'place', id: grab.id, a: Math.atan2(p.y - u.hy, p.x - u.hx) });
  }
  if (grab.id !== null && view.selected !== grab.id) { view.selected = grab.id; view.module = -1; ui.shop(state, view, false); }
});
function release() {
  if (!grab) return;
  const g = grab;
  grab = null;
  if (mode !== 'game' || state.phase !== 'shop') return;
  if (g.moved) { saver.save(state); return; }
  if (g.kind === 'band') { dispatch({ type: 'band', i: g.i, a: state.bands[g.i].a + 1 }); return; }
  const hit = state.units.find(u => Math.hypot(u.x - g.x, u.y - g.y) < 34);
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
  // Title: six cores, six danger levels; the archive lists its eight items and leads back.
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
    for (const c of document.querySelectorAll('.card')) if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) throw new Error(`The card of ${c.querySelector('h3').textContent} cuts its content with ${n} offers`);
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
