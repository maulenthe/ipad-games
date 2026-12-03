// CEO 2026-12-03 (English step 7): stage cards („Neu: …“), the goal card and „Verstanden“ in English.
// Own file = own process with ?lang=en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const { CONFIG } = await import('../src/config.js');
const { t } = await import('../src/i18n.js');
const { challengeProgress } = await import('../src/sim/challenge.js');
const { endlessGoal } = await import('../src/campaign.js');

const GERMAN = /[äöüÄÖÜß]|\b(und|der|die|das|mit|von|nach|Welle|Neu|Wann|Kommt|Leben|Ziel|Noch|Jetzt|Rekord)\b/;

test('every stage card of every map speaks English', () => {
  let n = 0;
  for (const [id, m] of Object.entries(CONFIG.maps)) {
    for (const st of m.campaign?.learn ?? []) {
      for (const k of ['locked', 'title', 'text', 'tipHead', 'tip']) assert.doesNotMatch(st[k], GERMAN, `${id}.${st.id}.${k}: ${st[k]}`);
      n++;
    }
  }
  assert.ok(n >= 6, `stage cards: ${n}`);
  assert.equal(CONFIG.maps.kohlental.campaign.learn[0].title, 'New: Depot');
});

test('the goal card and the card button speak English', () => {
  const texts = [
    t('Verstanden'), t('Ziel: {n} Wellen überstehen', { n: 14 }), t('Noch {n} Wellen.', { n: 3 }), t('Noch 1 Welle.'),
    t('Boss in {list}.', { list: t('Welle {n}: {boss}', { n: 14, boss: 'Steam colossus' }) }),
    t('Verlierst du alle Leben, ist die Karte verloren.'),
    t('Mindestens {min} von {start} Leben (jetzt {now})', { min: 15, start: 20, now: 18 }),
    t('Mindestens {min} von {start} Leben (jetzt {now}, noch {spare} ♥ Puffer)', { min: 15, start: 20, now: 16, spare: 1 }),
    t('Herausforderung: {text} · {progress}', { text: 'x', progress: 'y' }), t('Keine Herausforderung auf dieser Karte'),
    t('Keine Talente in dieser Partie.'), t('Kommandant · {n} Talente', { n: 3 }),
    t('Halte mehr als {n} Wellen, dann hast du einen neuen Rekord.', { n: 14 }), endlessGoal(20, 14).text, endlessGoal(10, 14).text,
    challengeProgress({ broken: true }), challengeProgress({ kind: 'maxTier', value: 2 }), challengeProgress({ kind: 'maxBuilt', value: 3, n: 4 }),
  ];
  for (const s of texts) assert.doesNotMatch(s, GERMAN, s);
  assert.equal(texts[0], 'Got it');
  assert.equal(texts[1], 'Goal: survive 14 waves');
  assert.equal(endlessGoal(20, 14).text, 'New record: wave 20');
});

test('the code builds no German card text by hand', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /\}, 'Verstanden'\)/);
  assert.doesNotMatch(main, /`Ziel: \$\{|`Herausforderung: \$\{|text: 'Sieg'/);
});

test('the folded wave preview and the skip toast speak English', async () => {
  const { previewTitle } = await import('../src/ui.js');
  const { previewSummary } = await import('../src/wavebar.js');
  assert.equal(t('{n} Gegner', { n: 8 }), '8 enemies');
  assert.equal(t('Vorschau ›'), 'Preview ›');
  assert.equal(previewTitle('Wave 15', [{ type: 'runner', count: 40 }, { type: 'swarm', count: 33 }]), 'Wave 15 · 73 enemies');
  assert.equal(previewTitle('Wave 5', [{ type: 'runner', count: 20 }]), 'Wave 5 · 20 runners');
  assert.equal(previewSummary([{ type: 'runner', count: 8 }], null, { ok: false, level: 'fair' }).warn.what, 'Supply');
  assert.doesNotMatch(t('Tutorial übersprungen. Du startest es im Menü neu.'), GERMAN);
});
