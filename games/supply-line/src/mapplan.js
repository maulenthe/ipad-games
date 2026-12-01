// QA 2026-12-01: campaign map picture as a plan (Mini Metro style), not as a dark terrain photo.
// Pure: reads a map, returns what the picture shows. render.js (drawMapPlan) draws it.
import { CONFIG } from './config.js';
import { getMap, TERRAIN, TERRAIN_NAMES, gatesOf } from './sim/map.js';
import { terrainUnused } from './sim/tech.js';

/** Plan cell kinds, in drawing order (later = on top). */
export const PLAN = { ground: 0, forest: 1, field: 2, water: 3, path: 4, bridge: 5 };

const KIND = new Uint8Array(16);
KIND[TERRAIN.forest] = PLAN.forest;
KIND[TERRAIN.ore] = PLAN.field;
KIND[TERRAIN.coal] = PLAN.field;
KIND[TERRAIN.oil] = PLAN.field;
KIND[TERRAIN.copper] = PLAN.field;
KIND[TERRAIN.water] = PLAN.water;
KIND[TERRAIN.path] = PLAN.path;
KIND[TERRAIN.bridge] = PLAN.bridge;

/**
 * { cols, rows, cells: Uint8Array (PLAN kind per tile), gates: [{ x, y }] (tile units), hq: { col, row, size } }.
 * The whole map, so its idea (2 piers, a river, 2 fronts) shows at one look.
 */
export function mapPlan(mapId) {
  const map = getMap(mapId);
  // The picture shows the campaign match: fields of chains the map never offers are plain ground (as on the map).
  const tech = {};
  for (const t of CONFIG.maps[mapId]?.campaign?.startTech ?? []) tech[t] = true;
  const match = { rules: 'campaign', mapId, tech };
  const unused = TERRAIN_NAMES.map((name) => terrainUnused(match, name));
  const cells = new Uint8Array(map.cols * map.rows);
  for (let i = 0; i < cells.length; i++) cells[i] = unused[map.terrain[i]] ? PLAN.ground : KIND[map.terrain[i]] ?? PLAN.ground;
  const gates = gatesOf(map).map((g) => ({ x: g.x, y: g.y }));
  return { cols: map.cols, rows: map.rows, cells, gates, hq: { col: map.hq.col, row: map.hq.row, size: 2 } };
}
