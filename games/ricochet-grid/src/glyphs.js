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
  lancer: (c) => { poly(c, [13, 0, -11, -4.5, -11, 4.5]); poly(c, [-11, 0, -4, 0], false); },
  weaver: (c) => { c.moveTo(0, 0); c.bezierCurveTo(5, -9, 13, -7, 13, 0); c.bezierCurveTo(13, 7, 5, 9, 0, 0); c.bezierCurveTo(-5, -9, -13, -7, -13, 0); c.bezierCurveTo(-13, 7, -5, 9, 0, 0); },
  hunter: (c) => { poly(c, [-9, -8, 12, 0, -9, 8], false); poly(c, [-9, -8, -3, -3], false); poly(c, [-9, 8, -3, 3], false); },
  anchor: (c) => poly(c, [11, 0, 0, -11, -11, 0, 0, 11]),
  collector: (c) => { c.moveTo(7.5, -6.5); c.arc(0, 0, 10, -0.72, 0.72, true); ring(c, 0, 0, 1.8); },
};

// Module signs: one per keyword (the first keyword of a module), a bolt for modules without one.
export const KEY_GLYPH = {
  abprall: (c) => { poly(c, [-10, -8, 0, 6, 10, -8], false); poly(c, [-11, 9, 11, 9], false); },
  spur: (c) => { poly(c, [-10, -6, 10, -6], false); poly(c, [-10, 0, 4, 0], false); poly(c, [-10, 6, -2, 6], false); },
  orbit: (c) => { ring(c, 0, 0, 8); ring(c, 8, 0, 2.4); },
  schuss: (c) => { poly(c, [-11, 0, 3, 0], false); poly(c, [3, -5.5, 11, 0, 3, 5.5]); },
  kern: (c) => hexagon(c, 0, 0, 10, 0),
  licht: (c) => poly(c, [0, -11, 7.5, 0, 0, 11, -7.5, 0]),
  none: (c) => poly(c, [3, -11, -6, 1.5, 1, 1.5, -3, 11], false),
};

// Signs of the tree nodes (by node id). Where a unit or keyword sign says it already, it is used again.
export const NODE_GLYPH = {
  tempo: (c) => { poly(c, [-9, -7, -2, 0, -9, 7], false); poly(c, [1, -7, 8, 0, 1, 7], false); },
  leit: (c) => { ring(c, 0, 0, 6.5); poly(c, [0, -12, 0, -8], false); poly(c, [0, 8, 0, 12], false); poly(c, [-12, 0, -8, 0], false); poly(c, [8, 0, 12, 0], false); },
  sog: (c) => UNIT_GLYPH.collector(c),
  bande: (c) => { poly(c, [-10, 9, 10, -9], false); poly(c, [-9, -6, -1, 0, 3, -9], false); },
  prall: (c) => KEY_GLYPH.abprall(c),
  umlauf: (c) => KEY_GLYPH.orbit(c),
  ring: (c) => { ring(c, 0, 0, 10); hexagon(c, 0, 0, 4.5, 0); },
  suche: (c) => UNIT_GLYPH.hunter(c),
  schaden: (c) => UNIT_GLYPH.splitter(c),
  takt: (c) => { poly(c, [-11, -5, -1, -5], false); poly(c, [-11, 0, 5, 0], false); poly(c, [-11, 5, -1, 5], false); poly(c, [5, -5, 11, 0, 5, 5], false); },
  huelle: (c) => KEY_GLYPH.kern(c),
  kaliber: (c) => UNIT_GLYPH.gunner(c),
  glut: (c) => KEY_GLYPH.spur(c),
  schild: (c) => { c.moveTo(-9.5, -5); c.arc(0, 4, 11, Math.PI + 0.5, -0.5); ring(c, 0, 5, 2.2); },
  guss: (c) => { poly(c, [-8, -7, 8, -7], false); poly(c, [-8, 0, 8, 0], false); poly(c, [-8, 7, 8, 7], false); },
  dornen: (c) => { hexagon(c, 0, 0, 5.5, 0); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; poly(c, [Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 12, Math.sin(a) * 12], false); } },
  deckel: (c) => { KEY_GLYPH.licht(c); poly(c, [-10, -11, 10, -11], false); },
  satz: (c) => { poly(c, [-8, 9, 8, -9], false); ring(c, -6, -6, 3); ring(c, 6, 6, 3); },
  rabatt: (c) => { poly(c, [-11, 0, -3, -8, 11, -8, 11, 8, -3, 8]); ring(c, 4, 0, 2); },
  einsatz: (c) => { poly(c, [0, -11, 6, -3, 0, 5, -6, -3]); poly(c, [-8, 10, 8, 10], false); },
  wurf: (c) => { poly(c, [-9, -9, 9, -9, 9, 9, -9, 9]); ring(c, -4, -4, 1); ring(c, 4, 4, 1); ring(c, 0, 0, 1); },
  lese: (c) => { ring(c, 0, 0, 3.5); poly(c, [-11, -11, -5, -5], false); poly(c, [11, -11, 5, -5], false); poly(c, [-11, 11, -5, 5], false); poly(c, [11, 11, 5, 5], false); },
  fuenf: (c) => { for (let i = 0; i < 5; i++) poly(c, [-10 + i * 5, -8, -10 + i * 5, 8], false); },
  sold: (c) => { poly(c, [-4, -10, 2, -2, -4, 6, -10, -2]); poly(c, [5, -4, 10, 2, 5, 8, 0, 2]); },
};

// The mark inside the hexagon of each core (24 px raster, the hexagon itself is drawn by the caller).
export const CORE_MARK = {
  prisma: (c) => poly(c, [0, -5.5, 4.8, 2.8, -4.8, 2.8]),
  magnet: (c) => { c.moveTo(4.2, -3.6); c.arc(0, 0, 5.5, -0.72, 0.72, true); },
  pendel: (c) => { poly(c, [-6.5, 0, 6.5, 0], false); poly(c, [-3.5, -3, -6.5, 0, -3.5, 3], false); poly(c, [3.5, -3, 6.5, 0, 3.5, 3], false); },
  bank: (c) => poly(c, [0, -6, 4, 0, 0, 6, -4, 0]),
  spiegel: (c) => { poly(c, [-4.5, 4.5, 4.5, -4.5], false); poly(c, [-5.5, -2, -1, -2], false); },
  glut: (c) => { ring(c, 0, 0, 2); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * TAU) / 3; poly(c, [Math.cos(a) * 4, Math.sin(a) * 4, Math.cos(a) * 6.5, Math.sin(a) * 6.5], false); } },
};
// Archive items.
export const ARCHIVE_GLYPH = {
  edge: (c) => UNIT_GLYPH.splitter(c),
  drive: (c) => NODE_GLYPH.tempo(c),
  hull: (c) => KEY_GLYPH.kern(c),
  pull: (c) => UNIT_GLYPH.collector(c),
  seed: (c) => KEY_GLYPH.licht(c),
  cap: (c) => NODE_GLYPH.deckel(c),
  vault: (c) => { poly(c, [-9, -9, 9, -9, 9, 9, -9, 9]); ring(c, 0, 0, 4); poly(c, [0, -4, 0, -7], false); },
  fourth: (c) => { for (let i = 0; i < 4; i++) poly(c, [-10.5 + i * 6, -8, -6 + i * 6, -8, -6 + i * 6, 8, -10.5 + i * 6, 8]); },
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
  // Teiler: two joined diamonds, side by side across its way.
  divider: (c, r) => { poly(c, [0, 0, r * 0.55, -r * 0.55, 0, -r * 1.1, -r * 0.55, -r * 0.55]); poly(c, [0, 0, r * 0.55, r * 0.55, 0, r * 1.1, -r * 0.55, r * 0.55]); },
  half: (c, r) => poly(c, [r, 0, 0, -r, -r, 0, 0, r]),
  // Schildträger: an arc in front of a point.
  shield: (c, r) => { c.moveTo(r * 0.62, -r * 1.02); c.arc(0, 0, r * 1.2, -1.02, 1.02); ring(c, -r * 0.25, 0, r * 0.3); },
  // Rammbock: a heavy wedge with a second wedge inside.
  ram: (c, r) => { poly(c, [r, 0, -r * 0.2, -r * 0.92, -r * 0.85, -r * 0.92, -r * 0.2, 0, -r * 0.85, r * 0.92, -r * 0.2, r * 0.92]); poly(c, [r * 0.42, 0, -r * 0.1, -r * 0.42, -r * 0.1, r * 0.42]); },
  // Springer: two chevrons, one behind the other.
  jumper: (c, r) => { poly(c, [-r * 0.9, -r * 0.85, 0, 0, -r * 0.9, r * 0.85], false); poly(c, [0.1 * r, -r * 0.85, r, 0, 0.1 * r, r * 0.85], false); },
  // Löscher: a circle with a stroke through it.
  eraser: (c, r) => { ring(c, 0, 0, r * 0.82); poly(c, [-r * 0.95, r * 0.95, r * 0.95, -r * 0.95], false); },
  // Störer: a square with a jagged line inside.
  jammer: (c, r) => { poly(c, [-r * 0.85, -r * 0.85, r * 0.85, -r * 0.85, r * 0.85, r * 0.85, -r * 0.85, r * 0.85]); poly(c, [-r * 0.5, 0, -r * 0.17, -r * 0.42, r * 0.17, r * 0.42, r * 0.5, 0], false); },
  // Dieb: a dart with a notch.
  thief: (c, r) => poly(c, [r * 1.15, 0, -r * 0.95, -r * 0.8, -r * 0.3, 0, -r * 0.95, r * 0.8]),
  // Elite: a hexagon inside a hexagon.
  elite: (c, r) => { hexagon(c, 0, 0, r, 0); hexagon(c, 0, 0, r * 0.52, Math.PI / 6); },
  // Gegen-Kern: the core of the other side – a hexagon on its point with a second one inside.
  anticore: (c, r) => { hexagon(c, 0, 0, r); hexagon(c, 0, 0, r * 0.46); },
  sat: (c, r) => ring(c, 0, 0, r * 0.8),
};
export const ENEMY_LINE = { runner: 2, brute: 3.5, swarm: 2.4, divider: 2, half: 2, shield: 2.4, ram: 3.5,
  jumper: 2, eraser: 2.4, jammer: 2.2, thief: 2, elite: 3, anticore: 3.5, sat: 2.2 };

export function hexagon(ctx, x, y, r, rot = -Math.PI / 2) {
  ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
  for (let i = 1; i < 6; i++) ctx.lineTo(x + Math.cos(rot + (i * TAU) / 6) * r, y + Math.sin(rot + (i * TAU) / 6) * r);
  ctx.closePath();
}
