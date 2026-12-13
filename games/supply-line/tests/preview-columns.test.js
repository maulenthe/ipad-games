// QA 2026-12-02 (Eisenkessel, Welle 1): the „neu“ badge was an extra grid cell. It pushed the Nord/Süd counts
// into the next line. The badge now sits in the name cell; every row has exactly as many cells as the grid columns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { getMap } from '../src/sim/map.js';
import { wavePreview, newEnemyTypes, waveCount } from '../src/sim/waves.js';
import { previewRow } from '../src/wavebar.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));
const columns = (sel) => {
  const m = css.match(new RegExp(`${sel.replace(/\./g, '\\.')} \\{[^}]*grid-template-columns:([^;]+);`));
  assert.ok(m, `grid rule ${sel}`);
  return m[1].trim().split(/\s+/);
};

test('split preview: icon, name, count and one fixed column per front', () => {
  const row = columns('.preview.split .chip');
  const head = columns('.preview.split .chip.head');
  const fronts = row.slice(3);
  assert.ok(fronts.every((c) => /^\d+px$/.test(c)), 'front columns have a fixed width');
  assert.deepEqual(head.slice(1), fronts, 'head and rows share the front columns');
});

test('two fronts with a new enemy: every row fills the grid, the badge is in the name cell', () => {
  const cols = columns('.preview.split .chip').length;
  for (const mapId of ['messingkueste', 'eisenkessel']) {
    if (!CONFIG.maps[mapId]) continue;
    const s = createState(1, mapId, 'normal', 'campaign');
    const piers = getMap(mapId).piers.map((p) => p.short);
    assert.equal(piers.length, 2, `${mapId} has two fronts`);
    let seen = 0;
    for (let w = 1; w <= waveCount(s); w++) {
      const fresh = newEnemyTypes(w, s);
      for (const it of wavePreview(w, piers.length, s)) {
        const r = previewRow({ ...it, fresh: fresh.includes(it.type) }, piers);
        assert.equal(3 + r.fronts.length, cols, `${mapId} W${w} ${it.type}: cells = grid columns`);
        assert.equal(r.fronts.reduce((a, n) => a + Number(n), 0), it.count, `${mapId} W${w}: front counts add up`);
        if (r.fresh) seen++;
      }
    }
    assert.ok(seen > 0, `${mapId}: at least one row with the badge`);
  }
  // The badge is a child of the name span, not a sibling cell of the row.
  assert.match(ui, /el\('span', \{ class: 'nm' \}, row\.name, \.\.\.\(row\.boss \? \[el\('em', \{ class: 'new boss-tag' \}, 'Boss'\)\] : \[\]\),\s+\.\.\.\(row\.fresh \? \[el\('em', \{ class: 'new' \}, t\('neu'\)\)\]/);
});

test('one front: no front cells', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const [it] = wavePreview(1, 1, s);
  assert.deepEqual(previewRow({ ...it, fresh: true }, null).fronts, []);
});
