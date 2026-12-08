// SL-053 Türme mit Charakter – Veteranen-Ränge (probe on map 8 „Ausgeschöpft“, sim/veterans.js, ART.md D4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { buildingAt } from '../src/sim/buildings.js';
import { vetOn, rankFor, rankOf, vetMul, rankInfo, rankName } from '../src/sim/veterans.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';

const V = CONFIG.veterans;
const ID = 'ausgeschoepft';
const camp = (id = ID) => {
  const s = createState(1, id, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const crossbow = (s) => {
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 10, row: 8 }).ok);
  return buildingAt(s, 10, 8);
};
/** Lets tower b defeat one fresh runner (hits until it falls). */
function kill(s, b) {
  spawnEnemy(s, 'runner', 1, 0, 0);
  const e = s.enemies.at(-1);
  while (e.hp > 0) damageEnemy(s, e, 100, b);
}

test('ranks on every campaign map (Kohlental after its card), classic only on map 8; ranks at 12, 30 and 60 kills', () => {
  assert.equal(vetOn(camp()), true);
  for (const id of CONFIG.campaign.order.filter((m) => m !== 'kohlental')) assert.equal(vetOn(camp(id)), true, id);
  assert.equal(vetOn(createState(1, 'kohlental', 'normal', 'classic')), false, 'classic keeps its balance');
  assert.equal(vetOn(camp('kohlental')), false, 'Kohlental: not before the card');
  assert.deepEqual(V.ranks, [12, 30, 60]);
  assert.deepEqual([0, 11, 12, 29, 30, 59, 60, 500].map(rankFor), [0, 0, 1, 1, 2, 2, 3, 3]);
  const k = camp('kohlental');
  const b = { type: 'crossbow', kills: 80 };
  assert.equal(rankOf(k, b), 0);
  assert.equal(vetMul(k, b), 1);  k.learned.veterans = true;
  assert.equal(rankOf(k, b), 3, 'after the card the kills count');
});

test('a kill at a threshold raises the rank: fx on the map, counter for the toast, +10 % damage per rank', () => {
  const s = camp();
  const b = crossbow(s);
  for (let i = 0; i < V.ranks[0] - 1; i++) kill(s, b);
  assert.equal(rankOf(s, b), 0);
  assert.equal(s.stats.rankUps ?? 0, 0);
  kill(s, b);
  assert.equal(rankOf(s, b), 1);
  assert.equal(s.stats.rankUps, 1);
  const fx = s.fx.find((f) => f.kind === 'rank');
  assert.ok(fx && fx.id === b.id && fx.rank === 1, 'rank-up effect at the tower');
  assert.ok(Math.abs(vetMul(s, b) - 1.1) < 1e-9);
  // The rank multiplies the hit (no armour on runners).
  b.kills = V.ranks[1];
  spawnEnemy(s, 'runner', 1, 0, 0);
  const e = s.enemies.at(-1);
  const hp = e.hp;
  damageEnemy(s, e, 10, b);
  assert.ok(Math.abs(hp - e.hp - 12) < 1e-9, `rank II deals 12 instead of 10 (dealt ${hp - e.hp})`);
  // CEO 05.12. rollout: the rank counts after armour – a beetle (armour 4) takes (10 − 4) × 1.2, not 12 − 4.
  spawnEnemy(s, 'beetle', 1, 0, 0);
  const bug = s.enemies.at(-1);
  const bugHp = bug.hp;
  damageEnemy(s, bug, 10, b);
  const armor = CONFIG.enemies.beetle.armor;
  assert.ok(Math.abs(bugHp - bug.hp - (10 - armor) * 1.2) < 1e-9, `rank II after armour (dealt ${bugHp - bug.hp})`);
});

test('panel data: progress to the next rank, the top rank is full', () => {
  const s = camp();
  const b = crossbow(s);
  b.kills = 21;
  const v = rankInfo(s, b);
  assert.equal(v.rank, 1);
  assert.equal(v.next, 30);
  assert.ok(Math.abs(v.progress - 0.5) < 1e-9);
  assert.ok(Math.abs(v.bonus - 0.1) < 1e-9);
  b.kills = 99;
  assert.equal(rankInfo(s, b).progress, 1);
  assert.equal(rankInfo(s, b).next, null);
  assert.equal(rankInfo(camp('kohlental'), b), null);
  assert.deepEqual([1, 2, 3].map(rankName), ['I', 'II', 'III']);
});

test('demolishing a veteran loses the rank: a new tower on the same spot starts at 0', () => {
  const s = camp();
  const b = crossbow(s);
  b.kills = 40;
  assert.equal(rankOf(s, b), 2);
  assert.ok(applyAction(s, { type: 'demolish', id: b.id }).ok);
  assert.equal(rankOf(s, crossbow(s)), 0);
});

test('learn card „Neu: Veteranen“ on Kohlental after wave 3 names the configured numbers, in German and English', () => {
  const K = 'kohlental';
  const learn = CONFIG.maps[K].campaign.learn.find((l) => l.id === 'veterans');
  assert.deepEqual(learn.when, { after: 3 });
  for (const text of [learn.text, EN.config.maps[K].campaign.learn[CONFIG.maps[K].campaign.learn.indexOf(learn)].text]) {
    for (const n of V.ranks) assert.ok(text.includes(String(n)), `${n} in „${text}“`);
    assert.ok(text.includes(`${Math.round(V.damage * 100)} %`));
  }
  for (const de of ['Rang', 'Rang {r}', '{k} / {n} Gegner bis Rang {next}', '{r} · +{p} % Schaden', '{head} · höchster Rang',
    'Nochmal tippen: abreißen (+{n} Gold) · Rang {r} geht verloren',
    'Rang I: Dieser Turm hat {n} Gegner besiegt und macht jetzt +{p} % Schaden. Reißt du ihn ab, ist der Rang verloren.']) {
    assert.ok(EN.text[de], `English for „${de}“`);
  }
});

test('Ausgeschöpft with ranks: the main bot wins with veterans on every rank, in 24–46 minutes', (t) => {
  const r = playBot(MAIN_A, { mapId: ID, rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 } });
  assert.equal(r.phase, 'won');
  const ranks = [0, 0, 0, 0];
  for (const b of r.buildings) if (b.ups) ranks[rankFor(b.kills ?? 0)]++;
  assert.ok(ranks[3] >= 1 && ranks[2] + ranks[3] >= 4, `ranks 0/I/II/III: ${ranks.join('/')}`);
  assert.ok(ranks[0] >= 1, 'not every tower becomes a veteran');
  const min = r.time / 60;
  assert.ok(min >= 24 && min <= 46, `${min.toFixed(1)} min`); // own shape 08.12.: 22 waves in 27 min
  t.diagnostic(`Ränge 0/I/II/III: ${ranks.join('/')}, ${r.lives} ♥, ${min.toFixed(1)} min`);
});
