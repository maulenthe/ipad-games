// Buildings, towers and enemies as ink signs with one wash per role (look „Die Feldkarte“, ART.md; signs.js, PIECE in
// land-theme.js). Every function returns false while the pictures are missing – then the vector shapes are drawn.
import { THEME } from './theme.js';
import { PIECE } from './land-theme.js';
import { sign, drawSign } from './signs.js';
import { chainsOf, hallKind, CHAIN_OF_TOWER } from './hallview.js';
import { stamp } from './stamp.js';

const TAU = Math.PI * 2;
const OVER = 0.25; // room around a building stamp (share of its size)

export function piecesReady() {
  return sign('hq') !== null;
}

/** The wash of a building on this map: raw sites, laboratory and HQ their own, halls the colours of their chains. */
export function buildingWash(type, mapId) {
  const own = PIECE.building[type];
  if (own) return own;
  return chainsOf(mapId, type).map((c) => THEME.chain[c]).join('|') || PIECE.base;
}

/** HQ, raw sites, halls and the laboratory in the box (x, y, s); lit false = it stands still (the ink pales). */
export function drawBuildingSign(ctx, type, x, y, s, mapId, lit) {
  if (!PIECE.building[type] && !hallKind(type)) return false;
  const wash = buildingWash(type, mapId);
  if (!sign(type, wash)) return false;
  const pad = s * OVER;
  const size = s * (PIECE.size[type] ?? PIECE.sizeOf);
  stamp(ctx, `p|${type}|${wash}|${lit ? 1 : 0}|${s}`, x - pad, y - pad, s + 2 * pad, s + 2 * pad, (g, ox, oy) => {
    const a = g.globalAlpha;
    if (!lit) g.globalAlpha = a * PIECE.idleA;
    drawSign(g, type, wash, ox + pad + s / 2, oy + pad + s * 0.47, size);
    g.globalAlpha = a;
  });
  return true;
}

/** The stone platform of a tower with its stage: ring (I), notched brass ring (II), lamp (III), wreath (IV), pips per path. */
function paintBase(g, cx, cy, s, a, b, wash, lamp) {
  const stage = Math.max(a, b);
  const M = THEME.socket.master;
  g.lineJoin = 'round';
  if (stage >= 2) {
    const n = stage >= 4 ? 16 : 10;
    const R = s * (stage >= 4 ? 0.53 : 0.5);
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const ang = (i / (n * 2)) * TAU;
      const r = i % 2 ? s * 0.44 : R;
      if (i) g.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r); else g.moveTo(cx + r, cy);
    }
    g.closePath();
    g.fillStyle = stage >= 4 ? M.ring : M.brass;
    g.fill();
    g.strokeStyle = PIECE.ink; g.lineWidth = s * 0.02; g.stroke();
  }
  drawSign(g, 'platform', wash, cx, cy, s * 0.96);
  if (stage >= 1) {
    g.strokeStyle = M.brass;
    g.lineWidth = s * 0.035;
    g.beginPath(); g.arc(cx, cy, s * 0.33, 0, TAU); g.stroke();
  }
  if (stage >= 3) {
    g.fillStyle = lamp;
    g.strokeStyle = PIECE.ink; g.lineWidth = s * 0.02;
    g.beginPath(); g.arc(cx + s * 0.36, cy - s * 0.3, s * 0.07, 0, TAU); g.fill(); g.stroke();
  }
  // one pip per stage: path A from the left (triangle), path B from the right (disc)
  const P = PIECE.pip;
  g.strokeStyle = PIECE.ink;
  g.lineWidth = s * 0.018;
  const pip = (ang, disc) => {
    const px = cx + Math.cos(ang) * s * 0.42;
    const py = cy + Math.sin(ang) * s * 0.42;
    const r = s * P.r;
    g.beginPath();
    if (disc) g.arc(px, py, r, 0, TAU);
    else { g.moveTo(px, py - r * 1.3); g.lineTo(px + r * 1.2, py + r * 0.9); g.lineTo(px - r * 1.2, py + r * 0.9); g.closePath(); }
    g.fillStyle = disc ? P.b : P.a;
    g.fill(); g.stroke();
  };
  for (let i = 0; i < a; i++) pip(Math.PI * (0.93 - i * 0.1), false);
  for (let i = 0; i < b; i++) pip(Math.PI * (0.07 + i * 0.1), true);
}

/** A tower: platform with its stage, the weapon turned to `aim`; kick 1 = just fired. dry = a Meisterstück without ammo. */
export function drawTowerSign(ctx, type, x, y, s, ups, aim, kick, lamp, dry) {
  const size = PIECE.weapon[type];
  if (!size) return false;
  const chain = THEME.chain[CHAIN_OF_TOWER[type]];
  const master = Math.max(ups[0], ups[1]) >= 4 && !dry;
  const wash = master ? PIECE.master : PIECE.weaponWash;
  if (!sign(type, wash) || !sign('platform', chain)) return false;
  const cx = x + s / 2;
  const cy = y + s / 2;
  const pad = s * OVER;
  stamp(ctx, `t|${type}|${ups[0]}|${ups[1]}|${s}|${lamp}`, x - pad, y - pad, s + 2 * pad, s + 2 * pad,
    (g, ox, oy) => paintBase(g, ox + pad + s / 2, oy + pad + s / 2, s, ups[0], ups[1], chain, lamp));
  ctx.save();
  ctx.translate(cx, cy);
  if (type !== 'tesla') ctx.rotate(aim + Math.PI / 2);
  drawSign(ctx, type, wash, 0, kick * s * PIECE.recoil, s * size * (1 + PIECE.grow * ups[0]));
  ctx.restore();
  return true;
}

/** The ground wash under a piece instead of a cast shadow. */
export function drawPieceGround(ctx, x, y, s, round) {
  ctx.fillStyle = PIECE.ground;
  ctx.beginPath();
  ctx.ellipse(x + s * 0.54, y + s * (round ? 0.58 : 0.86), s * 0.5, s * (round ? 0.46 : 0.16), 0, 0, TAU);
  ctx.fill();
}

/** An enemy centred at (x, y); it bobs and rocks with its phase. dir -1 = mirrored (carts and air ships to the west). */
export function drawFoeSign(ctx, type, x, y, r, phase, dir, shadow) {
  const wash = PIECE.foe[type];
  if (!wash || !sign(type, wash)) return false;
  const size = r * (PIECE.foeSize[type] ?? PIECE.foeK);
  const air = type === 'flyer' || type === 'airship';
  if (shadow) {
    ctx.fillStyle = PIECE.ground;
    ctx.beginPath(); ctx.ellipse(x + r * (air ? 0.5 : 0.1), y + r * (air ? 1.7 : 1.05), r * (air ? 1.1 : 0.9), r * 0.3, 0, 0, TAU); ctx.fill();
  }
  const slow = type === 'colossus' || type === 'leviathan' || type === 'airship';
  const beat = phase * (slow ? 4 : 9);
  ctx.save();
  ctx.translate(x, y - Math.abs(Math.sin(beat)) * r * (air ? 0.2 : 0.12));
  ctx.rotate(Math.sin(beat) * (slow ? 0.03 : 0.08));
  if (dir < 0) ctx.scale(-1, 1);
  drawSign(ctx, type, wash, 0, 0, size);
  ctx.restore();
  return true;
}
