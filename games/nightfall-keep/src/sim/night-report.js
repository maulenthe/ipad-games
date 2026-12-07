import { buildingDef, isRoadBarrier } from './rules.js';
import { CONFIG } from '../config.js';

export function openNightReport(state, elapsed = 0) {
  return { startKills: state.stats.kills, startLost: state.stats.lost,
    startTroopsLost: state.stats.troopsLost ?? 0, elapsed, roads: {}, buildingHits: {}, buildingHitsPartial: false, breaches: [],
    trapsPrepared: state.slots.filter(({ building }) => building?.type === 'fireTrap' && !building.ruined).length,
    trapTriggers: 0, trapHits: 0, trapKills: 0 };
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
    const building = state.slots[slotId]?.building;
    if (!building) continue;
    let damage = 0;
    let mainSource = 0;
    let direction = null;
    const sources = Object.entries(hits);
    for (const [pathId, amount] of sources) {
      damage += amount;
      if (amount <= mainSource) continue;
      mainSource = amount;
      direction = state.regions[state.paths[pathId]?.sourceId]?.name ?? null;
    }
    const { type, level, path, ruined } = building;
    const { name } = buildingDef(type, level, path);
    rows.push({ type, name, direction, damage, ruined, multipleDirections: sources.length > 1 });
  }
  return rows.sort((a, b) => b.damage - a.damage);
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

function finishNightReport(state, incomeSources) {
  const log = state.nightReport;
  let strongest = null;
  let damage = 0;
  for (const [id, value] of Object.entries(log.roads)) {
    if (value <= damage) continue;
    const path = state.paths[id];
    if (!path) continue;
    strongest = state.regions[path.sourceId]?.name ?? null;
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
    wallsHeld: state.slots.filter((slot) => slot.kind === 'wall' && isRoadBarrier(slot.building)).length,
    wallsLost: log.breaches.length,
    trapsPrepared: log.trapsPrepared, trapTriggers: log.trapTriggers, trapHits: log.trapHits, trapKills: log.trapKills,
    strongest, damage: Math.round(damage),
    damagedBuildings: damagedBuildings(state), buildingHitsPartial: log.buildingHitsPartial,
  };
}
