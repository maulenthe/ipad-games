// CEO 05.12. („Forschung Weiche I + II auf alle Karten mit Labor“): the switches leave the probe map 10 and stand on
// every campaign map from map 2 on. Kohlental (first match) and free play / endless keep the old tree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { EN } from '../src/lang/en.js';
import { createState } from '../src/sim/state.js';
import { techAllowed, switchLadder } from '../src/sim/tech.js';
import { SWITCHES } from '../src/switches.js';
import { playBot } from './helpers.js';
import { TESLA_K } from './bots-kupfer.js';
import { LINK_V } from './bots-vor.js';
import { FLAK_F } from './bots-frost.js';

const campaignMaps = () => Object.entries(CONFIG.maps).filter(([, m]) => m.campaign).map(([id]) => id);

test('every switch node is a pair node, and SWITCHES lists all of them', () => {
  const pairs = Object.entries(CONFIG.tech.nodes).filter(([, n]) => n.pair).map(([id]) => id).sort();
  assert.deepEqual([...SWITCHES].sort(), pairs);
});

test('maps 2–15 offer both switches of every branch, Kohlental and free play none', () => {
  const maps = campaignMaps();
  assert.equal(maps.length, 15);
  for (const id of maps) {
    const s = createState(1, id, 'normal', 'campaign');
    for (const n of SWITCHES) assert.equal(techAllowed(s, n), id !== 'kohlental', `${n} on ${id}`);
    assert.equal(switchLadder(s).length, id === 'kohlental' ? 0 : 3, `ladder on ${id}`);
  }
  const free = createState(1, 'messingkueste', 'normal', 'free');
  for (const n of SWITCHES) assert.equal(techAllowed(free, n), false, `${n} not in free play`);
});

test('one card explains the switches: on Messingküste, the first map with them, in German and English', () => {
  const holders = campaignMaps().filter((id) => CONFIG.maps[id].campaign.learn?.some((st) => st.id === 'switches'));
  assert.deepEqual(holders, ['messingkueste']);
  const de = CONFIG.maps.messingkueste.campaign.learn.find((st) => st.id === 'switches');
  assert.deepEqual(de.when, { built: 'lab' });
  assert.equal(de.title, 'Neu: Forschung mit Weiche');
  const en = EN.config.maps.messingkueste.campaign.learn[0];
  assert.equal(en.title, 'New: Research with switches');
  assert.match(en.tip, /100, 220, 400/);
});

test('balance: one main bot per chapter still wins with switches, one lab reaches at most two', () => {
  const runs = [
    ['kupferschlucht', TESLA_K, true],
    ['vorposten', LINK_V, 'mixed'],
    ['frostsee', FLAK_F, true, true], // 09.12.: the late waves need the gold spent (grow)
  ];
  const extra = ['hardCore', 'fastCarts', 'assembly', 'drillYard', 'bigHall'].map((n) => ['research', n]);
  for (const [mapId, bot, spend, grow = false] of runs) {
    assert.equal(bot.filter((o) => o[0] === 'lab').length, 1, `${mapId}: main bot with one lab`);
    const base = playBot(bot, { mapId, rules: 'campaign', spend, grow });
    const s = playBot([...bot, ...extra], { mapId, rules: 'campaign', spend, grow });
    assert.equal(s.phase, 'won', mapId);
    assert.ok(s.lives >= base.lives - 1, `${mapId}: ${s.lives} ♥ with switches, ${base.lives} without`);
    const got = SWITCHES.filter((n) => s.tech[n]).length;
    assert.ok(got <= 2, `${mapId}: ${got} switches with one lab – a second lab stays a real choice`);
  }
});
