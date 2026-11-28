// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createState, step } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
let state = saver.load() ?? createState();
let speed = 1;
let speedBeforeModal = 1;

const T = CONFIG.world.tile;
const cam = createCamera({
  x: (state.world.cols * T) / 2,
  y: (state.world.rows * T) / 2,
  zoom: CONFIG.camera.startZoom,
  minZoom: CONFIG.camera.minZoom,
  maxZoom: CONFIG.camera.maxZoom,
  bounds: { minX: 0, minY: 0, maxX: state.world.cols * T, maxY: state.world.rows * T },
});

const renderer = createRenderer(canvas);
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.resize(w, h);
  setViewport(cam, w, h);
}
window.addEventListener('resize', resize);
resize();

function dispatch(action) {
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  return result;
}

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { speed = s; ui.setSpeed(speed); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    ui.setSpeed(speed);
  },
  onNewGame() { state = createState(); saver.save(state); },
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { state = saver.importCode(code); saver.save(state); return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
});
ui.setSpeed(speed);

attachInput(canvas, {
  onTap(x, y) {
    const w = screenToWorld(cam, x, y);
    dispatch({ type: 'toggleMarker', col: Math.floor(w.x / T), row: Math.floor(w.y / T) });
  },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => speed,
  update: (dt) => step(state, dt),
  render: (alpha) => {
    ui.setResources([['⏱', `${Math.floor(state.time)} s`], ['◆', state.markers.length]]);
    renderer.draw(state, cam, alpha);
  },
});
loop.start();

// Autosave + save when the app goes to the background (important on iPad).
setInterval(() => saver.save(state), CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saver.save(state);
});

// Debug/smoke hook (used by scripts/smoke.mjs). Keep side-effect free for players.
window.__game = { get state() { return state; }, dispatch, cam };
