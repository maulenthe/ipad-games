import { CONFIG } from '../config.js';
import { buildCostOf } from './rules.js';
import { iceRoad, roadCrossings, terrainOf } from './terrain.js';
import { attackEntrance } from './map.js';

export function lastNight(state) {
  if (state.campaign === 'endless') return null;
  return CONFIG.campaigns[state.campaign].nights;
}

/** The lesson that opens new buildings for the coming night (Kronland), or null. */
export function lessonFor(state) {
  const lesson = CONFIG.campaigns[state.campaign].lessons?.find(l => l.night === state.night);
  if (lesson) return lesson;
  // A road that opens tonight gets its own card with the wall line for exactly that road.
  const road = state.night > 1 && state.paths.find(p => p.opens === state.night);
  if (!road) return null;
  // NK-150: on the winter map the late road crosses the frozen brook – the card says why there is a new way.
  const ice = iceRoad(terrainOf(state), road);
  return { night: state.night, pathId: road.id, buildings: ['palisade'], title: (ice ? 'Das Eis trägt: ' : 'Neuer Weg: ') + road.name,
    text: `${ice ? 'Der Bach ist fest zugefroren. Ab heute Nacht kommt der Feind auch über das Eis, ohne Brücke' : 'Der Feind hat einen neuen Weg gefunden. Ab heute Nacht kommt er auch'} über ${road.name}. Heute ist es nur die Vorhut (${Math.round(CONFIG.nights.newRoadShare * 100)} %): Sie plündert Häuser und Höfe nahe der Straße. Ab morgen kommt die volle Stärke. Ziehe dort einen Mauerzug und stelle Türme dahinter.` };
}

/** QA 14.12.: world points the camera keeps free of a road card – where the road comes in, and where it crosses the ice. */
export function lessonSpots(state, lesson) {
  const road = lesson.pathId != null ? state.paths[lesson.pathId] : null;
  if (!road) return [];
  const T = terrainOf(state);
  const ice = iceRoad(T, road) ? roadCrossings(T.river.pts, [road.pts.map((q) => [q.x, q.y])]).map(([x, y]) => ({ x, y })) : [];
  const { x, y } = attackEntrance(road);
  return [...ice, { x, y }];
}

/** First night a building can be built for on this map (1 = from the start). */
export function buildingNight(state, type) {
  return CONFIG.campaigns[state.campaign].lessons?.find(l => l.buildings.includes(type))?.night ?? 1;
}

export function castleProjectLevel(state) {
  let level = 0;
  for (const { building } of state.slots) {
    if (building?.type !== 'mason' || building.ruined) continue;
    level = Math.max(level, building.path === 'keep' ? building.level : 1);
  }
  return level;
}

export function campaignGoalMet(state) {
  return state.campaign !== 'citadel' || castleProjectLevel(state) >= CONFIG.campaigns.citadel.targetLevel;
}

export function nightLabel(state) {
  const total = lastNight(state);
  return total === null ? 'Nacht ' + state.night : 'Nacht ' + state.night + '/' + total;
}

export function registerResult(meta, state) {
  const key = state.campaign + ':' + state.difficulty;
  if (state.campaign === 'endless' && state.phase === 'lost') {
    const survived = state.night - 1;
    if ((meta.records[key] ?? 0) < survived) { meta.records[key] = survived; return true; }
  } else if (state.phase === 'won' && state.result?.stars) {
    if ((meta.records[key] ?? 0) < state.result.stars) { meta.records[key] = state.result.stars; return true; }
  }
  return false;
}

export function victoryResult(state) {
  const castle = state.castle.hp >= state.castle.maxHp * CONFIG.nights.starCastleShare;
  const buildings = state.stats.lost === 0;
  return { stars: 1 + Number(castle) + Number(buildings), castle, buildings };
}

/** After a defeat: what was left unused and one tip for the cause (lines for the end screen). */
export function defeatAdvice(state) {
  const lines = [];
  const tower = buildCostOf(state, 'archer');
  if (state.gold >= tower) {
    const n = Math.floor(state.gold / tower);
    lines.push(`${Math.floor(state.gold)} Gold blieben ungenutzt – das sind ${n} ${n === 1 ? 'Bogenturm' : 'Bogentürme'}.`);
  }
  const points = state.council.points;
  if (points > 0) lines.push(`${points} ${points === 1 ? 'Kronpunkt blieb' : 'Kronpunkte blieben'} im Kronrat offen.`);
  const r = state.result ?? {};
  const where = r.side ? ` (im ${r.side} des Dorfs)` : '';
  if (r.defence === 'overflown') lines.push('Tipp: Flieger gehen über Mauern. Bogentürme und Magier treffen sie.');
  else if (r.breach) lines.push(`Tipp: Baue die Mauer an der Straße aus ${r.breach}${where} zur Steinmauer aus oder ziehe sie länger.`);
  else if (r.defence === 'open' && r.direction) lines.push(`Tipp: Ziehe einen Mauerzug über die Straße aus ${r.direction}${where} und stelle Türme dahinter.`);
  return lines;
}
