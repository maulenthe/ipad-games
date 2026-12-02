// QA 2026-12-02 (Kohlental, 1180 × 820): the crossbow icon in the build bar and in the wave report (~22 px) was a
// round base with a diagonal stroke – it read as a „forbidden“ sign (Ø). As an icon the bow now points up: a level
// bow with its string at rest, a short stock and a bolt head; the string stays at least 1.2 px wide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawBuildingShape } from '../src/render.js';

/** A 2D context that records rotations and stroke widths (the drawing itself does not matter here). */
function recorder() {
  const log = { rotate: [], widths: [] };
  const ctx = new Proxy({ globalAlpha: 1, lineWidth: 1 }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'rotate') return (a) => log.rotate.push(a);
      if (k === 'stroke') return () => log.widths.push(t.lineWidth);
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return { ctx, log };
}

test('Armbrust-Icon: Bogen zeigt nach oben, kein schräger Strich', () => {
  const { ctx, log } = recorder();
  drawBuildingShape(ctx, 'crossbow', 0, 0, 22);
  assert.deepEqual(log.rotate, [-Math.PI / 2]);
  const string = log.widths[log.widths.length - 1];
  assert.ok(string >= 1.2, `Sehne ${string} px`);
});

test('Turm auf der Karte zielt weiter auf den Gegner', () => {
  const { ctx, log } = recorder();
  drawBuildingShape(ctx, 'crossbow', 0, 0, 48, { ups: [0, 0], aim: 0.7 });
  assert.deepEqual(log.rotate, [0.7]);
});
