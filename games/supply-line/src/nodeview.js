// ART I3 „Depot als Lampe“ and I1 „Netz-Knoten = Haltestelle“ (Art 05.12.): network nodes are stops on a line plan.
// A brass ring without a tile; the depot carries a lamp in the net light colour of the biome. Lamp on = the depot is in
// the network; off = not linked to the HQ, cut off or jammed. A carrier that leaves or passes the depot lifts its glow
// for CONFIG.anim.depotFlare seconds (no blinking). Depot II: a second ring; every further stage two rivets.
// Other nodes (cableway, signal tower, service hall) keep a small symbol in the middle and a small lamp on top of the
// ring (on while the network reaches them).
// Pure part (isRingNode, nodeLook, lampFill, ringGap) is tested; drawRingNode draws into the box (x, y, s).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';

const N = THEME.role.node;
const TAU = Math.PI * 2;

/** Building types drawn as a ring node (ART I1 „Netz-Knoten“). */
export const RING_NODES = new Set(['depot', 'cableway', 'signal', 'servicehall']);

export function isRingNode(type) {
  return RING_NODES.has(type);
}

/**
 * POLISH 5 „Gleiches sieht gleich aus“: the outline that tells a node apart before its symbol does (pure).
 * depot = smooth ring with the lamp in the middle, servicehall = cog ring, cableway = cable through the tile with two
 * pulleys, signal = smooth ring with its mast symbol. null for other buildings.
 */
export function nodeOutline(type) {
  if (!isRingNode(type)) return null;
  return type === 'servicehall' ? 'cog' : type === 'cableway' ? 'cable' : 'ring';
}

/**
 * Look of one node at this moment (pure). online = the network reaches it (net.depotById), flareAt = the last time a
 * carrier left or passed it (seconds, view clock) or undefined. shift (ART J1, shiftview.js): the endless look – the glow
 * × its `light` factor, capped at its `nodeMax` (deep night 0.34). Returns { on, glowA, level }.
 */
export function nodeLook(b, online, now = 0, flareAt = undefined, shift = null) {
  const on = !!online && !(b?.jam > 0);
  const flare = on && flareAt !== undefined && now - flareAt >= 0 && now - flareAt < CONFIG.anim.depotFlare;
  const base = flare ? N.flareA : N.glowA;
  const glowA = shift && !shift.calm ? Math.min(shift.nodeMax, base * shift.light) : Math.min(N.glowMax, base);
  return { on, glowA: on ? glowA : 0, level: b?.level ?? 1 };
}

/** Colour of the lit lamp after blending lampA over the ring fill: [r, g, b] 0..255 (A1 check in the tests). */
export function lampFill(hex) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex);
  const f = p(N.fill);
  return a.map((v, i) => v * N.lampA + f[i] * (1 - N.lampA));
}

/** Ways end at the ring edge (ART I3): half the ring diameter in tiles for a ring node, null otherwise. */
export function ringGap(type) {
  return isRingNode(type) ? N.r : null;
}

// Pre-rendered glow per colour (ART I3: radial fade, drawn with globalAlpha = look.glowA).
const glows = new Map();
function glowSprite(color) {
  let g = glows.get(color);
  if (g !== undefined) return g;
  g = null;
  if (typeof document !== 'undefined') {
    const px = 64;
    g = document.createElement('canvas');
    g.width = g.height = px;
    const c = g.getContext('2d');
    const grad = c.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color + '99');
    grad.addColorStop(1, color + '00');
    c.fillStyle = grad;
    c.fillRect(0, 0, px, px);
  }
  glows.set(color, g);
  return g;
}

/**
 * Draws a ring node into the box (x, y, s). look = nodeLook(...) (an icon passes { on: true, glowA: N.glowA, level: 1 }),
 * lamp = net light colour of the biome, edge = { color, width (px), snow (bool) } for the A2 edge light or snow edge.
 */
export function drawRingNode(ctx, type, x, y, s, look, lamp, edge = null, symbol = null) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const r = N.r * s;
  const a0 = ctx.globalAlpha;
  const level = look.level ?? 1;
  const depot = type === 'depot';
  // glow under the ring (depot only; II reaches further)
  if (depot && look.on && look.glowA > 0) {
    const g = glowSprite(lamp);
    if (g) {
      const gr = (level >= 2 ? N.glow2R : N.glowR) * s;
      ctx.globalAlpha = a0 * look.glowA;
      ctx.drawImage(g, cx - gr, cy - gr, gr * 2, gr * 2);
      ctx.globalAlpha = a0;
    }
  }
  // Depot II and up: a thin outer ring; from III two rivets per further stage on it
  if (level >= 2) {
    const r2 = N.ring2R * s;
    ctx.globalAlpha = a0 * N.ring2A * (look.on ? 1 : N.offRingA);
    ctx.strokeStyle = N.ring;
    ctx.lineWidth = Math.max(1, N.ring2W * s);
    ctx.beginPath(); ctx.arc(cx, cy, r2, 0, TAU); ctx.stroke();
    ctx.globalAlpha = a0;
    ctx.fillStyle = N.rivet;
    for (let j = 0; j < level - 2; j++) {
      for (const side of [-1, 1]) { // a pair left and right of the top
        const a = -Math.PI / 2 + side * (0.5 + j * 0.35);
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, N.rivetR * s, 0, TAU); ctx.fill();
      }
    }
  }
  const outline = nodeOutline(type);
  const ringA = a0 * (look.on ? 1 : N.offRingA);
  if (outline === 'cog') cogTeeth(ctx, cx, cy, r, s, ringA);
  if (outline === 'cable') cableThrough(ctx, x, cx, cy, r, s, ringA);
  // the ring
  ctx.fillStyle = N.fill;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = a0 * (look.on ? 1 : N.offRingA);
  ctx.strokeStyle = N.ring;
  ctx.lineWidth = Math.max(1.5, N.ringW * s);
  ctx.beginPath(); ctx.arc(cx, cy, r - (N.ringW * s) / 2, 0, TAU); ctx.stroke();
  ctx.globalAlpha = a0;
  if (edge) {
    ctx.beginPath();
    if (edge.snow) ctx.arc(cx, cy, r, (200 * Math.PI) / 180, (340 * Math.PI) / 180);
    else ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 1.7);
    ctx.strokeStyle = edge.color; ctx.lineWidth = Math.max(0.5, edge.width); ctx.stroke();
  }
  if (depot) {
    // the lamp: on in the biome colour, off dark brown
    ctx.globalAlpha = a0 * (look.on ? N.lampA : 1);
    ctx.fillStyle = look.on ? lamp : N.off;
    ctx.beginPath(); ctx.arc(cx, cy, N.lampR * s, 0, TAU); ctx.fill();
    ctx.globalAlpha = a0;
    return;
  }
  // other nodes: their symbol (Ø ≤ 0.30) and a small lamp on top of the ring
  (symbol ?? cablewaySymbol)(ctx, cx, cy, N.symbolR * s, r);
  ctx.globalAlpha = a0 * (look.on ? N.lampA : 1);
  ctx.fillStyle = look.on ? lamp : N.off;
  ctx.beginPath(); ctx.arc(cx, cy - r, N.topLampR * s, 0, TAU); ctx.fill();
  ctx.globalAlpha = a0;
}

/** Service hall outline: N.teeth brass teeth around the ring (a cog), drawn under the ring. */
function cogTeeth(ctx, cx, cy, r, s, alpha) {
  const a0 = ctx.globalAlpha;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = N.ring;
  ctx.lineWidth = N.toothW * s;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (let i = 0; i < N.teeth; i++) {
    const a = (i / N.teeth) * TAU + Math.PI / N.teeth;
    const c = Math.cos(a), d = Math.sin(a);
    ctx.moveTo(cx + c * r * 0.85, cy + d * r * 0.85);
    ctx.lineTo(cx + c * (r + N.toothOut * s), cy + d * (r + N.toothOut * s));
  }
  ctx.stroke();
  ctx.globalAlpha = a0;
}

/** Cableway outline: the cable runs through the whole tile at the gondola height, a pulley on each side of the ring. */
function cableThrough(ctx, x, cx, cy, r, s, alpha) {
  const a0 = ctx.globalAlpha;
  const y = cy - N.symbolR * s * 0.45;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = N.cable;
  ctx.lineWidth = Math.max(1, N.cableW * s);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y); ctx.stroke();
  for (const side of [-1, 1]) {
    const px = cx + side * r;
    ctx.fillStyle = N.ring;
    ctx.beginPath(); ctx.arc(px, y, N.pulleyR * s, 0, TAU); ctx.fill();
    ctx.fillStyle = N.hub;
    ctx.beginPath(); ctx.arc(px, y, N.pulleyR * s * 0.4, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = a0;
}

/** Cableway: cable across the ring and a small brass gondola (k = half the symbol size, r = ring radius). */
function cablewaySymbol(ctx, cx, cy, k, r) {
  const s = k / N.symbolR;
  ctx.strokeStyle = N.cable;
  ctx.lineWidth = Math.max(1, s * N.cableW);
  ctx.beginPath(); ctx.moveTo(cx - r * 0.82, cy - k * 0.45); ctx.lineTo(cx + r * 0.82, cy - k * 0.45); ctx.stroke();
  ctx.strokeStyle = N.ring;
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath(); ctx.moveTo(cx, cy - k * 0.45); ctx.lineTo(cx, cy - k * 0.1); ctx.stroke();
  ctx.fillStyle = N.ring;
  ctx.beginPath(); ctx.roundRect(cx - k * 0.7, cy - k * 0.1, k * 1.4, k * 0.95, k * 0.2); ctx.fill();
  ctx.fillStyle = N.fill;
  ctx.fillRect(cx - k * 0.5, cy + k * 0.05, k * 0.4, k * 0.32);
  ctx.fillRect(cx + k * 0.1, cy + k * 0.05, k * 0.4, k * 0.32);
}
