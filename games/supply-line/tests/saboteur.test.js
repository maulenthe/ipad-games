// SL-052 Netz-Gegner, probe „Saboteur“ (map 9 Vorposten): stops at the first depot link near its path, works
// CONFIG.enemies.saboteur.saboteur.work seconds, then the link carries nothing for `cut` seconds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork, linkKey } from '../src/sim/network.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { sabotageTarget, stepSabotage, cutLeft, sabotageThreat, worstCut, cutLink } from '../src/sim/sabotage.js';
import { migrate } from '../src/sim/migrate.js';
import { waveGroups, wavePreview } from '../src/sim/waves.js';
import { enemyTraits } from '../src/hints.js';

const S = CONFIG.enemies.saboteur.saboteur;
const DT = 1 / 30;

/** Vorposten with both networks linked by depots along row 11 (the link crosses the path at cols 11 and 20). */
function linked() {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 1e5;
  s.countdown = 1e6; // no wave starts
  for (const c of [9, 12, 15, 18, 21]) assert.ok(applyAction(s, { type: 'build', building: 'depot', col: c, row: 11 }).ok);
  const [hq, op] = s.buildings.filter((b) => b.type === 'hq');
  assert.ok(getNetwork(s).route(hq.id, op.id));
  return { s, hq, op };
}
function saboteur(s, pos) {
  spawnEnemy(s, 'saboteur', 1, pos, 0);
  return s.enemies.at(-1);
}
function runFor(s, secs) {
  for (let i = 0; i < Math.round(secs / DT); i++) step(s, DT);
}

test('Saboteur: zeigt sein Ziel vorher, hält an, kappt die Verbindung und läuft weiter', () => {
  const { s, hq, op } = linked();
  const e = saboteur(s, 0);
  const aim = sabotageTarget(s, e);
  assert.ok(aim, 'the target is known before it gets there');
  assert.ok(aim.pos > 0);
  runFor(s, (aim.pos + 1) / CONFIG.enemies.saboteur.speed);
  assert.ok(e.sab, 'it works on the link');
  assert.equal(e.sab.key, aim.link.key);
  const pos = e.pos;
  runFor(s, 0.5);
  assert.equal(e.pos, pos, 'it stands still while it works');
  runFor(s, S.work);
  assert.ok(e.sabDone && !e.sab);
  const left = cutLeft(s, aim.link.key);
  assert.ok(left > S.cut - S.work - 2 && left <= S.cut, `the link is cut (${left} s left)`);
  const net = getNetwork(s);
  assert.equal(net.links.find((l) => l.key === aim.link.key).cut, true);
  assert.equal(net.route(hq.id, op.id), null, 'no way between the networks while it is cut');
  assert.equal(s.stats.cuts, 1);
  const after = e.pos;
  runFor(s, 1);
  assert.ok(e.pos > after, 'it walks on to the gate');
  assert.equal(sabotageTarget(s, e), null, 'one cut per saboteur');
  runFor(s, S.cut);
  assert.equal(cutLeft(s, aim.link.key), 0);
  assert.ok(getNetwork(s).route(hq.id, op.id), 'the link works again');
});

test('Ein Turm-Treffer während der Arbeit verhindert den Schnitt', () => {
  const { s } = linked();
  const e = saboteur(s, 0);
  const aim = sabotageTarget(s, e);
  runFor(s, (aim.pos + 1) / CONFIG.enemies.saboteur.speed);
  assert.ok(e.sab);
  e.hp = 0; // a tower got it
  stepSabotage(s, S.work + 1);
  assert.equal(cutLeft(s, aim.link.key), 0);
  assert.equal(s.stats.cuts ?? 0, 0);
});

test('Gesperrte Verbindungen sind kein Ziel; ohne Netz am Pfad läuft er wie ein Läufer zum Tor', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.countdown = 1e6;
  const e = saboteur(s, 0);
  assert.equal(sabotageTarget(s, e), null, 'only two HQs, no link');
  const { s: t } = linked();
  const f = saboteur(t, 0);
  const aim = sabotageTarget(t, f);
  t.locks.push(aim.link.key); t.netRev += 1;
  const next = sabotageTarget(t, f);
  assert.ok(!next || next.link.key !== aim.link.key);
});

test('Saboteure auf Karte 9 (Probe), 13 (Gletscher, ab Welle 7), 14 (Nordlager) und 15 (Polarnacht, ab Welle 9); Merkmal und Hinweis nennen die Sekunden', () => {
  const ctx = (mapId) => ({ mapId, rules: 'campaign' });
  for (const id of Object.keys(CONFIG.maps)) {
    const has = Array.from({ length: 16 }, (_, i) => waveGroups(i + 1, ctx(id))).flat().some((g) => g.type === 'saboteur');
    assert.equal(has, ['vorposten', 'gletscher', 'nordlager', 'polarnacht'].includes(id), id);
  }
  assert.ok(!waveGroups(6, ctx('vorposten')).some((g) => g.type === 'saboteur'));
  assert.ok(waveGroups(7, ctx('vorposten')).some((g) => g.type === 'saboteur'));
  assert.match(CONFIG.enemies.saboteur.hint, new RegExp(`für ${S.cut} s`));
  assert.ok(enemyTraits('saboteur').includes(CONFIG.preview.trait.cut));
  for (const id of ['vorposten', 'gletscher', 'nordlager', 'polarnacht']) {
    assert.ok(!waveGroups(6, ctx(id)).some((g) => g.type === 'saboteur'), id);
    const learn = CONFIG.maps[id].campaign.learn.find((l) => l.id === 'saboteur');
    assert.match(learn.text, new RegExp(`für ${S.cut} s`), id);
  }
});

test('Spielstand v22 bekommt eine leere Liste gekappter Verbindungen', () => {
  assert.ok(SAVE_VERSION >= 23);
  const old = createState(1);
  delete old.cuts;
  old.saveVersion = 22;
  const s = migrate(old);
  assert.deepEqual(s.cuts, {});
  assert.equal(s.saveVersion, SAVE_VERSION);
});

test('Verbindungsschlüssel einer gekappten Verbindung bleibt in der Netz-Ansicht gelistet', () => {
  const { s, hq } = linked();
  const d = s.buildings.find((b) => b.type === 'depot' && b.col === 9);
  const key = linkKey(hq.id, d.id);
  s.cuts[key] = 5; s.netRev += 1;
  const l = getNetwork(s).links.find((x) => x.key === key);
  assert.ok(l && l.cut && !l.locked);
});

test('QA-Spaß 04.12.: before a wave with saboteurs their target link is known; a cut names the link with the most time left', () => {
  const { s } = linked();
  const sabWave = (() => { for (let w = 1; w <= 15; w++) if (waveGroups(w, s).some((g) => g.type === 'saboteur')) return w; return 0; })();
  assert.ok(sabWave > 0);
  const threat = sabotageThreat(s, wavePreview(sabWave, 1, s));
  assert.ok(threat.count > 0);
  assert.equal(threat.link.key, sabotageTarget(s, { type: 'saboteur', pos: 0, route: 0 }).link.key, 'same rule as the saboteur itself');
  assert.equal(sabotageThreat(s, wavePreview(1, 1, s)), null, 'wave 1 has no saboteurs');
  const bare = createState(1, 'vorposten', 'normal', 'campaign');
  assert.equal(sabotageThreat(bare, wavePreview(sabWave, 1, bare)).link, null, 'no link near the path: nothing to aim at');
  assert.equal(worstCut(s), null);
  const [a, b] = getNetwork(s).links;
  cutLink(s, a.key, 10);
  cutLink(s, b.key, 30);
  assert.equal(worstCut(s).link.key, b.key);
  assert.equal(worstCut(s).left, 30);
});
