// Match news (matchnews.js, moved out of main.js updateUI): one toast per event, once per state object.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { tellNews } from '../src/matchnews.js';

test('a saboteur cut is told once; the first rank-up once; a new match starts fresh', () => {
  const said = [];
  const host = { toast: (text) => said.push(text), modalOpen: () => false, openThaw: () => said.push('thaw') };
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  tellNews(s, host);
  assert.deepEqual(said, [], 'nothing happened yet');
  s.stats.cuts = 1;
  s.stats.rankUps = 1;
  tellNews(s, host);
  tellNews(s, host);
  assert.equal(said.length, 2);
  assert.match(said[0], /Saboteur/);
  assert.match(said[1], /^Rang I/);
  const fresh = createState(1, 'kohlental', 'normal', 'campaign');
  fresh.stats.cuts = 3;
  tellNews(fresh, host);
  assert.equal(said.length, 2, 'a loaded match with old cuts does not tell them again');
});
