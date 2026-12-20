// Wires everything together: state, loop, renderer, DOM layer, save.
import { CONFIG } from './config.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { createState, makeUnit } from './sim/state.js';
import { applyAction, openShop } from './sim/actions.js';
import { respaceOrbit, mergeTarget } from './sim/shop.js';
import { step, beginWave } from './sim/step.js';
import { setEmitter } from './sim/events.js';
import { createRenderer } from './render.js';
import { createFx } from './fx.js';
import { createUi } from './ui.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const fx = createFx();
const saver = createSaver(CONFIG.save.slug);
setEmitter(fx.on);

let state = null;
let mode = 'title';      // title | game
let speed = 1, paused = false, selected = null, time = 0, lastFrame = performance.now(), endTimer = 0;
const view = { shop: false, selected: null };

const ui = createUi(document.getElementById('ui'), { iconUrl: renderer.iconUrl, act });

/** A quiet show match behind the title: the core cannot fall, the wave repeats. */
function demoState() {
  const s = createState((Math.random() * 1e9) | 0, { demo: true });
  s.units = [];
  for (const t of CONFIG.demo.units) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  s.wave = CONFIG.demo.wave;
  beginWave(s);
  return s;
}

function toTitle() {
  clearTimeout(endTimer);
  mode = 'title'; paused = false; speed = 1; fx.thin = false; selected = null;
  fx.reset();
  state = demoState();
  ui.setMode('title');
  ui.title(!!saver.load());
}

function startGame(loaded) {
  clearTimeout(endTimer);
  mode = 'game'; paused = false; selected = null;
  fx.reset();
  state = loaded ?? createState((Math.random() * 1e9) | 0);
  ui.clear();
  enterShop(false);
}

function enterShop(reopen) {
  if (reopen) openShop(state);
  selected = null;
  saver.save(state);
  ui.shop(state, selected, true);
  ui.setMode('shop', speed);
}

function dispatch(action) {
  const ok = applyAction(state, action);
  if (ok && action.type !== 'startWave') saver.save(state); // a save always holds the workshop before a wave
  return ok;
}

function act(name, arg, el) {
  switch (name) {
    case 'new': saver.clear(); startGame(null); break;
    case 'resume': startGame(saver.load()); break;
    case 'quit': toTitle(); break;
    case 'reload': location.reload(); break;
    case 'buy': {
      const from = el?.getBoundingClientRect(), html = el?.innerHTML;
      const twin = mergeTarget(state, state.shop.offers[arg]?.type);
      if (!dispatch({ type: 'buy', i: arg })) break;
      const slot = twin ? state.units.indexOf(twin) : state.units.length - 1;
      ui.shop(state, selected, false);
      if (from) ui.flyToSlot(from, html, slot);
      break;
    }
    case 'sell': if (dispatch({ type: 'sell', id: arg })) { selected = null; ui.shop(state, selected, false); } break;
    case 'reroll': if (dispatch({ type: 'reroll' })) ui.shop(state, selected, true); break;
    case 'lock': if (dispatch({ type: 'lock', i: arg })) ui.shop(state, selected, false); break;
    case 'select': selected = selected === arg ? null : arg; ui.shop(state, selected, false); break;
    case 'start':
      if (!dispatch({ type: 'startWave' })) break;
      selected = null;
      ui.setMode('wave', speed);
      ui.banner(state);
      break;
    case 'speed': speed = speed === 1 ? 2 : 1; fx.thin = speed === 2; ui.setMode('wave', speed); break;
    case 'pause':
      if (mode !== 'game' || state.phase !== 'wave') break;
      paused = !paused;
      if (paused) ui.pause(); else ui.clear();
      break;
  }
}

function phaseChanged() {
  if (mode === 'title') { beginWave(state); return; }
  if (state.phase === 'shop') { enterShop(true); return; }
  saver.clear();
  ui.setMode('end');
  endTimer = setTimeout(() => ui.end(state), state.phase === 'lost' ? 900 : 400);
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
    if (fx.freeze > 0) fx.freeze -= dt; // a boss falls: the picture holds its breath for 90 ms
    else if (!paused) { time += dt; fx.update(dt * (state.phase === 'wave' ? speed : 1)); }
    view.shop = mode === 'game' && state.phase === 'shop';
    view.selected = selected;
    renderer.render(state, fx, state.phase === 'wave' && !paused ? alpha : 1, time, view);
    if (mode === 'game') ui.frame(state, fx);
  },
});

function resize() { renderer.resize(); ui.layout(renderer.view); }
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// Workshop: a tap on a unit on the field selects it (its path lights up).
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'game' || state.phase !== 'shop') return;
  const v = renderer.view, x = (e.clientX - v.x) / v.scale, y = (e.clientY - v.y) / v.scale;
  const hit = state.units.find(u => Math.hypot(u.x - x, u.y - y) < 34);
  if (hit || selected !== null) act('select', hit ? hit.id : selected);
});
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
window.__game = { get state() { return state; }, act, fx, get paused() { return paused; } };
window.__smoke = () => {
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
  document.querySelector('[data-act="start"]').click();
  if (state.phase !== 'wave') throw new Error('The wave did not start');
  act('speed');
};
