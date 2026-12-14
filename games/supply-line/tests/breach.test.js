// SL-024 part 2 (CEO 2026-11-29): after a defeat the map shows where the front broke and why.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { getMap, gateSpot } from '../src/sim/map.js';
import { breachReport, pathCoverage } from '../src/sim/breach.js';
import { playBot, PASSIVE, SOLID } from './helpers.js';
import { PASSIVE_R } from './bots-rost.js';
import { summarize, endTips, spareGold } from '../src/sim/stats.js';
import { startWave } from '../src/sim/waves.js';
import { PASSIVE_M } from './bots-messing.js';

const camp = (mapId = 'kohlental') => createState(1, mapId, 'normal', 'campaign');
const tower = (s, col, row, status = 'ok') => {
  const b = makeBuilding(s, 'crossbow', col, row);
  b.status = status;
  s.buildings.push(b);
  return b;
};

test('without towers the whole path is a gap that ends at the gate', () => {
  const s = camp();
  const c = pathCoverage(s);
  assert.equal(c.share, 0);
  assert.equal(c.gaps.length, 1);
  assert.ok(c.gaps[0].end < 1, 'the gap reaches the gate');
  const r = breachReport(s);
  assert.equal(r.reason, 'none');
  const g = gateSpot(getMap('kohlental'));
  assert.deepEqual(r.gate, { x: g.x, y: g.y, dx: g.dx, dy: g.dy, route: 0 });
});

test('a tower at the path splits the gap and raises the coverage', () => {
  const s = camp();
  tower(s, 15, 5);
  const c = pathCoverage(s);
  assert.ok(c.share > 0 && c.share < 0.2, `share ${c.share}`);
  assert.equal(c.gaps.length, 2);
  for (const g of c.gaps) assert.ok(g.len >= CONFIG.breach.gapMin && g.pts.length > 1);
});

test('reason: empty towers blame the supply, a short reach blames the range, else the firepower', () => {
  const s = camp();
  tower(s, 9, 5, 'noAmmo');
  tower(s, 12, 5, 'noAmmo');
  tower(s, 15, 5);
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo');
  assert.equal(r.empty.length, 2);
  assert.match(r.text, /^Du hast keine Bolzenwerkstatt\./, 'QA 2026-11-30: the missing building comes first');
  s.buildings.push(makeBuilding(s, 'boltshop', 11, 8));
  s.netRev = (s.netRev ?? 0) + 1;
  assert.match(breachReport(s).text, /Holz fehlt\. Baue ein Sägewerk auf einem Waldfeld\./, 'QA 2026-12-01: the missing link of the chain');
  s.buildings.push(makeBuilding(s, 'sawmill', 11, 7));
  s.netRev++;
  assert.match(breachReport(s).text, /2 von 3 Türmen/, 'the whole chain stands: the supply is too slow');

  const few = camp();
  tower(few, 9, 5);
  assert.equal(breachReport(few).reason, 'range');

  const wide = camp();
  // crossbows along the first two lanes of the Kohlental: most of the path is in reach
  for (let c = 2; c <= 32; c += 3) { tower(wide, c, 5); tower(wide, c, 13); tower(wide, c + 4, 19); }
  const w = breachReport(wide);
  assert.ok(w.inReach >= CONFIG.breach.coverLowSeconds, `in reach ${w.inReach} s`);
  assert.equal(w.reason, 'power');
});

test('Messingküste: the branch counts only up to the junction; a passive defeat blames the supply', () => {
  const m = camp('messingkueste');
  const c = pathCoverage(m);
  assert.ok(c.gaps.some((g) => g.route === 1), 'the south route has its own gap');
  const lost = playBot(PASSIVE_M, { mapId: 'messingkueste', rules: 'campaign' });
  assert.equal(lost.phase, 'lost');
  assert.equal(breachReport(lost).reason, 'ammo');
  const k = playBot(PASSIVE, { rules: 'campaign' });
  const r = breachReport(k);
  assert.equal(r.reason, 'ammo');
  assert.ok(r.gap && r.gap.end < 1, 'the last gap runs to the gate');
});

test('QA 2026-11-30: no bolt workshop – one reason, one action, no contradicting tips', () => {
  const s = playBot(PASSIVE_R, { mapId: 'rostfluss', rules: 'campaign' });
  assert.equal(s.phase, 'lost');
  const b = breachReport(s);
  assert.equal(b.reason, 'ammo');
  assert.equal(b.icon, 'boltshop');
  assert.equal(b.title, 'Durchbruch: Bolzen fehlen');
  assert.match(b.text, /^Du hast keine Bolzenwerkstatt\. Deine Armbrüste hatten keine Bolzen\./);
  const m = summarize(s);
  assert.ok(m.tip && m.tip2, 'the summary still has its tips (used without a breach report)');
  assert.deepEqual(endTips(m, b), [], 'empty towers: the breach text is the only advice');
  assert.deepEqual(endTips(m, null), [m.tip, m.tip2]);
});

test('QA 2026-11-30/12-02: with a full chain the ammo reason names one step', () => {
  const s = playBot(SOLID.slice(0, 4), { rules: 'campaign' });
  const towers = s.buildings.filter((x) => x.type === 'crossbow');
  // QA 2026-12-02: in a long wave a tower counts as empty only with its dry seconds (here: the whole wave).
  for (const t of towers) { t.status = 'noAmmo'; s.stats.waveDry[t.id] = Math.max(s.waveTime, CONFIG.stats.drySeconds); }
  const b = breachReport(s);
  assert.equal(b.reason, 'ammo');
  assert.equal(b.title, 'Durchbruch: Bolzen fehlen', 'POLISH (QA 12.12.): the words of the preview');
  // QA 2026-12-02: one measured step (chain large enough → depot near the empty towers), never two options.
  assert.match(b.text, /Baue ein Depot nahe den leeren Türmen\./);
  assert.doesNotMatch(b.text, / oder /);
  // Other reasons keep one tip, never the ammo tip.
  assert.deepEqual(endTips({ tip: 'A', tip2: 'L', tipKind: 'ammo' }, { reason: 'range' }), ['L']);
  assert.deepEqual(endTips({ tip: 'L', tip2: 'F', tipKind: 'leak' }, { reason: 'power' }), ['L']);
});

// QA 2026-12-01 (Eisenkessel „Höchstens 8 Türme“): at the tower limit no advice asks for more towers.
test('at the tower limit of the challenge breach, counter and end tips ask only for upgrades', async () => {
  const { towerRoom } = await import('../src/sim/challenge.js');
  const { counterTip } = await import('../src/sim/stats.js');
  const camp0 = CONFIG.maps.kohlental.campaign;
  const wide = camp();
  for (let c = 2; c <= 32; c += 3) { tower(wide, c, 5); tower(wide, c, 13); tower(wide, c + 4, 19); }
  const n = wide.buildings.filter((b) => CONFIG.buildings[b.type].tower).length;
  assert.match(breachReport(wide).text, /mehr Türme/, 'without a limit the old advice stays');
  assert.match(counterTip(wide, 'runner'), /mehr Türme/);
  try {
    CONFIG.maps.kohlental.campaign = { ...camp0, challenge: { kind: 'maxTowers', n } };
    assert.equal(towerRoom(wide), 0);
    const r = breachReport(wide);
    assert.equal(r.reason, 'power');
    assert.doesNotMatch(r.text, /mehr Türme/);
    assert.match(r.text, /Grenze der Herausforderung.*aus\./);
    for (const type of ['runner', 'flyer', 'shield', 'swarm', 'beetle', 'healer']) {
      assert.doesNotMatch(counterTip(wide, type), /[Bb]aue (mehr|Flammen|Dampf|Tesla|Scharf)/, type);
    }
    const few = camp();
    tower(few, 9, 5);
    CONFIG.maps.kohlental.campaign = { ...camp0, challenge: { kind: 'maxTowers', n: 1 } };
    assert.match(breachReport(few).text, /Reiße einen Turm abseits ab/);
    CONFIG.maps.kohlental.campaign = { ...camp0, challenge: { kind: 'maxTowers', n: n + 1 } };
    assert.equal(towerRoom(wide), 1);
    assert.match(breachReport(wide).text, /mehr Türme/, 'below the limit more towers are fine');
  } finally {
    CONFIG.maps.kohlental.campaign = camp0;
  }
});

test('QA 14.12. (Salzküste W24): the defeat names the gold of the last build phase, not the loot of the lost wave', () => {
  const s = playBot(SOLID, { untilWave: 3 });
  assert.equal(s.phase, 'build');
  const before = s.gold;
  startWave(s);
  assert.equal(s.stats.callGold, before, 'the call keeps the gold of the build phase');
  s.gold = before + 400; // the loot of the running wave
  assert.equal(spareGold(s), before);
  s.phase = 'build';
  assert.equal(spareGold(s), before + 400, 'in the build phase the gold now');
  delete s.stats.callGold;
  s.phase = 'lost';
  assert.equal(spareGold(s), before + 400, 'an old save without callGold: the gold now');
});
