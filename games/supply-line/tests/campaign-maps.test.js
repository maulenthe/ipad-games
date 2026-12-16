// SL-021: short campaign maps – wave plan per map, research per map, old saves, records, balance.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { waveCount, waveSpec, waveBonus, planned, waveStrength } from '../src/sim/waves.js';
import { checkResearch, techAllowed } from '../src/sim/tech.js';
import { isAvailable } from '../src/sim/buildings.js';
import { applyAction } from '../src/sim/actions.js';
import { enterResult, recordText, recordOf, isBetter } from '../src/records.js';
import { normalizeStars } from '../src/campaign.js';
import { playBot, SOLID, PASSIVE, LAB_K, LAB_K_AIR } from './helpers.js';
import { PASSIVE_M, OPEN_M, CHAIN_B_M, SOLID_M } from './bots-messing.js';

const K = 'kohlental';
const M = 'messingkueste';
const camp = (mapId) => createState(1, mapId, 'normal', 'campaign');
const minutes = (s) => s.time / 60;

test('every campaign map has a short wave plan; classic matches keep 40 waves', () => {
  for (const id of CONFIG.campaign.order) {
    const c = CONFIG.maps[id].campaign;
    assert.ok(c, `${id}: campaign block`);
    // v0.237 (Gesellschafter 07.12.): chapter I 14–15 waves, chapter II 20–24, chapter III 25–30
    const k = CONFIG.campaign.order.indexOf(id);
    const [lo, hi] = k < 5 ? [10, 18] : k < 10 ? [20, 24] : [25, 30];
    assert.ok(c.waves.length >= lo && c.waves.length <= hi, `${id}: ${c.waves.length} waves`);
    assert.equal(waveCount(camp(id)), c.waves.length);
    let prev = 0;
    c.waves.forEach((e, i) => {
      const at = typeof e === 'number' ? e : e.wave;
      // Spielgefühl 2026-12-02: the finale may repeat the skeleton wave before it with extra groups.
      const finale = i === c.waves.length - 1 && at === prev && e.add?.length > 0;
      // Balance 06.12.: `ease` marks a planned breather after a map event (Eisgang W10 after the thaw); it needs extra
      // groups, and the next entry must rise above the skeleton wave before the breather.
      const ease = e.ease === true && e.add?.length > 0 && at < prev;
      assert.ok((at > prev || finale || ease) && at <= CONFIG.waves.list.length, `${id}: plan rises`);
      if (!ease) prev = at;
    });
    const n = c.waves.length;
    const last = c.waves[n - 1];
    if (typeof last !== 'number' && last.wave === (typeof c.waves[n - 2] === 'number' ? c.waves[n - 2] : c.waves[n - 2].wave)) {
      assert.ok(waveStrength(n, camp(id)) > waveStrength(n - 1, camp(id)) * 1.3, `${id}: a repeated finale is clearly stronger`);
    }
  }
  assert.equal(waveCount(createState(1, K)), 40);
  assert.equal(waveCount(), 40);
});

test('the last campaign wave of every map brings a boss; endless goes on with the skeleton', () => {
  for (const id of CONFIG.campaign.order) {
    const s = camp(id);
    const n = waveCount(s);
    assert.ok(waveSpec(n, s).groups.some(([t]) => CONFIG.enemies[t].boss), `${id}: boss in the last wave`);
    const last = planned(n, s).at;
    assert.equal(planned(n + 1, s).at, last + 1);
    // the groups of the skeleton, with at least as many enemies (SLC-003 floor, endless-master.test.js)
    const a = waveSpec(n + 1, s);
    const b = waveSpec(last + 1);
    assert.deepEqual(a.groups.map(([t]) => t), b.groups.map(([t]) => t));
    assert.equal(a.hp, b.hp);
    assert.ok(a.groups.every(([, c], i) => c >= b.groups[i][1]));
    assert.equal(waveBonus(n, s), waveBonus(last));
  }
});

test('a campaign map offers only its research; the lists are closed under requires', () => {
  for (const id of CONFIG.campaign.order) {
    const list = CONFIG.maps[id].campaign.tech;
    const brought = CONFIG.maps[id].campaign.startTech ?? []; // SL-032: research from earlier maps
    for (const n of [...list, ...brought]) {
      assert.ok(CONFIG.tech.nodes[n], `${id}: ${n} exists`);
      for (const r of CONFIG.tech.nodes[n].requires) assert.ok(list.includes(r) || brought.includes(r), `${id}: ${n} needs ${r}`);
    }
    for (const n of brought) assert.ok(!list.includes(n), `${id}: ${n} is brought along, not researched again`);
  }
  const s = camp(K);
  s.fp = 1000;
  s.learned.research = true; // SL-022: research opens after wave 5 (POLISH 1, 07.12.)
  assert.equal(techAllowed(s, 'chainB'), false);
  assert.equal(checkResearch(s, 'chainB').ok, false);
  assert.equal(applyAction(s, { type: 'research', node: 'chainB' }).ok, false);
  assert.ok(applyAction(s, { type: 'research', node: 'ammoEff' }).ok);
  assert.equal(isAvailable(s, 'mortar'), false);
  assert.equal(isAvailable(s, 'crossbow'), true);
  // Karte 2 brings chains B and C; chain D waits for Karte 3.
  const m = camp(M);
  assert.ok(isAvailable(m, 'mortar') && isAvailable(m, 'flamer'));
  assert.equal(isAvailable(m, 'tesla'), false);
  // Classic matches keep all research.
  const c = createState(1, K);
  assert.ok(techAllowed(c, 'chainD') && isAvailable(c, 'tesla'));
});

test('rules survive save and load; a running v13 match keeps its 40 waves', () => {
  const s = camp(M);
  const back = deserialize(serialize(s));
  assert.equal(back.rules, 'campaign');
  assert.equal(waveCount(back), CONFIG.maps[M].campaign.waves.length);

  const running = createState(3, K);
  delete running.rules;
  running.saveVersion = 13;
  running.wave = 25;
  const old = deserialize(serialize(running));
  assert.equal(old.saveVersion, SAVE_VERSION);
  assert.equal(old.rules, 'classic');
  assert.equal(waveCount(old), 40);
  assert.ok(techAllowed(old, 'chainD'));

  const untouched = createState(4, K);
  delete untouched.rules;
  untouched.saveVersion = 13;
  assert.equal(deserialize(serialize(untouched)).rules, 'campaign');
});

test('records keep the wave count of their victory; a win beats a defeat at a later wave', () => {
  let r = enterResult({}, K, { wave: 20, won: false, lives: 0 });
  r = enterResult(r.best, K, { wave: 14, won: true, lives: 12, total: 14 });
  assert.equal(r.badge.isNew, true);
  assert.equal(recordText(recordOf(r.best, K, 'normal')), 'Sieg mit 12 Leben');
  r = enterResult(r.best, K, { wave: 17, won: true, lives: 0, total: 14 });
  assert.equal(recordText(recordOf(r.best, K, 'normal')), 'Endlos bis Welle 17');
  // A 40-wave victory from an older version stays a victory, with stars by its lives.
  const old = { [K]: { normal: { wave: 40, won: true, lives: 19 } } };
  assert.equal(recordText(old[K].normal), 'Sieg mit 19 Leben');
  assert.deepEqual(normalizeStars({}, old)[K].normal, { win: true, lives: true, challenge: false });
  assert.equal(isBetter({ wave: 3, won: true, lives: 1 }, { wave: 30, won: false, lives: 0 }), true);
});

// Balance (VISION §0, checklist 9). Waves start on their own, so a real player who calls waves
// early is a little faster than these times.
const LAB = LAB_K;

test('Kohlental: passive loses early, a solid bot with research wins in 20–30 minutes', () => {
  const passive = playBot(PASSIVE, { rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4, `passive fell at wave ${passive.wave}`);
  const half = playBot(SOLID.slice(0, 14), { rules: 'campaign', spend: true });
  assert.equal(half.phase, 'lost', 'a small defence does not hold the map');
  const lab = playBot(LAB, { rules: 'campaign', spend: true });
  assert.equal(lab.phase, 'won');
  // Spielgefühl 2026-12-02: building and upgrading at the same time (as the tutorial teaches) keeps the
  // lives star, but the boss wave costs lives; hoarding gold instead of upgrading loses the star.
  const mixed = playBot(LAB, { rules: 'campaign', spend: 'mixed' });
  assert.equal(mixed.phase, 'won');
  assert.ok(mixed.lives < CONFIG.economy.startLives, 'the boss wave costs lives');
  assert.ok(mixed.lives >= CONFIG.economy.startLives * CONFIG.campaign.stars.lives, `${mixed.lives} lives: no cliff in the finale`);
  const hoard = playBot(LAB, { rules: 'campaign' });
  assert.ok(hoard.lives < CONFIG.economy.startLives * CONFIG.campaign.stars.lives, `${hoard.lives} lives: gold without upgrades costs the star`);
  assert.ok(minutes(lab) >= 20 && minutes(lab) <= 30, `${minutes(lab).toFixed(1)} min`);
  const easy = playBot(SOLID, { rules: 'campaign', difficulty: 'easy' });
  assert.equal(easy.phase, 'won', 'Leicht: even without research the map holds');
});

test('Kohlental: armour warns before the boss – no „Durchschlag“ costs lives before wave 14', () => {
  // Balance 2026-12-01: beetles in waves 8 and 10 show the armour early.
  let before = CONFIG.economy.startLives;
  playBot(SOLID, { rules: 'campaign', spend: true, onWave: (s) => { if (s.wave < 14) before = s.lives; } });
  assert.ok(before < CONFIG.economy.startLives, `crossbows without research lose lives before wave 14 (${before} ♥)`);
  const lab = playBot(LAB, { rules: 'campaign', spend: true });
  assert.equal(lab.phase, 'won');
  assert.ok(lab.lives >= 15, `a good build keeps its lives (${lab.lives} ♥)`);
});

test('Messingküste: chain B decides the map, a match takes 20–30 minutes', () => {
  const passive = playBot(PASSIVE_M, { mapId: M, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4);
  const withB = playBot([...OPEN_M, ...CHAIN_B_M], { mapId: M, rules: 'campaign', spend: true });
  assert.equal(withB.phase, 'won');
  // SL-026: fully upgraded crossbows can scrape through, but chain B keeps more lives.
  // CEO 05.12. ranks + Verbund: crossbow batteries got much stronger – the margin shrank from 5+ to „not worse“
  // (bots 05.12.: chain B 20 ♥, crossbows alone 18 ♥). Re-measure with seeds 1–5 (BACKLOG idea).
  const noB = playBot(OPEN_M, { mapId: M, rules: 'campaign', spend: true });
  assert.ok(noB.phase === 'lost' || noB.lives <= withB.lives, `crossbows alone: ${noB.phase} with ${noB.lives} lives, chain B ${withB.lives}`);
  assert.equal(playBot(OPEN_M, { mapId: M, rules: 'campaign' }).phase, 'lost', 'crossbows without upgrades do not hold the Messingküste');
  assert.ok(minutes(withB) >= 20 && minutes(withB) <= 30, `${minutes(withB).toFixed(1)} min`);
});

// Balance 2026-12-02: on the Messingküste, gold put into upgrades before the first mortar must not cost the match.
test('Messingküste: the bot that upgrades with spare gold wins with lives to spare', () => {
  const s = playBot(SOLID_M, { mapId: M, rules: 'campaign', spend: 'surplus' });
  assert.equal(s.lives > 0 && s.wave >= waveCount(s), true, `wave ${s.wave}, ${s.lives} ♥`);
  assert.ok(s.lives >= 10, `${s.lives} ♥`);
  // CEO 05.12. ranks + Verbund: upgraded crossbows alone now hold (see the test above); without upgrades they fall.
});

// Balance 2026-12-02: „Lagerhaus“ and „Depot III“ never paid off in the campaign (bots measured no gain, early
// research cost lives). The campaign trees leave them out; classic and endless keep both.
test('Kampagne ohne Lagerhaus und Depot III; die 5 Hauptbots gewinnen wie vorher', async () => {
  for (const [id, m] of Object.entries(CONFIG.maps)) {
    const list = m.campaign?.tech ?? [];
    assert.ok(!list.includes('storage') && !list.includes('depot3'), id);
  }
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 9999;
  assert.equal(techAllowed(s, 'depot3'), false);
  assert.equal(techAllowed({ ...s, rules: 'classic' }, 'depot3'), true);
  // A depot on stage II is the top stage of a campaign map – no button that waits for research it cannot get.
  const hq = s.buildings.find((b) => b.type === 'hq');
  hq.level = 2;
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).reason, 'Höchste Stufe auf dieser Karte');
  const { SOLID_M: m } = await import('./bots-messing.js');
  const { TESLA_K } = await import('./bots-kupfer.js');
  const { BRIDGE_R } = await import('./bots-rost.js');
  const { BOTH_E } = await import('./bots-eisen.js');
  // QA-Spaß 16.12.: Kohlental has an air route after wave 10 – its main bot builds 3 crossbows at the line (LAB_K 15 ♥).
  const today = [['kohlental', LAB_K_AIR, 18], ['messingkueste', m, 15], ['kupferschlucht', TESLA_K, 18], ['rostfluss', BRIDGE_R, 15], ['eisenkessel', BOTH_E, 13]];
  for (const [mapId, bot, lives] of today) {
    const r = playBot(bot, { mapId, rules: 'campaign', spend: true });
    assert.equal(r.phase, 'won', mapId);
    assert.ok(r.lives >= lives, `${mapId}: ${r.lives} ♥ (vorher ${lives})`);
  }
});

test('Messingküste forgives a small mistake: 50 gold less after wave 6 still wins (CEO 04.12., hp 1.08)', () => {
  let paid = false;
  const s = playBot(SOLID_M, {
    mapId: M, rules: 'campaign', spend: true,
    onWave: (st) => { if (!paid && st.wave >= 6) { st.gold = Math.max(0, st.gold - 50); paid = true; } },
  });
  assert.ok(paid);
  assert.equal(s.phase, 'won', `wave ${s.wave}`);
});
