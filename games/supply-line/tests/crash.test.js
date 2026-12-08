import test from 'node:test';
import assert from 'node:assert/strict';
import { harmless, crashText } from '../src/crash.js';

test('Absturz-Fenster: nennt Fehler, Datei und Version in einer Zeile', () => {
  const e = new TypeError("Cannot read properties of undefined (reading 'x')");
  e.stack = `TypeError: x\n    at drawIce (https://maulenthe.github.io/ipad-games/games/supply-line/src/thawview.js:31:7)`;
  assert.equal(crashText(e, '0.266.1'), "TypeError: Cannot read properties of undefined (reading 'x') · thawview.js:31 · v0.266.1");
  assert.equal(crashText('Script error.', '1.0.0'), 'Script error. · v1.0.0');
  assert.ok(crashText(new Error('x'.repeat(500)), '1').length <= 160);
});

test('Absturz-Fenster: Safari-Meldung des ResizeObserver ist kein Absturz', () => {
  assert.equal(harmless('ResizeObserver loop completed with undelivered notifications.'), true);
  assert.equal(harmless({ message: 'ResizeObserver loop limit exceeded' }), true);
  assert.equal(harmless(new TypeError('x is undefined')), false);
  assert.equal(harmless(undefined), false);
});
