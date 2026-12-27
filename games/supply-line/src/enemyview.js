// Enemy bodies (moved out of render.js, Code-Atlas Scheibe 3a, 09.12.): runners, beetles, flyers, net foes and the
// boss bodies. render.js draws the passes and sets the look of the frame with setEnemyLook (heading of an air ship,
// the day plate's flyer look); ui.js draws the wave preview icons with drawEnemyShape.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { stamp } from './stamp.js';
import { drawFoeSign } from './pieceview.js';

const TAU = Math.PI * 2;

// ART B3.5: heading of the air ship being drawn (1 = bow to the east, -1 = west); set by drawEnemies per ship.
let shipDir = 1;
// ART Q2: the day plate's flyer look (biome.air: contour and a ground shadow to the bottom right), set by drawEnemies.
let dayAir = null;
// ART V1: the next flyer tumbles (Probe „Sperrfeuer“) – grey cloth, blinking edge; set by drawEnemies per flyer.
let singed = false;

/**
 * ART E3.3 boss body (colossus, leviathan): heavy shadow, dark contour around a metal rim (copper / brass – only
 * bosses have one), armoured dome with rivets, a glowing eye that pulses with the step. Colossus: 3 plates across
 * like a big beetle. Leviathan: a crest of 3 brass spikes in the middle of the dome. r = body radius in px.
 */
function drawBossBody(ctx, type, x, y, r, phase, shadow) {
  const c = THEME.enemies[type];
  const B = THEME.boss;
  const T = r / CONFIG.enemies[type].radius;
  const pulse = Math.sin(phase * 5);
  const step = pulse * r * 0.08;
  const cy = y + step;
  const rx = r * 1.05;
  const ry = r * 0.95;
  const rim = B.rim[type];
  if (shadow) {
    ctx.fillStyle = B.shadow.color;
    ctx.globalAlpha *= B.shadow.alpha;
    ctx.beginPath(); ctx.ellipse(x + B.shadow.dx * T, y + B.shadow.dy * T, rx * B.shadow.scale, ry * B.shadow.scale, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha /= B.shadow.alpha;
  }
  // contour (outside) → metal rim → body: filled rings, no stroke overlap
  ctx.fillStyle = B.outline;
  ctx.beginPath(); ctx.ellipse(x, cy, rx + rim.w + B.outlineW, ry + rim.w + B.outlineW, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rim.color;
  ctx.beginPath(); ctx.ellipse(x, cy, rx + rim.w, ry + rim.w, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = c.body;
  ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, TAU); ctx.fill();
  ctx.lineCap = 'round';
  if (type === 'colossus') {
    // 3 armour plates across, gently bowed (the beetle's plate lines, bigger)
    ctx.strokeStyle = B.plates.color;
    ctx.lineWidth = Math.max(B.plates.w, r * 0.06);
    ctx.beginPath();
    for (const k of B.plates.rows) {
      const py = cy + k * r;
      const half = Math.sqrt(Math.max(0, 1 - k * k)) * rx * 0.78;
      ctx.moveTo(x - half, py + r * 0.06); ctx.quadraticCurveTo(x, py - r * 0.14, x + half, py + r * 0.06);
    }
    ctx.stroke();
  }
  ctx.fillStyle = c.plate;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.78, r * 0.07, 0, TAU); ctx.fill();
  }
  if (type === 'leviathan') {
    // crest: 3 spikes side by side across the dome, middle one on the centre line
    const C = B.crest;
    const h = C.height * T;
    const half = (C.base * r) / 2;
    const by = cy - r * 0.22;
    ctx.fillStyle = C.color;
    ctx.strokeStyle = B.outline;
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < C.spikes; i++) {
      const sx = x + (i - (C.spikes - 1) / 2) * C.spread * r;
      const tall = i === (C.spikes - 1) / 2 ? 1.25 : 1;
      ctx.moveTo(sx - half, by); ctx.lineTo(sx, by - h * tall - half * 0.6); ctx.lineTo(sx + half, by); ctx.closePath();
    }
    ctx.fill(); ctx.stroke();
  }
  // eye: glow Ø 0.4 tiles pulses with the step, core in front (lower half of the dome)
  const ey = cy + r * 0.2;
  const a0 = ctx.globalAlpha;
  ctx.fillStyle = c.core;
  ctx.globalAlpha *= B.eye.alpha[0] + (B.eye.alpha[1] - B.eye.alpha[0]) * (0.5 + 0.5 * pulse);
  ctx.beginPath(); ctx.arc(x, ey, B.eye.r * T, 0, TAU); ctx.fill();
  ctx.globalAlpha = a0;
  ctx.beginPath(); ctx.arc(x, ey, r * 0.2, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt';
}

/**
 * ART M1 (Art 07.12.): body of the runner and of the shield bearer as a wind-up automaton – a dark face disc with a
 * red rim (red was the biggest area on the map), a brass eye and a brass key on top that turns with `phase`
 * (CONFIG.anim.windup). Pure drawing, no state.
 */
function windupKey(ctx, c, x, y, r, phase) {
  const W = CONFIG.anim.windup;
  // the key stands behind the head: it is drawn first
  if (r >= W.minKeyPx && c.key) {
    const a = phase * W.keyTurns * TAU;
    const kr = r * W.keyR;
    const kw = Math.max(1, r * W.keyW);
    const ky = y + r * W.keyDy;
    ctx.strokeStyle = c.key; // no save/restore per enemy (D3): the head sets its own style after the key
    ctx.lineWidth = kw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.75); ctx.lineTo(x, ky); // the shaft into the head
    // two wings of the key, turning (seen from the front they only grow narrower)
    const cos = Math.cos(a);
    for (let k = 1; k >= -1; k -= 2) {
      ctx.moveTo(x, ky);
      ctx.lineTo(x + k * kr * cos, ky - kr * 0.5);
      ctx.lineTo(x + k * kr * cos, ky + kr * 0.5);
      ctx.lineTo(x, ky);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
}

/** ART M1: the still head of the wind-up body (rim, face disc, eye) – drawn over the key. */
function windupFace(ctx, c, x, y, r) {
  const W = CONFIG.anim.windup;
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = Math.max(1.5, r * 0.15);
  ctx.fillStyle = c.body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c.face;
  ctx.beginPath(); ctx.arc(x, y, r * (1 - W.rim), 0, TAU); ctx.fill();
  ctx.fillStyle = c.eye;
  ctx.beginPath(); ctx.arc(x, y + r * W.eyeDy, r * W.eye, 0, TAU); ctx.fill();
}

// D3 Leistung, Scheibe 3 (16.12.): the still part of a common body (no phase in it) is a stamp (stamp.js): one
// drawImage instead of 3–7 vector calls per enemy and frame. Moving parts (legs, key, wings, propeller) stay vectors
// in the same order. Stamps are on only in the enemy pass (enemypass.js); icons, falls and zooming draw vectors.
const still = { type: '', c: null, r: 0, m: 0 }; // the body paintStill draws (no closure per enemy)
const stillKeys = new Map(); // type -> { r, air, key } (no new key string per enemy and frame)

/** Margin around the centre that holds the still part (world px): shield plate, flyer shadow, outline. */
const stillMargin = (type, r) => (type === 'flyer' ? r * 3 : r * 1.5 + 2);

function stillKey(type, r) {
  let k = stillKeys.get(type);
  if (!k || k.r !== r || k.air !== dayAir) {
    const D = type === 'flyer' && dayAir;
    k = { r, air: dayAir, key: `e|${type}|${r}|${D ? `${D.outline}|${D.outlineW}|${D.shadowA}|${D.shadow}` : ''}` };
    stillKeys.set(type, k);
  }
  return k.key;
}

function drawStill(ctx, type, c, x, y, r) {
  const m = stillMargin(type, r);
  still.type = type; still.c = c; still.r = r; still.m = m;
  stamp(ctx, stillKey(type, r), x - m, y - m, 2 * m, 2 * m, paintStill);
}

function paintStill(g, ox, oy) {
  stillBody(g, still.type, still.c, ox + still.m, oy + still.m, still.r, true);
}

/** The still part of a body centred at (x, y). shadow: the flyer's ground shadow; phase: its blinking edge when singed. */
function stillBody(ctx, type, c, x, y, r, shadow, phase = 0) {
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = Math.max(1.5, r * 0.15);
  if (type === 'swarm') {
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.8, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.8, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (type === 'flyer') {
    // flyer: propeller rhombus (ART.md) with a soft shadow below
    const D = dayAir;
    if (shadow && D) { // ART Q2: by day the shadow lies on the meadow to the bottom right, in the outline colour
      const t = r / CONFIG.enemies.flyer.radius;
      ctx.fillStyle = D.outline;
      ctx.globalAlpha *= D.shadowA;
      ctx.beginPath(); ctx.ellipse(x + D.shadow[0] * t, y + D.shadow[1] * t + r * 0.3, r * 0.9, r * 0.45, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha /= D.shadowA;
    } else if (shadow) {
      ctx.fillStyle = THEME.shade;
      ctx.globalAlpha *= 0.3;
      ctx.beginPath(); ctx.ellipse(x, y + r * 1.4, r * 0.8, r * 0.25, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha /= 0.3;
    }
    if (D) { ctx.strokeStyle = D.outline; ctx.lineWidth = D.outlineW; }
    // ART V1: canvas cloth (grey when singed), contour, then the red leading edge (the two sides at the nose)
    ctx.fillStyle = singed ? c.singed : c.body;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 0.7); ctx.lineTo(x - r, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    const t = r / CONFIG.enemies.flyer.radius; // one tile in px
    ctx.save();
    ctx.lineWidth *= c.edgeW / 1.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c.edge;
    if (singed && Math.floor(phase / c.blink) % 2) ctx.globalAlpha *= c.blinkLow;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y - r); ctx.lineTo(x + r, y); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = c.spine; // the spine along the flight, instead of a brass core
    ctx.lineWidth = c.spineW * t;
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.05 - (c.spineL / 2) * t); ctx.lineTo(x, y - r * 0.05 + (c.spineL / 2) * t); ctx.stroke();
  } else if (type === 'healer') {
    // healer: pale round body with a green cross
    ctx.fillStyle = c.body;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.core;
    ctx.fillRect(x - r * 0.14, y - r * 0.55, r * 0.28, r * 1.1);
    ctx.fillRect(x - r * 0.55, y - r * 0.14, r * 1.1, r * 0.28);
  } else if (type === 'shield') {
    // shield bearer: wind-up head (ART M1) carrying a curved plate in front
    windupFace(ctx, c, x, y, r);
    ctx.strokeStyle = THEME.shieldRing;
    ctx.lineWidth = Math.max(2, r * 0.25);
    ctx.beginPath(); ctx.arc(x, y, r * 1.25, -0.9, 0.9); ctx.stroke();
  } else if (type === 'beetle') {
    // armoured beetle: wide half dome with plate lines (the six short legs move: drawEnemyShape)
    ctx.fillStyle = c.body;
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.25, r * 1.05, r * 0.95, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = c.plate;
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.68); ctx.lineTo(x, y + r * 0.2);
    ctx.moveTo(x - r * 0.75, y - r * 0.15); ctx.quadraticCurveTo(x, y - r * 0.55, x + r * 0.75, y - r * 0.15);
    ctx.stroke();
  } else windupFace(ctx, c, x, y, r); // runner
}

/**
 * ART AK1 (Art 16.12.) „Der Tross trägt seine Beute offen“: a wind-up cart of dark iron (amber lower edge like every
 * ground enemy), two brass-rimmed gear wheels that turn, 3 open crates with bolts in the goods colour, a rope across
 * and the runner's brass key at the rear (ART M1). Side view; the bow points along `shipDir` (set per wagon by
 * enemypass.js). No red, no violet: it costs no ♥.
 */
const GEAR_PTS = 24; // 6 teeth × 4 corners
const CRATES = [-0.62, 0, 0.62]; // x of the 3 crates (× r)
function drawConvoy(ctx, c, x, y, r, phase) {
  const W = CONFIG.anim.windup;
  const line = Math.max(1, r * 0.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(shipDir, 1);
  // key at the rear (against the heading), behind the bed: shaft out of the bed, a bit that turns about the shaft
  if (r >= W.minKeyPx) {
    const cos = Math.cos(phase * W.keyTurns * TAU);
    const kx = -r * 1.1;
    const ky = r * 0.22;
    const kh = r * 0.35 * cos;
    ctx.strokeStyle = c.brass;
    ctx.lineWidth = Math.max(1, r * W.keyW);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 1.0, ky); ctx.lineTo(kx, ky);
    for (let k = 1; k >= -1; k -= 2) {
      ctx.moveTo(kx, ky); ctx.lineTo(kx - r * 0.06, ky + k * kh); ctx.lineTo(kx + r * 0.06, ky + k * kh); ctx.lineTo(kx, ky);
    }
    ctx.stroke();
  }
  // two gear wheels (Ø 0.7 r, 6 teeth), turning like the old spokes
  const roll = phase * 6;
  ctx.fillStyle = c.wheel;
  ctx.strokeStyle = c.brass;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const k of [-0.55, 0.55]) {
    const wx = k * r;
    const wy = r * 0.5;
    for (let i = 0; i < GEAR_PTS; i++) {
      const a = roll + (i / GEAR_PTS) * TAU;
      const rad = r * (i % 4 < 2 ? 0.35 : 0.27);
      if (i) ctx.lineTo(wx + Math.cos(a) * rad, wy + Math.sin(a) * rad);
      else ctx.moveTo(wx + Math.cos(a) * rad, wy + Math.sin(a) * rad);
    }
    ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
  // crates first (they stand on the bed), each with 3 bolts sticking out
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = line;
  ctx.lineJoin = 'round';
  ctx.fillStyle = c.crate;
  for (const k of CRATES) {
    const top = k ? -r * 0.4 : -r * 0.54;
    ctx.fillRect(k * r - r * 0.3, top, r * 0.6, r * 0.42 - top);
    ctx.strokeRect(k * r - r * 0.3, top, r * 0.6, r * 0.42 - top);
  }
  ctx.strokeStyle = c.bolt;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const k of CRATES) {
    const top = k ? -r * 0.4 : -r * 0.54;
    for (const b of [-0.14, 0, 0.14]) {
      const bx = k * r + b * r;
      ctx.moveTo(bx, top + r * 0.04); ctx.lineTo(bx + r * 0.12, top - r * 0.27);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = c.rope;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-r * 0.95, -r * 0.2); ctx.quadraticCurveTo(0, -r * 0.34, r * 0.95, -r * 0.2); ctx.stroke();
  // iron bed: outline, amber lower edge, a faint light on top
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = line;
  ctx.fillStyle = c.body;
  ctx.fillRect(-r * 1.05, r * 0.02, r * 2.1, r * 0.42);
  ctx.strokeRect(-r * 1.05, r * 0.02, r * 2.1, r * 0.42);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = c.edge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.05, r * 0.43); ctx.lineTo(r * 1.05, r * 0.43); ctx.stroke();
  ctx.strokeStyle = c.light;
  ctx.globalAlpha *= c.lightA;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-r * 1.0, r * 0.06); ctx.lineTo(r * 1.0, r * 0.06); ctx.stroke();
  ctx.restore();
}

/** Types with a still part as stamp: the moving parts are drawn by drawEnemyShape around it. */
const BEETLE_LEGS = [-0.6, 0, 0.6]; // x of the three leg pairs (× r)
const STILL = new Set(['swarm', 'flyer', 'healer', 'shield', 'beetle', 'runner']);

/**
 * Enemy silhouette centred at (x, y) with radius r (also used for wave-preview icons).
 * shadow false: air enemies without their ground shadow (a falling flyer draws its shadow on the ground itself).
 */
export function drawEnemyShape(ctx, type, x, y, r, phase = 0, flash = 0, shadow = true) {
  const c = THEME.enemies[type];
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = Math.max(1.5, r * 0.15);
  if (!singed && drawFoeSign(ctx, type, x, y, r, phase, type === 'convoy' || type === 'airship' ? shipDir : 1, shadow)) {
    // look „Die Feldkarte“: an ink figure with a red or violet wash; the shapes below stay until the pictures are in
  } else if (STILL.has(type)) {
    if (type === 'swarm') { // wings behind the body
      const w = r * (1.1 + Math.sin(phase * 30) * 0.25);
      ctx.fillStyle = c.wing;
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.2, w, r * 0.45, 0, 0, TAU); ctx.fill();
    } else if (type === 'beetle') { // six short legs behind the dome
      const step = Math.sin(phase * 8) * r * 0.12;
      ctx.strokeStyle = c.core;
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const k of BEETLE_LEGS) {
        const s2 = k === 0 ? -step : step;
        ctx.moveTo(x + k * r, y + r * 0.2); ctx.lineTo(x + k * r * 1.3 + s2, y + r * 0.75);
      }
      ctx.stroke();
      ctx.lineCap = 'butt';
    } else if (type === 'runner') { // runner: round automaton with two little legs
      const step = Math.sin(phase * 10) * r * 0.25;
      ctx.strokeStyle = c.body;
      ctx.lineWidth = Math.max(1.5, r * 0.22);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.35, y + r * 0.6); ctx.lineTo(x - r * 0.35 + step, y + r * 1.15);
      ctx.moveTo(x + r * 0.35, y + r * 0.6); ctx.lineTo(x + r * 0.35 - step, y + r * 1.15);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
    if (type === 'runner' || type === 'shield') windupKey(ctx, c, x, y, r, phase);
    if (type === 'flyer' && (singed || !shadow)) stillBody(ctx, type, c, x, y, r, shadow, phase); // blinking edge, falls: vectors
    else drawStill(ctx, type, c, x, y, r);
    if (type === 'flyer') {
      const spin = Math.sin(phase * 25);
      ctx.fillStyle = c.wing;
      ctx.beginPath(); ctx.ellipse(x, y - r * 1.05, r * 1.1 * Math.abs(spin) + r * 0.15, r * 0.14, 0, 0, TAU); ctx.fill();
    }
  } else if (type === 'colossus' || type === 'leviathan') {
    drawBossBody(ctx, type, x, y, r, phase, shadow);
  } else if (type === 'airship') {
    // ART B3.5: a cigar (1.2 × 0.5 tiles = 2.6 × 1.1 r) with a round bow ahead, 3 plate lines along it, a cross of
    // 4 fins at the tail and the widest shadow in the game (+0.40 | +0.50 tiles = it flies highest). Rocks ±3°.
    const B = CONFIG.anim.fx.air;
    const L = r * 1.3;
    const H = r * 0.54;
    const T = r / CONFIG.enemies.airship.radius;
    if (shadow) {
      ctx.fillStyle = THEME.shade;
      ctx.globalAlpha *= 0.25;
      ctx.beginPath(); ctx.ellipse(x + B.shipShadow[0] * T, y + B.shipShadow[1] * T, L, H, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha /= 0.25;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((B.rock * Math.PI) / 180) * Math.sin(phase * TAU * B.rockHz));
    ctx.scale(shipDir, 1);
    // tail cross: 4 fins on the diagonals, the forward ones tuck under the hull
    const fin = 0.18 * T;
    ctx.fillStyle = c.fin;
    ctx.beginPath();
    for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const bx = -L * 0.82;
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + dx * fin * 0.9 - fin * 0.25, dy * fin * 0.9 + dy * H * 0.35);
      ctx.lineTo(bx + dx * fin * 0.9 + fin * 0.15, dy * fin * 0.9 + dy * H * 0.35);
      ctx.closePath();
    }
    ctx.fill(); ctx.stroke();
    // gondola under the middle
    ctx.fillStyle = c.core;
    ctx.fillRect(-r * 0.3, H * 0.55, r * 0.6, r * 0.22);
    // hull: round bow (+x), tapering tail (-x)
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, L, H, 0, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(-L * 0.55, H, -L, H * 0.3);
    ctx.lineTo(-L, -H * 0.3);
    ctx.quadraticCurveTo(-L * 0.55, -H, 0, -H);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = c.plate;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const k of [-0.5, 0, 0.5]) {
      const span = Math.sqrt(1 - k * k) * 0.85;
      ctx.moveTo(-L * span * 0.9, k * H); ctx.lineTo(L * span, k * H);
    }
    ctx.stroke();
    ctx.restore();
  } else if (type === 'convoy') {
    drawConvoy(ctx, c, x, y, r, phase);
  } else if (type === 'saboteur') {
    // SL-052 (ART E1): pointed triangle, point to the front (up); the pincer is drawn by netfoes.js towards its target
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r * 0.85, y + r * 0.8); ctx.lineTo(x - r * 0.85, y + r * 0.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.core;
    ctx.beginPath(); ctx.arc(x, y + r * 0.15, r * 0.26, 0, TAU); ctx.fill();
  } else if (type === 'sapper') {
    // SL-052 Sappeur (ART E1): flat half dome, straight side in front (up) with a drill cone and 3 running grooves
    const turn = (phase * 3) % 1;
    ctx.fillStyle = c.core;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y - r * 0.2); ctx.lineTo(x, y - r * 1.15); ctx.lineTo(x + r * 0.42, y - r * 0.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = c.plate;
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const k = (i + turn) / 3; // 0 = base, 1 = tip
      const yy = y - r * 0.2 - k * r * 0.95;
      const half = r * 0.42 * (1 - k);
      ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy - r * 0.08);
    }
    ctx.stroke();
    ctx.strokeStyle = THEME.outline;
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.fillStyle = c.body;
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.2, r * 1.05, r * 0.9, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.core;
    ctx.beginPath(); ctx.arc(x, y + r * 0.2, r * 0.2, 0, TAU); ctx.fill();
  } else if (type === 'jammer') {
    // SL-052 Störsender (ART E1): circle with an upright antenna and a ball on top; the ring is drawn by netfoes.js
    ctx.fillStyle = c.body;
    ctx.beginPath(); ctx.arc(x, y + r * 0.1, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = c.core;
    ctx.lineWidth = Math.max(1.5, r * 0.14);
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.2); ctx.lineTo(x, y - r * 1.25); ctx.stroke();
    ctx.fillStyle = c.core;
    ctx.beginPath(); ctx.arc(x, y - r * 1.3, r * 0.22, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + r * 0.25, r * 0.28, 0, TAU); ctx.fill();
  }
  if (flash > 0) {
    ctx.save();
    ctx.globalAlpha = flash * 0.5; // ART F3: body mixed 50 % with steam white
    ctx.fillStyle = THEME.flash;
    ctx.beginPath(); ctx.arc(x, y, r * 1.05, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/**
 * Look of the next bodies: ship = heading of the air ship (1 east, -1 west), air = biome.air of the day plate or null,
 * tumble = the next flyer is singed (ART V1).
 */
export function setEnemyLook({ ship, air, tumble } = {}) {
  if (ship !== undefined) shipDir = ship;
  if (air !== undefined) dayAir = air;
  if (tumble !== undefined) singed = tumble;
}
