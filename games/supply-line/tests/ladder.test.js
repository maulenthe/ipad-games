// Säule 1, Leiter (SL-Lead 06.12.): within chapters I and II the finale is the hardest map – the main bot of every map
// (first row of tests/lesson-margins.mjs, the map's lesson) keeps the fewest ♥ there, the first map is clearly easier,
// and Eisern (10 ♥) stays winnable everywhere. Measure with tests/ladder-margins.mjs and tests/ladder-reserve.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';

const order = CONFIG.campaign.order;
const main = (map) => ROWS.find((r) => r[0] === map);
const chapterMaps = (i) => {
  const firsts = CONFIG.campaign.chapters.map((c) => order.indexOf(c.first));
  return order.slice(firsts[i], firsts[i + 1] ?? order.length);
};

for (const i of [0, 1]) {
  test(`Leiter Kapitel ${CONFIG.campaign.chapters[i].numeral}: the finale keeps the fewest ♥, the first map is easier`, () => {
    const maps = chapterMaps(i);
    const lives = maps.map((map) => {
      const [, , orders, opts] = main(map);
      const s = playBot(orders, { ...opts, difficulty: 'normal' });
      assert.equal(s.phase, 'won', map);
      return s.lives;
    });
    const line = maps.map((m, k) => `${m} ${lives[k]}`).join(' · ');
    const fin = lives[lives.length - 1];
    assert.ok(lives.slice(0, -1).every((l) => l > fin), `finale not the hardest: ${line}`);
    assert.ok(lives[0] >= fin + 2, `first map not easier: ${line}`);
    assert.ok(fin >= 15, `Eisern (Normal − 10 ♥) must stay winnable: ${line}`);
  });
}
