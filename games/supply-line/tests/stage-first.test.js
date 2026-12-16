// QA 2026-12-01 (Kohlental, fast player): a stage card that waits behind the report opens with the first tap
// on the wave button. The wave starts with the next tap (the open card counts as read).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { waveTapAction } from '../src/ui.js';
import { CONFIG } from '../src/config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('a waiting card opens first, the wave waits', () => {
  assert.equal(waveTapAction({ waiting: 1, cardOpen: false, waveRunning: false }), 'card');
  assert.equal(waveTapAction({ waiting: 2 }), 'card');
});

test('an open card counts as read: the wave starts', () => {
  assert.equal(waveTapAction({ waiting: 1, cardOpen: true }), 'wave');
  assert.equal(waveTapAction({ waiting: 0, cardOpen: true }), 'wave');
});

test('no waiting card or a running wave: the tap is the normal wave tap', () => {
  assert.equal(waveTapAction({ waiting: 0 }), 'wave');
  assert.equal(waveTapAction({ waiting: 1, waveRunning: true }), 'wave');
});

test('fast player: two taps per wave show every stage card of Kohlental', () => {
  // Model of the queue: each stage opens with the end of its wave and waits behind the report.
  const learn = CONFIG.maps.kohlental.campaign.learn.filter((st) => st.when.after);
  const waiting = [];
  const seen = [];
  for (let wave = 1; wave <= 12; wave++) { // QA-Spaß 16.12.: the air route card comes after wave 10
    for (const st of learn) if (st.when.after === wave) waiting.push(st.id);
    // The player taps until the wave starts.
    let cardOpen = false;
    for (;;) {
      const a = waveTapAction({ waiting: waiting.length, cardOpen });
      if (a === 'wave') break;
      seen.push(waiting.shift());
      cardOpen = true;
    }
  }
  assert.deepEqual(seen, learn.map((st) => st.id));
});

test('ui and main use the tap rule and name the waiting card on the button', () => {
  const ui = read('src/ui.js');
  assert.match(ui, /function waveTap\(\)/);
  assert.match(ui, /waitingTitle,/);
  const main = read('src/main.js');
  assert.match(main, /if \(!ui\.waveTap\(\)\) return;/);
  assert.match(main, /if \(!callTap\(state, callForecast\(\), undefined, fc\.key\)\) \{ ui\.nudgeWave\(\); return; \}/); // QA-SOFORT 14.12.: forecast first; POLISH 16.12.: a swallowed tap answers
  assert.match(main, /ui\.setWave\(news, t\('Zuerst lesen ›'\)/);
});

test('the upgrade card names 2 tiers: the campaign stops at tier 2', () => {
  const st = CONFIG.maps.kohlental.campaign.learn.find((x) => x.id === 'upgrade');
  assert.match(st.text, /je 2 Stufen/);
  assert.ok(!CONFIG.maps.kohlental.campaign.tech.includes('masterwork'));
});
