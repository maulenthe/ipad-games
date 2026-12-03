// Clean-Pass (Art 2026-12-03): the campaign card shows its three star goals as one row of short chips.
import test from 'node:test';
import assert from 'node:assert/strict';
import { starRows, starHead } from '../src/campaign.js';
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
  assert.match(camp, /class: `star-chip\$\{k\[r\.key\] \? ' on' : ''\}`/);
});

test('without a challenge two rows', () => {
  assert.deepEqual(starRows(12, null).map((r) => r.key), ['win', 'lives']);
});
