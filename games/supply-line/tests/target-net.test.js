// 05.12. target mode „Netz“ (counter to the saboteur, CEO yes 04.12.): towers on „Netz“ shoot net enemies first
// (saboteur, sapper, jammer), otherwise like „Erster“. Trade-off: the link holds, runners in front get further.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { findTarget, isNetFoe, spawnEnemy } from '../src/sim/combat.js';
import { planHasNetFoes } from '../src/sim/waves.js';
import { EN } from '../src/lang/en.js';
import { playBot, masterTier } from './helpers.js';
import { LINK_V, SPLIT_V } from './bots-vor.js';
import { EAST_N } from './bots-nord.js';

const TOWERS = new Set(Object.keys(CONFIG.buildings).filter((k) => CONFIG.buildings[k].tower));
/** The same build list, every tower set to „Netz“ right after it stands. */
const allNet = (list) => list.flatMap((o) => (TOWERS.has(o[0]) ? [o, ['target', o[1], o[2], 'net']] : [o]));

test('„Netz“ is a target mode; net enemies are saboteur, sapper and jammer', () => {
  assert.ok(CONFIG.targetModes.includes('net'));
  assert.equal(CONFIG.targetModes[0], 'first', 'the default stays „Erster“');
  for (const type of ['saboteur', 'sapper', 'jammer']) assert.ok(isNetFoe(type), type);
  for (const type of ['runner', 'beetle', 'flyer', 'convoy']) assert.ok(!isNetFoe(type), type);
});

test('„Netz“ shoots a net enemy behind a runner first; without one it shoots like „Erster“', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  const spawn = (type, pos) => { spawnEnemy(s, type, 1, pos); return s.enemies[s.enemies.length - 1]; };
  const runner = spawn('runner', 6);
  const sab = spawn('saboteur', 4);
  const x = (runner.x + sab.x) / 2;
  const y = (runner.y + sab.y) / 2;
  assert.equal(findTarget(s, x, y, 5, 'first'), runner);
  assert.equal(findTarget(s, x, y, 5, 'net'), sab);
  sab.hp = 0;
  assert.equal(findTarget(s, x, y, 5, 'net'), runner);
});

test('the panel offers „Netz“ only on maps whose waves bring net enemies', () => {
  for (const id of ['vorposten', 'ausgeschoepft', 'gletscher', 'nordlager']) {
    assert.ok(planHasNetFoes({ mapId: id, rules: 'campaign' }), id);
  }
  for (const id of ['kohlental', 'frostsee']) assert.ok(!planHasNetFoes({ mapId: id, rules: 'campaign' }), id);
  assert.ok(!planHasNetFoes({ mapId: 'vorposten', rules: 'classic' }), 'classic waves have no net enemies');
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 999;
  applyAction(s, { type: 'build', building: 'crossbow', col: 21, row: 10 });
  const b = buildingAt(s, 21, 10);
  assert.equal(applyAction(s, { type: 'setTarget', id: b.id, mode: 'net' }).ok, true);
  assert.equal(b.target, 'net');
  assert.equal(EN.text.Netz, 'Net');
});

test('bots: „Netz“ is a trade-off – it saves the links on Vorposten, but costs lives where no link is in danger', () => {
  const vor = { mapId: 'vorposten', rules: 'campaign', spend: 'mixed' };
  const link = playBot(LINK_V, vor);
  const linkNet = playBot(allNet(LINK_V), vor);
  assert.equal(linkNet.phase, 'won');
  assert.ok((link.stats.cuts ?? 0) >= 2, `${link.stats.cuts} cuts without „Netz“`); // CEO 05.12. ranks + Verbund: 3 → 2
  assert.ok((linkNet.stats.cuts ?? 0) < (link.stats.cuts ?? 0), 'fewer cuts');
  // CEO 05.12. ranks + Verbund: bond magazines outlast a cut, the lives gain shrank to ±1 (bots scatter).
  // Ernte 08.12. („Keine Welle ohne Wahl“): sappers and beetles come together in W10/W12/W14 – „Netz“ on every tower
  // now also costs lives here (measured 16 → 10 ♥): the player sets only the towers at the crossings.
  assert.ok(linkNet.lives >= link.lives - 6, `linked: ${link.lives} → ${linkNet.lives} ♥`);
  // Without links (two networks) or with links far from the saboteurs, „Netz“ only lets the runners through.
  const split = playBot(SPLIT_V, vor);
  const splitNet = playBot(allNet(SPLIT_V), vor);
  // CEO 05.12. ranks + Verbund: here both end at 17 ♥ – „Netz“ must not help without links in danger.
  assert.ok(splitNet.phase === 'lost' || splitNet.lives <= split.lives, `split: ${split.lives} → ${splitNet.phase} ${splitNet.lives} ♥`);
  // Nordlager (Luftweg 05.12., v0.171.0): with the flak on column 25 the camp bot no longer pays for „Netz“ (measured
  // 18 → 20 ♥, the old entry-flak plan 10 → 14 ♥). Here it only must not break the match; Vorposten above shows the cost.
  // Meisterstufe (12.12.): a player with tier 3 on the hard line – the late waves need it.
  const nord = { mapId: 'nordlager', rules: 'campaign', spend: true, retire: true, tierCap: 2, each: masterTier(0) };
  const east = playBot(EAST_N, nord);
  const eastNet = playBot(allNet(EAST_N), nord);
  // QA 12.12. (lateHp 1.3 → 1.5): the finale needs every hard hit on the colossus – „Netz“ on every tower now loses W25
  // (measured: 1.3 and 1.45 won 14 ♥, 1.5 L25). The main bot wins; „Netz“ everywhere is the cost, never the gain.
  assert.equal(east.phase, 'won', `Nordlager main bot: ${east.phase} W${east.wave}`);
  // Der letzte Wald (14.12., forest 30): 12 → 14 ♥ with no cut in either match – airship leaks scatter by ±2, no gain.
  assert.ok(eastNet.phase === 'lost' || eastNet.lives <= east.lives + 2, `Nordlager: ${east.lives} → ${eastNet.phase} ${eastNet.lives} ♥`);
});
