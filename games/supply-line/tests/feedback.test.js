import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { feedbackUrl, feedbackSession, openFeedbackLink } from '../src/feedback.js';

test('issue link carries the chosen type, text and match context', () => {
  const context = { version: '0.90', map: 'Kohlental', difficulty: 'Normal', wave: 7, lives: 12,
    gold: 100, talents: 'Flinke Träger', modifiers: 'Kurze Bauphase', screen: '1180 × 820', seed: 42 };
  const url = new URL(feedbackUrl({ kind: 'Fehler', text: 'Ärger & Spaß', context }));
  assert.equal(url.origin + url.pathname, CONFIG.feedback.url);
  assert.equal(url.searchParams.get('labels'), 'feedback');
  assert.equal(url.searchParams.get('title'), '[Feedback] Fehler');
  const body = url.searchParams.get('body');
  assert.ok(body.startsWith('Ärger & Spaß\n'));
  for (const [key, value] of Object.entries(context)) {
    assert.ok(body.includes(`${CONFIG.feedback.fields[key]}: ${value}`), key);
  }
});

test('long Unicode input stays within the URL limit without losing field labels', () => {
  const context = Object.fromEntries(Object.keys(CONFIG.feedback.fields).map((key) => [key, '😀'.repeat(500)]));
  const url = feedbackUrl({ kind: 'Idee', text: '🚂'.repeat(10000), context });
  assert.ok(url.length <= CONFIG.feedback.maxUrlLength, url.length);
  const body = new URL(url).searchParams.get('body');
  for (const label of Object.values(CONFIG.feedback.fields)) assert.ok(body.includes(label + ':'), label);
});


test('keyboard resize does not replace the viewport captured before typing', () => {
  let context = { screen: '1180 × 820', wave: 1 };
  const feedback = feedbackSession(() => context);
  context = { screen: '1180 × 189', wave: 2 };
  assert.deepEqual(feedback(), { screen: '1180 × 820', wave: 2 });
  const url = new URL(feedbackUrl({ kind: 'Fehler', text: 'Test', context: feedback() }));
  assert.match(url.searchParams.get('body'), /1180 × 820/);
});

test('popup failure is contained and successful calls use a separate tab', () => {
  const calls = [];
  assert.equal(openFeedbackLink('https://github.com/', (...args) => calls.push(args)), true);
  assert.deepEqual(calls, [['https://github.com/', '_blank', 'noopener,noreferrer']]);
  assert.equal(openFeedbackLink('https://github.com/', () => { throw new Error('denied'); }), false);
  // With noopener, browsers may return null even when the new tab opened.
  assert.equal(openFeedbackLink('https://github.com/', () => null), true);
});
