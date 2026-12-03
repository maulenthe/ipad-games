// Clean-Pass (Art 2026-12-03): the campaign card shows its three star goals as one row of short chips.
import test from 'node:test';
import assert from 'node:assert/strict';
import { starRows, starHead, cardStars } from '../src/campaign.js';
import { readFileSync } from 'node:fs';

test('three stars, three short chips in star order', () => {
  const rows = starRows(15, 'Höchstens 4 Depots');
  assert.deepEqual(rows.map((r) => r.key), ['win', 'lives', 'challenge']);
  assert.deepEqual(rows.map((r) => r.text), ['Sieg', '15 ♥', 'Höchstens 4 Depots']);
  assert.equal(rows[1].title, 'Mindestens 15 Leben');
});

test('the head says once what a star brings – no „+1 TP“ on the cards', () => {
  assert.match(starHead(15), /^3 Sterne je Karte: Sieg · mindestens 15 ♥ · Herausforderung\. Jeder Stern = 1 Talentpunkt\.$/);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const camp = ui.slice(ui.indexOf('function openCampaign('), ui.indexOf('function chainRow('));
  assert.ok(!camp.includes('+1 TP'));
  assert.ok(!camp.includes('markStars'), 'no second star row (☆☆☆)');
  assert.match(camp, /cardStars\(k, m\.lives\[id\], m\.challenge\)/);
});

// CEO 2026-12-03 (Codex-Review, Kohlental Normal): win and lives stand once in the head, not on every card.
test('a card shows its star count and only its own challenge', () => {
  const c = cardStars({ win: true, challenge: true }, 15, 'Höchstens 4 Depots');
  assert.deepEqual(c.stars.map((s) => [s.key, s.on]), [['win', true], ['lives', false], ['challenge', true]]);
  assert.equal(c.challenge, 'Höchstens 4 Depots');
  assert.deepEqual([c.got, c.max], [2, 3]);
  assert.equal(c.stars[1].title, 'Mindestens 15 Leben', 'the lives goal stays as the title of its star');
  const none = cardStars(undefined, 12, null);
  assert.deepEqual([none.challenge, none.got, none.max], [null, 0, 2]);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const camp = ui.slice(ui.indexOf('function openCampaign('), ui.indexOf('function chainRow('));
  assert.ok(!camp.includes('starRows('), 'no chip „Sieg“ or „15 ♥“ on the cards');
});

test('without a challenge two rows', () => {
  assert.deepEqual(starRows(12, null).map((r) => r.key), ['win', 'lives']);
});
