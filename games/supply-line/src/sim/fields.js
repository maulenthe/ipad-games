// Resource fields (CEO review 2026-12-01: "Kartenstart wirkt leer"): a field is one connected area of the
// same raw terrain (wood, ore, coal, oil, copper). Each field gets one sign with the icon of its good, so the
// player sees at the start what lies where. Pure functions, no DOM.
import { CONFIG } from '../config.js';
import { TERRAIN_NAMES } from './map.js';
import { hasTech, techAllowed } from './tech.js';

const cache = new WeakMap(); // map -> fields

/** Extractor building type per terrain name (sawmill on forest, mine on ore, ...). */
function extractors() {
  const out = {};
  for (const [type, d] of Object.entries(CONFIG.buildings)) if (d.terrain) out[d.terrain] = type;
  return out;
}

/**
 * All resource fields of a map: [{ kind, good, extractor, col, row, size, tiles }].
 * col/row is the field tile nearest to the field's centre (the sign stands there); tiles is a Set of r*cols+c.
 * Fields smaller than CONFIG.fieldSign.minTiles get no entry.
 */
export function mapFields(map) {
  let fields = cache.get(map);
  if (fields) return fields;
  const ext = extractors();
  const { cols, rows } = map;
  const seen = new Uint8Array(cols * rows);
  fields = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (seen[i]) continue;
      const code = map.terrainAt(c, r);
      const kind = TERRAIN_NAMES[code];
      const extractor = ext[kind];
      if (!extractor) continue;
      // Flood fill over the 4 neighbours with the same terrain.
      const tiles = new Set();
      const stack = [i];
      seen[i] = 1;
      let sx = 0;
      let sy = 0;
      while (stack.length) {
        const j = stack.pop();
        tiles.add(j);
        const jc = j % cols;
        const jr = (j - jc) / cols;
        sx += jc; sy += jr;
        for (const [nc, nr] of [[jc + 1, jr], [jc - 1, jr], [jc, jr + 1], [jc, jr - 1]]) {
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
          const k = nr * cols + nc;
          if (seen[k] || map.terrainAt(nc, nr) !== code) continue;
          seen[k] = 1;
          stack.push(k);
        }
      }
      if (tiles.size < CONFIG.fieldSign.minTiles) continue;
      const mx = sx / tiles.size;
      const my = sy / tiles.size;
      let best = i;
      let bestD = Infinity;
      for (const j of tiles) {
        const jc = j % cols;
        const d = (jc - mx) ** 2 + ((j - jc) / cols - my) ** 2;
        if (d < bestD - 1e-9) { bestD = d; best = j; }
      }
      const good = Object.keys(CONFIG.buildings[extractor].recipe.out)[0];
      fields.push({ kind, good, extractor, col: best % cols, row: Math.floor(best / cols), size: tiles.size, tiles });
    }
  }
  cache.set(map, fields);
  return fields;
}

/**
 * Sign state of one field: 'hidden' when its extractor already stands on it (or any building covers the
 * sign tile) or the campaign map never offers its research, 'locked' when the extractor still needs research, else 'open'.
 */
export function fieldSignState(state, map, f) {
  const cols = map.cols;
  for (const b of state.buildings) {
    const s = CONFIG.buildings[b.type]?.size ?? 1;
    if (f.col >= b.col && f.col < b.col + s && f.row >= b.row && f.row < b.row + s) return 'hidden';
    if (b.type === f.extractor && f.tiles.has(b.row * cols + b.col)) return 'hidden';
  }
  const tech = CONFIG.buildings[f.extractor].tech;
  if (!tech || hasTech(state, tech)) return 'open';
  return techAllowed(state, tech) ? 'locked' : 'hidden'; // campaign map without this chain: no false promise
}

/**
 * Art 2026-12-02: a sign steps back (smaller, fainter) once the player runs an extractor of its kind somewhere.
 * The good is known then; the player's own buildings must stand out on the map, not the free fields.
 */
export function fieldSignQuiet(state, f) {
  for (const b of state.buildings) if (b.type === f.extractor) return true;
  return false;
}

/** Goods whose fields research node `node` opens on this map (extractor needs that node), in field order. */
export function fieldsOpenedBy(map, node) {
  const out = [];
  for (const f of mapFields(map)) {
    if (CONFIG.buildings[f.extractor].tech === node && !out.includes(f.good)) out.push(f.good);
  }
  return out;
}
