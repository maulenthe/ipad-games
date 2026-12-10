// QA-Spaß 09.12. (Probe „Meisterstufe im Finale“, Polarnacht, 5/10: „die Wahl ist ein Quiz“): the tier-3 card counts
// against the armoured boss of the map, so the number decides and not the tip of the map card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { bossHit } from '../src/sim/combat.js';
import { bossLine } from '../src/infomodel.js';
import { tr } from '../src/i18n.js';

const polar = () => createState(1, 'polarnacht', 'normal', 'campaign');

test('bossHit: the hard line hits the colossus harder, the wide line does not', () => {
  const s = polar();
  const sharp = bossHit(s, 'crossbow', [2, 1], 0); // Scharfschütze
  assert.equal(sharp.type, 'colossus');
  assert.equal(sharp.armor, 4);
  assert.ok(sharp.hitTo >= sharp.hitFrom * 2, `${sharp.hitFrom} → ${sharp.hitTo}`);
  assert.ok(sharp.to < sharp.from, 'slower: less damage per minute …');
  assert.ok(sharp.hold > 1.8, '… but range 7,5 keeps the boss nearly twice as long in the fire');
  assert.equal(bossLine(sharp).up, true);
  assert.match(bossLine(sharp).text, /→ [\d.]+ Schaden\/min \(je Treffer 14 → 30\) · 1,9× so lange im Feuer$/);
  const hail = bossHit(s, 'crossbow', [1, 2], 1); // Bolzenhagel: more targets, the same bolt
  assert.equal(hail.hitTo, hail.hitFrom);
  const big = bossHit(s, 'mortar', [2, 1], 0); // Großkaliber
  assert.ok(big.hitTo > big.hitFrom * 2);
  assert.equal(bossHit(s, 'flak', [2, 1], 0), null, 'flak hits only flyers');
  assert.equal(bossHit(createState(1, 'polarnacht', 'normal', 'classic'), 'crossbow', [2, 1], 0), null, 'campaign only');
});

test('QA 10.12.: rate and smoke count against the boss – damage per minute and time in the fire', () => {
  const s = polar();
  const barrage = bossHit(s, 'mortar', [1, 2], 1); // Sperrfeuer: twice as fast, the same shell
  assert.equal(barrage.hitTo, barrage.hitFrom);
  assert.ok(barrage.to >= barrage.from * 1.9, `${barrage.from} → ${barrage.to} /min`);
  assert.equal(bossLine(barrage).up, true);
  const smoke = bossHit(s, 'mortar', [0, 0], 1); // Rauch: no more damage, but 40 % slower for 2 s (one shell every 2 s)
  assert.equal(smoke.to, smoke.from);
  assert.ok(Math.abs(smoke.hold - 1 / 0.6) < 0.01, `hold ${smoke.hold}`);
  const line = bossLine(smoke);
  assert.equal(line.up, true);
  assert.match(line.text, /^Gegen Dampfkoloss \(Panzerung 4\): [\d.]+ Schaden\/min · 1,7× so lange im Feuer$/);
  const mines = bossLine(bossHit(s, 'mortar', [1, 1], 1)); // Haftminen: the shell stays, mines lie on the path
  assert.equal(mines.up, false);
  assert.match(mines.text, /Schaden\/min · dazu Minen auf dem Pfad$/);
  // every crossbow tier that adds shots per minute is green
  for (const ups of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    for (const p of [0, 1]) {
      const h = bossHit(s, 'crossbow', ups, p);
      if (h && h.to > h.from * 1.1) assert.equal(bossLine(h).up, true);
    }
  }
});

test('bossLine: one line in German and English; „bleibt gleich“ only when nothing changes against the boss', () => {
  const s = polar();
  const up = bossLine(bossHit(s, 'crossbow', [1, 0], 0)); // Durchschlag: the hit grows too
  assert.equal(up.up, true);
  assert.match(up.text, /^Gegen Dampfkoloss \(Panzerung 4\): [\d.]+ → [\d.]+ Schaden\/min \(je Treffer 5,5 → 14\)$/, up.text);
  const flat = bossLine({ type: 'colossus', armor: 4, hitFrom: 3, hitTo: 3, from: 546, to: 546, hold: 1 });
  assert.equal(flat.up, false);
  assert.match(flat.text, /546 Schaden\/min – bleibt gleich$/);
  assert.equal(bossLine(null), null);
  const v = { name: 'steam colossus', a: 4, from: '546', to: '1,540', hf: '5.5', ht: '14', h: '1.7' };
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): {from} → {to} Schaden/min', v), 'Against the steam colossus (armor 4): 546 → 1,540 damage/min');
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): {from} Schaden/min – bleibt gleich', v), 'Against the steam colossus (armor 4): 546 damage/min – no gain');
  assert.equal(tr('en', '(je Treffer {hf} → {ht})', v), '(5.5 → 14 per hit)');
  assert.equal(tr('en', '{h}× so lange im Feuer', v), '1.7× as long under fire');
});

test('tier II counts too: Durchschlag is the big step against the colossus (QA-Spaß 09.12.: 5,5 → 14 for 60 Gold)', () => {
  const s = polar();
  const pierce = bossHit(s, 'crossbow', [1, 0], 0);
  assert.equal(pierce.hitFrom, 5.5);
  assert.equal(pierce.hitTo, 14);
  assert.equal(bossLine(pierce).up, true);
  const splinter = bossHit(s, 'mortar', [1, 0], 0);
  assert.ok(splinter.to > splinter.from * 1.5, `${splinter.from} → ${splinter.to}`);
});

test('the card: every card where the match offers tier 3 (and every tier-3 card) carries the boss line, in the note slot', () => {
  const model = readFileSync(new URL('../src/infomodel.js', import.meta.url), 'utf8');
  assert.match(model, /top === U\.maxTier \|\| next\.tier === U\.maxTier \? bossLine\(bossHit\(/);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
  assert.match(ui, /p\.boss \? el\('div', \{ class: `bosshit/);
});
