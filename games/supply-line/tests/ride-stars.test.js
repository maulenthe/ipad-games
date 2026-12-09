// QA 2026-12-07 (Sieg-Fahrt): after the first victory on Leicht the Feldzug opens on Normal. The won map shows its
// stars (faint, with the level), the menu and the Feldzug name the same next map, and opening the Feldzug is no
// level choice (meta.diffChosen stays as it is).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shownMarks, cardState, countMarks, nextMap, mapAfter } from '../src/campaign.js';

const easy = { win: true, lives: true, challenge: false };

test('shownMarks: own level first, else the best victory of another level with its id', () => {
  assert.deepEqual(shownMarks({ easy }, 'easy'), { marks: easy, level: null });
  const s = shownMarks({ easy }, 'normal');
  assert.equal(s.level, 'easy');
  assert.equal(countMarks(s.marks), 2);
  assert.equal(cardState(true, s.marks), 'won', 'the won map is no open ring on Normal');
  const normal = { win: true, lives: false, challenge: false };
  assert.deepEqual(shownMarks({ easy, normal }, 'normal'), { marks: normal, level: null }, 'a victory on this level wins');
  const iron = { win: true, lives: true, challenge: true };
  assert.equal(shownMarks({ easy, iron }, 'normal').level, 'iron', 'the most stars');
  assert.equal(shownMarks({}, 'normal').level, null);
  assert.equal(cardState(true, shownMarks(undefined, 'normal').marks), 'open');
  assert.equal(shownMarks({ easy: { win: false } }, 'normal').level, null, 'no victory = nothing to show');
});

test('one next map: end window, Feldzug and menu all lead to the newest front', () => {
  const stars = { kohlental: { easy } };
  const after = mapAfter(stars, {}, 'kohlental');
  for (const d of ['easy', 'normal', 'iron']) assert.equal(nextMap(stars, {}, d, 'kohlental', true), after, d);
});

test('ui: opening the Feldzug is no level choice; nodes, cards and the net use shownMarks', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8'); // the campaign window lives in campaignwindow.js
  assert.match(ui, /function setDiff\(id, chosen = true\) \{\n\s+diff = id;\n\s+if \(chosen\) handlers\.onDifficulty\(id\);/);
  assert.match(ui, /setDiff\(diff, false\);\n\s+select\(pick\);/);
  assert.equal((ui.match(/shownMarks\((n\.m|m|x)\.marks, (id|diff)\)/g) ?? []).length, 3);
  assert.match(ui, /tags: Object\.fromEntries/);
  const view = readFileSync(new URL('../src/campaignview.js', import.meta.url), 'utf8');
  assert.match(view, /model\.tags\?\.\[n\.id\]/);
});
