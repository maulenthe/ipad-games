// Flugzeuge erklären (Gesellschafter 20.12., „Flugzeuge Tutorial?“): the guided lesson before the first air wave a
// player meets – three steps on the coach card of the tutorial, each with a picture and the finder on the map:
// 1. what comes and where it flies, 2. which towers hit it, 3. what to build and what that tower needs.
// The lesson shows once per profile and kind (meta.tipsSeen): „bow“ on a map without flak (Kohlental), „flak“ on the
// first map with flak. airAhead() is the warning in the wave preview one wave before. View data and flow, no state change.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { def } from './sim/network.js';
import { getMap, airOf } from './sim/map.js';
import { waveGroups, waveCount } from './sim/waves.js';
import { isAvailable } from './sim/buildings.js';
import { counterTower, counterTip, counterShort } from './sim/stats.js';
import { airDanger } from './hints.js';
import { airSpot, airDepotSpot, airNear } from './placement.js';
import { makerOf } from './feedcause.js';

const L = CONFIG.airLesson;
const firstMemo = new WeakMap(); // state -> { wave, type } | null (the wave plan of a match is fixed)

/** The first wave of this match with an air enemy: { wave, type }, or null. */
export function firstAir(state) {
  if (firstMemo.has(state)) return firstMemo.get(state);
  let hit = null;
  for (let w = 1; w <= waveCount(state) && !hit; w++) {
    const g = waveGroups(w, state).find((x) => CONFIG.enemies[x.type]?.air);
    if (g) hit = { wave: w, type: g.type };
  }
  firstMemo.set(state, hit);
  return hit;
}

/**
 * The lesson that is due now: { wave, type, key } – build phase, the first air wave of the match is one of the next
 * L.ahead waves and (Kohlental) its air route is open. key = the id in meta.tipsSeen. null otherwise.
 */
export function airLessonDue(state) {
  if (state.phase !== 'build') return null;
  const first = firstAir(state);
  if (!first || first.wave <= state.wave || first.wave - state.wave > L.ahead) return null;
  if (getMap(state.mapId).air && !airOf(state)) return null; // the card „Neu: Flieger“ opens the route first
  return { ...first, key: `lesson:air:${isAvailable(state, 'flak') ? 'flak' : 'bow'}` };
}

/** „Welle 11: Flieger“ for the preview of the wave before the first air wave: { type, ahead, line }, or null. */
export function airAhead(state) {
  const first = firstAir(state);
  if (state.phase !== 'build' || !first || first.wave !== state.wave + 2) return null;
  return { type: first.type, ahead: first.wave, line: airDanger(state, first.type) ?? counterShort(state, first.type) };
}

const names = (list) => list.map((x) => def(x).name).join(', ');

/**
 * The three steps of the lesson for enemy `type` in wave `wave`: [{ title, text, sign, at ({ x, y } in tiles: where the
 * camera goes and the finder stands, or null), size (finder in tiles), next (button), go (the last step: the pole
 * for mapfocus.js onSupply – the tower with its ghost at the line; air false: only the build tool) }].
 */
export function airLessonSteps(state, type, wave) {
  const line = !!airOf(state);
  const towers = Object.keys(CONFIG.buildings).filter((x) => def(x).tower && isAvailable(state, x));
  const hit = towers.filter((x) => !def(x).tower.ground);
  const miss = towers.filter((x) => def(x).tower.ground);
  const tower = counterTower(state, type) ?? hit[0] ?? 'crossbow';
  const ammo = def(tower).tower.ammo;
  const maker = makerOf(ammo);
  const inputs = Object.keys(def(maker)?.recipe?.in ?? {}).map((g) => CONFIG.goods[g].name).join(' + ');
  const spot = line ? airSpot(state, tower) ?? airDepotSpot(state) : null;
  const near = line ? airNear(state) : null;
  const start = getMap(state.mapId).lines[0][0];
  return [
    { title: t('Neu: Flieger'), sign: { kind: 'enemy', type }, size: L.finder, next: t('Weiter ›'),
      at: near ?? (line ? null : { x: start[0], y: start[1] }),
      text: line ? t('Flieger kommen in Welle {n}. Sie fliegen über die „rote Strichlinie“, nicht über den Pfad.', { n: wave })
        : t('Flieger kommen in Welle {n}. Sie fliegen über den Pfad und sind schneller als Läufer.', { n: wave }) },
    { title: t('Nicht jeder Turm trifft sie'), sign: { kind: 'building', type: miss[0] ?? hit[0] ?? tower }, at: null, next: t('Weiter ›'),
      text: `${t('Gegen Flieger: {list}.', { list: names(hit) })}${miss.length ? ` ${t('Nur gegen den Boden: {list}.', { list: names(miss) })}` : ''}${line ? ` ${t('Ein Turm trifft nur, wenn die Linie in seiner Reichweite liegt.')}` : ''}` },
    { title: t('Das baust du: {tower}', { tower: def(tower).name }), sign: { kind: 'building', type: tower }, size: 1, next: t('{name} ›', { name: def(tower).short ?? def(tower).name }),
      at: spot ? { x: spot.col + 0.5, y: spot.row + 0.5 } : null, go: { tower, air: line },
      text: `${counterTip(state, type)} ${t('Munition: {maker} macht {good} aus {inputs}.', { maker: def(maker).name, good: CONFIG.goods[ammo].name, inputs })}` },
  ];
}

/**
 * The flow. host: { state(), seen(key), markSeen(key), ui(), blocked() (tutorial, a window or a card is open),
 * rectOf([col, row, w, h]) → screen rect, glide(x, y) (tiles), build(pole) }.
 * → { update(), open(), next(), skip(), pending(stageId) }
 */
export function createAirLesson(host) {
  let run = null; // { of: state, key, steps, i }

  function show() {
    const s = run.steps[run.i];
    const k = s.size ?? 0;
    host.ui().setCoach({ step: t('Flieger {i}/{n}', { i: run.i + 1, n: run.steps.length }), index: run.i, count: run.steps.length, sign: s.sign,
      title: s.title, text: s.text, next: s.next, last: false, tap: false,
      rect: s.at && k ? host.rectOf([s.at.x - k / 2, s.at.y - k / 2, k, k]) : null });
  }
  function end(seen) {
    if (!run) return;
    if (seen) host.markSeen(run.key);
    run = null;
    host.ui().setCoach(null);
  }
  function go(i) {
    run.i = i;
    const s = run.steps[i];
    if (s.at) host.glide(s.at.x, s.at.y);
  }

  return {
    /** Once per frame, after the tutorial flow. */
    update() {
      const state = host.state();
      if (run && (run.of !== state || state.phase !== 'build')) end(false); // the wave came first: the lesson waits for the next build phase
      if (!run) {
        const due = host.blocked() ? null : airLessonDue(state);
        if (!due || host.seen(due.key)) return;
        run = { of: state, key: due.key, steps: airLessonSteps(state, due.type, due.wave), i: 0 };
        go(0);
      }
      show();
    },
    open: () => !!run,
    /** „Weiter ›“ / the build button of the last step. True when the lesson took the tap. */
    next() {
      if (!run) return false;
      const s = run.steps[run.i];
      if (run.i < run.steps.length - 1) { go(run.i + 1); return true; }
      end(true);
      if (s.go) host.build(s.go);
      return true;
    },
    /** „Überspringen“: the lesson counts as seen. */
    skip() {
      if (!run) return false;
      end(true);
      return true;
    },
    /** Does the lesson replace the card of learning stage `id` now (the card „Neu: Flieger“ says the same in one block)? */
    replaces(state, id) {
      const due = id === 'airway' ? airLessonDue(state) : null;
      return !!due && !host.seen(due.key);
    },
  };
}
