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
import { applyCssTheme } from './theme.js';
import { pickAirport, pickRoute } from './picking.js';
import { routePanel, airportPanel, fleetBar, monthReport, movePanel } from './panels.js';

applyCssTheme();
const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
let state = saver.load() ?? createState();
let speed = 1;
let speedBeforeModal = 1;
let lastEventId = state.events.at(-1)?.id ?? 0;
let shownGameOver = false;
let errored = false; // after an unexpected error: no autosave until the player decides
let devOverlay = false;
let seenMonth = state.lastMonth?.no ?? 0;
let lastWeekShown = Math.floor(state.day / CONFIG.time.daysPerWeek);

// View-only state (selection, drag preview) – never saved.
const view = { gateWait: {}, selected: null, drag: null, confirmClose: false };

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
  if (result.ok && action.type === 'upgradeAirport') {
    ui.showToast(CONFIG.airports.upgrades[action.kind].name + ' ausgebaut');
    updatePanels();
    saver.save(state);
  }
  if (result.ok && action.type === 'movePlane') {
    ui.showToast(result.afterLanding ? 'Wechselt die Route nach der Landung.' : 'Flugzeug wird umgerüstet.');
  }
  if (result.ok && ['buyPlane', 'addPlane', 'unassignPlane', 'sellPlane', 'movePlane'].includes(action.type)) {
    updatePanels();
  }
  return result;
}

function select(sel) {
  view.selected = sel;
  view.confirmClose = false;
  if (!sel) ui.hideSide();
}

function newGame() {
  state = createState();
  lastWeekShown = 0;
  seenMonth = 0;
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
  hasCheckpoint: () => saver.hasCheckpoint(),
  onMark: () => saver.markCheckpoint(state),
  onRestore() {
    const point = saver.readCheckpoint();
    if (!point || !saver.save(point.state)) return false;
    state = point.state;
    lastWeekShown = Math.floor(state.day / CONFIG.time.daysPerWeek);
    lastEventId = state.events.at(-1)?.id ?? 0;
    seenMonth = state.lastMonth?.no ?? 0;
    shownGameOver = false;
    view.drag = null;
    select(null);
    fitToCities();
    updatePanels();
    updateHud();
    return true;
  },
  getState: () => state,
  onDevelop(id) {
    const result = dispatch({type: 'develop', id});
    if (result.ok) { saver.save(state); updatePanels(); }
    return result.ok;
  },
  onNewGame: newGame,
  onReport() {
    seenMonth = state.lastMonth?.no ?? 0;
    ui.setReportBadge(false);
    ui.openModal(...monthReport(state, { closeModal: () => ui.closeModal() }));
  },
  onToggleDev() { devOverlay = !devOverlay; if (!devOverlay) ui.setDev(null); },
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
    ['cash', money(state.cash), state.cash < 0 ? 'bad' : ''],
    ['', lw ? `${lw.profit >= 0 ? '+' : ''}${money(lw.profit)} / Woche` : '– / Woche', lw && lw.profit < 0 ? 'bad small' : 'small'],
    ['date', dateText()],
    ['rep', `${rep}`, rep < 25 ? 'bad' : ''],
    ['pax', int(state.stats.delivered)],
  ]);
}

function hintText() {
  const d = view.drag;
  if (d) {
    if (!d.target) return `Route ab ${CITY[d.from].name}: Ziehe zu einer anderen Stadt.`;
    if (!d.valid) return 'Diese Route gibt es schon';
    return `${CITY[d.from].name} → ${CITY[d.target].name} · ${int(distanceKm(d.from, d.target))} km · Eröffnung ${money(CONFIG.economy.routeOpenCost)}`;
  }
  if (view.selected) return null;
  if (state.routes.length === 0) return 'Ziehe mit dem Finger von Stadt zu Stadt. So eröffnest du eine Route.';
  if (!state.planes.some((p) => p.route !== null)) return 'Tippe auf deine Route. Setze dort ein Flugzeug ein.';
  if (state.routes.length === 1) return 'Tipp: Turboprops kosten weniger und eignen sich für kurze Routen.';
  if (state.hubs.length === 0 && state.cash >= CONFIG.network.hubCost) {
    const count = new Map();
    for (const r of state.routes) for (const c of [r.a, r.b]) count.set(c, (count.get(c) ?? 0) + 1);
    const junction = [...count].find(([, n]) => n >= CONFIG.network.hubMinRoutes);
    if (junction) return `Tipp: Tippe auf ${CITY[junction[0]].name}. Baue das Terminal aus, um einen Hub einzurichten.`;
  }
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
  openMove: (planeId) => ui.openModal(...movePanel(state, planeId, { dispatch, closeModal: ui.closeModal })),
};

function updatePanels() {
  const ground = {};
  for (const p of state.planes) {
    if (p.route !== null && p.mode === 'ground') ground[p.from] = (ground[p.from] ?? 0) + 1;
  }
  view.gateWait = {};
  for (const [city, count] of Object.entries(ground)) {
    view.gateWait[city] = Math.max(0, count - CONFIG.airports.baseGates - state.airports[city].upgrades.gates);
  }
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
    ? 'Deine Airline ist pleite. Die Kasse war an 2 Wochenenden in Folge negativ.'
    : 'Die Reputation ist auf 0 gefallen. Niemand fliegt mehr mit dir.';
  ui.openLockedModal(
    el('h2', {}, 'Game Over'),
    el('p', {}, why),
    el('p', { class: 'muted' }, `Durchgehalten bis ${dateText()} · ${int(state.stats.delivered)} Passagiere befördert · ${state.planes.length} Flugzeuge · ${state.routes.length} Routen`),
    ...(saver.hasCheckpoint() ? [ui.restoreButton(() => { shownGameOver = false; showGameOver(); })] : []),
    el('button', { class: 'btn wide accent', onclick: () => { ui.closeModal(); newGame(); } }, 'Neue Partie'),
  );
}

function updateReportBadge() {
  ui.setReportBadge((state.lastMonth?.no ?? 0) > seenMonth);
}

function showWeekChange() {
  const week = Math.floor(state.day / CONFIG.time.daysPerWeek);
  if (week === lastWeekShown) return;
  lastWeekShown = week;
  ui.showWeekBand(`Woche ${(week % CONFIG.time.weeksPerYear) + 1}`);
}

// Developer overlay: FPS and frame time (simulation + rendering).
const perf = { frames: 0, since: 0, fps: 0, simMs: 0, renderMs: 0 };
function updateDev(now) {
  perf.frames++;
  if (now - perf.since < 500) return;
  perf.fps = Math.round((perf.frames * 1000) / (now - perf.since));
  perf.frames = 0;
  perf.since = now;
  if (!devOverlay) return;
  const waiting = Object.values(state.airports).reduce((n, ap) => n + ap.waiting.length, 0);
  ui.setDev(`${perf.fps} FPS · Sim ${perf.simMs.toFixed(2)} ms · Render ${perf.renderMs.toFixed(2)} ms · `
    + `${state.planes.length} Flugzeuge · ${state.routes.length} Routen · ${waiting} Wartegruppen`);
}

let uiTimer = 0;
const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => speed,
  update: (dt) => {
    const t0 = performance.now();
    step(state, dt);
    perf.simMs = perf.simMs * 0.9 + (performance.now() - t0) * 0.1;
  },
  render: () => {
    const now = performance.now();
    if (now - uiTimer > 200) {
      uiTimer = now;
      updateHud();
      updatePanels();
      showEvents();
      showWeekChange();
      updateReportBadge();
      showGameOver();
    }
    renderer.draw(state, cam, view, now);
    perf.renderMs = perf.renderMs * 0.9 + (performance.now() - now) * 0.1;
    updateDev(now);
  },
});
loop.start();
if (state.day === 0 && state.routes.length === 0) ui.openHelp();

// Autosave + save and pause when the app goes to the background (important on iPad).
setInterval(() => { if (!errored) saver.save(state); }, CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (!errored) saver.save(state);
  speed = 0;
  speedBeforeModal = 0;
  ui.setSpeed(speed);
});

// Global error handling: pause, keep the last good save, let the player decide.
function onFatal(err) {
  console.error(err);
  if (errored) return;
  errored = true;
  speed = 0;
  ui.setSpeed(0);
  ui.openLockedModal(
    el('h2', {}, 'Etwas ist schiefgelaufen'),
    el('p', {}, 'Dein Spielstand ist gesichert.'),
    el('button', { class: 'btn wide accent', onclick: () => { errored = false; ui.closeModal(); } }, 'Weiterspielen'),
    el('button', { class: 'btn wide', onclick: () => {
      const restored = saver.load() ?? saver.loadBackup();
      if (restored) { state = restored; select(null); fitToCities(); }
      errored = false;
      ui.closeModal();
      ui.showToast(restored ? 'Letzter Stand geladen' : 'Kein gespeicherter Stand gefunden');
    } }, 'Letzten Stand laden'),
  );
}
window.addEventListener('error', (e) => onFatal(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => onFatal(e.reason));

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
