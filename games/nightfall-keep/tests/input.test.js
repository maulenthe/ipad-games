import test from 'node:test';
import assert from 'node:assert/strict';
import { attachInput } from '../src/engine/input.js';

test('canvas touch prevents the compatibility click behind the placement preview', () => {
  const canvas = new EventTarget();
  attachInput(canvas, {});
  const contact = new Event('touchstart', { cancelable: true });
  canvas.dispatchEvent(contact);
  assert.equal(contact.defaultPrevented, true);
});
