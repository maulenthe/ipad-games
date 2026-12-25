import { CONFIG } from './config.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { newGame } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { step } from './sim/step.js';
import { createFx } from './fx.js';
import { createHand } from './hand.js';
import { createRenderer } from './render.js';
import { createUi } from './ui.js';
import { cutSheet, loadArt } from './assets.js';
import { TEXT } from './text.js';

const $ = (id) => document.getElementById(id), canvas = $('game');
const saver = createSaver(CONFIG.slug), fx = createFx(), at = { x: 0, y: 0 };
const ui = { paused: false, speed: 1, resume: false };
let state = saver.load(), finger = null, lastFrame = 0, savedAt = 0;
if (!state || state.phase === 'won' || state.phase === 'lost' || state.phase === 'intro') state = newGame(Date.now() & 0xffff);
else ui.resume = true;

const hand = createHand({ get: () => state, fx, hint: (t, kind) => hud.toast(t, kind), changed: () => saver.save(state) });
const view = createRenderer($('valley'), canvas, fx, hand);
const fresh = () => { state = newGame(Date.now() & 0xffff); ui.resume = false; ui.paused = false; hand.cancel(); hand.selected = 0; hand.armed = null; saver.clear(); };
const hud = createUi($('ui'), {
  pause: () => { ui.paused = !ui.paused; },
  speed: () => { ui.speed = ui.speed === 1 ? 2 : 1; },
  cut: () => { applyAction(state, { type: 'remove', line: hand.selected }); hand.selected = 0; saver.save(state); },
  reward: (pick) => { if (applyAction(state, { type: 'reward', pick })) saver.save(state); },
  resume: () => { ui.resume = false; },
  fresh,
  lift: (kind, e) => { if (finger !== null || !open()) return; finger = e.pointerId; view.toWorld(e.clientX, e.clientY, at); hand.lift(kind, at.x, at.y); },
});
const open = () => !ui.resume && (state.phase === 'play' || state.phase === 'intro');

canvas.addEventListener('pointerdown', (e) => {
  if (finger !== null || !open()) return;
  finger = e.pointerId; view.toWorld(e.clientX, e.clientY, at); hand.down(at.x, at.y);
});
addEventListener('pointermove', (e) => { if (e.pointerId === finger) { view.toWorld(e.clientX, e.clientY, at); hand.move(at.x, at.y); } });
addEventListener('pointerup', (e) => { if (e.pointerId === finger) { finger = null; hand.up(); } });
addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = null; hand.cancel(); } });
for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(type, (e) => { if (e.target === canvas || type !== 'touchstart') e.preventDefault(); }, { passive: false });
addEventListener('resize', view.resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state.phase === 'play') { ui.paused = true; } saver.save(state); } });

const stopped = () => ui.resume || ui.paused || state.phase !== 'play';
const loop = createLoop({
  tickRate: CONFIG.tickRate,
  getSpeed: () => (stopped() ? 0 : hand.active() ? CONFIG.dragSpeed : ui.speed),
  update() {
    step(state); fx.take(state._ev, state);
    if (state.phase !== 'play') { hand.cancel(); finger = null; saver.save(state); if (state.phase === 'won' || state.phase === 'lost') saver.clear(); }
    if (state.t - savedAt > 5 || state.t < savedAt) { savedAt = state.t; saver.save(state); }
  },
  render(alpha) {
    const now = performance.now(), dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
    if (state._ev.length) fx.take(state._ev, state);
    view.draw(state, alpha, dt, stopped());
    hud.update(state, ui, hand, view.view);
  },
});

let broken = false;
function trouble() {
  if (broken) return; broken = true; ui.paused = true;
  const b = document.createElement('div'); b.className = 'trouble'; b.append(TEXT.error);
  const r = document.createElement('button'); r.textContent = TEXT.reload; r.onclick = () => location.reload(); b.append(r); document.body.append(b);
}
addEventListener('error', trouble); addEventListener('unhandledrejection', trouble);

$('rotate').textContent = TEXT.rotate;
view.resize();
loop.start();
loadArt(['valley', 'towers', 'depots', 'title']).then((art) => {
  if (!Object.keys(art).length) return;
  view.setArt(art, { towers: art.towers && cutSheet(art.towers, 3), depots: art.depots && cutSheet(art.depots, 4) });
  if (art.title) hud.setTitleArt(art.title);
});

// Hooks for smoke test and scenes.
window.__game = { get state() { return state; }, set state(s) { state = s; ui.resume = false; }, ui, hand, view, fx, step, act: (a) => applyAction(state, a), hud };
window.__smoke = () => {
  applyAction(state, { type: 'line', stops: ['d0', 't0'] });
  for (let i = 0; i < 60 * CONFIG.tickRate; i++) { step(state); fx.take(state._ev, state); }
  applyAction(state, { type: 'route', line: state.lines[0].id, stops: ['d0', 't0', 't3'] });
  for (let i = 0; i < 75 * CONFIG.tickRate; i++) { step(state); fx.take(state._ev, state); }
};
