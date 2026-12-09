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
  assert.ok(sharp.to >= sharp.from * 2, `${sharp.from} → ${sharp.to}`);
  const hail = bossHit(s, 'crossbow', [1, 2], 1); // Bolzenhagel: more targets, the same bolt
  assert.equal(hail.to, hail.from);
  const big = bossHit(s, 'mortar', [2, 1], 0); // Großkaliber
  const barrage = bossHit(s, 'mortar', [1, 2], 1); // Sperrfeuer
  assert.ok(big.to > big.from * 2 && barrage.to === barrage.from);
  assert.equal(bossHit(s, 'flak', [2, 1], 0), null, 'flak hits only flyers');
  assert.equal(bossHit(createState(1, 'polarnacht', 'normal', 'classic'), 'crossbow', [2, 1], 0), null, 'campaign only');
});

test('bossLine: one line in German and English; „bleibt gleich“ when the tier adds nothing against the boss', () => {
  const s = polar();
  const up = bossLine(bossHit(s, 'crossbow', [2, 1], 0));
  assert.equal(up.up, true);
  assert.match(up.text, /^Gegen Dampfkoloss \(Panzerung 4\): je Treffer [\d,]+ → [\d,]+$/);
  const flat = bossLine(bossHit(s, 'crossbow', [1, 2], 1));
  assert.equal(flat.up, false);
  assert.match(flat.text, /– bleibt gleich$/);
  assert.equal(bossLine(null), null);
  const v = { name: 'steam colossus', a: 4, from: '14.3', to: '30' };
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): je Treffer {from} → {to}', v), 'Against the steam colossus (armor 4): 14.3 → 30 per hit');
  assert.equal(tr('en', 'Gegen {name} (Panzerung {a}): je Treffer {from} – bleibt gleich', v), 'Against the steam colossus (armor 4): 14.3 per hit – no gain');
});

test('tier II counts too: Durchschlag is the big step against the colossus (QA-Spaß 09.12.: 5,5 → 14 for 60 Gold)', () => {
  const s = polar();
  const pierce = bossHit(s, 'crossbow', [1, 0], 0);
  assert.equal(pierce.from, 5.5);
  assert.equal(pierce.to, 14);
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
