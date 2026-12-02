// QA 2026-12-02 (Eisenkessel, Welle 8): the defeat said „Durchbruch: leere Türme“ and „0 von 3 Türmen hatten
// keine Munition“. The number now counts the towers that stood empty during the lost wave; with 0 the report
// names the next reason (and unused gold).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { ensureStats } from '../src/sim/stats.js';
import { breachReport, dryInWave } from '../src/sim/breach.js';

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
