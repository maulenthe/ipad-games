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

test('a claimed drag moves the placement preview and ends without a tap or pan', () => {
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const calls = [];
  attachInput(canvas, {
    onDragStart: (x, y) => { calls.push(['start', x, y]); return true; },
    onDragMove: (x, y) => calls.push(['move', x, y]),
    onDragEnd: (x, y) => calls.push(['end', x, y]),
    onTap: () => calls.push(['tap']), onPan: () => calls.push(['pan']),
  });
  const pointer = (type, x, y) => {
    const event = new Event(type);
    Object.assign(event, { pointerId: 1, clientX: x, clientY: y });
    canvas.dispatchEvent(event);
  };
  pointer('pointerdown', 20, 20);
  pointer('pointermove', 40, 40);
  pointer('pointerup', 55, 50);
  assert.deepEqual(calls, [['start', 20, 20], ['move', 40, 40], ['end', 55, 50]]);
});
