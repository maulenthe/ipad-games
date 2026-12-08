// SL-053 Türme mit Charakter – Verbund (probe on map 8 „Ausgeschöpft“, sim/bonds.js, ART.md D5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, stepTowers } from '../src/sim/combat.js';
import { buildingAt } from '../src/sim/buildings.js';
import { towerStats } from '../src/sim/towers.js';
import { bondOn, bondCount, bondMul, bondBonus, bondPairs, bondPreview, bondGroup, bondLoad, poolMagazines } from '../src/sim/bonds.js';
import { dispatch, stepCarriers, refillTokens } from '../src/sim/logistics.js';
import { capOf } from '../src/sim/tech.js';
import { confirmPlace } from '../src/placement.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';

const B = CONFIG.bonds;
const ID = 'ausgeschoepft';
const camp = (id = ID) => {
  const s = createState(1, id, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const build = (s, building, col, row) => {
  assert.ok(applyAction(s, { type: 'build', building, col, row }).ok, `${building} at ${col},${row}`);
  return buildingAt(s, col, row);
};

test('bonds on every campaign map (Kohlental after its card), classic only on map 8; +8 % per partner, at most 4', () => {
  assert.equal(bondOn(camp()), true);
  for (const id of CONFIG.campaign.order.filter((m) => m !== 'kohlental')) assert.equal(bondOn(camp(id)), true, id);
  assert.equal(bondOn(createState(1, 'messingkueste', 'normal', 'classic')), false, 'classic keeps its balance');
  assert.equal(bondOn(createState(1, ID, 'normal', 'classic')), true, 'map 8 keeps them in every mode');
  // CEO 05.12.: no new rule in the first match – on Kohlental the bond starts with its card after wave 6.
  assert.equal(bondOn(camp('kohlental')), false, 'Kohlental: not before the card');
  assert.deepEqual([0, 1, 2, 4, 6].map((n) => Math.round(bondBonus(n) * 100)), [0, 8, 16, 32, 32]);
  const k = camp('kohlental');
  const a = build(k, 'crossbow', 6, 5);
  build(k, 'crossbow', 7, 5);
  assert.equal(bondCount(k, a), 0);
  assert.equal(bondMul(k, a), 1);
  k.learned.bonds = true;
  assert.equal(bondCount(k, a), 1, 'after the card the two crossbows bond');
});

test('touching towers of the same kind bond – side by side and diagonally; other kinds and gaps do not', () => {
  const s = camp();
  const a = build(s, 'crossbow', 10, 8);
  assert.equal(bondCount(s, a), 0);
  const side = build(s, 'crossbow', 10, 9);
  assert.equal(bondCount(s, a), 1);
  assert.equal(bondCount(s, side), 1);
  const diag = build(s, 'crossbow', 9, 7); // diagonal to (10,8)
  assert.equal(bondCount(s, a), 2);
  assert.equal(bondCount(s, diag), 1, '(9,7) does not touch (10,9)');
  const gap = build(s, 'crossbow', 8, 8); // one tile left of (9,7)'s column, touches (9,7) diagonally only
  assert.equal(bondCount(s, gap), 1);
  assert.equal(bondCount(s, a), 2, 'two tiles away: no bond');
  build(s, 'boltshop', 11, 7);
  assert.equal(bondCount(s, a), 2, 'a workshop is no partner');
  assert.equal(bondPairs(s).length, 3);
  assert.ok(Math.abs(bondMul(s, a) - (1 + 2 * B.per)) < 1e-9);
});

test('a bonded tower fires faster and so uses more ammo per minute', () => {
  const cooldownOf = (partners) => {
    const s = camp();
    const a = build(s, 'crossbow', 10, 8);
    if (partners) build(s, 'crossbow', 10, 9);
    a.input.bolts = 20;
    spawnEnemy(s, 'runner', 1, 17, 0); // on row 6 below step 1, in reach of (10,8)
    s.enemies.at(-1).hp = 1e6;
    stepTowers(s, 0.01);
    assert.equal(a.shots, 1);
    return a.cooldown;
  };
  const t = towerStats({ type: 'crossbow', ups: [0, 0] });
  const lone = cooldownOf(false);
  const bonded = cooldownOf(true);
  assert.ok(Math.abs(lone - t.interval) < 1e-9, `lone: ${lone}`);
  assert.ok(Math.abs(bonded - t.interval / (1 + B.per)) < 1e-9, `bonded: ${bonded}`);
});

test('the placement preview names the partners and the bonus; the build button says „Verbund +8 %“', () => {
  const s = camp();
  build(s, 'crossbow', 10, 8);
  const p = bondPreview(s, 'crossbow', 10, 9);
  assert.equal(p.partners.length, 1);
  assert.ok(Math.abs(p.bonus - B.per) < 1e-9);
  assert.equal(bondPreview(s, 'mortar', 10, 9).partners.length, 0, 'other kind');
  assert.equal(bondPreview(s, 'sawmill', 10, 9), null, 'no tower');
  assert.equal(bondPreview(camp('kohlental'), 'crossbow', 6, 5), null, 'map without bonds');
  const a = { x: 100, y: 100 };
  const b = { x: 140, y: 140 };
  const plain = confirmPlace(a, b, 1180, 820, true, 50);
  const bonded = confirmPlace(a, b, 1180, 820, true, 50, false, null, 0, 8);
  assert.equal(plain.bond, 0);
  assert.equal(bonded.bond, 8);
  assert.equal(bonded.w, CONFIG.buildConfirm.wWarn, 'room for the second line');
  assert.equal(confirmPlace(a, b, 1180, 820, true, 50, true, null, 0, 8).bond, 0, 'the star warning wins');
});

test('learn card „Neu: Verbund“ (Kohlental, after the tutorial) names the configured numbers, in German and English', () => {
  const K = 'kohlental';
  const learn = CONFIG.maps[K].campaign.learn;
  const i = learn.findIndex((l) => l.id === 'bonds');
  assert.ok(i >= 0 && learn[i].when.after >= 3, 'after the tutorial');
  assert.ok(!CONFIG.maps[ID].campaign.learn.some((l) => l.id === 'bonds'), 'map 8 does not hold bonds back any more');
  assert.equal(EN.config.maps[K].campaign.learn.length, learn.length);
  for (const text of [learn[i].text, EN.config.maps[K].campaign.learn[i].text]) {
    assert.ok(text.includes(`${Math.round(B.per * 100)} %`), text);
    assert.ok(text.includes(String(B.max)), text);
    assert.ok(text.includes(`${B.loadMax}`), text);
  }
  for (const de of ['Verbund', 'je Nachbar +{p} % Feuerrate', '+{n} % Feuerrate · {m} je Fahrt', 'Verbund +{p} %']) {
    assert.ok(EN.text[de], `English for „${de}“`);
  }
});

test('map 8 with bonds: the main bot still wins and builds at least one bond', () => {
  let bonded = 0;
  const r = playBot(MAIN_A, {
    mapId: ID, rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 }, // own shape 08.12.: as the map test
    onWave: (s) => { bonded = Math.max(bonded, bondPairs(s).length); },
  });
  assert.equal(r.phase, 'won', `wave ${r.wave}, lives ${r.lives}`);
  assert.ok(bonded >= 1, 'the bot has bonded towers');
});

// QA-Spaß 04.12. (Note 6): the bond shares its magazine – one carrier brings a full load to the whole bond.
const block = () => {
  const s = camp();
  s.countdown = 1e6;
  const a = build(s, 'crossbow', 10, 8);
  const b = build(s, 'crossbow', 10, 9);
  const c = build(s, 'crossbow', 9, 8);
  const lone = build(s, 'crossbow', 14, 10);
  return { s, a, b, c, lone };
};

test('Magazin: verbundene Türme bilden eine Gruppe, der kleinste Id ist der Knoten, Fuhre bis loadMax', () => {
  const { s, a, b, c, lone } = block();
  const g = bondGroup(s, c);
  assert.deepEqual(g.map((x) => x.id), [a.id, b.id, c.id], '(16,7) joins over (15,6) diagonally');
  assert.equal(bondGroup(s, lone), null);
  assert.equal(bondLoad(s, a), Math.min(3, B.loadMax));
  assert.equal(bondLoad(s, lone), 1);
  const k = camp('kohlental');
  build(k, 'crossbow', 6, 5);
  assert.equal(bondGroup(k, build(k, 'crossbow', 7, 5)), null, 'maps 1–5: no bond, no magazine');
});

test('Magazin: die Munition wird nach Kapazität verteilt, nichts geht verloren', () => {
  const { s, a, b, c, lone } = block();
  a.input.bolts = 0; b.input.bolts = 0; c.input.bolts = 7; lone.input.bolts = 1;
  poolMagazines(s);
  assert.equal(a.input.bolts + b.input.bolts + c.input.bolts, 7);
  assert.ok(Math.max(a.input.bolts, b.input.bolts, c.input.bolts) - Math.min(a.input.bolts, b.input.bolts, c.input.bolts) <= 1);
  assert.equal(lone.input.bolts, 1, 'a lone tower keeps its own');
  a.input.bolts = 0; b.input.bolts = 0; c.input.bolts = 1;
  poolMagazines(s);
  assert.equal(a.input.bolts, 1, 'a last bolt goes to the hub, so the bond still fires');
});

test('Magazin: nur der Knoten fragt an, ein Träger bringt die volle Fuhre und zahlt den Durchsatz einmal', () => {
  const { s, a, b, c } = block();
  const hq = s.buildings.find((x) => x.type === 'hq');
  hq.store.bolts = 200;
  for (const t of [a, b, c]) { t.input.bolts = 0; t.incoming.bolts = 0; }
  for (const x of s.buildings) x.tokens = 1e3;
  s.carriers.length = 0;
  s.tick = 0;
  dispatch(s);
  const toBond = s.carriers.filter((k) => [a.id, b.id, c.id].includes(k.to));
  assert.ok(toBond.length > 0);
  assert.ok(toBond.every((k) => k.to === a.id), 'all loads go to the hub');
  assert.ok(toBond.every((k) => (k.n ?? 1) === 3), 'full loads');
  const units = toBond.reduce((n, k) => n + (k.n ?? 1), 0);
  const cap = [a, b, c].reduce((n, t) => n + capOf(s, t, 'bolts'), 0);
  assert.equal(units, cap, 'the whole magazine in one dispatch');
  for (let i = 0; i < 600; i++) stepCarriers(s, 0.1);
  assert.equal(a.input.bolts, cap);
  poolMagazines(s);
  for (const t of [a, b, c]) assert.equal(t.input.bolts, capOf(s, t, 'bolts'));
});

test('Magazin: hinter einem vollen Depot kommt beim Verbund mehr Munition an als bei Einzeltürmen', () => {
  const fill = (bond) => {
    const s = camp();
    s.countdown = 1e6;
    const spots = bond ? [[10, 8], [10, 9], [9, 8]] : [[10, 8], [14, 10], [12, 7]];
    const ts = spots.map(([col, row]) => build(s, 'crossbow', col, row));
    const hq = s.buildings.find((x) => x.type === 'hq');
    hq.store.bolts = 500;
    for (const t of ts) { t.input.bolts = 0; t.incoming.bolts = 0; }
    s.carriers.length = 0;
    const DT = 1 / 30;
    for (let i = 0; i < 4 / DT; i++) { s.tick += 1; refillTokens(s, DT); hq.tokens = Math.min(hq.tokens, 1); dispatch(s); stepCarriers(s, DT); }
    return ts.reduce((n, t) => n + t.input.bolts + (t.incoming.bolts ?? 0), 0);
  };
  const lone = fill(false);
  const bonded = fill(true);
  assert.ok(bonded >= lone * 2, `bond ${bonded} vs. single towers ${lone}`);
});
