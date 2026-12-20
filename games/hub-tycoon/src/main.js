// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createNewGame, step, isOver, routeById } from './sim/state.js';
import { applyAction, routeOpeningCost, routeOpeningReason } from './sim/actions.js';
import { featureUnlocked, nextMilestone } from './sim/progress.js';
import { CITY, MAP_BOUNDS, ATLANTIC_BOUNDS, crossesAtlantic, distanceKm, pairKey } from './sim/geo.js';
import { money, int, clock } from './sim/format.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, worldToScreen, panBy, zoomAt, nearEdge } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, el } from './ui.js';
import { applyCssTheme } from './theme.js';
import { pickAirport, pickRoute } from './picking.js';
import { routePanel, airportPanel, fleetBar, movePanel, acquisitionPanel, hangarPanel } from './panels.js';
import { monthReport, yearReport, developmentPanel, reputationPanel, scenarioResult, financePanel, companyPanel } from './report-panels.js';
import { pricePanel } from './price-panel.js';
import { canServe, idlePlaneFor, planeName } from './sim/fleet.js';
import { dropForecast, dropLine, dropNotice } from './sim/route-forecast.js';
import { bestStars, scenarioFor, scenarioIndex, scenarioProgress, unlockedAfterScenario } from './sim/scenarios.js';
import { bankruptcyWarning, companyValueBreakdown } from './sim/finance.js';
import { rivalNotice } from './sim/competition.js';
import { openingGoal } from './sim/early-game.js';
import { arrivalCoveredByNotice, cityArrivalText, cityNotice } from './sim/city-rhythm.js';
import { advanceTutorial, tutorialCities, tutorialGesture, tutorialStep, tutorialSteps, tutorialTarget, tutorialText } from './tutorial.js';

applyCssTheme();
const canvas = document.getElementById('game');
const saver = createSaver(GAME.slug);
const loaded = saver.load();
let state = loaded ?? createNewGame();
let started = Boolean(loaded);
const endTutorial = CONFIG.tutorial.steps.length;
const meta = saver.loadMeta({ step: loaded ? endTutorial : 0 });
if (!Number.isInteger(meta.step) || meta.step < 0 || meta.step > endTutorial) meta.step = endTutorial;
if (!loaded && meta.step < endTutorial) meta.step = 0;
const lastScenario = Object.keys(CONFIG.scenarios).length - 1;
function restoreCampaignAccess() {
  const index = Math.max(scenarioIndex(state.mode),
    Number.isInteger(meta.unlockedScenario) ? Math.max(0, Math.min(lastScenario, meta.unlockedScenario)) : 0);
  meta.unlockedScenario = unlockedAfterScenario(index, state.mode, state.over?.stars ?? 0);
}
restoreCampaignAccess();
saver.saveMeta(meta);

function openAccounts(period = 'month') {
  const ctx = { closeModal: () => ui.closeModal(), show: openAccounts };
  const content = period === 'month' ? monthReport(state, ctx) : yearReport(state, ctx, period === 'closed');
  ui.openModal(...content);
}

function tutorialPaused() {
  const event = tutorialStep(meta, state)?.event;
  if (!event) return false;
  return state.routes.length === 0;
}

function advance(event) {
  if (!advanceTutorial(meta, state, event)) return;
  saver.save(state);
  saver.saveMeta(meta);
  refreshSpeed();
}

function resetTutorial(step) {
  meta.step = step;
  gestureTouchedStep = -1;
  view.gesture = null;
  saver.saveMeta(meta);
  refreshSpeed();
}

function refreshSpeed() {
  const paused = tutorialPaused();
  ui.setSpeed(paused ? 0 : speed, paused);
}
let speed = 1;
let speedBeforeModal = 1;
let lastEventId = state.events.at(-1)?.id ?? 0;
let shownGameOver = isOver(state);
let errored = false; // after an unexpected error: no autosave until the player decides
let devOverlay = false;
let seenMonth = state.lastMonth?.no ?? 0;
let lastWeekShown = Math.floor(state.day / CONFIG.time.daysPerWeek);

// View-only state (selection, drag preview) – never saved.
const view = { selected: null, drag: null, planeDrag: null, confirmClose: false, panelSide: null, gesture: null };
// The tutorial finger shows each step's gesture until the first touch on the map in that step (Art 16.12.).
let gestureTouchedStep = -1;
canvas.addEventListener('pointerdown', () => { gestureTouchedStep = meta.step; view.gesture = null; });

const C = CONFIG.camera;
const cam = createCamera({ zoom: 0.4, minZoom: C.minZoom, maxZoom: C.maxZoom, bounds: MAP_BOUNDS });

function fitToCities(cities = state.unlocked, hudTop = C.hudTop, hudBottom = C.hudBottom, fitRight = C.fitRight) {
  const atlantic = state.mode === 'transatlantic';
  cam.bounds = atlantic ? ATLANTIC_BOUNDS : MAP_BOUNDS;
  cam.minZoom = atlantic ? C.atlanticMinZoom : C.minZoom;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const id of cities) {
    const c = CITY[id];
    minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x);
    minY = Math.min(minY, c.y); maxY = Math.max(maxY, c.y);
  }
  // Before the first route the view leaves room around the start cities: coasts and seas frame them (Art 09.12.).
  const edge = state.routes.length ? 0 : C.startEdge;
  const usableW = cam.viewW - 2 * Math.max(C.fitPadding, edge * cam.viewW) - fitRight;
  const usableH = cam.viewH - hudTop - hudBottom - 2 * Math.max(C.fitPadding, edge * cam.viewH);
  cam.zoom = Math.max(cam.minZoom, Math.min(C.maxZoom, Math.min(usableW / (maxX - minX), usableH / (maxY - minY))));
  cam.x = (minX + maxX) / 2 + fitRight / 2 / cam.zoom;
  cam.y = (minY + maxY) / 2 - (hudTop - hudBottom) / 2 / cam.zoom;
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
  if (action.type === 'openRoute' && tutorialStep(meta, state) && !state.routes.length
    && pairKey(action.a, action.b) !== pairKey(...tutorialCities(state))) {
    const [from, to] = tutorialCities(state);
    const reason = 'Ziehe für das Tutorial von ' + CITY[from].name + ' nach ' + CITY[to].name + '.';
    ui.showToast(reason);
    return { ok: false, reason };
  }
  const result = applyAction(state, action);
  if (!result.ok && result.reason) ui.showToast(result.reason);
  if (result.ok && action.type === 'closeRoute') {
    select(null);
    if (!state.routes.length && tutorialStep(meta, state)) resetTutorial(0);
  }
  if (result.ok && action.type === 'openRoute') {
    // A free aircraft in the hangar starts on the new route at once.
    const route = routeById(state, result.routeId);
    const idle = idlePlaneFor(state, route);
    if (idle) applyAction(state, { type: 'assignPlane', routeId: route.id, planeId: idle.id });
    advance('route');
  }
  if (result.ok && action.type === 'upgradeAirport') {
    ui.showToast(CONFIG.airports.upgrades[action.kind].name + ' ausgebaut');
    updatePanels();
    saver.save(state);
  }
  if (result.ok && action.type === 'movePlane') {
    ui.showToast(result.afterLanding ? 'Wechselt die Route nach der Landung.' : 'Flugzeug wird umgerüstet.');
  }
  if (result.ok && action.type === 'unassignPlane') {
    ui.showToast(result.afterLanding ? 'Geht nach der Landung in den Hangar.' : 'Steht im Hangar. Ziehe es von dort auf eine Route.');
  }
  if (result.ok && ['buyPlane', 'addPlane', 'assignPlane', 'unassignPlane', 'sellPlane', 'movePlane'].includes(action.type)) {
    updatePanels();
  }
  return result;
}

function select(sel) {
  view.selected = sel;
  view.confirmClose = false;
  if (!sel) { view.panelSide = null; ui.hideSide(); }
  else if (sel.kind === 'route') {
    const route = state.routes.find(r => r.id === sel.id);
    if (route) fitToCities([route.a, route.b], C.hudTop, C.hudBottom, C.panelFitRight);
  }
}

function newGame(mode, profile = state.profile) {
  started = true;
  speed = 1;
  state = createNewGame(mode, undefined, profile);
  if (scenarioFor(mode) || meta.step < endTutorial) resetTutorial(0);
  lastWeekShown = 0;
  seenMonth = 0;
  lastEventId = 0;
  shownGameOver = false;
  select(null);
  saver.save(state);
  fitToCities();
}

const ui = createUI(document.getElementById('ui'), {
  onSpeed(s) { if (!tutorialPaused()) speed = s; refreshSpeed(); },
  onModal(open) {
    if (open) { speedBeforeModal = speed; speed = 0; } else { speed = speedBeforeModal; }
    refreshSpeed();
  },
  onTutorialContinue() { advance(tutorialStep(meta, state)?.event); },
  onTutorialSkip() { resetTutorial(endTutorial); },
  onTutorialRestart() { select(null); fitToCities(); resetTutorial(0); },
  onNewGame(mode, profile) { newGame(mode, profile); refreshSpeed(); },
  sessionInfo: () => ({ started, canResume: started && !isOver(state),
    progress: dateText() + ' · ' + (scenarioFor(state.mode)?.name ?? 'Freies Spiel'),
    unlockedScenario: meta.unlockedScenario, stars: meta.stars ?? {} }),
  debugEnabled: () => devOverlay,
  onDevelopment: openDevelopment,
  onLens,
  onCityNotice(city) {
    const destination = city.open && state.airports[city.id]?.connection?.dest;
    if (destination) {
      fitToCities([city.id, destination], C.cityNoticeTop);
      select({ kind: 'airport', id: city.id });
    } else {
      fitToCities([...state.unlocked, city.id], C.cityNoticeTop);
    }
  },
  onRivalNotice({ a, b }) {
    const route = state.routes.find(r => pairKey(r.a, r.b) === pairKey(a, b));
    fitToCities([a, b], C.cityNoticeTop);
    select(route ? { kind: 'route', id: route.id } : null);
  },
  onFinance() { openFinance(false); },
  onCompany() { ui.openModal(...companyPanel(state, meta.freeCompanyBest, ui.closeModal)); },
  onReputation() { ui.openModal(...reputationPanel(state, ui.closeModal)); },
  onReport() {
    seenMonth = state.lastMonth?.no ?? 0;
    ui.setReportBadge(false);
    openAccounts();
  },
  onToggleDev() { devOverlay = !devOverlay; if (!devOverlay) ui.setDev(null); },
  getExportCode: () => saver.exportCode(state),
  onImport(code) {
    try { state = saver.importCode(code); restoreCampaignAccess(); started = true; shownGameOver = false; resetTutorial(endTutorial); saver.save(state); select(null); fitToCities(); return null; }
    catch (e) { return e.message || 'Code ungültig'; }
  },
});
refreshSpeed();

attachInput(canvas, {
  onTap(x, y) {
    const ap = pickAirport(state, cam, x, y);
    if (ap) {
      select({ kind: 'airport', id: ap });
      advance('watch');
      return;
    }
    const w = screenToWorld(cam, x, y);
    const queueCity = renderer.pickQueue(w.x, w.y);
    if (queueCity) {
      select({ kind: 'airport', id: queueCity });
      advance('watch');
      return;
    }
    const r = pickRoute(state, cam, x, y);
    if (r !== null) {
      select({ kind: 'route', id: r });
      advance('watch');
      return;
    }
    select(null);
  },
  onDragStart(x, y) {
    if (isOver(state)) return false;
    const from = pickAirport(state, cam, x, y);
    // An aircraft closer to the finger than the city centre is picked up instead of drawing a route.
    const plane = renderer.pickPlane(state, cam, x, y);
    const city = from && worldToScreen(cam, CITY[from].x, CITY[from].y);
    if (plane && (!city || plane.d < Math.hypot(city.x - x, city.y - y))) {
      startPlaneDrag(state.planes.find((p) => p.id === plane.id), x, y);
      return true;
    }
    if (!from) return false;
    const w = screenToWorld(cam, x, y);
    view.drag = { from, target: null, wx: w.x, wy: w.y, valid: true };
    return true;
  },
  onDragMove(x, y) {
    if (view.planeDrag) { movePlaneDrag(x, y); showPlaneDragHint(); return; }
    const d = view.drag;
    if (!d) return;
    // Transatlantik: dragging a feeder out of the Europe view shows the ocean, so the far city is in reach.
    if (state.mode === 'transatlantic' && nearEdge(cam, x, y, C.lensEdgePx) && !americaOnScreen()) {
      fitToCities();
      d.jumpedAt = performance.now();
    }
    const w = screenToWorld(cam, x, y);
    d.wx = w.x; d.wy = w.y;
    const t = pickAirport(state, cam, x, y, CONFIG.ui.airportHitPx * 1.3);
    d.target = t && t !== d.from ? t : null;
    d.valid = !d.target || !state.routes.some((r) => pairKey(r.a, r.b) === pairKey(d.from, d.target));
  },
  onDragEnd() {
    if (view.planeDrag) { endPlaneDrag(); return; }
    const d = view.drag;
    view.drag = null;
    if (d?.target) openRoute(d.from, d.target);
  },
  onPan: (dx, dy) => panBy(cam, dx, dy),
  onZoom: (x, y, f) => zoomAt(cam, x, y, f),
});

/**
 * Aircraft drag (HT-103): from the map onto another route (it changes after landing),
 * or from the hangar in the fleet bar onto a route (it starts there). `plane` null = the hangar.
 */
function startPlaneDrag(plane, x, y) {
  const hangar = plane === null;
  const first = plane ?? state.planes.find((p) => p.route === null);
  if (!first) return;
  const w = screenToWorld(cam, x, y);
  view.planeDrag = { hangar, planeId: first.id, type: first.type, wx: w.x, wy: w.y, target: null, forecast: null };
  showPlaneDragHint();
}

function movePlaneDrag(x, y) {
  const d = view.planeDrag;
  const w = screenToWorld(cam, x, y);
  d.wx = w.x; d.wy = w.y;
  const route = routeById(state, pickRoute(state, cam, x, y, CONFIG.ui.planeHitPx));
  d.target = route?.id ?? null;
  if (!route) { d.forecast = null; return; }
  const plane = (d.hangar && idlePlaneFor(state, route)) || state.planes.find((p) => p.id === d.planeId);
  if (!plane) { d.forecast = null; return; }
  d.planeId = plane.id;
  d.type = plane.type;
  d.forecast = dropForecast(state, route, plane);
}

/** The drag hint follows the finger at once, also over a city notice or the tutorial. */
function showPlaneDragHint() {
  if (view.planeDrag) ui.setHint(planeDragHint());
}

function endPlaneDrag() {
  const d = view.planeDrag;
  view.planeDrag = null;
  if (!d.forecast || d.forecast.reason) return;
  const action = d.hangar ? { type: 'assignPlane', routeId: d.target, planeId: d.planeId } : { type: 'movePlane', planeId: d.planeId, routeId: d.target };
  const result = dispatch(action);
  if (!result.ok) return;
  saver.save(state);
  // No route panel here: it would cover the map and the next plane to drag.
  const plane = state.planes.find((p) => p.id === d.planeId);
  ui.showToast(dropNotice(plane, routeById(state, d.target), result.afterLanding),
    { action: { label: 'Route ›', onTap: () => select({ kind: 'route', id: d.target }) } });
}

/** The fleet bar hands over a finger on the hangar: the drag continues on the map. */
function grabHangar(e) {
  if (isOver(state) || !state.planes.some((p) => p.route === null)) return;
  e.preventDefault();
  const at = (ev) => { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  startPlaneDrag(null, ...at(e));
  // Window listeners: the fleet bar may be rebuilt while the finger moves.
  const move = (ev) => { if (ev.pointerId === e.pointerId && view.planeDrag) { movePlaneDrag(...at(ev)); showPlaneDragHint(); } };
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    if (!view.planeDrag) return;
    if (ev.type === 'pointercancel') view.planeDrag = null;
    else endPlaneDrag();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

function planeDragHint() {
  const d = view.planeDrag;
  const plane = state.planes.find((p) => p.id === d.planeId);
  const name = `„${planeName(plane)}“`;
  if (!d.forecast) return d.hangar ? `${name} aus dem Hangar: Ziehe auf eine Route.` : `${name}: Ziehe auf eine andere Route. Es wechselt nach der Landung.`;
  if (d.forecast.reason) return d.forecast.reason;
  return dropLine(routeById(state, d.target), d.forecast);
}

function dateText() {
  const { day, hour } = clock(state.day);
  return `Tag ${day} · ${hour} Uhr`;
}

/** Transatlantik: Europe's feeders are small on the ocean map. The lens jumps between Europe and the whole map. */
function europeCities() {
  const gateway = scenarioFor(state.mode).cities[0];
  return state.unlocked.filter(id => !crossesAtlantic(id, gateway));
}

function americaOnScreen() {
  const europe = europeCities();
  return state.unlocked.some((id) => {
    if (europe.includes(id)) return false;
    const at = worldToScreen(cam, CITY[id].x, CITY[id].y);
    return at.x >= 0 && at.x <= cam.viewW && at.y >= 0 && at.y <= cam.viewH;
  });
}

function onLens() {
  if (americaOnScreen()) fitToCities(europeCities(), C.cityNoticeTop); // the goal card stays visible in this chapter
  else fitToCities();
}

function updateHud(notice = cityNotice(state)) {
  ui.setLens(state.mode === 'transatlantic' && started ? { europe: americaOnScreen(), transfers: state.lastWeek?.transfers ?? 0 } : null);
  const lw = state.lastWeek;
  const rep = Math.round(state.reputation);
  const warning = bankruptcyWarning(state);
  ui.setScenario(isOver(state) ? null : scenarioProgress(state), notice, rivalNotice(state));
  if (started && !scenarioFor(state.mode) && state.company.best > (meta.freeCompanyBest ?? 0)) {
    meta.freeCompanyBest = state.company.best;
    saver.saveMeta(meta);
  }
  // Three things in the top bar (Gesellschafter 20.12.): account, profit, goal. A chapter shows its goal in the card below.
  const goal = scenarioFor(state.mode) ? null : nextMilestone(state);
  ui.setResources([
    ['cash', money(state.cash), state.cash < 0 ? 'bad' : '', warning],
    ['profit', lw ? `${lw.profit >= 0 ? '+' : '−'}${money(Math.abs(lw.profit))}` : '–', lw && lw.profit < 0 ? 'bad' : ''],
    ...(goal ? [['pax', int(state.stats.delivered) + ' / ' + int(goal.passengers)]] : []),
    // The reputation only speaks up when it is in danger.
    ...(rep < CONFIG.ui.reputationWarn ? [['rep', `${rep}`, 'bad']] : []),
  ]);
  return warning;
}

function hintText() {
  if (view.planeDrag) return planeDragHint();
  const d = view.drag;
  if (d) {
    if (!d.target) return `Route ab ${CITY[d.from].name}: Ziehe zu einer anderen Stadt.`;
    if (!d.valid) return 'Diese Route gibt es schon';
    return `${CITY[d.from].name} → ${CITY[d.target].name} · ${int(distanceKm(d.from, d.target))} km · Eröffnung ${money(routeOpeningCost(state))}`;
  }
  if (view.selected) return null;
  const goal = openingGoal(state);
  if (goal === 'route') return 'Erstes Ziel · Ziehe eine Route zwischen zwei Städten.';
  if (goal === 'assign') return 'Dein Turboprop wartet im Hangar. Ziehe ihn von unten auf die Route oder tippe auf die Route.';
  if (goal === 'firstFlight') return 'Dein erster Flug ist unterwegs. Jede Landung bringt Geld in die Kasse.';
  if (goal === 'save') return 'Nächstes Ziel · Spare ' + money(CONFIG.planes[CONFIG.earlyGame.aircraft].price) + ' für ein zweites Flugzeug.';
  if (goal === 'secondPlane') return 'Du hast genug Geld. Ziehe eine zweite Route und setze ein zweites Flugzeug ein.';
  if (scenarioFor(state.mode) && state.planes.some((plane) => plane.route !== null)) return null;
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

/** Open a route (drag or the ring offer in the airport panel) and show its panel. */
function openRoute(a, b) {
  const opened = dispatch({ type: 'openRoute', a, b });
  if (!opened.ok) return;
  saver.save(state);
  select({ kind: 'route', id: opened.routeId });
}

const panelCtx = {
  dispatch,
  openRoute,
  close: () => select(null),
  openPrice(routeId) {
    const route = routeById(state, routeId);
    if (!route) return;
    ui.openModal(...pricePanel(state, route, {
      apply(price) {
        if (!dispatch({ type: 'setPrice', routeId, price }).ok) return;
        saver.save(state);
        ui.closeModal();
      },
      close: ui.closeModal,
    }));
  },
  askClose: () => { view.confirmClose = true; },
  openMove: (planeId) => ui.openModal(...movePanel(state, planeId, { dispatch, closeModal: ui.closeModal })),
  openAcquisition(intent) {
    // From the fleet bar the aircraft goes to the route that is selected on the map, if it can fly there.
    const shown = intent.type === 'buyPlane' && view.selected?.kind === 'route' ? routeById(state, view.selected.id) : null;
    const action = shown && canServe(shown, CONFIG.planes[intent.planeType]) ? { ...intent, type: 'addPlane', routeId: shown.id } : intent;
    ui.openModal(...acquisitionPanel(state, action, {
      pick: (routeId) => panelCtx.openAcquisition({ type: 'addPlane', routeId, planeType: action.planeType }),
      choose(leased) {
        if (dispatch({ ...action, leased }).ok) {
          saver.save(state);
          ui.closeModal();
          ui.showToast(leased ? 'Leasingvertrag abgeschlossen' : 'Flugzeug gekauft');
        }
      },
      close: ui.closeModal,
    }));
  },
  retirePlane(plane) {
    const sell = () => {
      if (!dispatch({ type: 'sellPlane', planeId: plane.id }).ok) return;
      saver.save(state);
      ui.closeModal();
    };
    if (!plane.leased) { sell(); return; }
    ui.openModal(el('h2', {}, 'Leasingflugzeug zurückgeben?'),
      el('p', {}, 'Die Tagesrate entfällt. Du erhältst bei der Rückgabe kein Geld.'),
      el('button', { class: 'btn wide accent', onclick: sell }, 'Jetzt zurückgeben'),
      el('button', { class: 'btn wide', onclick: ui.closeModal }, 'Abbrechen'));
  },
  grabHangar,
  openHangar() {
    ui.openModal(...hangarPanel(state, panelCtx.retirePlane, ui.closeModal));
  },
};

function updatePanels() {
  const s = view.selected;
  let panel = null;
  if (s?.kind === 'route') panel = routePanel(state, s.id, { ...panelCtx, confirmClose: view.confirmClose });
  else if (s?.kind === 'airport') panel = airportPanel(state, s.id, panelCtx);
  view.panelSide = panel ? (selectionScreenX(s) > cam.viewW * 0.55 ? 'left' : 'right') : null;
  if (panel) ui.showSide(...panel, view.panelSide);
  else if (s) select(null);
  ui.setFleet(...fleetBar(state, panelCtx));
  // One message at the top: a city notice replaces the hint line.
  ui.setHint(view.planeDrag ? planeDragHint() : state.mode === 'transatlantic' || tutorialStep(meta, state) || cityNotice(state) ? null : hintText());
}

function updateTutorial() {
  const step = tutorialStep(meta, state);
  const target = tutorialTarget(meta, state);
  const text = tutorialText(meta, state);
  const points = target?.cities.map((id) => worldToScreen(cam, CITY[id].x, CITY[id].y));
  const shown = ui.showTutorial(text, meta.step, null, points, step?.event === 'watch', tutorialSteps(state).length);
  const gesture = shown && gestureTouchedStep !== meta.step ? tutorialGesture(meta, state) : null;
  if (!gesture) view.gesture = null;
  else if (view.gesture?.step !== meta.step) view.gesture = { ...gesture, step: meta.step, since: performance.now() };
}

/** A new city must be visible: show the whole network when it appears under the HUD or outside the screen. */
function showNewCity(id) {
  if (view.drag || !state.unlocked.includes(id)) return;
  const at = worldToScreen(cam, CITY[id].x, CITY[id].y);
  const m = C.cityMargin;
  if (at.x < m || at.x > cam.viewW - m || at.y < C.hudTop + m || at.y > cam.viewH - C.hudBottom - m) fitToCities();
}

function showEvents(notice) {
  for (const e of state.events) {
    if (e.id <= lastEventId) continue;
    lastEventId = e.id;
    if (e.cityId && !e.kind) showNewCity(e.cityId);
    const praise = e.kind === 'milestone' || e.kind === 'bonus';
    if (praise || !arrivalCoveredByNotice(notice, e.cityId)) ui.showToast(e.text, { cityId: e.cityId, praise });
  }
}

// Landings that already sent their coin: aircraft id -> day of the landing.
const coinSent = new Map();
let coinState = null;

/** Every paid landing sends one coin from its city to the cash display. */
function showLandings() {
  const fresh = coinState !== state; // a new or loaded game starts without old coins
  coinState = state;
  if (fresh) coinSent.clear();
  let coins = 0;
  for (const plane of state.planes) {
    if (plane.route === null || plane.mode !== 'ground' || !(plane.lastRevenue > 0)) continue;
    if (coinSent.get(plane.id) === plane.groundSince) continue;
    coinSent.set(plane.id, plane.groundSince);
    if (fresh || speed === 0 || coins >= CONFIG.ui.coinsPerUpdate) continue;
    coins += 1;
    const city = CITY[plane.from];
    const at = worldToScreen(cam, city.x, city.y);
    if (at.x >= 0 && at.y >= 0 && at.x <= cam.viewW && at.y <= cam.viewH) ui.flyCoin(at.x, at.y);
  }
}

function showGameOver() {
  if (!isOver(state) || shownGameOver) return;
  shownGameOver = true;
  saver.save(state);
  const why = state.over.reason === 'bankrupt'
    ? 'Deine Airline ist pleite. Die Kasse war bei ' + CONFIG.economy.bankruptWeeks + ' Tagesabschlüssen in Folge negativ.'
    : 'Die Reputation ist auf 0 gefallen. Niemand fliegt mehr mit dir.';
  const progress = scenarioProgress(state);
  if (progress) {
    const completed = state.over.reason === 'scenario';
    if (!completed) progress.stars = 0;
    const mode = state.mode;
    const modes = Object.keys(CONFIG.scenarios);
    const index = scenarioIndex(mode);
    meta.unlockedScenario = unlockedAfterScenario(meta.unlockedScenario, mode, progress.stars);
    meta.stars = bestStars(meta.stars, mode, progress.stars);
    saver.saveMeta(meta);
    const next = modes[index + 1];
    const restart = (choice) => { ui.closeModal(); newGame(choice); refreshSpeed(); };
    ui.openLockedModal(...scenarioResult(state, progress, {
      retry: () => restart(mode),
      next: next && index < meta.unlockedScenario ? () => restart(next) : null,
      nextName: next ? CONFIG.scenarios[next].name : null,
      loss: completed ? null : why,
      career: ui.openScenarios,
    }));
    return;
  }
  ui.openLockedModal(
    el('h2', {}, 'Game Over'),
    el('p', {}, why),
    el('p', {}, 'Unternehmenswert am Ende: ' + money(companyValueBreakdown(state).total)),
    el('p', { class: 'muted' }, 'Dein Bestwert im Freien Spiel: ' + money(meta.freeCompanyBest ?? state.company.best)),
    el('p', { class: 'muted' }, `Durchgehalten bis ${dateText()} · ${int(state.stats.delivered)} Passagiere befördert · ${state.planes.length} Flugzeuge · ${state.routes.length} Routen`),
    el('button', { class: 'btn wide accent', onclick: ui.openMenu }, 'Hauptmenü'),
  );
}

function openFinance(confirm) {
  const forecast = updateHud();
  ui.openModal(...financePanel(state, {
    confirm, forecast,
    close: confirm ? () => openFinance(false) : ui.closeModal,
    showRoute(id) {
      ui.closeModal();
      select({ kind: 'route', id });
    },
    showCompany: () => ui.openModal(...companyPanel(state, meta.freeCompanyBest, ui.closeModal)),
    request() {
      if (!confirm) { openFinance(true); return; }
      if (dispatch({ type: 'takeLoan' }).ok) {
        saver.save(state);
        ui.showToast('Kredit ausgezahlt');
        openFinance(false);
      }
    },
  }));
}

function openDevelopment() {
  if (!featureUnlocked(state, 'development')) return;
  ui.openModal(...developmentPanel(state, {
    close: ui.closeModal,
    buy(id) {
      if (dispatch({ type: 'buyDevelopment', id }).ok) {
        saver.save(state);
        updatePanels();
        openDevelopment();
      }
    },
  }));
}

function updateReportBadge() {
  ui.setDevelopmentBadge(state.development.points > 0, featureUnlocked(state, 'development'));
  ui.setReportBadge((state.lastMonth?.no ?? 0) > seenMonth, Boolean(state.lastMonth));
}

function showWeekChange() {
  const week = Math.floor(state.day / CONFIG.time.daysPerWeek);
  if (week === lastWeekShown) return;
  lastWeekShown = week;
  const result = state.lastWeek ? ' · gestern ' + (state.lastWeek.profit >= 0 ? '+' : '') + money(state.lastWeek.profit) : '';
  ui.showWeekBand(`Tag ${week + 1}${result}`);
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
  getSpeed: () => tutorialPaused() ? 0 : speed,
  update: (dt) => {
    const t0 = performance.now();
    step(state, dt);
    perf.simMs = perf.simMs * 0.9 + (performance.now() - t0) * 0.1;
  },
  render: () => {
    const now = performance.now();
    if (now - uiTimer > 200) {
      uiTimer = now;
      const notice = cityNotice(state);
      showEvents(notice);
      updateHud(notice);
      showLandings();
      updatePanels();
      showWeekChange();
      updateReportBadge();
      showGameOver();
    }
    updateTutorial();
    renderer.draw(state, cam, view, now);
    perf.renderMs = perf.renderMs * 0.9 + (performance.now() - now) * 0.1;
    updateDev(now);
  },
});
ui.openMenu();
loop.start();

// Autosave + save and pause when the app goes to the background (important on iPad).
setInterval(() => { if (started && !errored) saver.save(state); }, CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (started && !errored) saver.save(state);
  speed = 0;
  speedBeforeModal = 0;
  refreshSpeed();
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
      if (restored) { state = restored; restoreCampaignAccess(); started = true; shownGameOver = false; resetTutorial(endTutorial); select(null); fitToCities(); }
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
  started = true;
  ui.closeModal();
  if (state.routes.length > 0) return;
  resetTutorial(endTutorial);
  // One drawn route is enough: the starter aircraft takes off on it at once.
  dispatch({ type: 'openRoute', a: 'BER', b: 'PAR' });
  if (!state.planes.some((plane) => plane.route !== null)) throw new Error('The starter aircraft did not take off');
  const dt = 1 / CONFIG.sim.tickRate;
  for (let i = 0; i < 12 * state.secondsPerDay * CONFIG.sim.tickRate; i++) step(state, dt);
  select({ kind: 'route', id: state.routes[0].id });
  updatePanels();
  const notice = cityNotice(state);
  showEvents(notice);
  const arrivalToast = document.querySelector('.toast.city-toast.show');
  if (notice?.open && arrivalToast?.textContent === cityArrivalText(CITY[notice.id])) {
    throw new Error(`Duplicate city notice: ${notice.id}`);
  }
  const warning = updateHud(notice);
  if (warning !== null) {
    const finance = document.querySelector('.finance-button');
    const badges = document.querySelectorAll('.finance-count');
    if (badges.length !== 1 || badges[0].textContent !== `Pleite in ${warning} Tg.` ||
        document.querySelector('.toast.show')?.textContent.includes('Pleite')) {
      throw new Error('The finance button must show the only bankruptcy warning');
    }
    if (finance.getBoundingClientRect().bottom > document.querySelector('.side').getBoundingClientRect().top) {
      throw new Error('The finance button overlaps the route panel');
    }
    finance.click();
    const detail = document.querySelector('.finance-warning strong');
    if (!detail?.textContent.startsWith(`Pleite in ${warning} Tag`)) {
      throw new Error('The finance panel and HUD bankruptcy forecasts disagree');
    }
    ui.closeModal();
  }
  for (const badge of document.querySelectorAll('.route-model-badge')) {
    const card = badge.closest('.route-model').getBoundingClientRect();
    const mark = badge.getBoundingClientRect();
    if (mark.left - card.left < 6 || card.right - mark.right < 6) {
      throw new Error(`Aircraft badge touches the card edge: ${badge.textContent}`);
    }
  }
  for (const button of document.querySelectorAll('.hud-bar button')) {
    if (button.hidden) continue;
    const { left, right, top, bottom, width, height } = button.getBoundingClientRect();
    if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight || width < 44 || height < 44) {
      const label = button.getAttribute('aria-label') ?? button.textContent;
      throw new Error(`HUD button ${label}: ${width}×${height} at (${left}, ${top}) in ${innerWidth}×${innerHeight}`);
    }
  }
};
