// Kettenplan mit einem Tipp (Gesellschafter 07.12.: „Kette C nie gebaut, F zu kompliziert“): the buildings a tower
// still misses for its ammo, placed for the player – one tap shows them as ghosts, a second builds them all.
// Pure: plans on a copy of the state, never changes the real one.
import { CONFIG } from '../config.js';
import { def, centerOf, getNetwork, netRadius, depotStats } from './network.js';
import { checkPlacement, isUnlocked, buildingAt } from './buildings.js';
import { learnBlock } from './learn.js';
import { t, low } from '../i18n.js';
import { missingLink } from './supply.js';
import { applyAction } from './actions.js';
import { getMap, supplyClear, riverOn } from './map.js';

const RICH = 1e9; // gold of the planning copy – the plan never fails for gold, the price is the gold it used

/**
 * QA-SOFORT 17.12. (Nordlager W4: „Kette bauen ✓“, then the flak stood empty for good): a map with a second HQ has two
 * networks until a depot links them. The plan stays in the network of one HQ (`hq`, see chainAnchor): { has(b), covers(col,
 * row) } – a building in it, a tile it covers. hq null: the whole network (one HQ, or no anchor).
 */
export function scope(s, hq) {
  const net = getNetwork(s);
  if (hq == null) return { has: (b) => net.online(b), covers: (col, row) => net.covered(col, row) };
  const linked = (id) => !!net.route(id, hq);
  // a size-1 building that is no depot, for homesOf (the covering depots, rivers counted)
  const probe = { id: -1, type: 'crossbow', col: 0, row: 0 };
  return {
    has: (b) => { const h = net.homeOf.get(b.id); return h != null && linked(h); },
    covers: (col, row) => { probe.col = col; probe.row = row; return net.homesOf(probe).some(linked); },
  };
}

/**
 * The HQ whose network the chain of `tower` belongs to on a map with more than one HQ: the network at tile `at` (where the
 * tower goes), else of a tower of this type that stands, else of the first HQ. null with one HQ.
 */
export function chainAnchor(state, tower, at = null) {
  const hqs = state.buildings.filter((b) => b.type === 'hq');
  if (hqs.length < 2) return null;
  const net = getNetwork(state);
  const of = (b) => { const h = b && net.homeOf.get(b.id); return h == null ? null : hqs.find((q) => net.route(h, q.id))?.id ?? null; };
  return (at && of(net.depotAt(at.col + 0.5, at.row + 0.5))) ?? of(state.buildings.find((b) => b.type === tower && net.online(b))) ?? hqs[0].id;
}

/** Free tiles for `type` (network ignored), with the distance to the network of `hq`: 0 = inside, else tiles to cover. */
function spots(s, type, hq = null) {
  const map = getMap(s.mapId);
  const sc = scope(s, hq);
  const nodes = s.buildings.filter((b) => depotStats(b) && sc.has(b)).map((b) => ({ c: centerOf(b), r: netRadius(s, b) }));
  const hqb = hq != null ? s.buildings.find((b) => b.id === hq) : s.buildings.find((b) => def(b.type).fixed);
  const home = hqb ? centerOf(hqb) : { x: map.cols / 2, y: map.rows / 2 };
  const out = [];
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (!checkPlacement(s, type, col, row, false).ok) continue;
      const x = col + 0.5;
      const y = row + 0.5;
      const gap = sc.covers(col, row) ? 0 : Math.min(...nodes.map((n) => Math.hypot(n.c.x - x, n.c.y - y) - n.r));
      out.push({ col, row, gap, home: Math.hypot(home.x - x, home.y - y) });
    }
  }
  return out;
}

/**
 * Adds depots on the copy until tile (col, row) lies in the network: the shortest chain of new depots (breadth-first
 * over free depot tiles, each within a depot radius of the last and not across water – Rostfluss goes over the
 * bridge). false when that takes more than maxDepots.
 */
function bridge(s, col, row, steps, hq = null) {
  if (scope(s, hq).covers(col, row)) return true;
  const net = getNetwork(s);
  const map = getMap(s.mapId);
  // QA 15.12. (Gletscher): a map that marks its way with poles (`trail`) is planned over the poles first – the
  // ghosts stand where the poles stand. Only when the poles do not reach the field, any free tile counts.
  const poles = map.trail ? new Set(map.trail.map(([c, r]) => r * map.cols + c)) : null;
  return (poles && bridgeOver(s, col, row, steps, net, map, poles, hq)) || bridgeOver(s, col, row, steps, net, map, null, hq);
}

/** The breadth-first search of bridge() – new depots only on tiles in `only` (besides the network), when given. */
function bridgeOver(s, col, row, steps, net, map, only, hq) {
  const clear = riverOn(map, s) ? (a, b) => supplyClear(map, a.x, a.y, b.x, b.y, s) : () => true;
  const R = netRadius(s, { type: 'depot' });
  const goal = { x: col + 0.5, y: row + 0.5 };
  const free = new Map();
  for (const sp of spots(s, 'depot', hq)) if (!only || sp.gap === 0 || only.has(sp.row * map.cols + sp.col)) free.set(sp.row * map.cols + sp.col, sp);
  const at = (sp) => ({ x: sp.col + 0.5, y: sp.row + 0.5 });
  let frontier = [...free.values()].filter((sp) => sp.gap === 0);
  const from = new Map(frontier.map((sp) => [sp, null]));
  const r = Math.floor(R);
  for (let depth = 1; depth <= CONFIG.chainPlan.maxDepots && frontier.length; depth++) {
    const done = frontier.find((sp) => Math.hypot(sp.col + 0.5 - goal.x, sp.row + 0.5 - goal.y) <= R && clear(at(sp), goal));
    if (done) {
      const path = [];
      for (let sp = done; sp; sp = from.get(sp)) path.unshift(sp);
      return path.every((sp) => add(s, 'depot', sp.col, sp.row, steps)) && scope(s, hq).covers(col, row);
    }
    const next = [];
    for (const sp of frontier) {
      for (let dr = -r; dr <= r; dr++) {
        for (let dc = -r; dc <= r; dc++) {
          const o = free.get((sp.row + dr) * map.cols + sp.col + dc);
          if (!o || from.has(o) || sp.col + dc < 0 || sp.col + dc >= map.cols || Math.hypot(dc, dr) > R || !clear(at(sp), at(o))) continue;
          from.set(o, sp);
          next.push(o);
        }
      }
    }
    frontier = next;
  }
  return false;
}

function add(s, type, col, row, steps) {
  if (!applyAction(s, { type: 'build', building: type, col, row }).ok) return false;
  steps.push({ type, col, row });
  return true;
}

/**
 * The plan for tower `tower` in `state`: { good, steps: [{ type, col, row }], cost, reason } – steps in build order
 * (depots before the building they reach), cost in gold. reason: why the chain cannot be planned (research missing,
 * no free field), then steps holds what could be planned. null when the chain stands (nothing missing).
 * at: the tile the tower goes to – with two HQs the chain is planned in that network (chainAnchor).
 */
export function chainPlan(state, tower, at = null) {
  const good = def(tower)?.tower?.ammo;
  const hq = good ? chainAnchor(state, tower, at) : null;
  const has = (x) => (hq == null ? null : scope(x, hq).has);
  if (!good || !missingLink(state, good, has(state))) return null;
  const P = CONFIG.chainPlan;
  const steps = [];
  let reason = null;
  let s = JSON.parse(JSON.stringify(state));
  s.gold = RICH;
  for (let i = 0; i < P.maxSteps; i++) {
    const link = missingLink(s, good, has(s));
    if (!link) break;
    if (link.offline) {
      // the maker stands outside the network: depots to it
      const b = s.buildings.find((x) => x.type === link.maker && x.status !== 'depleted' && !getNetwork(s).online(x));
      if (!b || !bridge(s, b.col, b.row, steps, hq)) { reason = P.tooFar; break; }
      continue;
    }
    // research or a lesson card not yet open: the plan stops with the same words as a build would
    const stage = learnBlock(s, link.maker);
    if (stage) { reason = stage.locked; break; }
    if (!isUnlocked(s, link.maker)) { reason = t('Erforsche zuerst „{name}“', { name: CONFIG.tech.nodes[def(link.maker).tech]?.name ?? '' }); break; }
    const list = spots(s, link.maker, hq);
    if (!list.length) { reason = P.noField; break; }
    // inside the network first (nearest the HQ), else the field the fewest depots reach. A river may block the
    // nearest field (Rostfluss): the next fields are tried on copies until the depots reach one.
    list.sort((a, b) => a.gap - b.gap || a.home - b.home);
    let hit = null;
    for (const sp of list.slice(0, P.tries)) {
      const c = JSON.parse(JSON.stringify(s));
      const more = [];
      if (bridge(c, sp.col, sp.row, more, hq) && add(c, link.maker, sp.col, sp.row, more)) { hit = { c, more }; break; }
    }
    if (!hit) { reason = P.tooFar; break; }
    s = hit.c;
    steps.push(...hit.more);
  }
  return { good, steps, cost: RICH - s.gold, reason };
}

/**
 * QA-Spaß 15.12. (Gletscher, „Die Stange ist ein Knopf“): a tap on a free marker pole (map `trail`) answers with the
 * Kettenplan that runs over the poles. { tower } = the first open tower whose plan puts a depot on a pole (its ghosts
 * stand on the poles), else the first tower whose plan builds a mine (the poles lead to the ore); { stands: true } = no
 * chain needs the way now; null = the tile is no free pole.
 */
export function poleTap(state, col, row) {
  const map = getMap(state.mapId);
  if (!map.trail?.some(([c, r]) => c === col && r === row)) return null;
  if (buildingAt(state, col, row)) return null; // a building on the pole hides it: the tap opens the building
  const poles = new Set(map.trail.map(([c, r]) => `${c},${r}`));
  // QA 15.12. (SOFORT, W17): the pocket is empty, the plan to the north vein needs no new depot on a pole – the poles
  // still lead to the ore, so a plan with a mine answers too.
  let open = null;
  for (const type of Object.keys(CONFIG.buildings)) {
    if (!def(type).tower || !isUnlocked(state, type)) continue;
    const plan = chainPlan(state, type);
    if (plan?.steps.some((st) => st.type === 'depot' && poles.has(`${st.col},${st.row}`))) return { tower: type };
    if (!open && plan?.steps.some((st) => st.type === 'mine')) open = type;
  }
  return open ? { tower: open } : { stands: true };
}

/**
 * QA-Spaß 15.12. (Gletscher W17, „Erz fehlt“ without a way to the next ore): the free pole the preview's „Zeigen ›“
 * leads to – the one nearest to the ore the pole plan builds a mine on. { col, row, tower } or null (no free pole, or
 * no chain needs the way).
 */
export function poleToShow(state) {
  const map = getMap(state.mapId);
  const free = (map.trail ?? []).filter(([c, r]) => !buildingAt(state, c, r));
  if (!free.length) return null;
  const tower = poleTap(state, free[0][0], free[0][1])?.tower;
  if (!tower) return null;
  const mine = chainPlan(state, tower)?.steps.find((st) => st.type === 'mine');
  const far = ([c, r]) => (mine ? Math.hypot(c - mine.col, r - mine.row) : 0);
  const [col, row] = free.reduce((a, b) => (far(b) < far(a) ? b : a));
  return { col, row, tower };
}

/** Towers of this type that already stand (QA-SOFORT 15.12., Gletscher W17): a new chain supplies them at once. */
export function servedTowers(state, tower) {
  return state.buildings.filter((b) => b.type === tower).length;
}

/** Toast after „Kette bauen“ when towers of this type stand: they get their ammo again (null = none stand). */
export function servedText(state, tower) {
  const n = servedTowers(state, tower);
  const name = low(CONFIG.buildings[tower].name);
  if (n) {
    const good = low(CONFIG.goods[def(tower).tower.ammo].name);
    return n === 1 ? t('Kette gebaut: 1 {tower} bekommt wieder {good}.', { tower: name, good })
      : t('Kette gebaut: {n} {towers} bekommen wieder {good}.', { n, towers: low(CONFIG.breach.plural[tower] ?? CONFIG.buildings[tower].name), good });
  }
  return null;
}
