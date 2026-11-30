import { isRoadBarrier } from './rules.js';

export function openNightReport(state, elapsed = 0) {
  return { startKills: state.stats.kills, startLost: state.stats.lost,
    startTroopsLost: state.stats.troopsLost ?? 0, elapsed, roads: {}, breaches: [],
    trapsPrepared: state.slots.filter(({ building }) => building?.type === 'fireTrap' && !building.ruined).length,
    trapTriggers: 0, trapHits: 0, trapKills: 0 };
}

export function noteDamage(state, pathId, damage) {
  const roads = state.nightReport.roads;
  roads[pathId] = (roads[pathId] ?? 0) + damage;
}

export function finishNightReport(state, incomeSources = null) {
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
  };
}
