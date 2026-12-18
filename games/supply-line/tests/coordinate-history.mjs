// Audit actual historical fixtures after migration; this is not full save validation.
import { readFileSync } from 'node:fs';
import { deserialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';

const files = ['historical-saves.json', 'historical-hq.json', 'historical-outpost.json',
  'historical-linked-outpost.json', 'historical-old-pit.json', 'historical-reserve.json'];
let saves = 0, buildings = 0;
const outside = [];
function visit(value, file, path = '$') {
  if (!value || typeof value !== 'object') return;
  if (typeof value.saveVersion === 'number' && Array.isArray(value.buildings)) {
    const state = deserialize(JSON.stringify(value));
    saves++;
    for (const b of state.buildings) {
      buildings++;
      const size = CONFIG.buildings[b.type].size;
      if (b.col < 0 || b.row < 0 || b.col + size > state.world.cols || b.row + size > state.world.rows) {
        outside.push({ file, path, version: value.saveVersion, map: state.mapId, type: b.type, col: b.col, row: b.row, size });
      }
    }
    return;
  }
  for (const [key, child] of Object.entries(value)) visit(child, file, `${path}.${key}`);
}
for (const file of files) visit(JSON.parse(readFileSync(new URL(`./${file}`, import.meta.url), 'utf8')), file);
console.log(JSON.stringify({ saves, buildings, outside }));
