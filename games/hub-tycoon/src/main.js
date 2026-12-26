// Wiring: state <-> loop <-> fingers <-> picture <-> DOM <-> save.
import { CONFIG, GAME } from './config.js';
import { createGame, step, levelOf, planeById, routeById } from './sim/state.js';
import { applyAction, buildPrice } from './sim/actions.js';
import { CITY } from './sim/geo.js';
import { careerLevels, cleanCareer, levelById, recordWin } from './sim/levels.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI, el } from './ui.js';
import { applyCssTheme, THEME } from './theme.js';
import { tutorial } from './tutorial.js';
import { onArc, pickCity, pickPlane, pickRoute, planeOnScreen } from './view.js';

applyCssTheme();
const saver = createSaver(GAME.slug);
let career = cleanCareer(saver.loadMeta({}));
const loaded = saver.load();
let running = Boolean(loaded) && !loaded.over; // a level the player can continue
let state = running ? loaded : createGame(careerLevels(career).next);
let seenEvent = state.eventId;
let rate = 1;
let paused = false;
let broken = false;

// Only for the picture and the fingers, never saved.
const view = { home: true, press: null, pressPlane: null, plane: null, route: null, city: null, drag: null, planeDrag: null, finger: null };
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const fit = () => renderer.setLevel(levelOf(state));

const save = () => { if (running && !broken) saver.save(state); };

const ui = createUI(document.getElementById('ui'), {
  session: () => ({ canResume: running && !state.over, career, level: levelOf(state) }),
  modal(open) { if (open) letGo(); else view.home = false; refresh(); },
  home() { view.home = true; },
  pause() { paused = !paused; refresh(); },
  speed() { rate = rate === 1 ? 2 : 1; paused = false; refresh(); },
  start,
  relearn() { career.learned = false; saver.saveMeta(career); start(CONFIG.levels[0].id); },
  choose(index) { dispatch({ type: 'choose', index }); save(); },
  buy(type) { if (dispatch({ type: 'buyPlane', plane: type }).ok) ui.toast('Neu im Hangar. Zieh es auf eine Route.'); },
  build(city, what) {
    if (dispatch({ type: 'build', city, what }).ok) { save(); renderer.pop(city, what === 'terminal' ? `+${CONFIG.build.terminal.hall} Plätze` : 'Zweite Bahn'); }
  },
  closeRoute() { if (view.route !== null) dispatch({ type: 'closeRoute', route: view.route }); select({}); },
  hangarDown(id, x, y) { liftPlane(id, x, y); },
  hangarTap() { const { id } = view.planeDrag; view.planeDrag = null; select({ plane: view.plane === id ? null : id }); },
  dragMove: movePlane, dragEnd: dropPlane, dragCancel: letGo,
});

function refresh() {
  ui.setSpeed(paused ? 0 : rate);
  ui.setRate(rate);
}

function start(levelId) {
  state = createGame(levelId, (Date.now() & 0xffffff) + 1);
  running = true; paused = false; rate = 1; seenEvent = state.eventId;
  view.home = false;
  select({});
  renderer.forget();
  refresh();
  save();
  if (levelId !== CONFIG.levels[0].id) ui.toast(INTRO[levelId], 7000);
}

// One new idea per level, in one sentence.
const INTRO = {
  network: 'Die orange Fahne kündigt eine Messe an. Dort wird es gleich voll.',
  alpine: 'Volle Flugzeuge verdienen, leere kosten. Kaufe unten neue.',
  hub: 'Neu: Tippe einen Flughafen an und baue ihn aus.',
  europe: 'Flugzeuge oder Flughäfen? Beides kostet, und es wird voll.',
  transatlantic: 'Weite Wege: Der Jet ist doppelt so schnell, der Jumbo fasst 16.',
};

function dispatch(action) {
  const result = applyAction(state, action);
  if (!result.ok) ui.toast(result.reason);
  return result;
}

function select({ plane = null, route = null, city = null }) {
  view.city = city;
  view.plane = plane;
  view.route = route;
  const r = routeById(state, route);
  ui.chip(r ? onArc(fit(), r.a, r.b, 0.5) : null);
}

function letGo() {
  view.press = view.pressPlane = view.drag = view.planeDrag = null;
}

// --- Fingers ---------------------------------------------------------------------
/** What lies under the finger: the nearer of airport and aircraft. */
function touch(x, y) {
  const city = pickCity(state, fit(), x, y);
  const plane = pickPlane(state, fit(), x, y);
  if (plane && (!city || plane.d < city.d)) return { plane: plane.id };
  return city ? { city: city.id } : {};
}

function liftPlane(id, x, y) {
  view.planeDrag = { id, type: planeById(state, id).type, x, y, target: null };
}

function movePlane(x, y) {
  const d = view.planeDrag;
  if (!d) return;
  d.x = x; d.y = y;
  d.target = ui.overHangar(x, y) ? null : pickRoute(state, fit(), x, y - 14, 60);
}

function dropPlane(x, y) {
  const d = view.planeDrag;
  letGo();
  if (!d) return;
  select({});
  const plane = planeById(state, d.id);
  if (d.target !== null) assign(plane, d.target);
  else if (ui.overHangar(x, y) && plane.route !== null) dispatch({ type: 'movePlane', plane: d.id, route: null });
}

function assign(plane, routeId) {
  if (plane.route === routeId) return;
  if (!dispatch({ type: 'movePlane', plane: plane.id, route: routeId }).ok) return;
  if (state.routes.length > 1 && !career.learned) { career.learned = true; saver.saveMeta(career); }
}

attachInput(canvas, {
  onDown(x, y) {
    if (state.over) return;
    const hit = touch(x, y);
    view.press = hit.city ?? null;
    view.pressPlane = hit.plane ?? null;
  },
  onTap(x, y) {
    const { press, pressPlane, plane: picked } = view;
    letGo();
    if (picked !== null) { // second tap: the route for the picked aircraft
      const route = pickRoute(state, fit(), x, y);
      select({});
      if (route !== null && planeById(state, picked).route !== route) { assign(planeById(state, picked), route); return; }
      if (pressPlane === picked) return;
    }
    if (pressPlane !== null) { select({ plane: pressPlane }); ui.toast('Tippe jetzt auf eine Route.'); return; }
    if (press && levelOf(state).build) { select({ city: view.city === press ? null : press }); return; }
    if (press) { select({}); ui.toast(`Zieh von ${CITY[press].name} zu einem anderen Flughafen.`); return; }
    const route = pickRoute(state, fit(), x, y);
    select({ route: route === view.route ? null : route });
  },
  onDragStart(x, y) {
    select({});
    if (view.pressPlane !== null) { liftPlane(view.pressPlane, x, y); return; }
    if (!view.press) return;
    let color = 0;
    while (state.routes.some((r) => r.color === color)) color += 1;
    view.drag = { from: view.press, target: null, x, y, valid: true, color: THEME.routes[color % THEME.routes.length] };
  },
  onDragMove(x, y) {
    if (view.planeDrag) { movePlane(x, y); return; }
    const d = view.drag;
    if (!d) return;
    d.x = x; d.y = y;
    const hit = pickCity(state, fit(), x, y, CONFIG.ui.citySnapPx);
    d.target = hit && hit.id !== d.from ? hit.id : null;
    d.valid = !d.target || !state.routes.some((r) => (r.a === d.from && r.b === d.target) || (r.b === d.from && r.a === d.target));
  },
  onDragEnd(x, y) {
    if (view.planeDrag) { dropPlane(x, y); return; }
    const d = view.drag;
    letGo();
    if (!d?.target) return;
    const result = dispatch({ type: 'openRoute', a: d.from, b: d.target });
    if (result.ok && result.plane === null) ui.toast('Kein Flugzeug frei. Zieh eins von einer anderen Route hierher.');
    if (result.ok) save();
  },
  onCancel: letGo,
});

// --- What happened in the simulation ----------------------------------------------
function showEvents() {
  for (const e of state.events) {
    if (e.id <= seenEvent) continue;
    seenEvent = e.id;
    if (e.type === 'land' && e.arrived) renderer.pop(e.city, `+${e.arrived}`);
    else if (e.type === 'city' && career.learned) ui.toast(`${CITY[e.city].name} kommt dazu.`);
    else if (e.type === 'ring' && levelOf(state).build && !state.built && state.cash >= buildPrice(state, 'terminal')) ui.toast(`${CITY[e.city].name} läuft über. Tippe den Flughafen an und baue ein Terminal.`, 5000);
    else if (e.type === 'over') finishLevel();
  }
  if (state.choice && !ui.modalOpen) { letGo(); ui.openWeekend(state); }
  if (state.over && !ui.modalOpen) ui.openEnd(state);
}

function finishLevel() {
  if (state.over.won) career = recordWin(career, state.level, state.over.stars);
  saver.saveMeta(career);
  saver.save(state);
  letGo();
}

function guide() {
  const lesson = career.learned || ui.modalOpen ? null : tutorial(state);
  ui.hint(lesson?.text ?? null);
  view.finger = null;
  if (!lesson || view.drag || view.planeDrag || view.plane !== null) return lesson;
  const f = fit();
  if (lesson.cities) view.finger = { from: f.at[lesson.cities[0]], to: f.at[lesson.cities[1]] };
  else if (lesson.plane) {
    const from = planeOnScreen(state, f, planeById(state, lesson.plane), { x: 0, y: 0, angle: 0 });
    const route = routeById(state, lesson.route);
    if (from) view.finger = { from, to: onArc(f, route.a, route.b, 0.5) };
  }
  return lesson;
}

let lesson = null;
let frameMs = 0; // smoothed cost of one picture, for measurements
const clockRuns = () => !paused && !ui.modalOpen && !view.home && !document.hidden && !lesson?.wait;

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => (clockRuns() ? rate : 0),
  update: (dt) => step(state, dt),
  render() {
    const now = performance.now();
    lesson = guide();
    showEvents();
    ui.update(state, view);
    ui.yard(state, view.city, fit().at);
    document.body.classList.toggle('at-home', view.home);
    renderer.draw(state, view, now);
    frameMs += (performance.now() - now - frameMs) * 0.05;
  },
});

window.addEventListener('resize', () => { renderer.resize(); select({}); letGo(); });
renderer.resize();
refresh();
ui.openHome();
loop.start();

// Autosave, and save and pause when the app goes to the background (important on iPad).
setInterval(save, CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  save();
  if (!view.home) { paused = true; refresh(); }
});

// After an unexpected error: stop, keep the last good save, let the player decide.
function onFatal(err) {
  console.error(err);
  if (broken) return;
  broken = true;
  document.getElementById('ui').append(el('div', { class: 'modal open small' }, el('section', { class: 'sheet' },
    el('h2', {}, 'Etwas ist schiefgelaufen'),
    el('p', {}, 'Deine Sterne sind gesichert.'),
    el('button', { class: 'btn main', onclick: () => location.reload() }, 'Neu laden'))));
  loop.stop();
}
window.addEventListener('error', (e) => onFatal(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => onFatal(e.reason));

// Debug and smoke hook (scripts/smoke.mjs, scenes.mjs).
window.__game = {
  get state() { return state; }, set state(s) { state = s; running = true; seenEvent = s.eventId; view.home = false; select({}); },
  dispatch, start, view, ui, get career() { return career; }, get frameMs() { return frameMs; }, get fit() { return fit(); }, learn() { career.learned = true; }, levelById,
};
window.__smoke = () => {
  ui.close();
  start(CONFIG.levels.find((l) => l.shop).id);
  const [a, b] = Object.keys(state.cities);
  dispatch({ type: 'openRoute', a, b });
  // The seed is random: the first arrival takes 9 to 33 s (200 seeds), so wait for it instead of a fixed 20 s.
  for (let i = 0; i < 60 * CONFIG.sim.tickRate && !state.delivered; i++) step(state, 1 / CONFIG.sim.tickRate);
  if (!state.delivered) throw new Error('No traveller arrived on the first route');
  ui.update(state, view);
  // Nothing in the head may overlap or leave the screen (SOFORT 20.12.).
  const strip = document.querySelector('.strip').getBoundingClientRect();
  const keys = document.querySelector('.keys').getBoundingClientRect();
  if (strip.right > keys.left || strip.left < 0 || keys.right > innerWidth) throw new Error('The head overlaps');
  for (const n of document.querySelectorAll('.key, .buy')) {
    const r = n.getBoundingClientRect();
    if (r.width < 44 || r.height < 44 || r.bottom > innerHeight) throw new Error(`Button too small or off screen: ${n.textContent}`);
  }
};
