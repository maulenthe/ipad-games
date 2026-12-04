// SL-052 Netz-Gegner, probe „Sappeur“ (map 9 Vorposten): stops at the first depot near its path, drills
// CONFIG.enemies.sapper.sapper.work seconds, then the depot passes nothing for `jam` seconds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork } from '../src/sim/network.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { sapTarget, jamLeft, sapThreat, worstJam, jamOnWay, depotInReach } from '../src/sim/sapper.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { waveGroups, wavePreview } from '../src/sim/waves.js';
import { enemyTraits } from '../src/hints.js';
import { feedCause } from '../src/feedcause.js';
import { depotView } from '../src/depotview.js';

const S = CONFIG.enemies.sapper.sapper;
const DT = 1 / 30;

/** Vorposten with both networks linked by depots along row 11 (cols 12 and 21 lie 1 tile from the path). */
function linked() {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 1e5;
  s.countdown = 1e6; // no wave starts
  for (const c of [9, 12, 15, 18, 21]) assert.ok(applyAction(s, { type: 'build', building: 'depot', col: c, row: 11 }).ok);
  return s;
}
function sapper(s, pos) {
  spawnEnemy(s, 'sapper', 1, pos, 0);
  return s.enemies.at(-1);
}
function runFor(s, secs) {
  for (let i = 0; i < Math.round(secs / DT); i++) step(s, DT);
}

test('Sappeur: zeigt sein Depot vorher, bohrt, legt es lahm und läuft weiter', () => {
  const s = linked();
  const e = sapper(s, 0);
  const aim = sapTarget(s, e);
  assert.ok(aim, 'the target is known before it gets there');
  assert.equal(aim.depot.type, 'depot');
  assert.deepEqual([aim.depot.col, aim.depot.row], [21, 11], 'the first depot near the path (col 20 up from row 20)');
  runFor(s, (aim.pos + 0.6) / CONFIG.enemies.sapper.speed);
  assert.ok(e.sap, 'it drills');
  assert.equal(e.sap.id, aim.depot.id);
  const pos = e.pos;
  runFor(s, 0.5);
  assert.equal(e.pos, pos, 'it stands still while it drills');
  runFor(s, S.work);
  assert.ok(e.sapDone && !e.sap);
  const left = jamLeft(aim.depot);
  assert.ok(left > S.jam - S.work - 1 && left <= S.jam, `the depot is jammed (${left} s left)`);
  assert.equal(aim.depot.tokens, 0, 'no throughput');
  runFor(s, 1);
  assert.equal(aim.depot.tokens, 0, 'still no throughput');
  assert.equal(s.stats.jams, 1);
  assert.equal(worstJam(s).depot, aim.depot);
  const after = e.pos;
  runFor(s, 1);
  assert.ok(e.pos > after, 'it walks on to the gate');
  assert.equal(sapTarget(s, e), null, 'one depot per sapper');
  runFor(s, S.jam);
  assert.equal(jamLeft(aim.depot), 0, 'the jam wears off');
  assert.equal(aim.depot.jam, undefined, 'no field left behind');
  assert.ok(aim.depot.tokens > 0, 'throughput is back');
});

test('Sappeur: a depot 3 tiles from the path is safe, the HQ and the Vorposten too', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 1e5;
  s.countdown = 1e6;
  assert.ok(applyAction(s, { type: 'build', building: 'depot', col: 8, row: 11 }).ok); // path col 11: 3 tiles
  const e = sapper(s, 0);
  assert.equal(sapTarget(s, e), null, 'nothing in reach: HQ and Vorposten are not targets');
  assert.equal(depotInReach(s, 11.5, 11.5, S.reach), null);
});

test('Sappeur: a tower next to the depot stops it before the jam', () => {
  const s = linked();
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 19, row: 13 }).ok);
  const bow = s.buildings.at(-1);
  bow.input.bolts = 30;
  const e = sapper(s, 0);
  const aim = sapTarget(s, e);
  runFor(s, (aim.pos + 0.6) / CONFIG.enemies.sapper.speed + S.work + 6);
  assert.ok(e.hp <= 0 || !s.enemies.includes(e), 'the sapper fell');
  assert.equal(jamLeft(aim.depot), 0, 'the depot works');
  assert.equal(s.stats.jams ?? 0, 0);
});

test('Sappeur: towers behind a jammed depot name it as the cause, the depot panel shows the seconds', () => {
  const s = linked();
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 22, row: 12 }).ok);
  const bow = s.buildings.at(-1);
  const home = getNetwork(s).depotById.get(getNetwork(s).homeOf.get(bow.id));
  home.jam = 20;
  bow.input.bolts = 0;
  bow.status = 'noAmmo';
  assert.equal(jamOnWay(s, bow).depot, home);
  const cause = feedCause(s, bow);
  assert.equal(cause.kind, 'jam');
  assert.match(cause.step, /Sappeur/);
  assert.match(cause.row[1], /20 s/);
  const v = depotView({ kind: 'depot', level: 1, stages: 1, load: 0.4, loadLevel: 'ok', now: { radius: 3, throughput: 4 }, next: null, gold: 0, jam: 20 });
  assert.equal(v.load.tone, 'bad');
  assert.equal(v.load.share, 0);
  assert.match(v.load.word, /20 s/);
});

test('Sappeur: preview names the trait, the threat names the depot before the wave', () => {
  assert.deepEqual(enemyTraits('sapper').slice(0, 2), ['Panzerung 1', CONFIG.preview.trait.jam]);
  const s = linked();
  const wave = CONFIG.maps.vorposten.campaign.waves.findIndex((w) => w?.add?.some((a) => a[0] === 'sapper')) + 1;
  assert.equal(wave, 10);
  assert.ok(waveGroups(wave, s).some((g) => g.type === 'sapper'));
  const threat = sapThreat(s, wavePreview(wave, 1, s));
  assert.ok(threat.count >= 2);
  assert.deepEqual([threat.depot.col, threat.depot.row], [21, 11]);
  assert.equal(sapThreat(s, wavePreview(9, 1, s)), null, 'no sappers in wave 9');
  assert.ok(!CONFIG.maps.kohlental.campaign?.waves?.some?.((w) => w?.add?.some((a) => a[0] === 'sapper')), 'only map 9');
});

test('Sappeur: a jam survives save and load; a save without jams loads unchanged', () => {
  const s = linked();
  const d = s.buildings.find((b) => b.type === 'depot');
  d.jam = 12.5;
  const t = deserialize(serialize(s));
  assert.equal(jamLeft(t.buildings.find((b) => b.id === d.id)), 12.5);
  const u = deserialize(serialize(linked()));
  assert.ok(u.buildings.every((b) => b.jam === undefined));
});
