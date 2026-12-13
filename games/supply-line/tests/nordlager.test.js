// Kapitel III, map 14 "Nordlager" (05.12., no new rule): fields run dry (map 8) and a Vorposten (map 9) stands at the
// big fields in the east. The fields at the HQ dry up around wave 6; the long bend of the path lies at the HQ. Move
// the defence to the Vorposten, or feed the HQ over a chain of depots across two lanes – saboteurs cut it from wave 9.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap } from '../src/sim/map.js';
import { mapFields } from '../src/sim/fields.js';
import { waveGroups } from '../src/sim/waves.js';
import { EN } from '../src/lang/en.js';
import { playBot, masterTier } from './helpers.js';
import { PASSIVE_N, EAST_N, STAY_N, LINK_N, HOME_N, CORNER_N } from './bots-nord.js';

const ID = 'nordlager';
const camp = () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 9999;
  return s;
};
const build = (s, building, col, row) => {
  const r = applyAction(s, { type: 'build', building, col, row });
  assert.ok(r.ok, `${building} @${col},${row}: ${r.reason}`);
  return buildingAt(s, col, row);
};
const centre = (f) => {
  let x = 0;
  for (const i of f.tiles) x += i % getMap(ID).cols;
  return x / f.tiles.size + 0.5;
};

test('Nordlager is map 14: chapter III, winter, finite fields and a Vorposten; chain F waits for its card', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order[13], ID);
  assert.equal(order[12], 'gletscher');
  const def = CONFIG.maps[ID];
  assert.equal(def.biome, 'winter');
  assert.ok(def.deplete.forest > 0 && def.deplete.ore > 0 && !def.deplete.water, 'gas never runs dry');
  const s = camp();
  const hqs = s.buildings.filter((b) => b.type === 'hq');
  assert.equal(hqs.length, 2, 'HQ and Vorposten');
  assert.ok(hqs.find((b) => b.outpost).col > 25, 'the Vorposten stands east of column 25');
  assert.ok(Array.isArray(s.reserves), 'the fields hold a reserve');
  for (const type of ['gaswell', 'flakworks', 'flak']) assert.equal(learnBlock(s, type)?.id, 'flak', type);
  const cards = def.campaign.learn;
  assert.deepEqual(cards.map((c) => c.id), ['camp', 'flak', 'saboteur', 'master', 'wood']);
  const sab = (w) => waveGroups(w, { mapId: ID, rules: 'campaign' }).some((g) => g.type === 'saboteur');
  assert.ok(!sab(8) && sab(9), 'saboteurs from wave 9');
  const en = EN.config.maps[ID];
  assert.equal(en.name, 'North Camp');
  assert.equal(en.campaign.learn.length, cards.length, 'every card in English');
  for (const key of Object.keys(def.where)) assert.ok(en.where[key], `where.${key} in English`);
});

test('the big fields lie at the Vorposten, the small ones at the HQ; a chain of depots links both camps', () => {
  const map = getMap(ID);
  const s = camp();
  const size = (kind, east) => mapFields(map).filter((f) => f.kind === kind && (centre(f) > 25) === east).reduce((n, f) => n + f.size, 0);
  for (const kind of ['ore', 'coal']) assert.ok(size(kind, true) >= 2 * size(kind, false), `${kind}: big in the east`);
  // The Vorposten reaches its forest without a depot; the HQ reaches its small forest.
  const east = build(s, 'sawmill', 29, 8);
  const west = build(s, 'sawmill', 8, 13);
  assert.ok(getNetwork(s).online(east) && getNetwork(s).online(west));
  // Five depots over columns 14 and 25 join both networks.
  build(s, 'depot', 27, 11);
  for (const [c, r] of [[12, 11], [15, 11], [18, 11], [21, 11], [24, 11]]) build(s, 'depot', c, r);
  const [hq, op] = s.buildings.filter((b) => b.type === 'hq');
  assert.ok(getNetwork(s).route(hq.id, op.id), 'one network');
});

test('bots: passive and „stay at home“ lose; moving the camp wins (30–46 min); the long chain loses to saboteurs', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true, retire: true };
  assert.equal(playBot(PASSIVE_N, opts).phase, 'lost');
  const home = playBot(HOME_N, opts);
  assert.equal(home.phase, 'lost', `home: wave ${home.wave}`);
  const n = CONFIG.maps[ID].campaign.challenge.n;
  const depots = (s) => s.buildings.filter((b) => b.type === 'depot').length;
  // QA 12.12. (lateHp 1.5): the main bot brings the lane to tier 3 (hard line), as the card after W10 says
  const main = { ...opts, tierCap: 2, each: masterTier(0) };
  const east = playBot(EAST_N, main);
  assert.equal(east.phase, 'won', `east: wave ${east.wave}`);
  assert.ok(east.lives >= 10, `${east.lives} lives`);
  assert.ok(east.time >= 30 * 60 && east.time <= 46 * 60, `${(east.time / 60).toFixed(1)} min`);
  assert.ok(depots(east) <= n, 'third star when the camp moves');
  const link = playBot(LINK_N, opts);
  assert.equal(link.phase, 'lost', `chain: wave ${link.wave}`);
  assert.ok(link.stats.cuts >= 2, `${link.stats.cuts ?? 0} cuts`);
  assert.ok(depots(link) > n, 'the long chain costs the third star');
  const easy = playBot(EAST_N, { ...main, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Umzug ${east.lives} ♥ ${(east.time / 60).toFixed(1)} Min. · Kette W${link.wave}, ${link.stats.cuts} Schnitte · Daheim W${home.wave} · Leicht ${easy.lives} ♥`);
});

test('Luftweg: flyers pass the Vorposten on column 25 and skip the HQ loop; the flak belongs at that lane', (t) => {
  const map = getMap(ID);
  const pts = CONFIG.maps[ID].airway;
  const path = CONFIG.maps[ID].path;
  assert.ok(map.air, 'the map has an air route');
  assert.deepEqual(pts.slice(0, 5), path.slice(0, 5), 'the same way as the ground down to the end of column 25');
  assert.deepEqual(pts.at(-1), path.at(-1), 'it ends at the west gate');
  assert.ok(map.air.len < map.routes[0].len * 0.8, `short cut: ${map.air.len.toFixed(0)} vs ${map.routes[0].len.toFixed(0)} tiles`);
  const opts = { mapId: ID, rules: 'campaign', spend: true, retire: true, tierCap: 2, each: masterTier(0) }; // main bot (lateHp 1.5)
  const lane = playBot(EAST_N, opts);
  assert.equal(lane.phase, 'won');
  assert.ok((lane.stats.killsBy.flak ?? 0) >= 5, `flak kills ${lane.stats.killsBy.flak}`);
  const noAir = new Set(['gaswell', 'flakworks', 'flak']);
  const gone = new Set(EAST_N.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
  const bare = playBot(EAST_N.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`))), opts);
  assert.ok(bare.phase === 'lost' || lane.lives - bare.lives >= 6, `with flak ${lane.lives} ♥, without ${bare.phase} ${bare.lives} ♥`);
  // The flak plan from before the Luftweg (both at the entry on row 4) is left behind once the air turns down column 25.
  const corner = playBot(CORNER_N, opts);
  // v0.237 (25 waves, fields hold longer): the entry plan no longer breaks – it must not beat the lane plan.
  assert.ok(corner.phase === 'lost' || corner.lives <= lane.lives, `entry: ${corner.phase} W${corner.wave} ${corner.lives} ♥`);
  t.diagnostic(`Luftweg: Flak an der Gasse ${lane.lives} ♥ (${lane.stats.killsBy.flak} Abschüsse) · ohne Flak ${bare.phase} ${bare.lives} ♥ · Flak am Eingang ${corner.phase} ${corner.lives} ♥`);
});

// Meisterstufe (Spaß-Tor bleibt, CEO 12.12.; Balance 09.12. „Spätwellen fragen nichts, ~2.500 Gold liegen still“):
// tier 3 opens here too, the late waves are harder (lateHp 1.3). The idle gold buys the finale.
test('Meisterstufe: tier 3 is the gold sink – with it the lane holds, without it the line falls with idle gold', (t) => {
  const c = CONFIG.maps[ID].campaign;
  assert.ok(c.tech.includes('masterwork'));
  assert.equal(c.lateHp, 1.7);
  assert.ok(!c.tech.includes('doubleShift'), 'QA 12.12.: no Doppelschicht trap before the finale');
  const card = c.learn.find((x) => x.id === 'master');
  assert.equal(card.when.after, 10, 'the card comes before the ramp');
  assert.ok(c.hpRamp[0] > card.when.after, `ramp from W${c.hpRamp[0]}`);
  const base = { mapId: ID, rules: 'campaign', spend: true, retire: true, tierCap: 2 };
  const hard = playBot(EAST_N, { ...base, each: masterTier(0) });
  assert.equal(hard.phase, 'won', `tier 3: W${hard.wave}`);
  assert.ok(hard.lives >= 10, `tier 3: ${hard.lives} ♥`);
  assert.ok(hard.gold < 800, `tier 3 spends the gold (${Math.round(hard.gold)} left)`);
  // QA SOFORT 12.12.: „no tier 3“ is the same bot with the same research – it only never buys tier 3. (Before, the row
  // left out the research, so Doppelschicht came earlier and lost W25 – not the missing tier 3.)
  const idle = playBot(EAST_N, base);
  assert.ok(idle.tech.masterwork, 'the research is done');
  assert.equal(idle.phase, 'lost', `no tier 3: ${idle.lives} ♥`);
  assert.ok(idle.wave >= 24 && idle.gold >= 800, `no tier 3 falls late (W${idle.wave}) with idle gold (${Math.round(idle.gold)})`);
  const wide = playBot(EAST_N, { ...base, each: masterTier(1) }); // the card: „die Linie, die hart trifft“
  assert.ok(wide.phase === 'lost' || wide.lives < hard.lives, `wide line: ${wide.phase} ${wide.lives} ♥`);
  const iron = playBot(EAST_N, { ...base, each: masterTier(0), difficulty: 'iron' });
  assert.equal(iron.phase, 'won', 'Eisern');
  t.diagnostic(`Meisterstufe: ${hard.lives} ♥, ${Math.round(hard.gold)} Gold übrig · ohne Stufe 3 W${idle.wave}, ${Math.round(idle.gold)} Gold still · breit ${wide.phase} W${wide.wave} · Eisern ${iron.lives} ♥`);
});


// Der letzte Wald (14.12., Kurs „Karten länger und tiefer“; Balance 09.12.: after W7 the main bot lost no ♥ more).
// Forest 40 → 30 per tile: the camp forests at the Vorposten run dry in the late waves. The big forest south of the
// bend (never used before) is the third camp – three depots past the corner of the path (tests/nord-mid-try.mjs).
test('Der letzte Wald: the camp forests run dry late; without the last forest the bolts fail the finale, with it the lane holds', (t) => {
  const map = getMap(ID);
  const big = mapFields(map).find((f) => f.kind === 'forest' && f.tiles.has(20 * map.cols + 18));
  assert.ok(big && big.size >= 12, 'the last forest: 12 tiles south of the bend');
  const card = CONFIG.maps[ID].campaign.learn.find((c) => c.id === 'wood');
  assert.equal(card.when.after, 12, 'the card comes before the camp forests run dry');
  const opts = { mapId: ID, rules: 'campaign', spend: true, retire: true, tierCap: 2, each: masterTier(0) };
  const forests = mapFields(map).map((f, i) => (f.kind === 'forest' && centre(f) > 25 && !f.tiles.has(20 * map.cols + 18) ? i : -1)).filter((i) => i >= 0);
  let dry = null;
  const trace = [];
  const stay = playBot(STAY_N, { ...opts, onWave: (s) => { trace.push(s.lives); if (dry == null && forests.every((i) => s.reserves[i] === 0)) dry = s.wave; } });
  assert.ok(dry != null && dry >= 15 && dry <= 23, `camp forests dry in W${dry}`);
  assert.equal(stay.phase, 'lost', `without the last forest: ${stay.lives} ♥`);
  assert.ok(stay.wave >= 22, `it falls late (W${stay.wave}), not in the middle`);
  assert.ok(trace[14] - trace[22] >= 4, `the late waves cost lives: W15 ${trace[14]} ♥ → W23 ${trace[22]} ♥`);
  const wood = playBot(EAST_N, opts);
  assert.equal(wood.phase, 'won', `with the last forest: W${wood.wave}`);
  assert.ok(wood.lives >= 10, `${wood.lives} ♥`);
  t.diagnostic(`Der letzte Wald: mit ${wood.lives} ♥ · ohne W${stay.wave} (W15 ${trace[14]} → W23 ${trace[22]} ♥) · Vorposten-Wälder leer nach W${dry}`);
});
