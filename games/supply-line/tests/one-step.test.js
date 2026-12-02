// SL-041 (QA Eisenkessel W8/W9, 2026-12-02): banner, warning, report and preview name the same cause and one step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { dryStep, supplyAdvice, homeNode } from '../src/netplan.js';
import { warning } from '../src/hints.js';
import { coverStep, forecastLink } from '../src/wavebar.js';

// Kohlental: HQ at col 8, row 7 (centre 9, 8), network radius 4.
const camp = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  return s;
};
const put = (s, type, col, row, status = 'ok') => {
  const b = makeBuilding(s, type, col, row);
  b.status = status;
  if (status === 'noAmmo') s.waveTime = b.dry = 10;
  s.buildings.push(b);
  s.netRev = (s.netRev ?? 0) + 1;
  return b;
};
// One sawmill and one workshop: 60 bolts/min.
const smallChain = (s) => { put(s, 'sawmill', 11, 7); put(s, 'boltshop', 10, 9); };
// Two of each: 120 bolts/min, enough for three crossbows.
const fullChain = (s) => { smallChain(s); put(s, 'boltshop', 6, 9); put(s, 'sawmill', 11, 5); };

test('a chain that makes too little comes first, even with bolts waiting in the HQ (same cause as the report)', () => {
  const s = camp();
  smallChain(s);
  const a = put(s, 'crossbow', 10, 6, 'noAmmo');
  put(s, 'crossbow', 9, 5, 'noAmmo');
  put(s, 'crossbow', 7, 6, 'noAmmo');
  s.buildings.find((b) => b.type === 'hq').store.bolts = 40;
  const step = dryStep(s, 'crossbow', [a.id]);
  assert.equal(step.kind, 'chain');
  assert.match(step.act, /Bolzen|Sägewerk|Werkstatt/);
  // The banner „Front bricht“ uses the same step.
  const w = warning(s, { enemies: 2, towers: [a.id], type: 'crossbow', offline: false });
  assert.equal(w.act, step.act);
  assert.match(w.text, /Zu wenig Bolzen/);
  assert.doesNotMatch(w.text, /Depot/);
});

test('enough makers, bolts wait, the tower stands next to the HQ: grow the HQ, not a depot', () => {
  const s = camp();
  fullChain(s);
  const a = put(s, 'crossbow', 10, 6, 'noAmmo');
  s.buildings.find((b) => b.type === 'hq').store.bolts = CONFIG.dryWarning.hqStock;
  assert.equal(homeNode(s, a)?.type, 'hq');
  const step = dryStep(s, 'crossbow', [a.id]);
  assert.equal(step.kind, 'node');
  assert.equal(step.act, 'Baue das HQ aus');
  assert.match(step.text, /Der Vorrat ist da, aber das HQ liefert zu langsam\. Baue das HQ aus\./);
  const w = warning(s, { enemies: 3, towers: [a.id], type: 'crossbow', offline: false });
  assert.equal(w.act, 'Baue das HQ aus');
  assert.ok(w.act.length <= 32);
});

test('enough makers, bolts wait, the tower stands far from the HQ: a depot near the towers', () => {
  const s = camp();
  fullChain(s);
  const a = put(s, 'crossbow', 9, 5, 'noAmmo');
  s.buildings.find((b) => b.type === 'hq').store.bolts = CONFIG.dryWarning.hqStock;
  assert.equal(homeNode(s, a), null);
  const step = dryStep(s, 'crossbow', [a.id]);
  assert.equal(step.kind, 'net');
  assert.equal(step.act, 'Baue ein Depot nahe den Türmen');
});

test('a busy node on the way names that node; out of the network names a depot', () => {
  const s = camp();
  fullChain(s);
  const a = put(s, 'crossbow', 9, 5, 'noAmmo');
  s.buildings.find((b) => b.type === 'hq').load = CONFIG.logistics.loadFull;
  assert.equal(dryStep(s, 'crossbow', [a.id]).act, 'Baue das HQ aus');
  assert.equal(dryStep(s, 'crossbow', [a.id], true).kind, 'net');
});

test('the report step: a tower next to the HQ never gets „Baue ein Depot“', () => {
  const s = camp();
  fullChain(s);
  s.phase = 'build';
  const near = put(s, 'crossbow', 10, 6);
  const far = put(s, 'crossbow', 6, 5);
  assert.equal(supplyAdvice(s, { ok: false, level: 'low', id: near.id }), 'HQ liefert zu langsam · HQ ausbauen');
  assert.match(supplyAdvice(s, { ok: false, level: 'low', id: far.id }), /^\+1 Depot nahe den Türmen · \d+ Gold/);
});

test('preview: with an ammo shortage in the forecast the reach chip gives no tower advice and no idle gold', () => {
  const cover = { advice: 'crossbow', gold: { gold: 285, towers: 2 } };
  const short = { short: true, level: 'low' };
  assert.deepEqual(coverStep(cover, short), { advice: 'first', gold: null });
  assert.deepEqual(coverStep({ ...cover, advice: 'upgrade', gold: null }, short), { advice: 'first', gold: null });
  // A depot grows the network: it stays. Enough ammo: the tower advice stays.
  assert.equal(coverStep({ advice: 'depot', gold: null }, short).advice, 'depot');
  assert.deepEqual(coverStep(cover, { short: false, ok: true }), { advice: 'crossbow', gold: cover.gold });
  assert.deepEqual(coverStep(cover, { short: true, level: 'fair' }), { advice: 'crossbow', gold: cover.gold });
  assert.deepEqual(coverStep(null, short), { advice: null, gold: null });
});

test('report: once the forecast is ready it points to the preview, no own amount', () => {
  assert.equal(forecastLink({ ok: false, wave: 9 }, 'Zu wenig Bolzen: +2 Sägewerke (60 Gold)'), 'Rat für Welle 9 mit Menge und Preis: siehe Vorschau.');
  // QA 2026-12-02 (Rostfluss W5): a step without a price is no promise of amount and price
  assert.equal(forecastLink({ ok: false, wave: 9 }, 'HQ liefert zu langsam · HQ ausbauen'), 'Rat für Welle 9: siehe Vorschau.');
  assert.equal(forecastLink({ ok: true, wave: 9 }), 'Prognose Welle 9: Der Vorrat reicht.');
  assert.doesNotMatch(forecastLink({ ok: false, wave: 9 }), /\d+ Gold/);
});
