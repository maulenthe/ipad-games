// QA 2026-12-01: warnings, wave report and defeat name the missing link of the ammo chain
// („Werkstatt ohne Sägewerk“ → „Holz fehlt · Baue ein Sägewerk“), not „Baue mehr Fabriken“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { missingLink, linkAdvice, towersLinkAdvice } from '../src/sim/supply.js';
import { warning, actDry } from '../src/hints.js';
import { breachReport } from '../src/sim/breach.js';

function dry(s) {
  applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  applyAction(s, { type: 'build', building: 'crossbow', col: 7, row: 6 });
  s.phase = 'wave';
  for (const b of s.buildings) {
    if (b.type !== 'crossbow') continue;
    b.status = 'noAmmo';
    s.waveTime = b.dry = CONFIG.dryWarning.minDry;
  }
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  return s;
}

test('missing link: workshop without sawmill → „Holz fehlt“, warning names the sawmill (QA scenario)', () => {
  const s = createState(11);
  s.gold = 1000;
  applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
  dry(s);
  s.netRev = (s.netRev ?? 0) + 1;
  assert.deepEqual(missingLink(s, 'bolts'), { good: 'wood', maker: 'sawmill', offline: false });
  const w = warning(s);
  assert.equal(w.short, '2 Armbrüste ohne Bolzen');
  assert.equal(w.act, 'Baue ein Sägewerk für Holz', 'not „Baue mehr Fabriken für Bolzen“');
  assert.match(w.text, /Holz fehlt\. Baue ein Sägewerk auf einem Waldfeld\./);
  assert.equal(towersLinkAdvice(s).lack, 'Holz fehlt');
  const br = breachReport(s);
  assert.equal(br.reason, 'ammo');
  assert.equal(br.icon, 'sawmill');
  assert.equal(br.title, 'Durchbruch: Holz fehlt');
  assert.match(br.text, /^Du hast kein Sägewerk\. Deine Armbrüste hatten keine Bolzen, denn Holz fehlt\. Baue ein Sägewerk auf einem Waldfeld\./);
  assert.doesNotMatch(br.text, /Werkstätten/);
});

test('missing link: the whole chain stands → no link, the old advice („mehr Fabriken“) stays', () => {
  const s = createState(11);
  s.gold = 1000;
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
  dry(s);
  s.netRev = (s.netRev ?? 0) + 1;
  assert.equal(missingLink(s, 'bolts'), null);
  assert.equal(towersLinkAdvice(s), null);
  assert.equal(warning(s).act, actDry('crossbow'));
});

test('missing link: a maker outside the network asks for a depot at it', () => {
  const s = createState(11);
  s.gold = 1000;
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  s.buildings.push(makeBuilding(s, 'boltshop', 30, 20)); // far from every depot
  dry(s);
  s.netRev = (s.netRev ?? 0) + 1;
  const link = missingLink(s, 'bolts');
  assert.equal(link.maker, 'boltshop');
  assert.equal(link.offline, true);
  assert.equal(warning(s).act, 'Baue ein Depot an der Werkstatt');
});

test('missing link: chain B names the missing raw good (coal) behind the smelter', () => {
  const s = createState(11);
  s.tech = { ...(s.tech ?? {}), chainB: true };
  s.buildings.push(makeBuilding(s, 'mine', 11, 8), makeBuilding(s, 'smelter', 10, 9), makeBuilding(s, 'foundry', 9, 9));
  s.netRev = (s.netRev ?? 0) + 1;
  const link = missingLink(s, 'grenades');
  assert.deepEqual(link, { good: 'coal', maker: 'colliery', offline: false });
  assert.equal(linkAdvice(link).act, 'Baue eine Zeche für Kohle');
  assert.equal(linkAdvice(link).text, 'Kohle fehlt. Baue eine Zeche auf einem Kohlefeld.');
});

test('every link text fits the warning line (≤ 32 characters) and names the field of raw producers', () => {
  for (const good of Object.keys(CONFIG.goods)) {
    const maker = Object.keys(CONFIG.buildings).find((t) => CONFIG.buildings[t].recipe?.out[good]);
    for (const offline of [false, true]) {
      const a = linkAdvice({ good, maker, offline });
      assert.ok(a.act.length <= 32, `${a.act} (${a.act.length})`);
      assert.match(a.act, /^Baue /);
    }
    if (CONFIG.buildings[maker].terrain) assert.match(linkAdvice({ good, maker, offline: false }).text, /auf einem \S+feld\./);
  }
});
