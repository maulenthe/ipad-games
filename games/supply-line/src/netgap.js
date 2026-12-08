// Netz verständlich (Gesellschafter 03.12., Teil 1): one network state, one cause, one step.
// A building without a route to the HQ shows the gap on the map (dashed line to the nearest network point) and a
// ghost depot at the spot that closes it. Panel, map line and map label use the same model (gapFor).
// Pure view data (no DOM, no state change). Cached per network revision.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { getMap, supplyClear, riverOn, TERRAIN } from './sim/map.js';
import { def, centerOf, depotStats, getNetwork, networkWith, networkWithLocks, netRadius } from './sim/network.js';
import { checkPlacement, buildingAt } from './sim/buildings.js';
import { mapFields } from './sim/fields.js';
import { strandedIds } from './sim/thaw.js';
import { refundFor } from './sim/actions.js';
import { buildCost } from './sim/talents.js';
import { buildLimit } from './sim/challenge.js';

const G = () => CONFIG.netGap;

/** Connected network nodes (HQ, Vorposten, depots) as { b, c, r }. */
function liveNodes(state, net) {
  const out = [];
  for (const b of state.buildings) {
    if (depotStats(b) && net.homeOf.get(b.id) === b.id) out.push({ b, c: centerOf(b), r: netRadius(state, b) });
  }
  return out;
}

/**
 * Nearest point of the network seen from (x, y): { x, y, d } in tiles (d = tiles still missing, ≥ 0), or null.
 * own: the network radius of a depot at (x, y) – a depot links when one of both radii spans the distance
 * (same rule as buildNetwork); other buildings must stand inside a node's radius (own = 0).
 */
export function netReach(state, x, y, own = 0, net = getNetwork(state)) {
  const map = getMap(state.mapId);
  let best = null;
  for (const n of liveNodes(state, net)) {
    const dist = Math.hypot(x - n.c.x, y - n.c.y);
    const reach = Math.max(n.r, own);
    const d = Math.max(0, dist - reach);
    const clear = supplyClear(map, x, y, n.c.x, n.c.y, state);
    // A blocked line (river rule) counts as far: a bridge or another node must close it.
    const score = d + (clear ? 0 : 1000);
    if (best && score >= best.score) continue;
    const k = dist > 1e-9 ? Math.min(1, reach / dist) : 0;
    best = { x: n.c.x + (x - n.c.x) * k, y: n.c.y + (y - n.c.y) * k, d, score };
  }
  return best ? { x: best.x, y: best.y, d: best.d } : null;
}

/** Is a building of the network (needs a route to the HQ)? The HQ and the Vorposten are roots. */
function needsNet(b) {
  return b.type !== 'hq' && !def(b.type).fixed;
}

const memo = new WeakMap();

/**
 * All gaps of the network, best spot first: [{ kind: 'depot' | 'far' | 'cut', ids: [building ids],
 * lines: [{ id, x1, y1, x2, y2, d }] (tiles), spot: { col, row } | null, cut: seconds left | 0 }].
 * 'depot': a depot at spot links to the network and brings every building of ids online.
 * 'far': no single depot reaches them; spot is the free tile at the network edge closest to them (one step closer).
 * 'cut': a saboteur cut a link (sim/sabotage.js) – no new depot needed, the link heals.
 */
export function netGaps(state) {
  const key = `${state.netRev}|${state.buildings.length}|${state.mapId}`;
  const m = memo.get(state);
  if (m && m.key === key) return m.gaps;
  // Map 12: buildings the thaw cut off (they would be online on the ice) – the player may give up that bank.
  const lost = strandedIds(state);
  const gaps = findGaps(state, lost);
  // QA 2026-12-05 (Eisgang W8): one map label per building set – the further ghost steps of a chain stay silent.
  const named = new Set();
  for (const g of gaps) {
    g.quiet = g.kind !== 'cut' && g.ids.every((id) => named.has(id));
    for (const id of g.ids) named.add(id);
  }
  for (const g of gaps) g.ashore = g.kind !== 'cut' && g.ids.some((id) => lost.has(id));
  // The way back leads over a bridge (no node on that bank) or to a node on the same bank (map 15: the Vorposten).
  const viaBridge = gaps.some((g) => g.bridge);
  for (const g of gaps) if (g.ashore) g.bridge = viaBridge;
  memo.set(state, { key, gaps });
  return gaps;
}

export function findGaps(state, lost = new Set(), limit = G().maxGaps) {
  let offline = state.buildings.filter((b) => needsNet(b) && !getNetwork(state).online(b));
  if (!offline.length) return [];
  const gaps = [];
  // A cut link heals by itself: those buildings get no ghost (the link view shows the cut and its time).
  const cuts = Object.values(state.cuts ?? {}).filter((s) => s > 0);
  if (cuts.length) {
    const whole = networkWithLocks({ ...state, cuts: {} }, state.locks);
    const cutIds = offline.filter((b) => whole.online(b)).map((b) => b.id);
    if (cutIds.length) {
      gaps.push({ kind: 'cut', ids: cutIds, lines: [], spot: null, cut: Math.max(...cuts) });
      offline = offline.filter((b) => !cutIds.includes(b.id));
    }
  }
  // Each further gap is found as if the ghost depots before it stood already (a chain of ghosts across a long gap).
  let vs = state;
  const lined = new Set();
  let lastFar = null;
  let farTarget = null;
  const farD = (g) => (farTarget ? Math.hypot(g.spot.col + 0.5 - farTarget.x, g.spot.row + 0.5 - farTarget.y) : 0);
  for (let k = 0; offline.length && k < limit; k++) {
    const net = getNetwork(vs);
    const left = offline.filter((b) => !net.online(b));
    if (!left.length) break;
    // QA 2026-12-05 (Polarnacht W8): only depots the thaw cut off are left – they supply nothing (every building
    // they served has a way again). No ghost and no map line: the panel offers only „Ufer aufgeben“.
    if (left.every((b) => lost.has(b.id) && depotStats(b))) {
      gaps.push({ kind: 'far', ids: left.map((b) => b.id), lines: [], spot: null, cut: 0, idle: true });
      break;
    }
    const ids = new Set(left.map((b) => b.id));
    const lines = gapLines(vs, net, left).filter((l) => !lined.has(l.id));
    for (const l of lines) lined.add(l.id);
    const spots = depotSpots(vs, net, left);
    let best = null;
    for (const s of spots) {
      if (!s.online.length) continue;
      const dist = s.online.reduce((sum, id) => sum + s.dist.get(id), 0);
      if (!best || s.online.length > best.s.online.length || (s.online.length === best.s.online.length && dist < best.dist - 1e-9)) best = { s, dist };
    }
    let gap;
    if (best) {
      gap = { kind: 'depot', ids: best.s.online, lines, spot: { col: best.s.col, row: best.s.row }, cut: 0 };
    } else {
      // No single depot reaches them: one step from the network edge towards the nearest of them.
      const near = lines.length ? lines.reduce((a, z) => (z.d < a.d ? z : a)) : null;
      let target = centerOf(left.find((b) => b.id === near?.id) ?? left[0]);
      // River rule (map 4, map 12 after the thaw): water lies between the network and the building – the steps lead
      // to the bridge on the shortest way, not to the shore across from it. Those steps may lie far from the building.
      const map = getMap(vs.mapId);
      let pool = spots;
      let viaBridge = false;
      if (riverOn(map, vs)) {
        // QA 2026-12-05 (Polarnacht W8): the nearest node counts only on the same bank (no water on the line).
        // A node on the far bank may lie closer by air, but the river parts them: steps from it never link.
        const nodes = liveNodes(vs, net);
        const bank = nodes.filter((n) => supplyClear(map, n.c.x, n.c.y, target.x, target.y, vs));
        const nearest = (list) => list.reduce((a, n) => (!a || Math.hypot(n.c.x - target.x, n.c.y - target.y) < Math.hypot(a.x - target.x, a.y - target.y) ? n.c : a), null);
        const tg = target;
        const shore = bank.length ? null : bankOf(map, tg.x, tg.y);
        const across = shore ? edgeSpots(vs, net).filter((s) => shore.has(s.row * map.cols + s.col)) : [];
        const from = bank.length ? null : nearest(nodes);
        const bridge = from && bridgeToward(map, from, target);
        // Eisgang (two bridges, 08.12.): the network may already reach the building's bank far away (over the other
        // bridge). Steps start there only if that is shorter than the way over the bridge nearest to the network.
        const acrossD = across.reduce((m, s) => Math.min(m, Math.hypot(s.col + 0.5 - tg.x, s.row + 0.5 - tg.y)), Infinity);
        if (bank.length) {
          pool = edgeSpots(vs, net).filter((s) => supplyClear(map, s.col + 0.5, s.row + 0.5, tg.x, tg.y, vs));
        } else if (across.length && !(bridge && bridge.d < acrossD)) {
          // The chain has reached the bridge: the next step stands on the building's bank (linked over the bridge).
          pool = across;
          viaBridge = true;
        } else if (bridge) {
          target = bridge;
          pool = edgeSpots(vs, net);
          viaBridge = true;
        }
      }
      if (!pool.length && riverOn(map, vs)) pool = edgeSpots(vs, net); // a ghost behind the bridge: go on from it
      let step = null;
      for (const s of pool) {
        const d = Math.hypot(s.col + 0.5 - target.x, s.row + 0.5 - target.y);
        if (!step || d < step.d - 1e-9) step = { s, d };
      }
      // A new target (the bridge is reached, now on to the building) starts a new measure of „closer“.
      if (farTarget && Math.hypot(farTarget.x - target.x, farTarget.y - target.y) > 1e-6) lastFar = null;
      farTarget = target;
      gap = { kind: 'far', ids: [...ids], lines, spot: step ? { col: step.s.col, row: step.s.row } : null, cut: 0, bridge: viaBridge };
    }
    // A far step that comes no closer than the step before helps nobody: stop the chain there.
    if (gap.kind === 'far' && gap.spot && lastFar != null && farD(gap) >= lastFar - 1e-9) break;
    if (gap.kind === 'far') lastFar = farD(gap);
    gaps.push(gap);
    if (!gap.spot) break;
    vs = { ...vs, buildings: [...vs.buildings, { id: -1 - k, type: 'depot', col: gap.spot.col, row: gap.spot.row, level: 1 }], netRev: -1 - k };
    if (gap.kind === 'depot') offline = offline.filter((b) => !gap.ids.includes(b.id));
  }
  return gaps;
}

/** Free depot tiles anywhere that link to the network: [{ col, row }] (river maps, steps towards a bridge). */
function edgeSpots(state, net) {
  const map = getMap(state.mapId);
  const nodes = liveNodes(state, net);
  const rd = netRadius(state, { type: 'depot', level: 1 });
  const out = [];
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const x = col + 0.5;
      const y = row + 0.5;
      if (!nodes.some((n) => Math.hypot(n.c.x - x, n.c.y - y) <= Math.max(n.r, rd) + 1e-9 && supplyClear(map, x, y, n.c.x, n.c.y, state))) continue;
      if (checkPlacement(state, 'depot', col, row).ok) out.push({ col, row });
    }
  }
  return out;
}

/**
 * Land tiles of the bank around (x, y): a Set of row * cols + col, found over dry land without bridges (cached per
 * map and start tile). Empty when (x, y) lies on water.
 */
const bankMemo = new WeakMap();
function bankOf(map, x, y) {
  const start = Math.floor(y) * map.cols + Math.floor(x);
  let per = bankMemo.get(map);
  if (!per) bankMemo.set(map, (per = new Map()));
  for (const set of per.values()) if (set.has(start)) return set;
  const dry = (i) => !map.wetAt(i % map.cols, Math.floor(i / map.cols)) && map.terrainAt(i % map.cols, Math.floor(i / map.cols)) !== TERRAIN.bridge;
  const set = new Set();
  if (dry(start)) {
    const todo = [start];
    set.add(start);
    while (todo.length) {
      const i = todo.pop();
      const c = i % map.cols;
      const r = Math.floor(i / map.cols);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= map.cols || nr >= map.rows) continue;
        const j = nr * map.cols + nc;
        if (!set.has(j) && dry(j)) { set.add(j); todo.push(j); }
      }
    }
  }
  per.set(start, set);
  return set;
}

/** Centre of the bridge tile on the shortest way from `from` to `to` (tile units), or null without bridges. */
function bridgeToward(map, from, to) {
  let best = null;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (map.terrainAt(c, r) !== TERRAIN.bridge) continue;
      const x = c + 0.5;
      const y = r + 0.5;
      const d = Math.hypot(x - from.x, y - from.y) + Math.hypot(to.x - x, to.y - y);
      if (!best || d < best.d - 1e-9) best = { x, y, d };
    }
  }
  return best;
}

/**
 * One dashed line per gap: from the building to the nearest network point. A building inside the radius of an
 * unlinked depot gets no own line – that depot's line is the gap.
 */
function gapLines(state, net, offline) {
  const lostNodes = offline.filter((b) => depotStats(b)).map((b) => ({ b, c: centerOf(b), r: netRadius(state, b) }));
  const out = [];
  for (const b of offline) {
    const c = centerOf(b);
    const behind = !depotStats(b) && lostNodes.some((n) => Math.hypot(n.c.x - c.x, n.c.y - c.y) <= n.r + 1e-9);
    if (behind) continue;
    const p = netReach(state, c.x, c.y, netRadius(state, b), net);
    if (p) out.push({ id: b.id, x1: c.x, y1: c.y, x2: p.x, y2: p.y, d: p.d });
  }
  return out;
}

/**
 * Free depot tiles that link to the network, with the offline buildings a depot there brings online
 * (exact: the network with the extra depot) and their distances. Only tiles near an offline building are tested.
 */
function depotSpots(state, net, offline) {
  const map = getMap(state.mapId);
  const nodes = liveNodes(state, net);
  const rd = netRadius(state, { type: 'depot', level: 1 });
  const far = rd + Math.max(rd, ...offline.map((b) => netRadius(state, b))) + G().reachExtra;
  const centers = offline.map((b) => ({ b, c: centerOf(b) }));
  const out = [];
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const x = col + 0.5;
      const y = row + 0.5;
      if (!centers.some(({ c }) => Math.hypot(c.x - x, c.y - y) <= far)) continue;
      const linked = nodes.some((n) => Math.hypot(n.c.x - x, n.c.y - y) <= Math.max(n.r, rd) + 1e-9 && supplyClear(map, x, y, n.c.x, n.c.y, state));
      if (!linked || !checkPlacement(state, 'depot', col, row).ok) continue;
      const after = networkWith(state, { id: -1, type: 'depot', col, row, level: 1 });
      const online = [];
      const dist = new Map();
      for (const { b, c } of centers) {
        dist.set(b.id, Math.hypot(c.x - x, c.y - y));
        if (after.online(b)) online.push(b.id);
      }
      out.push({ col, row, online, dist });
    }
  }
  return out;
}

/** Goods the network can make from these producers (raw goods first, then every recipe whose inputs are made). */
function madeBy(producers) {
  const made = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const b of producers) {
      const r = def(b.type).recipe;
      if (!Object.keys(r.in).every((g) => made.has(g))) continue;
      for (const g of Object.keys(r.out)) if (!made.has(g)) { made.add(g); grew = true; }
    }
  }
  return made;
}

/**
 * QA 06.12. (Eisgang card, defence line): what the stranded bank means for the defence.
 * starve – [{ type, n }] towers on the network whose ammo nothing makes without the bank (most first): the bank was
 *   the only source somewhere along their chain. The way back feeds them again, giving up leaves them dry.
 * fields – [{ good, inNet, out }] free fields of a raw good only the bank made, without a stranded extractor on them:
 *   inNet = an extractor fits there now, out = only after more depots. Worked-out fields do not count.
 */
function bankDefence(state, lost, makers, live) {
  const working = state.buildings.filter((b) => !lost.has(b.id) && def(b.type).recipe && !depotStats(b) && live.online(b));
  const now = madeBy(working);
  const before = madeBy([...working, ...makers]);
  const dead = new Set([...before].filter((g) => !now.has(g)));
  const count = new Map();
  for (const b of state.buildings) {
    const ammo = def(b.type).tower?.ammo;
    if (lost.has(b.id) || !ammo || !dead.has(ammo)) continue;
    count.set(b.type, (count.get(b.type) ?? 0) + 1);
  }
  const starve = [...count].map(([type, n]) => ({ type, n })).sort((a, b) => b.n - a.n);
  const map = getMap(state.mapId);
  const rawDead = new Set(makers.filter((b) => !Object.keys(def(b.type).recipe.in).length)
    .flatMap((b) => Object.keys(def(b.type).recipe.out)).filter((g) => dead.has(g)));
  const fields = [];
  mapFields(map).forEach((f, i) => {
    if (!rawDead.has(f.good) || state.reserves?.[i] === 0) return;
    if (makers.some((b) => f.tiles.has(b.row * map.cols + b.col))) return;
    const free = [...f.tiles].filter((j) => !buildingAt(state, j % map.cols, Math.floor(j / map.cols)));
    if (!free.length) return;
    let e = fields.find((x) => x.good === f.good);
    if (!e) fields.push((e = { good: f.good, inNet: 0, out: 0 }));
    if (free.some((j) => live.covered(j % map.cols, Math.floor(j / map.cols)))) e.inNet += 1;
    else e.out += 1;
  });
  return { starve, fields };
}

/**
 * QA idea 05.12. (Eisgang-Entscheidungskarte): both ways out for the bank the thaw cut off, with their numbers.
 * Returns null (nothing stranded) or {
 *   n, refund – „Ufer aufgeben“ (same numbers as abandonOffer),
 *   lost – [{ type, n }] the stranded buildings by type (depots last), goods – [{ good, left }] what they make and how
 *   many makers of it still work on the network (left 0 = the only source; fewest first),
 *   depots, cost – depots of the way back and their gold (kits first, free), found – that way brings every
 *   stranded building online again, bridge – the way leads over a bridge, idle – only depots that supply nothing,
 *   starve, fields – the defence without the bank (bankDefence) }.
 * The way back is the chain of ghost depots (findGaps) with a longer limit than the map shows. Cached per network rev.
 */
const choiceMemo = new WeakMap();
export function thawChoice(state) {
  const lost = strandedIds(state);
  if (!lost.size) return null;
  const key = `${state.netRev}|${state.buildings.length}|${state.kits?.depot ?? 0}`;
  const m = choiceMemo.get(state);
  if (m && m.key === key) return m.choice;
  const stranded = state.buildings.filter((b) => lost.has(b.id));
  let refund = 0;
  const count = new Map();
  for (const b of stranded) {
    refund += refundFor(b);
    count.set(b.type, (count.get(b.type) ?? 0) + 1);
  }
  const lostList = [...count].map(([type, n]) => ({ type, n }))
    .sort((a, b) => (a.type === 'depot') - (b.type === 'depot') || b.n - a.n);
  const makers = stranded.filter((b) => !depotStats(b));
  const idle = !makers.length;
  // What the bank makes, and how many makers of that good still work on the network (0 = the only source).
  const live = getNetwork(state);
  const goods = [];
  for (const b of makers) {
    for (const good of Object.keys(def(b.type).recipe?.out ?? {})) {
      if (goods.some((g) => g.good === good)) continue;
      const left = state.buildings.filter((x) => !lost.has(x.id) && x.id !== b.id && def(x.type).recipe?.out?.[good] && live.online(x)).length;
      goods.push({ good, left });
    }
  }
  goods.sort((a, b) => a.left - b.left);
  let steps = [];
  let found = false;
  let bridge = false;
  if (!idle) {
    const gaps = findGaps(state, lost, G().chainMax).filter((g) => g.kind !== 'cut' && g.spot && g.ids.some((id) => lost.has(id)));
    steps = gaps.map((g) => g.spot);
    bridge = gaps.some((g) => g.bridge);
    const vs = { ...state, netRev: -999, buildings: [...state.buildings,
      ...steps.map((s, k) => ({ id: -1 - k, type: 'depot', col: s.col, row: s.row, level: 1 }))] };
    const net = getNetwork(vs);
    found = steps.length > 0 && makers.every((b) => net.online(b));
  }
  const kits = Math.min(steps.length, state.kits?.depot ?? 0);
  const price = buildCost({ ...state, kits: {} }, 'depot');
  const { starve, fields } = idle ? { starve: [], fields: [] } : bankDefence(state, lost, makers, live);
  const choice = { n: lost.size, refund, lost: lostList, goods, depots: steps.length, cost: (steps.length - kits) * price, found, bridge, idle,
    starve, fields };
  choiceMemo.set(state, { key, choice });
  return choice;
}

/**
 * QA 2026-12-08 (Eisgang, BRIDGE_E W7–W25): would the way back cost the third star? true when the map challenge limits
 * depots and the way needs more depots than it still allows (the thaw card's whole way, else the ghosts on the map).
 * Panel, map label, map line and card then say so (the hint must not lead into a lost star).
 */
export function gapCostsStar(state) {
  const lim = buildLimit(state, 'depot');
  if (!lim) return false;
  const c = thawChoice(state);
  const need = c?.found ? c.depots : netGaps(state).filter((g) => g.kind !== 'cut' && g.spot).length;
  return need > lim.n - lim.value;
}

/** The gap a building belongs to, or null (it has a route to the HQ). */
export function gapFor(state, b) {
  if (!b || !needsNet(b)) return null;
  return netGaps(state).find((g) => g.ids.includes(b.id)) ?? null;
}

/**
 * Texts of a gap, the same in panel, map label and map line:
 * { status (panel state, short), step (panel row), label (map, next to the ghost), act (button) | null }.
 */
export function gapText(gap, star = false) {
  if (!gap) return null;
  const tx = gapTextOf(gap);
  // QA 2026-12-08: a way back over the depot limit names its price (the third star) in panel and map label.
  if (!star || !tx.act) return tx;
  return { ...tx, step: `${tx.step} ${t('Mehr Depots kosten den dritten Stern.')}`, label: tx.label && `${tx.label} · ${t('kostet ★')}` };
}

function gapTextOf(gap) {
  if (gap.kind === 'cut') {
    const n = Math.ceil(gap.cut);
    return { status: t('Verbindung gekappt'), step: t('Ein Saboteur hat die Verbindung gekappt. In {n} s fließt es wieder.', { n }), label: '', act: null };
  }
  const status = t('Kein Weg zum HQ');
  if (gap.idle) {
    return { status, step: t('Das Eis ist weg. Dieses Depot versorgt nichts mehr. Gib das Ufer auf und hol Gold zurück.'), label: '', act: null };
  }
  if (gap.ashore) {
    const step = gap.bridge ? t('Das Eis ist weg. Baue Depots bis zur Brücke oder gib das Ufer auf.')
      : t('Das Eis ist weg. Baue Depots bis zum Netz an diesem Ufer oder gib das Ufer auf.');
    const label = gap.bridge ? t('Kein Weg zum HQ – Depots bis zur Brücke') : t('Kein Weg zum HQ – Depots bis zum Netz an diesem Ufer');
    return { status, step, label: gap.quiet || !gap.spot ? '' : label, act: gap.spot ? t('Depot setzen ›') : null };
  }
  if (!gap.spot) return { status, step: t('Kein freies Feld für ein Depot. Reiß das Gebäude ab und baue es im Netz neu.'), label: '', act: null };
  if (gap.kind === 'far') {
    return { status, step: t('Zu weit vom Netz. Baue an der Markierung ein Depot, dann ein weiteres.'), label: gap.quiet ? '' : t('Kein Weg zum HQ – zu weit: baue hier ein Depot, dann noch eins'), act: t('Depot setzen ›') };
  }
  return { status, step: t('Baue ein Depot an der Markierung. Dann fließt der Nachschub.'), label: gap.quiet ? '' : t('Kein Weg zum HQ – baue ein Depot hier'), act: t('Depot setzen ›') };
}

/** Map line for the gaps (one line, the first gap), or null: { text, act, n }. */
export function gapAlert(gaps, star = false) {
  const g = gaps.find((x) => x.kind !== 'cut' && x.spot);
  if (!g) return null;
  // A chain of far steps names the same buildings in every step: count each building once.
  const n = new Set(gaps.filter((x) => x.kind !== 'cut').flatMap((x) => x.ids)).size;
  // QA 2026-12-05 (Eisgang): buildings the thaw cut off – the line names the bank and both ways out (panel).
  if (gaps.some((x) => x.ashore)) {
    // QA 2026-12-08: over the depot limit the second line names the price (the first line is cut on narrow screens).
    const bridge = gaps.some((x) => x.ashore && x.bridge);
    const act = star ? (bridge ? t('Brücken-Weg kostet ★ · oder aufgeben ›') : t('Depot-Weg kostet ★ · oder aufgeben ›'))
      : bridge ? t('Brücken-Weg oder aufgeben ›') : t('Depot-Weg oder aufgeben ›');
    return { text: n === 1 ? t('1 Gebäude am anderen Ufer') : t('{n} Gebäude am anderen Ufer', { n }), act, n, ashore: true };
  }
  return { text: n === 1 ? t('1 Gebäude ohne Weg zum HQ') : t('{n} Gebäude ohne Weg zum HQ', { n }), act: star ? t('Depot setzen (kostet ★) ›') : t('Depot setzen ›'), n };
}
