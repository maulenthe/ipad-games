// Every council decree has its own symbol, and no symbol is left without a decree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { COUNCIL_ICON_IDS } from '../src/council-icons.js';

test('council icons: one symbol per decree', () => {
  assert.deepEqual([...COUNCIL_ICON_IDS].sort(), Object.keys(CONFIG.council.nodes).sort());
});
