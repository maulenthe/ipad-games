import { buildingDef, isRoadBarrier } from './rules.js';
import { CONFIG } from '../config.js';
import { isVanguard } from './waves.js';
import { plunderSummary } from './plunder.js';
import { detourCorner } from './detour.js';

export function openNightReport(state, elapsed = 0) {
  return { startKills: state.stats.kills, startLost: state.stats.lost,
    startTroopsLost: state.stats.troopsLost ?? 0, elapsed, roads: {}, buildingHits: {}, buildingHitsPartial: false, breaches: [],
    trapsPrepared: state.slots.filter(({ building }) => building?.type === 'fireTrap' && !building.ruined).length,
    trapTriggers: 0, trapHits: 0, trapKills: 0, detours: 0, detourWalls: {}, retreated: [], plunder: [], recovered: 0 };
}

/** QA 09.12.: a vanguard raids, it does not conquer. It never takes the keep below `1 - CONFIG.nights.vanguardRaid`
 * of its HP; the hit that reaches this mark makes the whole vanguard of that road flee (`retreated`). Returns the damage this hit may do. */
export function raidHit(state, pathId, damage) {
  if (!isVanguard(state, pathId)) return damage;
  const left = Math.max(0, state.castle.hp - (1 - CONFIG.nights.vanguardRaid) * state.castle.maxHp);
  const retreated = state.nightReport.retreated ??= [];
  if (damage >= left && !retreated.includes(pathId)) retreated.push(pathId);
  return Math.min(damage, left);
}

export function noteDamage(state, pathId, damage, slotId = null) {
  const { roads, buildingHits } = state.nightReport;
  roads[pathId] = (roads[pathId] ?? 0) + damage;
  if (slotId !== null) {
    const hits = buildingHits[slotId] ??= {};
    hits[pathId] = (hits[pathId] ?? 0) + damage;
  }
}

function damagedBuildings(state) {
  const rows = [];
  for (const [slotId, hits] of Object.entries(state.nightReport.buildingHits)) {
    const slot = state.slots[slotId];
    const building = slot?.building;
    if (!building) continue;
    let damage = 0;
    let mainSource = 0;
    let direction = null;
    const sources = Object.entries(hits);
    for (const [pathId, amount] of sources) {
      damage += amount;
      if (amount <= mainSource) continue;
      mainSource = amount;
      direction = state.paths[pathId]?.name ?? null;
    }
    // A wall stands on one road: name that road, whoever hit it.
    if (slot.kind === 'wall') direction = state.paths[slot.pathId]?.name ?? direction;
    const { type, level, path, ruined } = building;
    const { name } = buildingDef(type, level, path);
    rows.push({ slot: slot.id, kind: slot.kind, type, name, direction, damage, ruined, multipleDirections: sources.length > 1 });
  }
  return rows.sort((a, b) => b.damage - a.damage);
}

/** Where a damaged building stood, in words: a wall sits on a road, other buildings are hit from a road. */
export function damageLabel({ name, kind, direction, multipleDirections }) {
  if (!direction) return name;
  if (kind === 'wall') return `${name} an der Straße nach ${direction}`;
  return `${name} · ${multipleDirections ? 'vor allem' : 'Angriff'} aus ${direction}`;
}

export function castleReportEntry(report) {
  return { night: report.night, hp: report.castleHp, maxHp: report.castleMaxHp };
}

export function recordNightReport(state, incomeSources = null) {
  const report = finishNightReport(state, incomeSources);
  state.report = report;
  if (state.campaign === 'endless') {
    const history = state.castleHistory;
    history.push(castleReportEntry(report));
    if (history.length > CONFIG.nights.endless.reportNights) history.shift();
  }
}

/** QA 12.12.: the far corner of the way most enemies took around a wall (where the trodden trail shows), or null. */
function detourSpot(state, walls = {}) {
  let best = null;
  for (const key in walls) if (!best || walls[key] > walls[best]) best = key;
  if (!best) return null;
  const [pathId, slotId] = best.split(':').map(Number);
  const path = state.paths[pathId];
  const wall = path?.walls.find((w) => w.slot === slotId);
  if (!wall?.detour) return null;
  const { x, y } = detourCorner(state.slots[slotId], wall.detour);
  return { x, y, name: path.name };
}

function finishNightReport(state, incomeSources) {
  const log = state.nightReport;
  let strongest = null;
  let damage = 0;
  for (const [id, value] of Object.entries(log.roads)) {
    if (value <= damage) continue;
    const path = state.paths[id];
    if (!path) continue;
    strongest = path.name;
    damage = value;
  }
  const income = incomeSources ? Object.values(incomeSources).reduce((sum, amount) => sum + amount, 0) : 0;
  return {
    night: state.night, income, incomeSources, ruins: state.slots.filter((slot) => slot.building?.ruined).length,
    seconds: Math.round(log.elapsed),
    kills: state.stats.kills - log.startKills,
    buildingsLost: state.stats.lost - log.startLost,
    troopsLost: (state.stats.troopsLost ?? 0) - log.startTroopsLost,
    castleDamage: Math.ceil(state.castle.maxHp - state.castle.hp),
    castleHp: state.castle.hp,
    castleMaxHp: state.castle.maxHp,
    wallsHeld: state.slots.filter((slot) => slot.kind === 'wall' && slot.pathId != null && isRoadBarrier(slot.building)).length,
    wallsLost: log.breaches.length,
    walkedAround: log.detours ?? 0,
    guardShots: log.guardShots ?? 0, // NK 3.0 point 4: arrows from the gates of a closed ring
    detourAt: detourSpot(state, log.detourWalls),
    trapsPrepared: log.trapsPrepared, trapTriggers: log.trapTriggers, trapHits: log.trapHits, trapKills: log.trapKills,
    strongest, damage: Math.round(damage),
    damagedBuildings: damagedBuildings(state), buildingHitsPartial: log.buildingHitsPartial,
    vanguard: vanguardReport(state),
    plunder: plunderSummary(state),
  };
}

/** QA 09.12.: the first night of a road sends a vanguard. The report says what it did on that road
 * (enemies, damage to keep and buildings); `tomorrow` (full strength) is added in the morning once the next night is planned.
 * With two vanguards in one night it names the one that hurt most. */
function vanguardReport(state) {
  const { roads, buildingHits } = state.nightReport;
  const attack = state.wave.attacks.filter(a => isVanguard(state, a.pathId))
    .sort((a, b) => (roads[b.pathId] ?? 0) - (roads[a.pathId] ?? 0))[0];
  if (!attack) return null;
  const path = state.paths[attack.pathId];
  let buildings = 0;
  for (const hits of Object.values(buildingHits)) buildings += hits[path.id] ?? 0;
  return { pathId: path.id, name: path.name, enemies: Object.values(attack.counts).reduce((a, b) => a + b, 0),
    keep: Math.round((roads[path.id] ?? 0) - buildings), buildings: Math.round(buildings), tomorrow: 0,
    fled: state.nightReport.retreated?.includes(path.id) ?? false };
}
