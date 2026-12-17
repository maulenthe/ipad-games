// QA-Spaß 13.12. (Vorposten, „Zeig, was der Brand tut“): the fire of a wave (most enemies burning at once from one
// tower), the damage of each tower in the last wave, damage per 100 gold by tower type, the panel lines and the map label.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { newStats, recordFire, recordDealt, recordWave, waveFireOf, dealtPerGold } from '../src/sim/stats.js';
import { waveGainLines } from '../src/infomodel.js';
import { fireTag } from '../src/heldfx.js';
import { t } from '../src/i18n.js';
import { playBot } from './helpers.js';
import { SPLIT_F } from './bots-vor.js';

const tower = (id, type, invested) => ({ id, type, col: 2, row: 3, invested });
const mini = () => ({ wave: 4, lives: 20, gold: 0, time: 0, stats: newStats(), enemies: [], buildings: [tower(1, 'flamer', 200), tower(2, 'crossbow', 100), tower(3, 'crossbow', 100)] });

test('the peak counts enemies burning at once per tower, the wave keeps the flamer with the most', () => {
  const s = mini();
  s.enemies = [1, 1, 1, 2].map((src, i) => ({ id: 10 + i, hp: 5, burnT: 1, burnSrc: src }));
  s.enemies.push({ id: 20, hp: 5, burnT: 0, burnSrc: 1 }, { id: 21, hp: 0, burnT: 1, burnSrc: 1 }); // out, dead
  recordFire(s);
  s.enemies.length = 1; // fewer later: the peak stays
  recordFire(s);
  assert.deepEqual(s.stats.waveFire, { 1: 3, 2: 1 });
  recordDealt(s, s.buildings[0], 900.4);
  recordDealt(s, s.buildings[1], 300);
  assert.deepEqual(waveFireOf(s), { id: 1, foes: 3, dmg: 900 });
  s.stats.waveFire[1] = CONFIG.stats.fireMin - 1;
  assert.equal(waveFireOf(s), null, 'below fireMin no fire');
});

test('recordWave keeps the fire and the damage of every standing tower, then starts the next wave from 0', () => {
  const s = mini();
  s.stats.waveFire = { 1: 5 };
  recordDealt(s, s.buildings[0], 1240);
  recordDealt(s, s.buildings[1], 700);
  recordWave(s);
  const h = s.stats.history.at(-1);
  assert.deepEqual(h.fire, { id: 1, foes: 5, dmg: 1240, vs: 'crossbow', lead: 1.8 });
  assert.deepEqual(s.stats.lastDealt, { 1: 1240, 2: 700, 3: 0 });
  assert.deepEqual(s.stats.waveDealt, {});
  assert.deepEqual(s.stats.waveFire, {});
  // per gold: flamer 1240/200, crossbows (700 + 0)/200
  assert.deepEqual(dealtPerGold(s), { flamer: 6.2, crossbow: 3.5 });
});

test('panel: „Welle n“ names the fire, „Je Gold“ compares with the best other type; none before a wave', () => {
  const s = mini();
  assert.deepEqual(waveGainLines(s, s.buildings[0]), []);
  s.stats.waveFire = { 1: 9 };
  recordDealt(s, s.buildings[0], 1240);
  recordDealt(s, s.buildings[1], 700);
  recordWave(s);
  const [last, fire, per] = waveGainLines(s, s.buildings[0]);
  assert.equal(last[0], t('Welle {n}', { n: 4 }));
  assert.match(last[1], /1\D?240 /);
  assert.equal(fire[0], t('Brand'));
  assert.match(fire[1], /^9 /);
  assert.equal(per[0], t('Je Gold'));
  assert.match(per[1], /^\D+ 6[,.]2 · \D+ 3[,.]5$/, 'POLISH QA 13.12.: both values carry their tower name');
  const cross = waveGainLines(s, s.buildings[1]);
  assert.match(cross[1][1], /^\D+ 3[,.]5 · \D+ 6[,.]2$/, 'own type first');
  assert.equal(cross.length, 2, 'only the fire tower names the fire');
  s.buildings.push(tower(4, 'mortar', 150)); // built after the wave
  assert.deepEqual(waveGainLines(s, s.buildings[3]), []);
});

test('the map label shows after the hold, fades in and out, and is gone after its time', () => {
  const C = CONFIG.stats.fireTag;
  const fire = { id: 1, foes: 9, dmg: 1240 };
  const b = tower(1, 'flamer', 200);
  assert.equal(fireTag(fire, b, C.at - 0.1, 48), null);
  const mid = fireTag(fire, b, C.at + C.seconds / 2, 48);
  assert.equal(mid.alpha, 1);
  assert.match(mid.text, /9 .* 1\D?240/);
  assert.equal(mid.y, (b.row + 0.5) * 48, 'ART Z2: the sign is placed from the centre of the flamer');
  assert.ok(fireTag(fire, b, C.at + C.fade / 2, 48).alpha < 1);
  assert.equal(fireTag(fire, b, C.at + C.seconds + 0.1, 48), null);
  assert.equal(fireTag(fire, null, C.at + 1, 48), null, 'the flamer was torn down');
});

test('Vorposten (SPLIT_F): the flamers make fires in the late waves and are named per wave', () => {
  const s = playBot(SPLIT_F, { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', untilWave: 20 });
  const fires = s.stats.history.filter((h) => h.fire);
  assert.ok(fires.length >= 5, `${fires.length} waves with a fire`);
  for (const h of fires) {
    assert.equal(s.buildings.find((b) => b.id === h.fire.id)?.type, 'flamer', `W${h.wave}`);
    assert.ok(h.fire.foes >= CONFIG.stats.fireMin && h.fire.dmg > 0, `W${h.wave} ${h.fire.foes}/${h.fire.dmg}`);
  }
  const per = dealtPerGold(s);
  assert.ok(per.flamer > 0 && per.crossbow > 0, JSON.stringify(per));
});

test('QA-Spaß 13.12. (6/10): the wave keeps how far the fire led per gold; the label shows only when it led', () => {
  const s = mini();
  s.stats.waveFire = { 1: 9 };
  recordDealt(s, s.buildings[0], 1240); // flamer 6.2 per gold
  recordDealt(s, s.buildings[1], 700); // crossbows 3.5 per gold
  recordWave(s);
  const fire = s.stats.history.at(-1).fire;
  assert.equal(fire.vs, 'crossbow');
  assert.equal(fire.lead, 1.8);
  const C = CONFIG.stats.fireTag;
  const b = s.buildings[0];
  assert.match(fireTag(fire, b, C.at + 1, 48).text, /9 .* 1[,.]8× .*Armbrust|crossbow/);
  assert.equal(fireTag({ ...fire, lead: 0.8 }, b, C.at + 1, 48), null, 'the crossbow was better per gold: no label');
  assert.equal(fireTag({ ...fire, lead: C.lead - 0.05 }, b, C.at + 1, 48), null, 'a tie is no tip');
  const lone = mini(); // only the flamer stands: nothing to compare, the label names the damage
  lone.buildings.length = 1;
  lone.stats.waveFire = { 1: 4 };
  recordDealt(lone, lone.buildings[0], 500);
  recordWave(lone);
  const f2 = lone.stats.history.at(-1).fire;
  assert.equal(f2.lead, undefined);
  assert.match(fireTag(f2, lone.buildings[0], C.at + 1, 48).text, /4 .* 500/);
});

test('QA-Spaß 13.12. (6/10, „gegen leere Armbrüste“): stood the compared towers empty, the label names the ammo', () => {
  const s = mini();
  s.stats.waveFire = { 1: 7 };
  s.stats.towerTime = 300; // 3 towers, 100 s wave
  s.stats.waveDry = { 2: 50, 3: 30 }; // crossbows 80 of 200 s empty
  recordDealt(s, s.buildings[0], 1240);
  recordDealt(s, s.buildings[1], 700);
  recordWave(s);
  const fire = s.stats.history.at(-1).fire;
  assert.equal(fire.vsDry, 40);
  const C = CONFIG.stats.fireTag;
  const text = fireTag(fire, s.buildings[0], C.at + 1, 48).text;
  assert.match(text, /7 .*40 % .*(Bolzen|bolts)/);
  assert.doesNotMatch(text, /×/, 'no factor against empty towers');
  assert.equal(fireTag({ ...fire, lead: 0.8 }, s.buildings[0], C.at + 1, 48), null, 'no lead: still no label');
  const ok = mini(); // a short gap is no cause
  ok.stats.waveFire = { 1: 7 };
  ok.stats.towerTime = 300;
  ok.stats.waveDry = { 2: 10 };
  recordDealt(ok, ok.buildings[0], 1240);
  recordDealt(ok, ok.buildings[1], 700);
  recordWave(ok);
  assert.equal(ok.stats.history.at(-1).fire.vsDry, undefined);
});

test('QA-Spaß 13.12.: the end screen share is the damage share, the same measure as the label', async () => {
  const { summarize } = await import('../src/sim/stats.js');
  const s = mini();
  s.phase = 'lost';
  s.stats.killsBy = { crossbow: 90, flamer: 10 };
  s.stats.kills = 100;
  recordDealt(s, s.buildings[0], 600); // flamer: few kills, much burn
  recordDealt(s, s.buildings[1], 400);
  const towers = summarize(s).towers;
  assert.deepEqual(towers.map((x) => [x.type, x.kills, x.share]), [['flamer', 10, 60], ['crossbow', 90, 40]]);
  s.stats.dealtBy = {}; // old save without damage: kill share
  assert.deepEqual(summarize(s).towers.map((x) => [x.type, x.share]), [['crossbow', 90], ['flamer', 10]]);
});
