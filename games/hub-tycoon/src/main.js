// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createState, step, isOver } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { CITY, MAP_BOUNDS, distanceKm, pairKey } from './sim/geo.js';
import { money, int } from './sim/format.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, worldToScreen, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, el } from './ui.js';
import { pickAirport, pickRoute } from './picking.js';
import { routePanel, airportPanel, fleetBar } from './panels.js';

const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
let state = saver.load() ?? createState();
let speed = 1;
let speedBeforeModal = 1;
let lastEventId = state.events.at(-1)?.id ?? 0;
let shownGameOver = false;

// View-only state (selection, drag preview) – never saved.
const view = { selected: null, drag: null, confirmClose: false };

const C = CONFIG.camera;
const cam = createCamera({ zoom: 0.4, minZoom: C.minZoom, maxZoom: C.maxZoom, bounds: MAP_BOUNDS });

function fitToCities() {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const id of state.unlocked) {
    const c = CITY[id];
    minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x);
    minY = Math.min(minY, c.y); maxY = Math.max(maxY, c.y);
  }
  const usableW = cam.viewW - 2 * C.fitPadding - C.fitRight;
  const usableH = cam.viewH - C.hudTop - C.hudBottom - 2 * C.fitPadding;
  cam.zoom = Math.max(C.minZoom, Math.min(C.maxZoom, Math.min(usableW / (maxX - minX), usableH / (maxY - minY))));
  cam.x = (minX + maxX) / 2 + C.fitRight / 2 / cam.zoom;
  cam.y = (minY + maxY) / 2 - (C.hudTop - C.hudBottom) / 2 / cam.zoom;
}

const renderer = createRenderer(canvas);
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.resize(w, h);
  setViewport(cam, w, h);
}
window.addEventListener('resize', resize);
resize();
fitToCities();

function dispatch(action) {
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  if (result.ok && action.type === 'closeRoute') select(null);
  return result;
}

function select(sel) {
  view.selected = sel;
  view.confirmClose = false;
  if (!sel) ui.hideSide();
}

function newGame() {
  state = createState();
  lastEventId = 0;
  shownGameOver = false;
  select(null);
  saver.save(state);
  fitToCities();
}

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { speed = s; ui.setSpeed(speed); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    ui.setSpeed(speed);
  },
  onNewGame: newGame,
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { state = saver.importCode(code); saver.save(state); select(null); fitToCities(); return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
});
ui.setSpeed(speed);

attachInput(canvas, {
  onTap(x, y) {
    const ap = pickAirport(state, cam, x, y);
    if (ap) { select({ kind: 'airport', id: ap }); return; }
    const r = pickRoute(state, cam, x, y);
    if (r !== null) { select({ kind: 'route', id: r }); return; }
    select(null);
  },
  onDragStart(x, y) {
    const from = pickAirport(state, cam, x, y);
    if (!from || isOver(state)) return false;
    const w = screenToWorld(cam, x, y);
    view.drag = { from, target: null, wx: w.x, wy: w.y, valid: true };
    return true;
  },
  onDragMove(x, y) {
    const d = view.drag;
    if (!d) return;
    const w = screenToWorld(cam, x, y);
    d.wx = w.x; d.wy = w.y;
    const t = pickAirport(state, cam, x, y, CONFIG.ui.airportHitPx * 1.3);
    d.target = t && t !== d.from ? t : null;
    d.valid = !d.target || !state.routes.some((r) => pairKey(r.a, r.b) === pairKey(d.from, d.target));
  },
  onDragEnd() {
    const d = view.drag;
    view.drag = null;
    if (!d?.target) return;
    const r = dispatch({ type: 'openRoute', a: d.from, b: d.target });
    if (r.ok) select({ kind: 'route', id: r.routeId });
  },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

function dateText() {
  const d = Math.floor(state.day);
  const week = Math.floor(d / CONFIG.time.daysPerWeek);
  const year = Math.floor(week / CONFIG.time.weeksPerYear);
  return `Jahr ${year + 1} · Woche ${(week % CONFIG.time.weeksPerYear) + 1}`;
}

function updateHud() {
  const lw = state.lastWeek;
  const rep = Math.round(state.reputation);
  ui.setResources([
    ['💶', money(state.cash), state.cash < 0 ? 'bad' : ''],
    ['', lw ? `${lw.profit >= 0 ? '+' : ''}${money(lw.profit)} / Woche` : '– / Woche', lw && lw.profit < 0 ? 'bad small' : 'small'],
    ['📅', dateText()],
    ['★', `${rep}`, rep < 25 ? 'bad' : ''],
    ['👥', int(state.stats.delivered)],
  ]);
}

function hintText() {
  const d = view.drag;
  if (d) {
    if (!d.target) return `Route ab ${CITY[d.from].name}: zu einer anderen Stadt ziehen`;
    if (!d.valid) return 'Diese Route gibt es schon';
    return `${CITY[d.from].name} → ${CITY[d.target].name} · ${int(distanceKm(d.from, d.target))} km · Eröffnung ${money(CONFIG.economy.routeOpenCost)}`;
  }
  if (state.routes.length === 0) return 'Ziehe mit dem Finger von einer Stadt zu einer anderen, um eine Route zu eröffnen.';
  if (!state.planes.some((p) => p.route !== null)) return 'Tippe auf deine Route und setze ein Flugzeug ein.';
  return null;
}

/** Screen x of the selected object – the panel opens on the opposite side. */
function selectionScreenX(s) {
  if (s.kind === 'airport') return worldToScreen(cam, CITY[s.id].x, 0).x;
  const r = state.routes.find((q) => q.id === s.id);
  if (!r) return 0;
  return worldToScreen(cam, (CITY[r.a].x + CITY[r.b].x) / 2, 0).x;
}

const panelCtx = {
  dispatch,
  close: () => select(null),
  askClose: () => { view.confirmClose = true; },
};

function updatePanels() {
  const s = view.selected;
  let panel = null;
  if (s?.kind === 'route') panel = routePanel(state, s.id, { ...panelCtx, confirmClose: view.confirmClose });
  else if (s?.kind === 'airport') panel = airportPanel(state, s.id, panelCtx);
  if (panel) ui.showSide(...panel, selectionScreenX(s) > cam.viewW * 0.55 ? 'left' : 'right');
  else if (s) select(null);
  ui.setFleet(...fleetBar(state, panelCtx));
  ui.setHint(hintText());
}

function showEvents() {
  for (const e of state.events) {
    if (e.id <= lastEventId) continue;
    lastEventId = e.id;
    ui.showToast(e.text);
  }
}

function showGameOver() {
  if (!isOver(state) || shownGameOver) return;
  shownGameOver = true;
  saver.save(state);
  const why = state.over.reason === 'bankrupt'
    ? 'Die Airline ist pleite – zwei Wochen in Folge im Minus.'
    : 'Die Reputation ist auf null gefallen – niemand will mehr mit uns fliegen.';
  ui.openLockedModal(
    el('h2', {}, 'Game Over'),
    el('p', {}, why),
    el('p', { class: 'muted' }, `Durchgehalten bis ${dateText()} · ${int(state.stats.delivered)} Passagiere befördert · ${state.planes.length} Flugzeuge · ${state.routes.length} Routen`),
    el('button', { class: 'btn wide accent', onclick: () => { ui.closeModal(); newGame(); } }, 'Neue Partie'),
  );
}

let uiTimer = 0;
const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => speed,
  update: (dt) => step(state, dt),
  render: () => {
    const now = performance.now();
    if (now - uiTimer > 200) {
      uiTimer = now;
      updateHud();
      updatePanels();
      showEvents();
      showGameOver();
    }
    renderer.draw(state, cam, view, now);
  },
});
loop.start();
if (state.day === 0 && state.routes.length === 0) ui.openHelp();

// Autosave + save when the app goes to the background (important on iPad).
setInterval(() => saver.save(state), CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saver.save(state);
});

// Debug/smoke hook (used by scripts/smoke.mjs). Keep side-effect free for players.
window.__game = { get state() { return state; }, dispatch, cam, view, select };
window.__smoke = () => {
  ui.closeModal();
  if (state.routes.length > 0) return;
  for (const [a, b, n] of [['LON', 'PAR', 1], ['LON', 'MAD', 1], ['PAR', 'ROM', 1]]) {
    const r = dispatch({ type: 'openRoute', a, b });
    for (let i = 0; i < n; i++) dispatch({ type: 'addPlane', routeId: r.routeId });
  }
  const dt = 1 / CONFIG.sim.tickRate;
  for (let i = 0; i < 12 * CONFIG.time.secondsPerDay * CONFIG.sim.tickRate; i++) step(state, dt);
  select({ kind: 'route', id: state.routes[0].id });
};
