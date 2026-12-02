// Wiring: state <-> loop <-> input <-> render <-> UI <-> save.
import { CONFIG, GAME } from './config.js';
import { createNewGame, step, isOver, routeById } from './sim/state.js';
import { applyAction, routeOpeningReason } from './sim/actions.js';
import { CITY, MAP_BOUNDS, ATLANTIC_BOUNDS, arcPoint, distanceKm, pairKey } from './sim/geo.js';
import { money, int } from './sim/format.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createCamera, setViewport, screenToWorld, worldToScreen, panBy, zoomAt } from './engine/camera.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, el } from './ui.js';
import { applyCssTheme } from './theme.js';
import { pickAirport, pickRoute } from './picking.js';
import { routePanel, airportPanel, fleetBar, monthReport, yearReport, movePanel, acquisitionPanel, hangarPanel, developmentPanel, reputationPanel, scenarioResult, financePanel, companyPanel, pricePanel, routeExpansionPanel } from './panels.js';
import { chapterIncludes, scenarioFor, scenarioIndex, scenarioOpeningMinute, scenarioProgress, openingTutorialReady, unlockedAfterScenario } from './sim/scenarios.js';
import { bankruptcyWarning, companyValueBreakdown } from './sim/finance.js';
import { rivalNotice } from './sim/competition.js';
import { clockFactor, openingGoal } from './sim/early-game.js';
import { arrivalCoveredByNotice, cityArrivalText, cityNotice } from './sim/city-rhythm.js';
import { advanceTutorial, tutorialCities, tutorialRoute, tutorialStep, tutorialSteps, tutorialTarget } from './tutorial.js';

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
  if (!state.scenarioOpening) return state.routes.length === 0;
  return ['start', 'route', 'selectRoute', 'plane'].includes(event)
    && !state.planes.some((plane) => plane.route !== null);
}

function advance(event, routeId) {
  if (!advanceTutorial(meta, state, event, routeId)) return;
  saver.save(state);
  saver.saveMeta(meta);
  refreshSpeed();
}

function resetTutorial(step) {
  meta.step = step;
  delete meta.openingHint;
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
const view = { selected: null, drag: null, confirmClose: false };

const C = CONFIG.camera;
const cam = createCamera({ zoom: 0.4, minZoom: C.minZoom, maxZoom: C.maxZoom, bounds: MAP_BOUNDS });

function fitToCities(cities = state.unlocked, hudTop = C.hudTop, hudBottom = C.hudBottom) {
  const atlantic = state.mode === 'transatlantic';
  cam.bounds = atlantic ? ATLANTIC_BOUNDS : MAP_BOUNDS;
  cam.minZoom = atlantic ? C.atlanticMinZoom : C.minZoom;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const id of cities) {
    const c = CITY[id];
    minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x);
    minY = Math.min(minY, c.y); maxY = Math.max(maxY, c.y);
  }
  const usableW = cam.viewW - 2 * C.fitPadding - C.fitRight;
  const usableH = cam.viewH - hudTop - hudBottom - 2 * C.fitPadding;
  cam.zoom = Math.max(cam.minZoom, Math.min(C.maxZoom, Math.min(usableW / (maxX - minX), usableH / (maxY - minY))));
  cam.x = (minX + maxX) / 2 + C.fitRight / 2 / cam.zoom;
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
    if (!state.routes.length && tutorialStep(meta, state)) resetTutorial(1);
  }
  if (result.ok && action.type === 'openRoute') advance('route');
  if (result.ok && action.type === 'addPlane') advance('plane', action.routeId);
  if (result.ok && action.type === 'setPriceTier') advance('price', action.routeId);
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
  onTutorialContinue() { advance(tutorialStep(meta, state)?.event, tutorialRoute(state)?.id); },
  onTutorialSkip() { resetTutorial(endTutorial); },
  onTutorialRestart() { select(null); fitToCities(); resetTutorial(0); },
  onNewGame(mode, profile) { newGame(mode, profile); refreshSpeed(); },
  sessionInfo: () => ({ started, canResume: started && !isOver(state),
    progress: dateText() + ' · ' + (scenarioFor(state.mode)?.name ?? 'Freies Spiel'),
    unlockedScenario: meta.unlockedScenario }),
  debugEnabled: () => devOverlay,
  onDevelopment: openDevelopment,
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
    advance('report');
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
      const route = tutorialRoute(state);
      if (ap === route?.a || ap === route?.b) advance('passengers');
      return;
    }
    const r = pickRoute(state, cam, x, y);
    if (r !== null) {
      select({ kind: 'route', id: r });
      advance('selectRoute', r);
      return;
    }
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
    const addRoute = () => {
      const r = dispatch({ type: 'openRoute', a: d.from, b: d.target });
      if (!r.ok) return;
      saver.save(state);
      ui.closeModal();
      if (tutorialStep(meta, state)?.event !== 'selectRoute') select({ kind: 'route', id: r.routeId });
    };
    // Keep the guided first route in the same gesture as its tutorial.
    if (tutorialStep(meta, state)?.event === 'route') { addRoute(); return; }
    const reason = routeOpeningReason(state, d.from, d.target);
    if (reason) { ui.showToast(reason); return; }
    ui.openDecisionModal(...routeExpansionPanel(state, d.from, d.target, {
      addRoute, close: ui.closeModal,
      moreFlights(id) {
        ui.closeModal();
        select({ kind: 'route', id });
      },
    }));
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

function updateHud(notice = cityNotice(state)) {
  const lw = state.lastWeek;
  const rep = Math.round(state.reputation);
  const warning = bankruptcyWarning(state);
  ui.setScenario(isOver(state) ? null : scenarioProgress(state), scenarioOpeningMinute(state), notice, rivalNotice(state));
  if (started && !scenarioFor(state.mode) && state.company.best > (meta.freeCompanyBest ?? 0)) {
    meta.freeCompanyBest = state.company.best;
    saver.saveMeta(meta);
  }
  ui.setResources([
    ['chart', money(companyValueBreakdown(state).total), 'company-value', state.company.history],
    ['cash', money(state.cash), state.cash < 0 ? 'bad' : '', warning],
    ['', lw ? `${lw.profit >= 0 ? '+' : ''}${money(lw.profit)} / Woche` : '– / Woche', lw && lw.profit < 0 ? 'hud-weekly bad small' : 'hud-weekly small'],
    ['date', dateText()],
    ['rep', `${rep}`, rep < 25 ? 'bad' : ''],
    ['pax', int(state.stats.delivered)],
  ]);
  return warning;
}

function hintText() {
  const d = view.drag;
  if (d) {
    if (!d.target) return `Route ab ${CITY[d.from].name}: Ziehe zu einer anderen Stadt.`;
    if (!d.valid) return 'Diese Route gibt es schon';
    return `${CITY[d.from].name} → ${CITY[d.target].name} · ${int(distanceKm(d.from, d.target))} km · Eröffnung ${money(CONFIG.economy.routeOpenCost)}`;
  }
  if (view.selected) return null;
  const goal = openingGoal(state);
  if (goal === 'route') return 'Erstes Ziel · Ziehe eine Route von Berlin nach London.';
  if (goal === 'assign') return 'Dein Turboprop wartet im Hangar. Tippe auf die Route und setze ihn ein.';
  if (goal === 'week') return 'Erste Woche · Beobachte die Flüge und warte auf die Wochenbilanz.';
  if (goal === 'checkRoute') return 'Nächstes Ziel · Prüfe Auslastung und Gewinn im Routenpanel.';
  if (goal === 'secondPlane') return 'Eine Route bringt Gewinn. Kaufe ein zweites Flugzeug, wenn du mehr Sitzplätze brauchst.';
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

const panelCtx = {
  dispatch,
  close: () => select(null),
  openPrice(routeId) {
    const route = routeById(state, routeId);
    if (!route) return;
    ui.openModal(...pricePanel(state, route, {
      apply(tier) {
        if (!dispatch({ type: 'setPriceTier', routeId, tier }).ok) return;
        saver.save(state);
        ui.closeModal();
      },
      close: ui.closeModal,
    }));
  },
  askClose: () => { view.confirmClose = true; },
  openMove: (planeId) => ui.openModal(...movePanel(state, planeId, { dispatch, closeModal: ui.closeModal })),
  openAcquisition(action) {
    ui.openModal(...acquisitionPanel(state, action, {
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
      el('p', {}, 'Die Wochenrate entfällt. Du erhältst bei der Rückgabe kein Geld.'),
      el('button', { class: 'btn wide accent', onclick: sell }, 'Jetzt zurückgeben'),
      el('button', { class: 'btn wide', onclick: ui.closeModal }, 'Abbrechen'));
  },
  openHangar() {
    ui.openModal(...hangarPanel(state, panelCtx.retirePlane, ui.closeModal));
  },
};

function updatePanels() {
  const s = view.selected;
  let panel = null;
  if (s?.kind === 'route') panel = routePanel(state, s.id, { ...panelCtx, confirmClose: view.confirmClose });
  else if (s?.kind === 'airport') panel = airportPanel(state, s.id, panelCtx);
  if (panel) ui.showSide(...panel, selectionScreenX(s) > cam.viewW * 0.55 ? 'left' : 'right');
  else if (s) select(null);
  ui.setFleet(...fleetBar(state, panelCtx));
  ui.setHint(state.mode === 'transatlantic' || tutorialStep(meta, state) ? null : hintText());
}

let visibleTutorialEvent = null;
function updateTutorial() {
  const step = tutorialStep(meta, state);
  if (step && !openingTutorialReady(state, step.event, meta.openingHint)) {
    ui.showTutorial(null);
    return;
  }
  const minute = scenarioOpeningMinute(state);
  if (minute !== null && step && Object.hasOwn(CONFIG.scenarioOpening.tutorialMinutes, step.event)
      && meta.openingHint?.event !== step.event) {
    meta.openingHint = { minute, event: step.event };
    saver.saveMeta(meta);
  }
  const route = tutorialRoute(state);
  const reselect = (step?.event === 'plane' || step?.event === 'price')
    && (view.selected?.kind !== 'route' || view.selected.id !== route?.id);
  const target = reselect ? { route } : tutorialTarget(meta, state);
  if (step?.event === 'passengers' && visibleTutorialEvent !== step.event && target?.cities) {
    select(null);
    fitToCities(target.cities, C.cityNoticeTop, C.tutorialCityBottom);
  }
  visibleTutorialEvent = step?.event ?? null;
  const text = reselect ? 'Tippe auf die markierte Route, um weiterzumachen.'
    : step?.event === 'route' && route ? step.existingText
    : step?.event === 'route' && scenarioFor(state.mode) ? 'Ziehe von ' + CITY[tutorialCities(state)[0]].name + ' nach ' + CITY[tutorialCities(state)[1]].name + ', um deine erste Route zu eröffnen.'
    : step?.event === 'plane' && scenarioFor(state.mode) ? 'Setze den Turboprop aus dem Hangar ein.'
    : step?.event === 'report' && state.lastMonth ? step.readyText : step?.text;
  let points = target?.cities?.map((id) => worldToScreen(cam, CITY[id].x, CITY[id].y));
  if (target?.route) {
    const middle = {};
    arcPoint(route.a, route.b, 0.5, middle);
    points = [worldToScreen(cam, middle.x, middle.y)];
  }
  const canContinue = step?.event === 'start' || (step?.event === 'route' && Boolean(route));
  ui.showTutorial(text, meta.step, target?.selector, points, canContinue, tutorialSteps(state).length);
}

function showEvents(notice) {
  for (const e of state.events) {
    if (e.id <= lastEventId) continue;
    lastEventId = e.id;
    if (!arrivalCoveredByNotice(notice, e.cityId)) ui.showToast(e.text, { cityId: e.cityId });
  }
}

function showGameOver() {
  if (!isOver(state) || shownGameOver) return;
  shownGameOver = true;
  saver.save(state);
  const why = state.over.reason === 'bankrupt'
    ? 'Deine Airline ist pleite. Die Kasse war bei ' + CONFIG.economy.bankruptWeeks + ' Wochenabschlüssen in Folge negativ.'
    : 'Die Reputation ist auf 0 gefallen. Niemand fliegt mehr mit dir.';
  const progress = scenarioProgress(state);
  if (progress) {
    const completed = state.over.reason === 'scenario';
    if (!completed) progress.stars = 0;
    const mode = state.mode;
    const modes = Object.keys(CONFIG.scenarios);
    const index = scenarioIndex(mode);
    meta.unlockedScenario = unlockedAfterScenario(meta.unlockedScenario, mode, progress.stars);
    saver.saveMeta(meta);
    const next = modes[index + 1];
    const restart = (choice) => { ui.closeModal(); newGame(choice); refreshSpeed(); };
    ui.openLockedModal(...scenarioResult(state, progress, {
      retry: () => restart(mode),
      next: next && index < meta.unlockedScenario ? () => restart(next) : null,
      nextLocked: Boolean(next && index >= meta.unlockedScenario),
      loss: completed ? null : why,
      menu: ui.openMenu,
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
  if (!chapterIncludes(state, 'airports')) return;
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
  ui.setDevelopmentBadge(state.development.points > 0, chapterIncludes(state, 'airports'));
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
  getSpeed: () => tutorialPaused() ? 0 : speed * clockFactor(state),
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
  for (const [a, b, n] of [['LON', 'PAR', 1], ['LON', 'BER', 1], ['PAR', 'BER', 1]]) {
    const r = dispatch({ type: 'openRoute', a, b });
    for (let i = 0; i < n; i++) dispatch({ type: 'addPlane', routeId: r.routeId });
  }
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
    if (badges.length !== 1 || badges[0].textContent !== `Pleite in ${warning} Wo.` ||
        document.querySelector('.toast.show')?.textContent.includes('Pleite')) {
      throw new Error('The finance button must show the only bankruptcy warning');
    }
    if (finance.getBoundingClientRect().bottom > document.querySelector('.side').getBoundingClientRect().top) {
      throw new Error('The finance button overlaps the route panel');
    }
    finance.click();
    const detail = document.querySelector('.finance-warning strong');
    if (!detail?.textContent.startsWith(`Pleite in ${warning} Woche`)) {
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
