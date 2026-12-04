// SL-054 Lebendiges Netz (probe on Kohlental): ways grow with their traffic and never shrink; only a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { migrate } from '../src/sim/migrate.js';
import { stageFor, noteWays, wayCounts, waysOn } from '../src/sim/ways.js';
import { playBot, LAB_K } from './helpers.js';

const W = CONFIG.ways;

test('Stufe aus Gütern je Minute: Pfad, Karrenweg, Gleis', () => {
  assert.equal(stageFor(0), 0);
  assert.equal(stageFor(W.stages[1] - 0.1), 0);
  assert.equal(stageFor(W.stages[1]), 1);
  assert.equal(stageFor(W.stages[2]), 2);
  assert.equal(stageFor(999), 2);
});

test('Ein Weg wächst mit dem Verkehr und schrumpft nie', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.ok(waysOn(s));
  // 160 goods in 60 s over one stretch: above the rails bound.
  for (let i = 0; i < 160; i++) { s.time = i * 0.375; noteWays(s, [3, 7]); }
  assert.equal(s.ways['3-7'], 2);
  s.time += 600; // ten quiet minutes
  noteWays(s, [7, 3]);
  assert.equal(s.ways['3-7'], 2, 'die Stufe bleibt');
});

test('Lebendes Netz auf jeder Kampagnen-Karte (v0.134.0), `ways: false` schaltet es ab', () => {
  for (const id of CONFIG.campaign.order) assert.ok(waysOn(createState(1, id, 'normal', 'campaign')), id);
  const s = createState(1, 'messingkueste', 'normal', 'campaign');
  CONFIG.maps.messingkueste.ways = false;
  try {
    assert.equal(waysOn(s), false);
    noteWays(s, [1, 2]);
    assert.deepEqual(s.ways, {});
  } finally { delete CONFIG.maps.messingkueste.ways; }
});

test('Abriss nimmt die Wege des Gebäudes mit', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 999;
  const r = applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  assert.ok(r.ok, r.reason);
  const hq = s.buildings.find((b) => b.type === 'hq');
  s.ways[`${hq.id}-${r.id}`] = 1;
  s.ways['90-91'] = 2;
  assert.ok(applyAction(s, { type: 'demolish', id: r.id }).ok);
  assert.deepEqual(s.ways, { '90-91': 2 });
});

test('Spielstand v23 bekommt leere Wege', () => {
  assert.ok(SAVE_VERSION >= 24);
  const old = createState(1);
  delete old.ways;
  old.saveVersion = 23;
  const s = migrate(old);
  assert.deepEqual(s.ways, {});
  assert.equal(s.saveVersion, SAVE_VERSION);
});

test('Kohlental Welle 5 zeigt alle drei Stufen, Träger kennen ihre Wege (ART C1)', () => {
  let at5 = null;
  let aligned = true;
  playBot(LAB_K, {
    mapId: 'kohlental', rules: 'campaign', spend: true, untilWave: 5,
    onWave: (st) => {
      for (const k of st.carriers) if (!k.w || k.w.length * 2 !== k.pts.length) aligned = false;
      if (st.wave === 5) at5 = wayCounts(st);
    },
  });
  assert.ok(at5, 'Welle 5 erreicht');
  assert.ok(at5.every((n) => n > 0), `Pfad/Karrenweg/Gleis: ${at5.join('/')}`);
  assert.ok(at5[0] > at5[2], 'mehr Pfade als Gleise');
  assert.ok(aligned, 'je Punkt ein Gebäude');
});

test('Das lebende Netz ist nur ein Bild: gleiche Partie mit und ohne', () => {
  const run = () => playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: true, untilWave: 6 });
  const on = run();
  CONFIG.maps.kohlental.ways = false;
  try {
    const off = run();
    assert.deepEqual([on.wave, on.lives, on.gold, on.time, on.stats.delivered], [off.wave, off.lives, off.gold, off.time, off.stats.delivered]);
    assert.deepEqual(off.ways, {});
  } finally {
    delete CONFIG.maps.kohlental.ways;
  }
});
