// SL-053 Türme mit Charakter – Verbund (probe, map 8 „Ausgeschöpft“, VISION §0 point 3, ART.md D5).
// Two towers of the same kind (same chain, same ammo) that touch – also diagonally – form a bond: every partner
// adds CONFIG.bonds.per fire rate, at most CONFIG.bonds.max partners count. The decision: a tight battery fires
// faster but covers less of the path, and it drinks its ammo faster at one spot (more fire = more ammo per minute).
// Derived from the building positions only: no new state, no migration. On in the campaign (CEO 05.12.); other rules: `bonds: true`.
// QA-Spaß 04.12. (Note 6, „+8 % merke ich nicht“): a bond also shares its magazine. All towers of a bond (the group of
// touching partners) pool their ammo, and the bond asks for ammo as one: one carrier brings up to
// CONFIG.bonds.loadMax units in one trip (one depot token). Bundling is now a network decision – fewer trips through
// busy depots, but a cut link or an empty field drains the whole bond at once.
import { CONFIG } from '../config.js';
import { def, getNetwork } from './network.js';
import { capOf } from './tech.js';
import { stageOpen } from './learn.js';

const B = CONFIG.bonds;
const cache = new WeakMap(); // state -> { rev, n, count: Map id -> partners, pairs: [[a, b], …] }

/**
 * True when the match has tower bonds. CEO 05.12.: every campaign map has them (a map may say `bonds: false`);
 * classic and endless only on maps with `bonds: true`. A learn stage 'bonds' holds them back until it opens
 * (Kohlental: after the tutorial).
 */
export function bondOn(state) {
  const on = CONFIG.maps[state.mapId]?.bonds ?? state.rules === 'campaign';
  return !!on && stageOpen(state, 'bonds');
}

/** Whether two rects (col, row, size) touch or overlap – diagonal corners count. */
function touches(ac, ar, as, bc, br, bs) {
  return ac <= bc + bs && bc <= ac + as && ar <= br + bs && br <= ar + as;
}

/** Whether tower b (or a planned one: { type, col, row }) bonds with tower o. */
function bonds(b, o) {
  if (b === o || b.id === o.id || b.type !== o.type) return false;
  const s = def(b.type).size;
  const so = def(o.type).size;
  return touches(b.col, b.row, s, o.col, o.row, so);
}

function data(state) {
  let c = cache.get(state);
  if (c && c.rev === state.netRev && c.n === state.buildings.length) return c;
  const count = new Map();
  const pairs = [];
  const towers = state.buildings.filter((b) => def(b.type).tower);
  for (let i = 0; i < towers.length; i++) {
    for (let j = i + 1; j < towers.length; j++) {
      const a = towers[i];
      const o = towers[j];
      if (!bonds(a, o)) continue;
      count.set(a.id, (count.get(a.id) ?? 0) + 1);
      count.set(o.id, (count.get(o.id) ?? 0) + 1);
      pairs.push([a, o]);
    }
  }
  // Groups: the connected parts of the bond graph (union by pairs), each sorted by id; the first one is the hub.
  const parent = new Map();
  const find = (id) => { while (parent.get(id) !== id) id = parent.get(id); return id; };
  for (const [a, o] of pairs) {
    if (!parent.has(a.id)) parent.set(a.id, a.id);
    if (!parent.has(o.id)) parent.set(o.id, o.id);
    const ra = find(a.id);
    const ro = find(o.id);
    if (ra !== ro) parent.set(Math.max(ra, ro), Math.min(ra, ro));
  }
  const byRoot = new Map();
  for (const tw of towers) {
    if (!parent.has(tw.id)) continue;
    const r = find(tw.id);
    if (!byRoot.has(r)) byRoot.set(r, []);
    byRoot.get(r).push(tw);
  }
  const groups = [...byRoot.values()];
  const groupOf = new Map();
  for (const g of groups) for (const tw of g) groupOf.set(tw.id, g);
  c = { rev: state.netRev, n: state.buildings.length, count, pairs, groups, groupOf };
  cache.set(state, c);
  return c;
}

/** Partners of tower b that count for its bonus (0 … CONFIG.bonds.max; 0 on maps without bonds). */
export function bondCount(state, b) {
  if (!bondOn(state) || !def(b.type).tower) return 0;
  return Math.min(B.max, data(state).count.get(b.id) ?? 0);
}

/** Fire-rate factor of tower b from its bond (1 without partners). */
export function bondMul(state, b) {
  return 1 + B.per * bondCount(state, b);
}

/** Bonus share for a number of partners (e.g. 2 → 0.16), capped at CONFIG.bonds.max. */
export function bondBonus(n) {
  return B.per * Math.min(B.max, n);
}

/** All bonded pairs of towers [[a, b], …] for the brackets on the map (empty on maps without bonds). */
export function bondPairs(state) {
  return bondOn(state) ? data(state).pairs : [];
}

/**
 * Placement preview (ART.md D5 „vorher sichtbar“): the towers a new tower of `type` at (col, row) would bond with,
 * and its own bonus. Null when the map has no bonds or the building is no tower.
 */
export function bondPreview(state, type, col, row) {
  if (!bondOn(state) || !def(type)?.tower) return null;
  const plan = { id: -1, type, col, row };
  const partners = state.buildings.filter((o) => bonds(plan, o));
  return { partners, bonus: bondBonus(partners.length) };
}

/** The bond group of tower b (towers sorted by id, the first is the hub), or null without a partner or bonds. */
export function bondGroup(state, b) {
  if (!bondOn(state) || !def(b.type)?.tower) return null;
  return data(state).groupOf.get(b.id) ?? null;
}

/** Units one carrier brings to the bond of b in one trip (1 without a bond): min(group size, loadMax). */
export function bondLoad(state, b) {
  const g = bondGroup(state, b);
  return g ? Math.min(g.length, B.loadMax) : 1;
}

/**
 * Dispatch view of tower b for its ammo good: null when b has no bond (it asks alone), else
 * { hub, cap, have, load } – only the hub asks, for the whole bond (online members).
 */
export function bondRequest(state, b, good, net = getNetwork(state)) {
  const g = bondGroup(state, b);
  if (!g) return null;
  let hub = null;
  let cap = 0;
  let have = 0;
  for (const m of g) {
    if (!net.online(m)) continue;
    hub ??= m;
    cap += capOf(state, m, good);
    have += (m.input[good] ?? 0) + (m.incoming[good] ?? 0);
  }
  return hub ? { hub, cap, have, load: Math.min(g.length, B.loadMax) } : null;
}

/**
 * Shared magazine: every tick the ammo of each bond is spread over its online members by their capacity
 * (whole units, the rest to the lowest ids). Runs before the towers fire. Deterministic, no allocation per tower.
 */
export function poolMagazines(state) {
  if (!bondOn(state)) return;
  const { groups } = data(state);
  if (!groups.length) return;
  const net = getNetwork(state);
  for (const g of groups) {
    const good = def(g[0].type).tower.ammo;
    let total = 0;
    let cap = 0;
    let n = 0;
    for (const m of g) {
      if (!net.online(m)) continue;
      total += m.input[good] ?? 0;
      cap += capOf(state, m, good);
      n++;
    }
    if (n < 2 || cap <= 0) continue;
    let rest = total;
    for (const m of g) {
      if (!net.online(m)) continue;
      const share = Math.floor((total * capOf(state, m, good)) / cap);
      m.input[good] = share;
      rest -= share;
    }
    for (const m of g) {
      if (rest <= 0) break;
      if (!net.online(m) || m.input[good] >= capOf(state, m, good)) continue;
      m.input[good] += 1;
      rest -= 1;
    }
    // Rounding never loses ammo: whatever is left (all members full) stays with the hub.
    if (rest > 0) for (const m of g) if (net.online(m)) { m.input[good] += rest; break; }
  }
}
