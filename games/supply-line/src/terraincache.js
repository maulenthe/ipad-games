// Cached terrain and board bitmaps of the renderer (Code-Atlas Scheibe 20, from render.js `draw`). The terrain layer
// is built again only when its look changes: new match or map, unused fields, thaw stage of map 12, cleared woods
// under sawmills (POLISH 5) or scenery pieces under a building (ART P3). Render-side memory only (never saved).
import { freeLayers, layerAt } from './canvasmem.js';
import { buildBoardLayer } from './boardview.js';
import { clearingOf, clearingKey } from './fieldart.js';
import { sceneryCover } from './sceneryview.js';
import { tipCover } from './farmview.js';
import { biomeOf } from './theme.js';
import { landOf } from './landart.js';
import { CONFIG } from './config.js';
import { TERRAIN_SCALES, buildTerrainLayer } from './terrainview.js';
import { TERRAIN, TERRAIN_NAMES } from './sim/map.js';
import { terrainUnused } from './sim/tech.js';
import { crackStage } from './sim/thaw.js';
import { mapFields } from './sim/fields.js';

export function createTerrainCache() {
  let terrain = {}; // scale -> canvas
  let key = null; // map id + unused fields + thaw + clearing of the cached terrain layer
  let state0 = null;
  let painted0 = false;
  let mapId = null;
  let thaw = 0;
  let clear = 0;
  let clearing = null;
  let hidden = null; // ART P3: scenery pieces under a building (indices)
  let tipsHidden = null; // ART AC3: spoil tips under a building (indices)
  let unusedSet = new Set();
  let coverKey = '';
  let coverRev = -1;
  let coverState = null;
  let board = {}; // scale -> canvas of the model board (ART B5.4, boardview.js)
  let boardKey = null;

  /** Checks state and map for a changed look; frees the old layers when it changed. */
  function update(state, map) {
    if (coverRev !== state.netRev || coverState !== state) { // ART P3: which scenery pieces stand under a building
      coverRev = state.netRev; coverState = state;
      coverKey = `${sceneryCover(map, state.buildings)}#${tipCover(map, biomeOf(map.look ?? map.biome).tip, state.buildings, (b) => CONFIG.buildings[b.type]?.size ?? 1)}`;
    }
    const clearNow = `${clearingKey(state.buildings, state.reserves)}|${coverKey}`; // POLISH 5: stumps, empty woods
    // Map 12 „Eisgang“: 0–2 the ice cracks before the thaw (crackStage), 3 the ice broke – open water.
    const thawNow = state.thawed ? 3 : crackStage(state);
    // Unused fields depend on map and rules only (fixed per match): check again for a new state or map.
    const painted = landOf(map.look ?? map.biome) !== null; // the pictures may arrive after the first frame
    if (painted !== painted0 || state0 !== state || mapId !== state.mapId || thaw !== thawNow || clear !== clearNow) {
      state0 = state;
      painted0 = painted;
      mapId = state.mapId;
      thaw = thawNow;
      clear = clearNow;
      const [pieceKey, tipKey] = coverKey.split('#');
      hidden = new Set(pieceKey.split(',').filter(Boolean).map(Number));
      tipsHidden = new Set((tipKey ?? '').split(',').filter(Boolean).map(Number));
      const unused = new Set(TERRAIN_NAMES.filter((name) => terrainUnused(state, name)));
      const k = `${state.mapId}|${[...unused].join(',')}|${thawNow}|${clearNow}|${painted ? 1 : 0}`;
      if (key !== k) {
        freeLayers(terrain); terrain = {}; key = k; unusedSet = unused;
        const fields = mapFields(map);
        clearing = clearingOf(state.buildings, map.cols, (c, r) => map.terrainAt(c, r) === TERRAIN.forest,
          state.reserves, (i) => fields[i].tiles, (i) => fields[i].kind);
      }
    }
  }

  /** The cache scale for a wanted pixel scale (camera zoom × device pixel ratio). */
  function scaleFor(want) {
    return TERRAIN_SCALES.find((sc) => sc >= want - 0.05) ?? TERRAIN_SCALES[TERRAIN_SCALES.length - 1];
  }

  return {
    update,
    scaleFor,
    /** [canvas, scale] of the terrain layer at the wanted cache scale. */
    terrainAt(map, T, wantScale) {
      return layerAt(terrain, wantScale, (s) => buildTerrainLayer(map, T, s, unusedSet, thaw === 3, clearing, hidden, thaw % 3, tipsHidden));
    },
    /** [canvas, scale] of the board layer (edge, shadow, brackets) of the map. */
    boardAt(map, mapIdNow, T, wantScale) {
      const land = landOf(map.look ?? map.biome);
      const bk = `${mapIdNow}|${land ? 1 : 0}`;
      if (boardKey !== bk) { freeLayers(board); board = {}; boardKey = bk; }
      return layerAt(board, wantScale, (s) => buildBoardLayer(map, T, s, land));
    },
    /** The terrain canvas at a scale already built (groundcache.js drawLit), or undefined. */
    canvas(scale) { return terrain[scale]; },
    get key() { return key; },
    get mapId() { return mapId; },
    get hidden() { return hidden; },
  };
}
