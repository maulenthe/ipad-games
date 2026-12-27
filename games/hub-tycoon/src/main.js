// Wiring: state <-> loop <-> fingers <-> picture <-> DOM <-> save.
import { CONFIG, GAME } from './config.js';
import { createGame, step, hallOf, levelOf, planeById, routeById } from './sim/state.js';
import { applyAction, buildPrice, planePrice } from './sim/actions.js';
import { advise, movePreview, perkEffect, routePreview } from './sim/advice.js';
import { careerLevels, cleanCareer, levelById, recordWin, starsFor, LEVELS } from './sim/levels.js';
import { createLoop } from './engine/loop.js';
import { attachInput } from './engine/input.js';
import { createSaver } from './engine/save.js';
import { createRenderer } from './render.js';
import { createUI } from './ui.js';
import { applyCssTheme, THEME } from './theme.js';
import { TEXT, money } from './texts.js';
import { introStep, levelStep } from './guide.js';
import { bandRadius, onArc, pickCity, pickPlane, pickRoute, planeOnScreen } from './view.js';

applyCssTheme();
const INTRO = CONFIG.intro.id;
const saver = createSaver(GAME.slug);
let career = cleanCareer(saver.loadMeta({}));
// A level that broke the game twice in a row is dropped: the player never hangs in an error. The stars stay.
const { state: loaded, dropped } = saver.begin();
let running = Boolean(loaded) && !loaded.over; // a level the player can continue
let state = running ? loaded : createGame(careerLevels(career).next ?? LEVELS[0].id);
let seenEvent = state.eventId;
let rate = running && career.fast ? 2 : 1; // the speed the player left the level with
let paused = false;
let broken = false;

// Only for the picture and the fingers, never saved.
const view = { home: true, press: null, pressPlane: null, plane: null, route: null, city: null, drag: null, planeDrag: null, mark: null };
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const fit = () => renderer.setLevel(levelOf(state));
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const upright = window.matchMedia('(orientation: portrait)');

const save = () => { if (running && !broken) saver.save(state); };

const ui = createUI(document.getElementById('ui'), {
  session: () => ({ canResume: running && !state.over, career, level: levelOf(state) }),
  modal(open) { if (open) letGo(); else view.home = false; refresh(); },
  home() { view.home = true; },
  pause() { paused = !paused; refresh(); },
  speed() { rate = rate === 1 ? 2 : 1; paused = false; career.fast = rate === 2; saver.saveMeta(career); refresh(); },
  start,
  intro() { career.tips = {}; saver.saveMeta(career); start(INTRO, CONFIG.intro.seed); },
  skip() { career.learned = true; saver.saveMeta(career); saver.clear(); running = false; state = createGame(LEVELS[0].id); renderer.forget(); ui.openCareer(); },
  choose(index) {
    const id = state.choice?.[index];
    const result = dispatch({ type: 'choose', index });
    if (!result.ok) return;
    // What the reward gave, at once: a new aircraft flies where its card said (actions.js choose). In the guided flight the next step speaks.
    const perk = CONFIG.perks[id]; const r = routeById(state, result.route); const C = TEXT.chose; const many = perk.planes?.length > 1;
    if (state.level !== INTRO) {
      ui.toast(perk.planes ? (r ? (many ? C.planes : C.plane)(TEXT.city[r.a], TEXT.city[r.b]) : many ? C.planesWait : C.planeWaits)
        : perk.hall ? C.hall(perk.hall) : perk.ground ? C.crew : C.cash(perk.cash));
    }
    save();
  },
  perkNow,
  buy(type) {
    const price = planePrice(state, type);
    const result = dispatch({ type: 'buyPlane', plane: type });
    if (!result.ok) { lacking = price; return; }
    save();
    const r = routeById(state, result.route);
    ui.toast(r ? TEXT.chose.plane(TEXT.city[r.a], TEXT.city[r.b]) : TEXT.chose.planeWaits);
  },
  build(city, what) {
    if (dispatch({ type: 'build', city, what }).ok) { save(); renderer.pop(city, what === 'terminal' ? TEXT.popSeats(CONFIG.build.terminal.hall) : TEXT.build.runway.name); }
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

/** What a reward would change right now, as a sentence with the numbers of the simulation. */
function perkNow(id) {
  const e = perkEffect(state, id); const N = TEXT.perkNow; const name = (c) => TEXT.city[c];
  switch (e.code) {
    case 'empty': return N.empty(name(e.a), name(e.b), e.per);
    case 'busy': return N.busy(name(e.a), name(e.b), e.from, e.to);
    case 'hall': return N.hall(name(e.city), e.n, e.from, e.to);
    case 'ground': return N.ground(TEXT.plane[e.plane].name, e.from, e.to);
    case 'cash': return !e.plane ? N.cash(e.from, e.total) : e.lacks ? N.cashShort(e.from, e.total, TEXT.plane[e.plane].name, e.lacks) : N.cashFresh(e.from, e.total, TEXT.plane[e.plane].name);
    default: return N.none;
  }
}

/** A level begins. The seed is the dice of the level: free in the game, fixed in tests. */
function start(levelId, seed = (Date.now() & 0xffffff) + 1) {
  state = createGame(levelId, seed);
  running = true; paused = false; rate = 1; seenEvent = state.eventId;
  if (career.fast || career.intro.length) { career.fast = false; career.intro = []; saver.saveMeta(career); }
  seen.clear(); stepId = ''; idle = 0; lacking = null; starsNow = 3;
  ui.hush();
  saver.crashes(0);
  if (ui.modalOpen) ui.close();
  view.home = false;
  select({});
  renderer.forget();
  refresh();
  save();
  if (levelId !== INTRO) ui.toast(TEXT.say.start(TEXT.level[levelId], levelOf(state).goal), 4500);
}

/** Why something did not work, in the words of texts.js. */
const reason = (result) => { const t = TEXT.no[result.reason] ?? TEXT.no.unknown; return typeof t === 'function' ? t(result.n) : t; };

let lacking = null; // the price a refused buy needed: its sentence ends when the till has it

function dispatch(action) {
  const result = applyAction(state, action);
  // A move that worked ends the sentence of the moment: "your new aircraft stands below" must not stand there while it flies.
  if (result.ok) { idle = 0; ui.hush(); } else wrong(reason(result));
  return result;
}
/** A move that leads nowhere: say why, and show the step of the guide again, more clearly. */
function wrong(text) {
  ui.toast(text);
  if (stepId && waits(stepId)) bold = true;
}

function select({ plane = null, route = null, city = null }) {
  view.city = city;
  view.plane = plane;
  view.route = route;
  const r = routeById(state, route);
  ui.chip(r ? onArc(fit(), r.a, r.b, 0.5) : null, r ? state.planes.filter((p) => p.route === r.id).length : 0);
}

function letGo() {
  view.press = view.pressPlane = view.drag = view.planeDrag = null;
  ui.preview(null);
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
  showPreview();
}

let previewAt = 0;
const spot = { x: 0, y: 0 };
/** Where the words stand beside the finger: above it, or beside it when an airport would lie under them. */
function clearSpot(x, y) {
  const at = fit().at;
  for (const [dx, dy] of [[0, -64], [-230, -24], [230, -24], [0, -150]]) {
    spot.x = x + dx; spot.y = y + dy;
    let free = spot.x > 170 && spot.x < innerWidth - 170 && spot.y > 190;
    for (const id in at) if (Math.abs(at[id].x - spot.x) < 215 && at[id].y > spot.y - 125 && at[id].y < spot.y + 50) free = false;
    if (free) return spot;
  }
  spot.x = x; spot.y = y - 64;
  return spot;
}
/** The words beside the finger, for the move as it stands. Asked again while the finger rests: travellers keep arriving. */
function showPreview() {
  previewAt = performance.now();
  const p = view.planeDrag; const d = view.drag;
  if (p) { const at = clearSpot(p.x, p.y); ui.preview(moveLines(p.id, p.target), at.x, at.y); return; }
  if (!d) return;
  // Before a route is drawn: which aircraft will fly it, who would take it, and what a flight costs.
  let lines = null;
  if (d.target && d.valid) {
    const v = routePreview(state, d.from, d.target);
    lines = v.type ? [{ text: TEXT.preview.route(TEXT.plane[v.type].name) }] : [{ text: TEXT.preview.noPlane, warn: true }];
    lines.push({ text: TEXT.preview.waiting(v.waiting) });
    if (v.money) lines.push({ text: TEXT.preview.money(TEXT.plane[v.type].name, v.money.cost, v.money.even) });
  }
  // At a target the words stand above the airport and its name, not on them.
  const at = d.target ? fit().at[d.target] : null;
  if (at) ui.preview(lines, at.x, at.y - (fit().name[d.target].dy < 0 ? 104 : 70)); else ui.preview(lines, d.x, d.y - 64);
}

/** Before an aircraft is let go: who waits there, what a flight costs, how long the way is – and what its old route loses. */
function moveLines(planeId, routeId) {
  const v = movePreview(state, planeId, routeId); const P = TEXT.preview; const name = (c) => TEXT.city[c];
  if (!v) return null;
  const lines = [];
  if (v.last) lines.push({ text: P.last(name(v.last.a), name(v.last.b), v.last.n), warn: true });
  if (routeId !== null && routeById(state, routeId)?.id !== planeById(state, planeId)?.route) {
    lines.push({ text: P.waiting(v.waiting) });
    if (v.money) lines.push({ text: P.money(TEXT.plane[v.type].name, v.money.cost, v.money.even) });
    if (v.ferry >= 3) lines.push({ text: P.ferry(v.ferry) });
  }
  return lines.length ? lines : null;
}

function dropPlane(x, y) {
  const d = view.planeDrag;
  letGo();
  if (!d) return;
  select({});
  const plane = planeById(state, d.id);
  if (!plane) return;
  if (d.target !== null) assign(plane, d.target);
  else if (ui.overHangar(x, y)) { if (plane.route !== null) assign(plane, null); }
  else { renderer.miss(x, y - 34); wrong(TEXT.say.noRoute); } // let go on nothing: say so
}

function assign(plane, routeId) {
  if (plane.route === routeId) return;
  const last = movePreview(state, plane.id, routeId)?.last;
  if (!dispatch({ type: 'movePlane', plane: plane.id, route: routeId }).ok) return;
  save();
  // Its old route has no aircraft now: say what that means, at once.
  if (last) ui.toast(TEXT.say.stranded(TEXT.city[last.a], TEXT.city[last.b], last.n));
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
    if (picked !== null && planeById(state, picked)) { // second tap: the route for the picked aircraft
      const route = pickRoute(state, fit(), x, y);
      select({});
      if (route !== null && planeById(state, picked).route !== route) { assign(planeById(state, picked), route); return; }
      if (pressPlane === picked) return;
    }
    if (pressPlane !== null) { select({ plane: pressPlane }); ui.toast(TEXT.say.tapPlane); return; }
    if (press && levelOf(state).build) { select({ city: view.city === press ? null : press }); return; }
    if (press) { select({}); wrong(TEXT.say.tapCity(TEXT.city[press])); return; }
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
    showPreview();
  },
  onDragEnd(x, y) {
    if (view.planeDrag) { dropPlane(x, y); return; }
    const d = view.drag;
    letGo();
    if (!d) return;
    if (!d.target) { // let go in the open: a small sign, a sentence, and the way once more
      renderer.miss(x, y);
      if (Math.hypot(x - fit().at[d.from].x, y - fit().at[d.from].y) > 30) wrong(TEXT.say.noAirport);
      return;
    }
    const result = dispatch({ type: 'openRoute', a: d.from, b: d.target });
    if (result.ok && result.plane === null && state.level !== INTRO) ui.toast(levelOf(state).shop?.some((t) => state.cash >= planePrice(state, t)) ? TEXT.say.noPlaneBuy : TEXT.say.noPlane);
    if (result.ok) save();
  },
  onCancel: letGo,
});

// --- What happened in the simulation ----------------------------------------------
let grown = null; // index of the level whose part of the airport rises after this win
let starsNow = starsFor(state.peak); // the stars the head shows

function showEvents() {
  for (const e of state.events) {
    if (e.id <= seenEvent) continue;
    seenEvent = e.id;
    if (e.type === 'land' && e.arrived) renderer.pop(e.city, `+${e.arrived}`);
    else if (e.type === 'city' && state.level !== INTRO && state.time > 0) ui.toast(TEXT.say.newCity(TEXT.city[e.city], state.planes.some((p) => p.route === null && p.at === null), Boolean(levelOf(state).shop?.some((t) => state.cash >= planePrice(state, t)))));
    // The first crowd of a level is announced in words; later ones by their flag alone ("Messe +7").
    else if (e.type === 'rush' && state.rushes === 1 && state.rush) ui.toast(TEXT.say.rush(TEXT.rush[state.level], TEXT.city[e.city], state.rush.left));
    else if (e.type === 'noReward') ui.toast(TEXT.say.noReward);
    else if (e.type === 'over') finishLevel();
  }
  // The weekend waits until the finger is up: a route in the making is finished first.
  const busy = view.drag || view.planeDrag || view.press !== null || view.pressPlane !== null;
  if (state.choice && !ui.modalOpen && !busy) { select({}); ui.openWeekend(state); }
  // A star is lost when a ring passes its mark: say it once, at that moment.
  const stars = starsFor(state.peak);
  if (stars < starsNow && state.level !== INTRO && !state.over) ui.toast(TEXT.say.starLost(stars));
  starsNow = stars;
  // "Es fehlen 10" ends when the till has the money.
  if (lacking !== null) { if (!ui.toasting) lacking = null; else if (state.cash >= lacking) { lacking = null; ui.hush(); } }
  if (state.over && !ui.modalOpen && !view.home) ui.openEnd(state, advise(state), grown);
}

function finishLevel() {
  grown = null;
  if (state.over.won && state.level === INTRO) {
    career.learned = true;
    career.tips.empty = career.tips.ring = career.tips.danger = true; // shown on the way
  } else if (state.over.won) {
    if (!career.stars[state.level]) grown = LEVELS.findIndex((l) => l.id === state.level);
    career = recordWin(career, state.level, state.over.stars);
  }
  saver.saveMeta(career);
  saver.clear(); // nothing to go on with
  saver.crashes(0);
  running = false;
  letGo(); select({});
}

// --- The guide: one sentence at a time, at the thing itself -------------------------
const seen = new Set(career.intro); // sentences of the guided flight that are over; kept with the player, so a restart of the app does not say them again
let stepId = ''; // the step that stands now
let stepT = 0; // seconds it has stood
let bold = false; // shown again, more clearly
let idle = 0; // seconds since the player last did something
let hold = false; // the clock waits for the player
const stepOf = (id) => (state.level === INTRO ? CONFIG.guide.steps[id] ?? CONFIG.tips[id] : CONFIG.tips[id] ?? CONFIG.guide.steps[id]);
/** Steps that wait for a move of the player (the others wait for the game or for the clock). */
const waits = (id) => !stepOf(id).time && id !== 'fly';

function sentence(s) {
  const G = TEXT.guide; const T = TEXT.tips; const name = (id) => TEXT.city[id];
  switch (s.id) {
    case 'route': return (bold ? G.routeAgain : state.level === INTRO && state.time === 0 ? G.route : G.routeAny)(name(s.cities[0]), name(s.cities[1]));
    case 'fly': return G.fly;
    case 'goal': return G.goal(levelOf(state).goal);
    case 'shape': return G.shape;
    case 'city': return bold ? G.cityAgain(name(s.cities[0]), name(s.cities[1])) : G.city(name(s.cities[1]), state.cities[s.cities[1]].ring > 0, s.plane, s.buy);
    case 'park': { const r = routeById(state, s.route); return bold || !r ? G.parkAgain : s.n > 1 ? G.park(name(r.a), name(r.b), s.n, s.k) : G.parkAny; }
    case 'empty': return bold ? G.emptyAgain : s.buy ? G.emptyBuy : G.empty;
    case 'close': return G.close;
    case 'full': return G.full(name(s.city));
    case 'buyFor': { const r = routeById(state, s.route); return T.buyFor(name(r.a), name(r.b), TEXT.plane[s.type].name); }
    case 'ring': return (bold ? G.ringAgain : s.buy ? G.ringBuy : G.ring)(name(s.city));
    case 'lose': return G.lose;
    case 'danger': return T.danger;
    case 'stars': return G.stars;
    case 'win': return G.win(levelOf(state).goal);
    case 'cash': return T.cash;
    case 'broke': return T.broke;
    case 'jumbo': return T.jumbo;
    case 'build': return T.build(name(s.city));
    case 'buy': return T.buy(TEXT.plane[s.type].name);
    default: return T.profit;
  }
}

const tmp = { x: 0, y: 0, angle: 0 };
const mark = { from: null, to: null, ring: null, bold: false };
const ringAt = { x: 0, y: 0, r: 0 };
const fromAt = { x: 0, y: 0 }; const toAt = { x: 0, y: 0 };
const put = (o, p) => { o.x = p.x; o.y = p.y; return o; };

/** Point at what the step speaks of: a ring on the map, a dotted way with a finger, or a ring around a thing of the head. */
function point(s, now) {
  const f = fit(); const kind = stepOf(s.id).mark;
  let dom = null; let tap = false;
  mark.from = mark.to = mark.ring = null; mark.bold = bold;
  if (kind === 'goal' || kind === 'cash' || kind === 'stars') dom = kind;
  else if (kind === 'route') { const r = routeById(state, s.route); if (r) { mark.ring = put(ringAt, onArc(f, r.a, r.b, 0.3, tmp)); ringAt.r = 26; tap = true; } }
  else if (kind === 'shop') dom = `shop:${s.type ?? 'jumbo'}`;
  else if (kind === 'drag') { mark.from = put(fromAt, f.at[s.cities[0]]); mark.to = put(toAt, f.at[s.cities[1]]); }
  else if (kind === 'plane') { const p = planeById(state, s.plane); if (p && planeOnScreen(state, f, p, tmp)) { mark.ring = put(ringAt, tmp); ringAt.r = 30; } }
  else if (kind === 'crowd' || kind === 'ring' || kind === 'flag' || kind === 'tap') {
    mark.ring = put(ringAt, f.at[s.city]); ringAt.r = bandRadius(hallOf(state, s.city)) + (kind === 'flag' ? 62 : kind === 'ring' ? 44 : 20); tap = kind === 'tap'; // the ring of the guide takes in the flag, or the two star marks of a red ring
  } else if (kind === 'profit') { const r = routeById(state, s.route); if (r) { mark.ring = put(ringAt, renderer.chipAt(r)); ringAt.r = 54; } } // around the whole sign, drawn under it
  else if (kind === 'hangar' || kind === 'move') {
    const plane = planeById(state, s.plane); const route = routeById(state, s.route);
    const from = plane && (ui.planeSpot(plane.id) ?? planeOnScreen(state, f, plane, tmp));
    if (from && route) { mark.from = put(fromAt, from); mark.to = put(toAt, onArc(f, route.a, route.b, 0.3, tmp)); }
  }
  ui.mark(dom);
  const busy = view.drag || view.planeDrag || view.plane !== null || (tap && (kind === 'route' ? view.route === s.route : view.city === s.city)); // the player is at it (dragging, or this airport or route is already tapped): the finger steps aside
  view.mark = busy || (!mark.from && !mark.ring) ? null : mark;
  if (busy || !(mark.from || tap)) { ui.finger(0, 0, 0); return; }
  const t = calm.matches ? 0.7 : (now % 1900) / 1900;
  if (tap) { ui.finger(ringAt.x, ringAt.y + 6, calm.matches ? 1 : Math.min(1, t * 9, (1 - t) * 6), t > 0.3 && t < 0.55 ? 1 : 0); return; }
  const m = Math.max(0, Math.min(1, (t - 0.12) / 0.6)); const go = m * m * (3 - 2 * m);
  ui.finger(mark.from.x + (mark.to.x - mark.from.x) * go, mark.from.y + (mark.to.y - mark.from.y) * go, calm.matches ? 1 : Math.min(1, t * 9, (1 - t) * 6), t < 0.8 ? 1 : 0);
}

function said(id) {
  if (state.level === INTRO) { seen.add(id); career.intro = [...seen]; saver.saveMeta(career); }
  else if (Object.hasOwn(CONFIG.tips, id) && !career.tips[id]) { career.tips[id] = true; saver.saveMeta(career); }
}

/** Once per picture, with the real seconds since the last one. */
function guide(dt, now) {
  const intro = state.level === INTRO;
  const quiet = ui.modalOpen || view.home || state.over;
  if (!paused && !quiet) idle += dt;
  const s = quiet ? null : intro ? introStep(state, seen) : levelStep(state, career.tips, idle);
  const id = s?.id ?? '';
  if (id !== stepId) {
    // The step is over because the player made its move: said for good. A tip that was only pushed aside comes back.
    const done = stepId === 'buy' ? state.bought > 0 : stepId === 'build' ? state.built > 0 : true;
    if (stepId && stepT > 1.5 && !quiet && done) said(stepId);
    stepId = id; stepT = 0; bold = false;
  }
  ui.skip(intro && !quiet);
  hold = Boolean(s) && intro && Boolean(stepOf(id).hold);
  if (!s) { ui.hint(null); ui.mark(null); ui.finger(0, 0, 0); view.mark = null; return; }
  const def = stepOf(id);
  if (ui.toasting) { ui.mark(null); ui.finger(0, 0, 0); view.mark = null; return; } // one sentence at a time: the guide waits for the words of the moment
  if (!paused) stepT += dt;
  if (def.time ? stepT >= def.time : !intro && stepT >= CONFIG.tipWait) said(id);
  if (waits(id) && stepT >= CONFIG.guide.nudge) bold = true;
  ui.hint(sentence(s), bold);
  point(s, now);
}

let frameMs = 0; // smoothed cost of one picture, for measurements
let lastFrame = performance.now();
const clockRuns = () => !paused && !ui.modalOpen && !view.home && !document.hidden && !hold && !upright.matches;

const loop = createLoop({
  tickRate: CONFIG.sim.tickRate,
  getSpeed: () => (clockRuns() ? rate : 0),
  update: (dt) => step(state, dt),
  render() {
    const now = performance.now();
    const dt = Math.min(0.25, (now - lastFrame) / 1000);
    lastFrame = now;
    showEvents();
    if ((view.planeDrag || view.drag) && now - previewAt > 400) showPreview();
    guide(dt, now);
    ui.update(state, view);
    ui.yard(state, view.city, fit().at);
    ui.tick(now);
    document.body.classList.toggle('at-home', view.home);
    renderer.draw(state, view, now);
    frameMs += (performance.now() - now - frameMs) * 0.05;
  },
});

window.addEventListener('resize', () => { renderer.resize(); ui.resize(); select({}); letGo(); });
renderer.resize();
refresh();
if (dropped) ui.openError(true, () => ui.openHome()); else ui.openHome();
loop.start();

// Autosave. The app goes to the background (home button, call, control centre, lock): save, and wait in the menu.
// The clock stands while a sheet is open, so nothing jumps when the player comes back.
function away() {
  save();
  letGo();
  if (!view.home && !ui.modalOpen && !state.over && !broken) ui.openMenu();
}
setInterval(save, CONFIG.save.autosaveSeconds * 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
window.addEventListener('pagehide', away);
window.addEventListener('blur', away);
upright.addEventListener('change', () => { if (upright.matches) away(); });

// After an unexpected error: stop, keep the last good save, let the player go on. Twice in one level: the level is dropped at the next start.
function onFatal(err) {
  console.error(err);
  if (broken) return;
  broken = true;
  saver.crashes(saver.crashes() + 1);
  loop.stop();
  ui.openError(false, () => location.reload());
}
window.addEventListener('error', (e) => onFatal(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => onFatal(e.reason));

// Hook for the smoke test and the scenes (scripts/smoke.mjs, scenes.mjs). Nothing on the screen leads here.
window.__game = {
  get state() { return state; }, set state(s) { state = s; running = true; seenEvent = s.eventId; stepId = ''; idle = 0; view.home = false; select({}); },
  get career() { return career; }, set career(c) { career = cleanCareer(c); saver.saveMeta(career); },
  get frameMs() { return frameMs; }, get fit() { return fit(); }, get paused() { return paused; },
  get guide() { return { id: stepId, bold, hold, t: stepT, seen }; },
  dispatch, start, view, ui, saver, away, levelById, clockRuns,
  learn() { career.learned = true; for (const id of Object.keys(CONFIG.tips)) career.tips[id] = true; },
};

/**
 * For the check: a foreign, wide font and 10 % larger type on every rule of style.css. No field may hang on the metrics
 * of one font – the real device has other ones than any test browser. Returns the way back.
 */
function harden() {
  const undo = []; const tag = document.createElement('style');
  const walk = (rules) => { for (const r of rules) { if (r.cssRules) walk(r.cssRules); const v = r.style?.fontSize; if (v?.endsWith('px')) { undo.push([r.style, v]); r.style.fontSize = `${(parseFloat(v) * 1.1).toFixed(2)}px`; } } };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  tag.textContent = '* { font-family: "DejaVu Serif", "Bitstream Charter", Georgia, serif !important; } body { font-size: 19.8px !important; }';
  document.head.appendChild(tag);
  return () => { for (const [style, v] of undo) style.fontSize = v; tag.remove(); };
}
window.__game.harden = harden;

/** The scripted check of every screen (scripts/smoke.mjs runs it in all release sizes). Throws at the first thing that is wrong. */
window.__smoke = async () => {
  const fail = (text) => { throw new Error(text); };
  const $ = (sel) => document.querySelector(sel); const $$ = (sel) => [...document.querySelectorAll(sel)];
  const still = document.createElement('style'); // no transition in flight: every box is where it belongs
  still.textContent = '* { transition: none !important; animation: none !important; }';
  document.head.appendChild(still);
  const touch = (type, x, y, id = 1) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, bubbles: true }));
  const pull = (a, b) => { touch('pointerdown', a.x, a.y); touch('pointermove', (a.x + b.x) / 2, (a.y + b.y) / 2); touch('pointermove', b.x, b.y); touch('pointerup', b.x, b.y); };
  const tap = (p) => { touch('pointerdown', p.x, p.y); touch('pointerup', p.x, p.y); };
  const frame = (n = 1, dt = 0.1) => { for (let i = 0; i < n; i++) { showEvents(); guide(dt, 1000); ui.update(state, view); ui.yard(state, view.city, fit().at); document.body.classList.toggle('at-home', view.home); } };
  const run = (sec) => { for (let i = 0; i < sec * CONFIG.sim.tickRate && !state.over && !state.choice; i++) step(state, 1 / CONFIG.sim.tickRate); frame(); };
  const seen = (el) => el.offsetWidth > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.finger, .hint:not(.show), .hangar:not(.show)');
  const range = document.createRange();
  const words = (node) => node.textContent.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
  const SEED = 20261226;
  let mode = '';
  /**
   * Release check of one screen: everything inside the window, type from 13 px, no text cut by its own field, nothing
   * sticks out of the box that lays it out, tap targets from 44 px and 8 px apart.
   */
  const check = (screen) => {
    const name = mode + screen; const all = $$('#ui *').filter(seen); const px = (v) => Math.round(v * 10) / 10;
    for (const el of all) {
      const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); const who = `<${el.className?.baseVal ?? (el.className || el.tagName)}>`;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (el.closest('svg') || el.matches('.modal, .airfield')) continue;
      if (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5) fail(`${name}: ${who} runs out of the window (${px(b.left)}, ${px(b.top)}, ${px(b.right)}, ${px(b.bottom)} in ${innerWidth} × ${innerHeight})`);
      if (own && parseFloat(cs.fontSize) < 13) fail(`${name}: "${el.textContent.trim().slice(0, 24)}" is set in ${cs.fontSize} (at least 13 px)`);
      if (own && cs.display !== 'inline') {
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        // Wider than its field, or more lines than its field holds (a field that clips or scrolls would hide them).
        const tight = parseFloat(cs.lineHeight) < parseFloat(cs.fontSize) * 1.2; // a headline with tight leading: its letters may reach over its line
        if (r.width > b.width + 1.5 || el.scrollWidth > el.clientWidth + 1.5 || (!tight && el.scrollHeight > el.clientHeight + 2.5)) fail(`${name}: "${el.textContent.trim().slice(0, 24)}" in ${who} is cut (text ${px(r.width)} × ${px(r.height)}, field ${px(b.width)} × ${px(b.height)})`);
      }
      if (/flex|grid/.test(cs.display)) for (const k of el.children) {
        if (!seen(k) || /absolute|fixed/.test(getComputedStyle(k).position)) continue;
        const q = k.getBoundingClientRect(); const out = Math.max(b.left - q.left, b.top - q.top, q.right - b.right, q.bottom - b.bottom);
        if (out > 1) fail(`${name}: <${k.className || k.tagName}> sticks ${px(out)} px out of ${who} (${px(q.width)} × ${px(q.height)} in ${px(b.width)} × ${px(b.height)})`);
      }
    }
    const under = ui.modalOpen ? $('.modal') : null; // with a sheet open only its own buttons count
    const taps = all.filter((el) => el.matches('[data-act]') && !el.disabled && (!under || under.contains(el)));
    for (const el of taps) { const b = el.getBoundingClientRect(); if (b.width < 43.5 || b.height < 43.5) fail(`${name}: tap target <${el.className}> "${el.textContent.trim().slice(0, 20)}" is ${px(b.width)} × ${px(b.height)} (at least 44)`); }
    for (const a of taps) for (const c of taps) {
      if (a === c || a.contains(c) || c.contains(a)) continue;
      const p = a.getBoundingClientRect(); const q = c.getBoundingClientRect();
      const gap = Math.max(q.left - p.right, p.left - q.right, q.top - p.bottom, p.top - q.bottom);
      if (gap < 7.5) fail(`${name}: <${a.className}> "${a.textContent.trim().slice(0, 16)}" and <${c.className}> "${c.textContent.trim().slice(0, 16)}" are ${px(gap)} px apart (at least 8)`);
    }
  };
  const act = (name, n = 0) => { const el = $$(`[data-act="${name}"]`).filter(seen)[n]; if (!el) fail(`${mode}no button "${name}" on the screen "${ui.kind}"`); el.click(); return el; };
  const all = Object.fromEntries(Object.keys(CONFIG.tips).map((id) => [id, true]));
  const begin = (id) => { start(id, SEED); ui.hush(); }; // the check does not wait for the sentence of the level to pass
  const fresh = () => { saver.clear(); saver.crashes(0); career = cleanCareer({}); saver.saveMeta(career); running = false; paused = false; state = createGame(LEVELS[0].id); ui.openHome(); };

  const pass = () => {
    // The first title: one button to play and the way into "So spielst du". The career appears with the first flight.
    fresh();
    if (!$('.home [data-act="play"]') || !$('.home [data-act="manual"]') || $('.home [data-act="career"]')) fail('The first title must show "Losfliegen" and "So spielst du", nothing else');
    if (!$('.home .version').textContent.includes(GAME.version)) fail('The title must show the version');
    check('title');
    // "So spielst du": five cards with a picture, then the lookup with every sign, city, aircraft, extension and reward.
    act('manual');
    for (let i = 0; i < TEXT.cards.length; i++) {
      if (!$('.manual .pic') || $('.manual h3').textContent !== TEXT.cards[i].title) fail(`Card ${i + 1} of "So spielst du" needs its picture and title`);
      check(`manual card ${i + 1}`);
      act('next');
    }
    const lists = { signs: Object.keys(TEXT.signs).length, cities: Object.keys(CONFIG.cities).length, planes: Object.keys(CONFIG.planes).length, build: Object.keys(CONFIG.build).length, perks: Object.keys(CONFIG.perks).length };
    const tabTop = Math.round($('[data-act="tab"]').getBoundingClientRect().top);
    for (const [tab, n] of Object.entries(lists)) {
      $(`[data-act="tab"][data-tab="${tab}"]`).click();
      // Blind test 2: the tabs stay where the finger found them, whatever the height of the page.
      if (Math.round($('[data-act="tab"]').getBoundingClientRect().top) !== tabTop) fail(`The tabs of "So spielst du" must not move (${tab})`);
      if ($$('.entry').length !== n || $$('.entry canvas').length !== n) fail(`The lookup "${tab}" must list ${n} things with a picture (${$$('.entry').length})`);
      check(`lookup ${tab}`);
    }
    act('close');
    if (ui.kind !== 'home') fail('Closing "So spielst du" must lead back to the title');

    // The guided flight: the clock waits, and the first sentence says at once what the travellers want and what to do
    // (blind test 1: an airport was marked, but nothing said what to do). A button skips it.
    act('play');
    frame();
    if (state.level !== INTRO || stepId !== 'route' || clockRuns() || !$('.skip.show')) fail(`The first flight must start guided and wait (${state.level}, step "${stepId}")`);
    if ($('.hint.show')?.textContent !== TEXT.guide.route(TEXT.city.BER, TEXT.city.PAR) || !view.mark?.from) fail('The first picture of the guided flight must say what to do and show the drag');
    if ($$('.track .stars .on').length !== 3) fail('The head must show the three stars of the level');
    check('guided: first route');
    frame(55);
    if (stepId !== 'route' || clockRuns() || state.time !== 0) fail(`The guide must wait for the first drag (step "${stepId}")`);
    frame(85);
    if (!bold || !$('.hint.bold') || $('.hint').textContent !== TEXT.guide.routeAgain(TEXT.city.BER, TEXT.city.PAR)) fail('After 8 seconds without the drag the step must show itself again, more clearly');
    check('guided: said again');
    // A tap instead of a drag: a sentence says what to do, nothing else happens.
    bold = false; stepT = 0;
    const at = fit().at;
    tap(at.BER);
    if (state.routes.length || !bold || $('.hint').textContent !== TEXT.say.tapCity(TEXT.city.BER)) fail('A tap on an airport must explain the drag');
    // A second finger changes nothing; a touch the system takes away leaves no half route.
    touch('pointerdown', at.BER.x, at.BER.y); touch('pointermove', at.BER.x - 40, at.BER.y + 30);
    touch('pointerdown', at.PAR.x, at.PAR.y, 2); touch('pointerup', at.PAR.x, at.PAR.y, 2);
    if (!view.drag || state.routes.length) fail('A second finger must not end or change the drag');
    touch('pointercancel', 0, 0);
    if (view.drag || state.routes.length) fail('A cancelled touch must leave nothing behind');
    // Pull over the edge of the screen and let go on nothing: no route.
    pull(at.BER, { x: -30, y: innerHeight + 40 });
    if (state.routes.length) fail('A drag into the open must not make a route');
    if ($('.hint').textContent !== TEXT.say.noAirport) fail('A drag that ends on nothing must say that no airport is there');
    pull(at.BER, at.PAR);
    frame();
    if (state.routes.length !== 1 || stepId !== 'fly' || !clockRuns()) fail(`The first route must start the clock and the next step (step "${stepId}")`);
    pull(at.PAR, at.BER);
    if (state.routes.length !== 1 || $('.hint').textContent !== TEXT.no.exists) fail('The same route twice must be refused with its reason');
    run(11); ui.hush(); frame();
    if (!state.delivered) fail('No traveller arrived on the first route of the guided flight');
    if (stepId !== 'goal' || !$('.goal.marked') || $('.hint').textContent !== TEXT.guide.goal(levelOf(state).goal)) fail(`After the first arrivals the guide must name the goal (step "${stepId}")`);
    check('guided: first arrivals');

    // The menu: the clock stands; everything a player needs is in it; restart and intro ask first.
    act('menu');
    if (ui.kind !== 'menu' || clockRuns()) fail('The menu must stop the clock');
    for (const a of ['resume', 'restart', 'manual', 'leave']) if (!$(`.menu [data-act="${a}"]`)) fail(`The menu lacks "${a}"`);
    // Blind test 2: in the guided flight "Neu starten" begins it again; a second button for the same thing is not there.
    if ($('.menu [data-act="intro"]')) fail('The menu of the guided flight must not offer a second button that starts it again');
    if (!$('.menu .version').textContent.includes(GAME.version)) fail('The menu must show the version');
    check('menu');
    const t0 = state.time;
    act('restart');
    if (ui.kind !== 'ask' || state.time !== t0) fail('"Neu starten" must ask first');
    if ($('.ask h2').textContent !== TEXT.ask.restartIntro.q) fail('In the guided flight the question names the guided flight');
    check('question');
    act('no');
    if (ui.kind !== 'menu') fail('The way back must lead to the menu');
    act('manual'); act('close');
    if (ui.kind !== 'menu') fail('"So spielst du" must lead back to the menu');
    act('resume');
    if (ui.modalOpen || !clockRuns()) fail('"Weiter" must go on');
    // The app goes to the background: the game waits in the menu and no time passes.
    away();
    if (ui.kind !== 'menu' || clockRuns() || state.time !== t0) fail('Going to the background must stop the game in the menu');
    act('resume');

    // The first weekend: one of two, and the new aircraft waits below.
    // (Blind test 1: the sheet came up under a finger that was drawing a route, and the route was lost.)
    for (let i = 0; i < 60 * CONFIG.sim.tickRate && !state.choice; i++) step(state, 1 / CONFIG.sim.tickRate);
    const first = fit().at; const cities = Object.keys(state.cities); const routes = state.routes.length;
    const free = cities.flatMap((a) => cities.map((b) => [a, b])).find(([a, b]) => a < b && !state.routes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)));
    touch('pointerdown', first[free[0]].x, first[free[0]].y); touch('pointermove', (first[free[0]].x + first[free[1]].x) / 2, (first[free[0]].y + first[free[1]].y) / 2);
    frame();
    if (!state.choice || ui.modalOpen) fail('The weekend must wait while a finger draws a route');
    touch('pointermove', first[free[1]].x, first[free[1]].y); touch('pointerup', first[free[1]].x, first[free[1]].y);
    frame();
    if (ui.kind !== 'weekend' || $$('.card').length !== 2) fail(`The weekend must offer two cards once the finger is up (${ui.kind})`);
    if ($$('.card .now').some((n) => n.textContent.length < 12)) fail('Every reward must say what it changes right now');
    // Blind test 2: two cards never say the same; the sheet lies at the top, clear of shop and keys, and leaves the map in view; the head says "Wochenende".
    if ($$('.card .now')[0].textContent === $$('.card .now')[1].textContent) fail(`Both rewards say the same: "${$('.card .now').textContent}"`);
    const stripBox = $('.weekend .sheet').getBoundingClientRect();
    if (stripBox.bottom > CONFIG.ui.hudBar + 12 || stripBox.right > $('.keys').getBoundingClientRect().left) fail(`The weekend must be a strip at the top, no higher than the bar and left of the keys (${Math.round(stripBox.bottom)} px high, ends at ${Math.round(stripBox.right)})`);
    ui.update(state, view);
    if ($('.week span').textContent !== TEXT.weekend.title) fail(`While a reward waits the head must name the weekend, not "${$('.week span').textContent}"`);
    check('weekend');
    const planes = state.planes.length;
    $('.card').dispatchEvent(new MouseEvent('click', { bubbles: true })); // one tap, right after the sheet came up, chooses (blind test 1: the first tap was swallowed)
    frame();
    if (state.planes.length <= planes || ui.modalOpen) fail('The chosen reward must arrive with the first tap and the sheet must close');
    if (state.routes.length !== routes + 1) fail('The route drawn while the weekend began must exist after the reward');
    check('guided: after the weekend');
    // Skipping ends the guided flight for good and leads to the own airport.
    act('skip');
    if (!career.learned || ui.kind !== 'career' || running || !$('.next b').textContent.includes(TEXT.level[LEVELS[0].id])) fail('Skipping must end the guided flight and show the first level');
    // (Blind test 1: the staked plot looked like a button, and nothing said what the picture is for.)
    if ($('.career-title .sub')?.textContent !== TEXT.home.sub) fail('The career must say in one sentence what it is');
    // Blind test 2: the start of the next level looks like the button it is.
    if (!$('.next .go')?.textContent.includes(TEXT.play) || !$('.next .go svg')) fail('The button of the next level must say "Losfliegen"');
    if ($('.plot')?.textContent !== TEXT.home.nextPart(1, TEXT.home.parts[1]) || getComputedStyle($('.plot')).pointerEvents !== 'none' || $('.plot').matches('button, [data-act]')) fail('The staked plot must be named as the next part, and must not be a button');
    check('career: start');
    act('play');
    frame();
    if (state.level !== LEVELS[0].id || ui.modalOpen || $('.skip.show')) fail('The button of the career must start level 1');
    // The speed the player chose is still there after the app was closed (blind test 1: 2× fell back to 1×); a new level starts at 1×.
    act('speed');
    if (rate !== 2 || !career.fast || !saver.loadMeta({}).fast) fail('Double speed must be stored');
    // A ring passes 30 %: the head shows two stars, and a sentence says so at that moment.
    career.tips = { ...all };
    pull(fit().at.BER, fit().at.PAR); ui.hush();
    state.cities.PAR.waiting = Array(14).fill('BER'); state.cities.PAR.ring = CONFIG.stars.three - 0.01; run(1);
    if ($$('.track .stars .on').length !== 2 || $('.hint').textContent !== TEXT.say.starLost(2, CONFIG.stars.three)) fail(`The head must show the lost star and say why (${$$('.track .stars .on').length} stars, "${$('.hint').textContent}")`);
    check('level 1: a star lost');
    // A route without an aircraft, and none to spare: after a while the guide says that a tap closes it.
    begin(LEVELS[0].id);
    if (rate !== 1 || career.fast) fail('A new level must start at single speed');
    pull(fit().at.BER, fit().at.PAR); run(16); pull(fit().at.BER, fit().at.MUC); pull(fit().at.PAR, fit().at.MUC); ui.hush();
    career.tips.close = false; frame();
    if (stepId !== 'close' || !view.mark?.ring || $('.hint').textContent !== TEXT.guide.close) fail(`An empty route with no aircraft to spare must say once that it can be closed (step "${stepId}")`);
    // Blind test 3: said once, never urged – not even when the player waits.
    career.tips.close = true; idle = CONFIG.guide.nudge; frame();
    if (stepId === 'close') fail('Closing an empty route must not be urged a second time');
    check('level 1: empty route');

    // Level 3: money. The till is explained first, then buying. Price shown = price paid.
    career.tips = { empty: true, ring: true };
    begin('alpine');
    frame();
    if (stepId !== 'cash' || !$('.cash.marked') || $('.cash').textContent !== money(state.cash)) fail(`Level 3 must explain the till first (step "${stepId}")`);
    if (!/kaufst du Flugzeuge/.test($('.hint').textContent) || !/Pleite gehen kannst du nicht/.test($('.hint').textContent)) fail('Level 3 must say what money is for and that nobody goes bankrupt');
    check('level 3: the till');
    pull(fit().at.ZRH, fit().at.PAR);
    career.tips.cash = true; state.cities.VIE.waiting = Array(8).fill('ZRH'); frame();
    if (stepId !== 'buy' || !$('.buy.marked')) fail(`Level 3 must point at the first aircraft the player can buy (step "${stepId}")`);
    check('level 3: buy');
    // Blind test 3: before a route is drawn, the game says which aircraft flies it and what a flight costs. The words leave with the finger.
    { const z = fit().at.ZRH; const w = fit().at.VIE; const pv = routePreview(state, 'ZRH', 'VIE');
      touch('pointerdown', z.x, z.y); touch('pointermove', (z.x + w.x) / 2, (z.y + w.y) / 2); touch('pointermove', w.x, w.y); frame();
      const said = $('.preview.show')?.textContent ?? '';
      if (!said.includes(TEXT.preview.route(TEXT.plane[pv.type].name)) || !said.includes(TEXT.preview.money(TEXT.plane[pv.type].name, pv.money.cost, pv.money.even))) fail(`A route in the making must name its aircraft and the cost of a flight ("${said}")`);
      check('level 3: route preview');
      touch('pointerup', w.x, w.y); frame();
      if ($('.preview.show') || !state.routes.some((r) => (r.a === 'VIE' || r.b === 'VIE'))) fail('The preview must leave with the finger, and the route must stand'); }
    const card = $('.buy'); const price = planePrice(state, card.dataset.type); const cash = state.cash;
    if (!card.textContent.includes(money(price)) || !card.textContent.includes(TEXT.plane[card.dataset.type].fact)) fail('A card of the shop must show price and effect');
    // Blind test 2: the rule about prices stands on the card before the first buy – and what it says is what the buy then does, for every card.
    const then = Object.fromEntries($$('.buy').map((b) => [b.dataset.type, b.querySelector('.then').textContent]));
    if ($('.hint').textContent !== TEXT.tips.buy(TEXT.plane[$('.buy.marked').dataset.type].name)) fail('The first tip about buying must say that prices rise');
    card.click(); ui.hush(); frame();
    if ($('.buy') !== card) fail('The cards of the shop must stay the same nodes while prices change: a finger may rest on one');
    for (const b of $$('.buy')) if (then[b.dataset.type] !== TEXT.then(planePrice(state, b.dataset.type))) fail(`The card said "${then[b.dataset.type]}", the ${b.dataset.type} now costs ${planePrice(state, b.dataset.type)}`);
    if (cash - state.cash !== price || $('.cash').textContent !== money(cash - price) || !$('.plane')) fail(`The buy cost ${cash - state.cash}, the card said ${price}`);
    state.cash = 0; ui.hush(); frame();
    if (stepId !== 'broke' || $('.hint').textContent !== TEXT.tips.broke) fail(`An empty till must say that the aircraft fly on (step "${stepId}")`);
    const short = $('.buy.short'); if (!short) fail('A card the player cannot pay must look different');
    short.click();
    if (state.cash !== 0 || $('.hint').textContent !== TEXT.no.short(planePrice(state, short.dataset.type))) fail('A buy without money must cost nothing and say what is missing');
    state.cash = 50; run(14); career.tips.buy = true; frame();
    if (!state.routes.some((r) => r.profit !== 0)) fail('No flight was booked to a route');
    check('level 3: running');
    // A won level with money: the end says what was left in the till, and that it does not count for the stars.
    state.delivered = levelOf(state).goal - 1; state.cities.ZRH.waiting = ['PAR', 'PAR']; state.cities.PAR.waiting = ['ZRH', 'ZRH']; run(20);
    if (!state.over?.won || ui.kind !== 'end' || !$('.end').textContent.includes(TEXT.end.cash(state.cash))) fail('The end of a level with money must name the till');
    check('won with money');
    // The longest values: a rich player late in a long level, three cards in the shop and three free aircraft.
    begin('europe');
    career.tips = { ...all };
    state.cash = 98765; state.bought = 40; state.delivered = 479;
    for (let i = 0; i < 3; i++) applyAction(state, { type: 'buyPlane', plane: 'jumbo' });
    frame();
    check('the longest values');

    // Level 5: tap an airport, see what building gives and costs, build. Preview = result.
    career.tips = { ...all, build: false };
    begin('hub');
    pull(fit().at.MUC, fit().at.LON);
    state.cities.MUC.waiting = Array(9).fill('LON'); frame();
    if (stepId !== 'build' || !view.mark?.ring) fail(`Level 5 must show where to tap to build (step "${stepId}")`);
    tap(fit().at.MUC); frame();
    const hall = hallOf(state, 'MUC'); const step5 = $('.yard.show [data-what="terminal"]');
    if (!step5 || !step5.textContent.includes(TEXT.build.terminal.gain(hall, hall + CONFIG.build.terminal.hall)) || !step5.textContent.includes(money(buildPrice(state, 'terminal')))) fail('The building sheet must show seats before → after and the price');
    check('level 5: building');
    const pay = buildPrice(state, 'terminal'); const before = state.cash;
    step5.click(); frame();
    if (hallOf(state, 'MUC') !== hall + CONFIG.build.terminal.hall || before - state.cash !== pay) fail('The terminal must give the seats and cost the price it showed');
    state.cash = 0; frame();
    if (!$('.yard .step.short small')?.textContent.includes(money(buildPrice(state, 'terminal')))) fail('A step the player cannot pay must say what is missing');
    check('level 5: no money');
    state.cash = 900; applyAction(state, { type: 'build', city: 'MUC', what: 'runway' }); applyAction(state, { type: 'build', city: 'MUC', what: 'terminal' }); frame();
    if ($$('.yard .step.done').length !== 2) fail('Finished steps must say so');
    check('level 5: built');
    tap(fit().at.MUC); frame();
    if ($('.yard.show')) fail('A second tap must close the building sheet');

    // A won level: stars, the fullest ring, the way to the next star; then the airport grows.
    career = cleanCareer({ learned: true, tips: all });
    begin('scenario');
    state.peak = 0.4567; state.delivered = levelOf(state).goal - 1;
    pull(fit().at.BER, fit().at.PAR); state.cities.BER.waiting = ['PAR', 'PAR']; run(14);
    if (!state.over?.won || ui.kind !== 'end' || $$('.end .stars .on').length !== 2 || !$('.end').textContent.includes('45') || running) fail(`A won level must show its stars and its fullest ring (${ui.kind})`);
    if ($$('.track .stars .on').length !== 2) fail('The stars of the head must be the stars of the end');
    if (career.stars.scenario !== 2 || saver.load()) fail('The stars must be stored and the finished level must not come back');
    check('won');
    act('next');
    if (ui.kind !== 'career' || $$('.tag').length !== 1 || !$('.next b').textContent.includes(TEXT.level.network)) fail('After the first win the career must show one building and the next level');
    ui.tick(performance.now() + 5000);
    if ($('.modal.growing')) fail('The growing airport must come to rest');
    if (words($('.modal')) > 25) fail(`The career holds ${words($('.modal'))} words (at most 25)`);
    check('career: one level');
    // A lost level: the airport, how far the player came, what would have helped; one tap starts again.
    act('play');
    pull(fit().at.BER, fit().at.PAR); state.cities.PAR.waiting = Array(14).fill('BER'); state.cities.PAR.ring = 0.99; run(2);
    if (state.over?.won !== false || ui.kind !== 'end' || !$('.end h2').textContent.includes(TEXT.city.PAR) || $('.end p').textContent.length < 20) fail('A lost level must name the airport and give advice');
    check('lost');
    act('again'); frame();
    if (state.over || state.level !== 'network' || ui.modalOpen || !running) fail('"Nochmal" must start the level again with one tap');
    // Leaving a running level asks first.
    act('menu'); act('leave');
    if (ui.kind !== 'career') fail('The menu must lead to the own airport');
    act('close');
    if (ui.kind !== 'home' || !ui.modalOpen) fail('The X on the own airport must lead back to the title');
    act('career');
    act('replay');
    if (ui.kind !== 'ask') fail('Another level must ask before the running one is lost');
    check('question: other level');
    act('no');
    // Every level won: six buildings, every tag free to tap.
    career = cleanCareer({ learned: true, tips: all, stars: Object.fromEntries(LEVELS.map((l, i) => [l.id, 1 + (i % 3)])) });
    running = false; ui.openCareer();
    if ($$('.tag').length !== LEVELS.length || !$('.next.done')) fail('The finished career must show every level as a building');
    if (words($('.modal')) > 25) fail(`The finished career holds ${words($('.modal'))} words (at most 25)`);
    check('career: every level');
    ui.openHome();
    if (!$('.home [data-act="career"]')) fail('The title of a player who has flown must lead to the airport');
    check('title: known');
    ui.openError(true, () => ui.openHome());
    check('error');
    act('reload');
    if (ui.kind !== 'home') fail('The error sheet must lead on');
  };
  try {
    pass();
    // A sentence for a moment leaves again, also when the guide has nothing to say.
    ui.hush(); ui.toast(TEXT.no.exists, 30);
    await new Promise((done) => setTimeout(done, 90));
    if ($('.hint.show')) fail('A sentence for a moment must leave again');
    // Once more with a foreign font and larger type: the real device has other metrics than this browser.
    const soften = harden();
    mode = 'hard: ';
    try { pass(); } finally { soften(); }
  } finally { still.remove(); }
  // Leave a running level behind for the picture of the smoke test.
  career = cleanCareer({ learned: true, tips: all });
  start('alpine', SEED);
  pull(fit().at.ZRH, fit().at.PAR);
  for (let i = 0; i < 20 * CONFIG.sim.tickRate; i++) step(state, 1 / CONFIG.sim.tickRate);
};
