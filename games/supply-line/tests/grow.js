// Endless bot "grow" (Endlos II proof, 05.12.): a player who keeps building in endless mode. The fixed bots stop after
// their order list and only buy tower tiers, so gold piles up (Eisenkessel W30: 3000 gold, 33 buildings since W15).
// grow() spends that surplus like a player who reads the ammo balance in the build hint:
//   1. room in a chain (made ≥ need with one more tower) → one more tower of that type on the free covered tile that
//      covers the most route (later route parts weigh more, air towers count the air route),
//   2. no room → the cheapest production building that closes the gap (fixFor: the hint's „+1 Sägewerk“),
//   3. no free tile for that → a depot where it covers the most new useful land (route cover, fields of used chains).
// Not a test file. Pure helper for helpers.js playBot({ grow: true }).
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { getNetwork, networkWith } from '../src/sim/network.js';
import { ammoBalance, fixFor } from '../src/sim/supply.js';
import { fieldIndexAt } from '../src/sim/reserves.js';
import { buildCost } from '../src/sim/talents.js';

const STEP = 0.5; // route sample spacing in tiles
const samples = new Map(); // mapId → { ground: [x, y, w]…, air: [x, y, w]… }
const REST = 10; // simulated seconds without a try after a step that found nothing to build
const idle = new WeakMap(); // state → sim time of the next try

function sampleRoute(r, out) {
  for (let i = 0, d = 0; i < r.segLen.length; i++) {
    const [ax, ay] = r.pts[i];
    const [bx, by] = r.pts[i + 1];
    for (let u = 0; u < r.segLen[i]; u += STEP, d += STEP) {
      const t = r.segLen[i] ? u / r.segLen[i] : 0;
      out.push(ax + (bx - ax) * t, ay + (by - ay) * t, 1 + d / r.len); // the last metres before the HQ count double
    }
  }
}

function samplesOf(map) {
  let s = samples.get(map.id);
  if (!s) {
    s = { ground: [], air: [] };
    for (const r of map.routes) sampleRoute(r, s.ground);
    sampleRoute(map.air ?? map.routes[0], s.air);
    samples.set(map.id, s);
  }
  return s;
}

/** Route weight tower type `type` covers from tile (col, row): ground and/or air samples within its ring. */
export function coverScore(map, type, col, row) {
  const t = CONFIG.buildings[type].tower;
  const { ground, air } = samplesOf(map);
  const x = col + 0.5;
  const y = row + 0.5;
  const lo = (t.minRange ?? 0) ** 2;
  const hi = t.range ** 2;
  let v = 0;
  const add = (list) => {
    for (let i = 0; i < list.length; i += 3) {
      const d = (list[i] - x) ** 2 + (list[i + 1] - y) ** 2;
      if (d >= lo && d <= hi) v += list[i + 2];
    }
  };
  if (!t.air) add(ground);
  if (!t.ground && map.air) add(air);
  return v;
}

/** Best free covered tile for building `type`: towers by cover, others where they block the least cover. */
function bestTile(s, type) {
  const map = getMap(s.mapId);
  const net = getNetwork(s);
  const d = CONFIG.buildings[type];
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (!net.covered(col, row)) continue;
      if (!d.terrain && map.terrainAt(col, row) !== TERRAIN.ground) continue; // fields stay free for extractors
      if (!checkPlacement(s, type, col, row).ok) continue;
      const left = d.terrain && s.reserves ? s.reserves[fieldIndexAt(map, col, row)] : null; // SL-055: finite fields
      if (left === 0) continue; // a worked-out field (the retire bot would tear it down again)
      const v = d.tower ? coverScore(map, type, col, row) : left ?? -coverScore(map, 'crossbow', col, row);
      if (!best || v > best.v) best = { col, row, v };
    }
  }
  return best;
}

/** Tower types the bot already uses (online), most first – a player grows the chains he has. */
function towerTypes(s) {
  const net = getNetwork(s);
  const n = {};
  for (const b of s.buildings) if (CONFIG.buildings[b.type].tower && net.online(b)) n[b.type] = (n[b.type] ?? 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
}

/** True when a used chain makes less than half of what its towers need (worked-out fields: SL-055). */
export function starving(s) {
  return towerTypes(s).some((type) => {
    const bal = ammoBalance(s, type);
    return bal && bal.made < bal.need / 2;
  });
}

/**
 * One grow step (call once per simulated second after the order list; endless or campaign). Keeps `reserve` gold.
 * Returns what it built ({ type, col, row }) or null.
 */
export function grow(s, reserve = 0, cap = null) {
  if (s.phase === 'won' || s.phase === 'lost' || (idle.get(s) ?? 0) > s.time) return null;
  const done = growOnce(s, reserve, cap);
  if (!done) idle.set(s, s.time + REST);
  return done;
}

// cap – { type: n } like playBot: a player who keeps the challenge builds no more of that type (09.12., Bergpass).
function growOnce(s, reserve, cap) {
  const build = (type, tile) => {
    if (!tile || s.gold - buildCost(s, type) < reserve) return null;
    if (cap?.[type] != null && s.buildings.filter((b) => b.type === type).length >= cap[type]) return null;
    return applyAction(s, { type: 'build', building: type, col: tile.col, row: tile.row }).ok ? { type, ...tile } : null;
  };
  const types = towerTypes(s);
  // 1. a chain with room for one more tower
  for (const type of types) {
    const bal = ammoBalance(s, type);
    if (!bal || bal.withNew > bal.made || s.gold - buildCost(s, type) < reserve) continue;
    const tile = bestTile(s, type);
    if (tile && tile.v >= CONFIG.buildings[type].tower.range) return build(type, tile); // ≥ ~1 tile of route per range tile
  }
  // 2. no room: grow the chain of the most used tower
  for (const type of types) {
    const bal = ammoBalance(s, type);
    if (!bal || bal.withNew <= bal.made) continue; // room, but no good tile: step 3
    const fix = fixFor(s, bal.good, [], bal.made, Math.max(1, bal.withNew - bal.made));
    for (const t of fix?.types ?? []) {
      const done = build(t, bestTile(s, t));
      if (done) return done;
    }
  }
  // 3. no tile left for that: a depot where it opens the most new land (route cover, free fields of used chains)
  if (s.gold - buildCost(s, 'depot') < reserve + CONFIG.buildings.crossbow.cost) return null;
  return build('depot', depotTile(s, types));
}

/** Free covered tile for a new depot with the largest gain in newly covered useful tiles (gain ≥ 4), or null. */
function depotTile(s, types) {
  const map = getMap(s.mapId);
  const net = getNetwork(s);
  const fields = new Set(); // terrain codes of the extractors in the used chains
  for (const t of Object.keys(CONFIG.buildings)) {
    const d = CONFIG.buildings[t];
    if (d.terrain && types.some((ty) => ammoBalance(s, ty)?.good === ammoBalance(s, t)?.good)) fields.add(TERRAIN[d.terrain]);
  }
  const main = types[0] ?? 'crossbow';
  const r = Math.ceil(CONFIG.buildings.depot.depot.radius);
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (!net.covered(col, row) || map.terrainAt(col, row) !== TERRAIN.ground || !checkPlacement(s, 'depot', col, row).ok) continue;
      let quick = 0; // tiles in reach that are not covered yet: skip inner tiles without computing a network
      for (let y = row - r; y <= row + r && !quick; y++) for (let x = col - r; x <= col + r; x++) if (map.terrainAt(x, y) >= 0 && !net.covered(x, y)) { quick = 1; break; }
      if (!quick) continue;
      const after = networkWith(s, { id: -1, type: 'depot', col, row, level: 1 });
      let v = 0;
      for (let y = row - r; y <= row + r; y++) {
        for (let x = col - r; x <= col + r; x++) {
          const ter = map.terrainAt(x, y);
          if (ter < 0 || net.covered(x, y) || !after.covered(x, y)) continue;
          if (fields.has(ter)) v += 3;
          else if (ter === TERRAIN.ground && coverScore(map, main, x, y) >= CONFIG.buildings[main].tower.range) v += 1;
        }
      }
      if (v >= 4 && (!best || v > best.v)) best = { col, row, v };
    }
  }
  return best;
}
