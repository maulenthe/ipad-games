// QA 2026-12-02 (Eisenkessel, Welle 8): the defeat said „Durchbruch: leere Türme“ and „0 von 3 Türmen hatten
// keine Munition“. The number now counts the towers that stood empty during the lost wave; with 0 the report
// names the next reason (and unused gold).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { ensureStats } from '../src/sim/stats.js';
import { breachReport, dryInWave, dryMinSeconds, fixStep } from '../src/sim/breach.js';

function lostAt(wave, { ready = 0.5, dry = null, gold = 0 } = {}) {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const ids = [];
  for (const col of [9, 12, 15]) { const b = makeBuilding(s, 'crossbow', col, 5); b.status = 'ok'; s.buildings.push(b); ids.push(b.id); }
  // the whole chain stands, so the report blames the speed of the supply, not a missing building
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8), makeBuilding(s, 'sawmill', 11, 7));
  s.netRev = (s.netRev ?? 0) + 1;
  s.wave = wave;
  s.gold = gold;
  const st = ensureStats(s);
  st.waveDry = {};
  st.history.push({ wave, towerTime: 100, readyTime: 100 * ready, dry: dry ? dry(ids) : null });
  return { s, ids };
}

test('towers empty during the lost wave count, even if they had ammo at the defeat', () => {
  const { s, ids } = lostAt(8, { dry: (ids) => ({ id: ids[0], list: [{ id: ids[0], secs: 9 }, { id: ids[2], secs: 4 }] }) });
  assert.deepEqual([...dryInWave(s)].sort(), [ids[0], ids[2]].sort());
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo');
  assert.equal(r.empty.length, 2);
  assert.match(r.text, /2 von 3 Türmen waren in Welle 8 zeitweise leer/);
});

test('no tower stood empty: no „leere Türme“, the next reason names the unused gold', () => {
  const { s } = lostAt(8, { ready: 0.5, gold: 628 });
  const r = breachReport(s);
  assert.notEqual(r.reason, 'ammo');
  assert.doesNotMatch(r.title, /leere Türme/);
  assert.doesNotMatch(r.text, /0 von/);
  assert.match(r.text, /Du hattest noch 628 Gold übrig\./);
  const poor = lostAt(8, { ready: 0.5, gold: CONFIG.breach.idleGold - 1 }).s;
  assert.doesNotMatch(breachReport(poor).text, /Gold übrig/);
});

test('a running wave counts the towers dry for at least stats.drySeconds', () => {
  const { s, ids } = lostAt(3);
  s.stats.history.length = 0;
  s.stats.waveDry = { [ids[1]]: CONFIG.stats.drySeconds, [ids[2]]: CONFIG.stats.drySeconds - 0.5 };
  assert.deepEqual([...dryInWave(s)], [ids[1]]);
});

test('old wave reports without a list still count their driest tower', () => {
  const { s, ids } = lostAt(5, { dry: (ids) => ({ id: ids[1], secs: 7 }) });
  assert.deepEqual([...dryInWave(s)], [ids[1]]);
});

// QA 2026-12-02 (Messingküste, Welle 10): 3 of 6 towers stood a few seconds empty, the tile said 97 % feuerbereit,
// the title still said „leere Türme“. In a long wave a tower counts only from breach.dryWaveShare of the wave time.
test('a long lost wave: short dry spells are no „leere Türme“, the next reason follows', () => {
  const { s, ids } = lostAt(10, { ready: 0.97, dry: (ids) => ({ id: ids[0], list: ids.map((id) => ({ id, secs: 6 })) }) });
  s.waveTime = 90;
  assert.equal(dryMinSeconds(s), 90 * CONFIG.breach.dryWaveShare);
  for (const b of s.buildings) if (b.id === ids[1]) b.status = 'noAmmo'; // empty only at the very end
  assert.equal(dryInWave(s).size, 0);
  const r = breachReport(s);
  assert.notEqual(r.reason, 'ammo');
  assert.doesNotMatch(r.title, /leere Türme/);
  assert.equal(r.supply, 97);
});

test('a long lost wave: a tower empty for a fifth of the wave still counts', () => {
  const { s, ids } = lostAt(10, { ready: 0.6, dry: (ids) => ({ id: ids[0], list: [{ id: ids[0], secs: 40 }, { id: ids[1], secs: 18 }, { id: ids[2], secs: 5 }] }) });
  s.waveTime = 90;
  assert.deepEqual([...dryInWave(s)].sort(), [ids[0], ids[1]].sort());
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo');
  assert.match(r.text, /2 von 3 Türmen waren in Welle 10 zeitweise leer/);
});

// QA 2026-12-02 (Kohlental W7, 1 Sägewerk, 1 Werkstatt, 8 Armbrüste): report and preview said „Zu wenig Bolzen:
// baue ein Sägewerk“, the defeat said „Baue mehr Werkstätten oder ein Depot am Engpass“. Now one measured step.
test('empty towers with a chain too small: the defeat names the same step as the preview (fixAdvice)', async () => {
  const { ammoBalance, fixAdvice } = await import('../src/sim/supply.js');
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const ids = [];
  for (let i = 0; i < 8; i++) { const b = makeBuilding(s, 'crossbow', 6 + i * 2, 5); b.status = 'ok'; s.buildings.push(b); ids.push(b.id); }
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8), makeBuilding(s, 'sawmill', 11, 7));
  s.netRev = (s.netRev ?? 0) + 1;
  s.wave = 7;
  ensureStats(s).waveDry = {};
  s.stats.history.push({ wave: 7, towerTime: 100, readyTime: 40, dry: { id: ids[0], list: ids.map((id) => ({ id, secs: 20 })) } });
  const bal = ammoBalance(s, 'crossbow');
  assert.ok(bal.need > bal.made, `need ${bal.need} > made ${bal.made}`);
  const fix = fixAdvice(s, 'bolts', bal.made, bal.need);
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo');
  assert.ok(r.text.endsWith(fixStep(fix.text, 'Bolzen')), r.text); // Clean-Pass: the title names the good
  assert.equal(r.title, 'Durchbruch: Bolzen fehlen'); // POLISH (QA 12.12.): the words of the preview
  assert.doesNotMatch(r.text, / oder /);
  assert.equal(r.icon, fix.types[0]);
});

test('empty towers with a chain large enough: one step, a depot near the empty towers', () => {
  const { s } = lostAt(8, { dry: (ids) => ({ id: ids[0], list: ids.map((id) => ({ id, secs: 9 })) }) });
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo');
  assert.doesNotMatch(r.text, / oder /);
  assert.match(r.text, /Baue ein Depot nahe den leeren Türmen\.$|Zu wenig Bolzen: baue/);
});
