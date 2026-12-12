// QA 2026-12-03 (Eisenkessel, ?lang=en): the gate alarm and the „challenge missed“ toast were German in English.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN } from '../src/lang/en.js';

// Code-Atlas Scheibe 16: the alarm moved to mapwatch.js.
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/mapwatch.js', import.meta.url), 'utf8');

test('Alarm am Tor und „Herausforderung verfehlt“ laufen über t() und haben Englisch', () => {
  assert.ok(!/\? 'Front bricht' : 'Gegner am Tor'/.test(main));
  assert.ok(!/`Herausforderung verfehlt: \$\{/.test(main));
  for (const k of ['Front bricht', 'Gegner am Tor', 'Herausforderung verfehlt: {text}']) assert.ok(EN.text[k], k);
});
