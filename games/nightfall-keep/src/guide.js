// The introduction: the first two days of Kronland, one sentence at a time, a finger on the real thing.
// The step is read from the game itself (what stands, what is picked), so a wrong tap, a pause or closing the app never loses the place.
import { CONFIG } from './config.js';
import { inspectSite } from './sim/placement.js';
import { attackEntrance, pointOnPath } from './sim/map.js';
import { suggestWallLine } from './sim/wall-line.js';
import { buildCostOf, upgradeOptions } from './sim/rules.js';
import { nextStage } from './sim/keep.js';

// Goal → first act → what it does → buying and why → danger → how to lose → what the last night asks for.
export const STEPS = ['goal', 'pickTower', 'placeTower', 'confirmTower', 'startNight', 'watch', 'pickHouse', 'placeHouse', 'confirmHouse',
  'danger', 'pickWall', 'drawWall', 'confirmWall', 'lose', 'plan', 'startNight2'];
/** Steps that only say something: "Weiter" goes on. */
export const TALK = ['goal', 'danger', 'lose', 'plan'];
const BUILDS = { Tower: 'archer', House: 'house', Wall: 'palisade' };

/** The building a step is about, or null. */
export const stepBuilding = (step) => BUILDS[step?.replace(/^(pick|place|draw|confirm)/, '')] ?? null;

/** Has the player built one of these himself (the starting village does not count)? */
const built = (state, type) => state.slots.some(s => s.building?.type === type && s.building.since !== null);
const attacked = (state) => state.paths[state.wave.attacks[0].pathId];

/**
 * The step of the introduction right now, or null when it is over.
 * `seen` = the read talk steps { goal, danger, lose, plan }; `view` = { placing: building type or null, preview: something waits for ✓ }.
 * A thing the player cannot pay is never asked for.
 */
export function guideStep(state, seen, view = {}) {
  if (!state.intro) return null;
  if (state.phase === 'night') return state.night === 1 ? 'watch' : null;
  if (state.phase !== 'day' || state.night > 2) return null;
  const build = (type, name, done) => {
    if (done || state.gold < priceOf(state, type)) return null;
    return view.placing !== type ? 'pick' + name : view.preview ? 'confirm' + name : type === 'palisade' ? 'drawWall' : 'place' + name;
  };
  if (state.night === 1) {
    if (!seen.goal) return 'goal';
    return build('archer', 'Tower', built(state, 'archer')) ?? 'startNight';
  }
  return build('house', 'House', built(state, 'house'))
    ?? (!seen.danger ? 'danger' : null)
    ?? build('palisade', 'Wall', attacked(state).walls.length > 0)
    ?? (!seen.lose ? 'lose' : !seen.plan ? 'plan' : 'startNight2');
}

/** What the step's purchase costs: a building, or the wall the introduction suggests. */
export function priceOf(state, type) {
  if (type !== 'palisade') return buildCostOf(state, type);
  const wall = guideWall(state);
  return wall ? wall.cost : Infinity;
}

/** May the player do this now? `what` = 'pick:<building>', 'startNight', 'slot' (tap a building), 'keep', 'council'. */
export function guideAllows(step, what) {
  if (!step) return true;
  if (what === 'startNight') return step === 'startNight' || step === 'startNight2';
  if (what.startsWith('pick:')) return stepBuilding(step) === what.slice(5);
  return false;
}

const TAU = Math.PI * 2;

/** Nearest free site for a building around a point (spiral search), or null. */
export function findSite(state, type, near, maxR = 220) {
  for (let r = 0; r <= maxR; r += 12) {
    for (let a = 0; a < 24; a++) {
      const { site } = inspectSite(state, type, near.x + Math.cos(a / 24 * TAU) * r, near.y + Math.sin(a / 24 * TAU) * r);
      if (site) return site;
    }
  }
  return null;
}

/** Where the attacked road meets the village: the place for walls and towers. */
export function roadFront(state) {
  const road = attacked(state);
  return pointOnPath(road, road.length - CONFIG.placement.frontDistance);
}

/** The spot the introduction marks: a tower beside the attacked road (behind the place of the wall), a house on the far side of the keep. */
export function buildTarget(state, building) {
  const front = roadFront(state);
  if (building !== 'archer') return findSite(state, building, { x: -front.x * 0.6, y: -front.y * 0.6 });
  return findSite(state, building, { x: front.x - front.uy * 80 + front.ux * 40, y: front.y + front.ux * 80 + front.uy * 40 });
}

/** The wall the introduction shows: across the attacked road, in front of the tower. Null when none can stand. */
export function guideWall(state) {
  const plan = suggestWallLine({ ...state, gold: Infinity }, attacked(state).id);
  return plan.reason ? null : plan;
}

/** Does a wall drawn by the player (points) cross the attacked road? Any such wall is right, not only the suggested one. */
export function wallCrossesAttack(state, lines) {
  const id = attacked(state).id;
  return lines.some(line => line.sites?.some(site => site.pathId === id));
}

/** What the step points at: { ui: selector } | { at: world point } | { from, to: world points of a drag } | null. */
export function guideMark(state, step) {
  switch (step) {
    case 'goal': return { at: { x: 0, y: CONFIG.guide.keepMark }, ring: true };
    case 'danger': { const p = attackEntrance(attacked(state)); return { at: { x: p.x, y: p.y }, ring: true }; }
    case 'lose': case 'plan': return { ui: '.keep-res' };
    case 'pickTower': case 'pickHouse': case 'pickWall': return { ui: `[data-build="${stepBuilding(step)}"]` };
    case 'placeTower': case 'placeHouse': { const at = buildTarget(state, stepBuilding(step)); return at ? { at: { x: at.x, y: at.y }, ring: true } : null; }
    case 'drawWall': { const wall = guideWall(state); return wall ? { from: wall.start, to: wall.end } : null; }
    case 'confirmTower': case 'confirmHouse': case 'confirmWall': return { ui: '.wall-confirm .accent' };
    case 'startNight': case 'startNight2': return { ui: '.main-action' };
    default: return null;
  }
}

// --- Maps open one after the other -----------------------------------------------------------------------
const won = (meta, campaign) => Object.keys(CONFIG.difficulty).some(d => meta.records?.[`${campaign}:${d}`] > 0);

/** Kronland and Graupass are always open, every later map after the map before it. Endlos is always open. */
export function campaignUnlocked(meta, campaign) {
  const i = CONFIG.campaignOrder.indexOf(campaign);
  return i < 2 || won(meta, campaign) || won(meta, CONFIG.campaignOrder[i - 1]);
}

/** A tip is said once. Returns true the first time. */
export function firstTip(meta, id) {
  if (meta.seen.includes(id)) return false;
  meta.seen.push(id);
  return true;
}

/** Hints after the introduction, the most urgent first: what only counts today, then what makes the village stronger. */
const TIPS = {
  twoSides: (s) => s.wave.attacks.length > 1,
  special: (s) => Boolean(s.wave.special),
  newRoad: (s) => s.night > 1 && s.paths.some(p => p.opens === s.night),
  ruin: (s) => s.slots.some(x => x.building?.ruined && !CONFIG.buildings[x.building.type].settler),
  council: (s) => s.council.points > 0,
  choice: () => true,
  keep: (s) => { const next = nextStage(s); return Boolean(next) && s.gold >= next.cost; },
  squad: (s) => s.troops.length > 0,
  upgrade: (s) => s.night >= 3 && s.slots.some(x => x.building && !x.building.ruined && upgradeOptions(s, x.building).some(o => o.cost <= s.gold)),
};
/** The next hint this morning calls for and the player has not seen (the game shows one per morning). */
export function dueTip(state, seen) {
  return Object.keys(TIPS).find(id => !seen.includes(id) && TIPS[id](state)) ?? null;
}
