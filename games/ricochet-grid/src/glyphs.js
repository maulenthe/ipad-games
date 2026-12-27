// Line signs on a 24 px raster, centre at 0/0, pointing right (+x). The same sign is used on the field
// and in the workshop (ART.md "Icons"). Each function only adds sub-paths; the caller strokes.
const TAU = Math.PI * 2;

function poly(ctx, pts, close = true) {
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  if (close) ctx.closePath();
}
function ring(ctx, x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }

// One silhouette per type: dart · saw · turret · double arrow · broad chevron · double ring · lying eight · diamond with a cross.
export const UNIT_GLYPH = {
  runner: (c) => poly(c, [13, 0, -10, -8, -5, 0, -10, 8]),
  orbiter: (c) => { // a saw blade
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, b = ((i + 0.75) / 8) * TAU;
      if (i) c.lineTo(Math.cos(a) * 7.6, Math.sin(a) * 7.6); else c.moveTo(7.6, 0);
      c.lineTo(Math.cos(b) * 12.5, Math.sin(b) * 12.5);
    }
    c.closePath(); ring(c, 0, 0, 2.6);
  },
  gunner: (c) => { poly(c, [-10, -8, 2, -8, 2, -3, 13, -3, 13, 3, 2, 3, 2, 8, -10, 8]); },
  shuttle: (c) => poly(c, [14, 0, 5, -8, 5, -2.6, -5, -2.6, -5, -8, -14, 0, -5, 8, -5, 2.6, 5, 2.6, 5, 8]),
  tracer: (c) => poly(c, [11, 0, 1, -10, -9, -10, 1, 0, -9, 10, 1, 10]),
  pulsar: (c) => { ring(c, 0, 0, 11.5); ring(c, 0, 0, 5); },
  weaver: (c) => { c.moveTo(0, 0); c.bezierCurveTo(5, -10, 14, -8, 14, 0); c.bezierCurveTo(14, 8, 5, 10, 0, 0); c.bezierCurveTo(-5, -10, -14, -8, -14, 0); c.bezierCurveTo(-14, 8, -5, 10, 0, 0); },
  anchor: (c) => { poly(c, [12, 0, 0, -12, -12, 0, 0, 12]); line(c, -5, 0, 5, 0); line(c, 0, -5, 0, 5); },
};

const line = (c, x1, y1, x2, y2) => { c.moveTo(x1, y1); c.lineTo(x2, y2); };
const heart = (c, k) => { c.moveTo(0, 10 * k); c.bezierCurveTo(-14 * k, 0, -9 * k, -11 * k, 0, -4 * k); c.bezierCurveTo(9 * k, -11 * k, 14 * k, 0, 0, 10 * k); };
const shield = (c, k) => { c.moveTo(0, -11 * k); c.lineTo(9 * k, -7 * k); c.lineTo(9 * k, 1 * k); c.quadraticCurveTo(8 * k, 8 * k, 0, 11 * k); c.quadraticCurveTo(-8 * k, 8 * k, -9 * k, 1 * k); c.lineTo(-9 * k, -7 * k); c.closePath(); };
const chevrons = (c, n, w = 6) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; poly(c, [x - 3.5, -7.5, x + 3.5, 0, x - 3.5, 7.5], false); } };
const star = (c, r0, r1) => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; line(c, Math.cos(a) * r1, Math.sin(a) * r1, -Math.cos(a) * r1, -Math.sin(a) * r1); } if (r0) ring(c, 0, 0, r0); };

// Signs of the field that are neither unit nor enemy (lookup in "So spielst du"): light, the circle that gathers it, arrival, lane, bolt, star.
export const SIGN_GLYPH = {
  light: (c) => poly(c, [0, -11, 7.5, 0, 0, 11, -7.5, 0]),
  cross: (c) => { ring(c, 0, 0, 11.5); line(c, -5, -5, 5, 5); line(c, 5, -5, -5, 5); },
  lane: (c) => { line(c, -12, -6, 12, -6); line(c, -12, 6, 12, 6); poly(c, [-3, -3.5, 3, 0, -3, 3.5], false); },
  bolt: (c) => { ring(c, 5, 0, 4); ring(c, 5, 0, 1.2); line(c, 0, 0, -11, 0); },
  ring: (c) => { for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.arc(0, 0, 11, a, a + 0.22); } poly(c, [0, -4, 2.9, 0, 0, 4, -2.9, 0]); },
  star: (c) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.8 : 11.5; if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); },
};

// Signs of the six values (24 px raster): the shop list uses them, items build on them.
export const VALUE_GLYPH = {
  hp: (c) => heart(c, 1),
  dmg: (c) => star(c, 0, 10),
  speed: (c) => { poly(c, [12, 0, -4, -6, -4, 6]); line(c, -12, -4, -8, -4); line(c, -12, 4, -8, 4); },
  move: (c) => chevrons(c, 2, 8),
  collect: (c) => { ring(c, 0, 0, 10.5); poly(c, [0, -5, 3.6, 0, 0, 5, -3.6, 0]); },
  armor: (c) => shield(c, 1),
};

// Every item has a sign of its own.
export const ITEM_GLYPH = {
  force: (c) => star(c, 0, 11),
  heart: (c) => heart(c, 1),
  spring: (c) => poly(c, [-10, 7, -6, -7, -2, 7, 2, -7, 6, 7, 10, -7], false),
  boots: (c) => chevrons(c, 2, 8),
  magnet: (c) => { c.moveTo(-6.5, 9); c.lineTo(-6.5, -2); c.arc(0, -2, 6.5, Math.PI, 0); c.lineTo(6.5, 9); line(c, -10, 5, -3, 5); line(c, 3, 5, 10, 5); },
  plate: (c) => shield(c, 1),
  glass: (c) => { hexagon(c, 0, 0, 11, 0); poly(c, [-2, -9.5, 2, -3, -3, 1, 1.5, 9.5], false); },
  lead: (c) => { shield(c, 1); shield(c, 0.55); },
  giant: (c) => { heart(c, 1.1); line(c, 0, -2, 0, 4); line(c, -3, 1, 3, 1); },
  rush: (c) => { chevrons(c, 3, 6); line(c, -11, 10.5, 11, 10.5); },
  sprint: (c) => chevrons(c, 3, 7),
  lens: (c) => { ring(c, -2, -2, 8); line(c, 4, 4, 11, 11); },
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

/** Star marks ★★–★★★★: one to three short strokes under the sign (centre at 0/0, 24 px raster). */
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
  // charger: an arrow head with a bar behind it.
  charger: (c, r) => { poly(c, [r * 1.2, 0, -r * 0.35, -r * 0.95, -r * 0.05, 0, -r * 0.35, r * 0.95]); poly(c, [-r * 0.85, -r * 0.7, -r * 0.85, r * 0.7], false); },
  // Werfer: a ring with an open mouth and a bolt in it.
  shooter: (c, r) => { c.moveTo(Math.cos(0.6) * r, Math.sin(0.6) * r); c.arc(0, 0, r, 0.6, TAU - 0.6); ring(c, r * 0.3, 0, r * 0.3); },
  // Rammbock: a heavy wedge with a second wedge inside.
  ram: (c, r) => { poly(c, [r, 0, -r * 0.2, -r * 0.92, -r * 0.85, -r * 0.92, -r * 0.2, 0, -r * 0.85, r * 0.92, -r * 0.2, r * 0.92]); poly(c, [r * 0.42, 0, -r * 0.1, -r * 0.42, -r * 0.1, r * 0.42]); },
  // Elite: a hexagon inside a hexagon.
  elite: (c, r) => { hexagon(c, 0, 0, r, 0); hexagon(c, 0, 0, r * 0.52, Math.PI / 6); },
  // Gegen-Kern: the core of the other side – a hexagon on its point with a second one inside.
  anticore: (c, r) => { hexagon(c, 0, 0, r); hexagon(c, 0, 0, r * 0.46); },
};
export const ENEMY_LINE = { runner: 2, brute: 3.5, swarm: 2.4, divider: 2.2, half: 2, charger: 2.6, shooter: 2.6, ram: 3.5, elite: 3, anticore: 3.5 };

export function hexagon(ctx, x, y, r, rot = -Math.PI / 2) {
  ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
  for (let i = 1; i < 6; i++) ctx.lineTo(x + Math.cos(rot + (i * TAU) / 6) * r, y + Math.sin(rot + (i * TAU) / 6) * r);
  ctx.closePath();
}
