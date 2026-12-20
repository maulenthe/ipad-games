// Line signs on a 24 px raster, centre at 0/0, pointing right (+x). The same sign is used on the field
// and in the workshop (ART.md "Icons"). Each function only adds sub-paths; the caller strokes.
const TAU = Math.PI * 2;

function poly(ctx, pts, close = true) {
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  if (close) ctx.closePath();
}
function ring(ctx, x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }

export const UNIT_GLYPH = {
  runner: (c) => poly(c, [12, 0, -9, -7.5, -9, 7.5]),
  orbiter: (c) => ring(c, 0, 0, 9),
  gunner: (c) => { poly(c, [12, 0, 0, -8.5, -12, 0, 0, 8.5]); ring(c, 0, 0, 1.6); },
  shuttle: (c) => { poly(c, [5, -7, 12, 0, 5, 7], false); poly(c, [-5, -7, -12, 0, -5, 7], false); poly(c, [-12, 0, 12, 0], false); },
  tracer: (c) => { poly(c, [12, 0, -3, -7.5, -3, 7.5]); poly(c, [-7.5, -6, -7.5, 6], false); poly(c, [-11.5, -6, -11.5, 6], false); },
  splitter: (c) => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; poly(c, [Math.cos(a) * 11, Math.sin(a) * 11, -Math.cos(a) * 11, -Math.sin(a) * 11], false); } },
  pulsar: (c) => { ring(c, 0, 0, 10); ring(c, 0, 0, 4.5); },
};

/** Tier marks II–IV: one to three short strokes under the sign (centre at 0/0, 24 px raster). */
export function tierMarks(c, tier, y = 0) {
  const n = tier - 1;
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 7; c.moveTo(x - 2.2, y); c.lineTo(x + 2.2, y); }
}

// Enemy signs are drawn at their real size (radius r of the enemy).
export const ENEMY_GLYPH = {
  runner: (c, r) => poly(c, [r * 1.15, 0, -r * 0.8, -r * 0.85, -r * 0.8, r * 0.85]),
  brute: (c, r) => {
    const p = [];
    for (let i = 0; i < 6; i++) p.push(Math.cos((i * TAU) / 6) * r, Math.sin((i * TAU) / 6) * r);
    poly(c, p);
  },
  swarm: (c, r) => ring(c, 0, 0, r * 0.55),
};
export const ENEMY_LINE = { runner: 2, brute: 3.5, swarm: 2.4 };

export function hexagon(ctx, x, y, r, rot = -Math.PI / 2) {
  ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
  for (let i = 1; i < 6; i++) ctx.lineTo(x + Math.cos(rot + (i * TAU) / 6) * r, y + Math.sin(rot + (i * TAU) / 6) * r);
  ctx.closePath();
}
