// Map signs by day: attack badges, new roads, ways around walls, the mage tower's weakest point.
// Every sign goes through drawBadge, which keeps signs from covering each other (freeRow). Draws only.
import { CONFIG } from './config.js';
import { THEME, alpha } from './theme.js';
import { detourCorner, walkersAround } from './sim/detour.js';
import { freeRow, belowCovers, signSpot } from './attack-view.js';
import { byThreat, sideName } from './sim/morning-choice.js';
import { enemySpriteName, loadSprite } from './sprites.js';
import { TEXT } from './texts.js';

const A = THEME.accent;
const TAU = Math.PI * 2;
const signs = []; // signs placed this frame

export const isRoadBarrierSlot = (state, id) => {
  const b = state.slots[id]?.building;
  return b?.type === 'palisade' && !b.ruined;
};

export function createSignPainter(ctx) {
  const faces = Object.fromEntries(Object.keys(CONFIG.enemies).map(type => [type, loadSprite(enemySpriteName(type))]));
  let sheetEdge = Infinity;
  let screen = null;
  const covers = [];
  let hidden = []; // boxes (world units): under an open window an attack sign is not drawn, beside a corner button (`aside`) it steps left
  const lastBadge = [0, 0, 0, 0]; // the world rect of the badge drawn last (a tap on a wall's sign means the wall)
  const attackBoxes = []; // this frame's attack signs as flat world rects [x0, y0, x1, y1, …] (a message steps out of their way)
  /** Call once per frame before the first sign; `edge` = world x where an open side panel starts (signs stay left of it);
   * `view` = { left, bottom } in world units: signs stay right of the left screen edge and above the bottom buttons;
   * `boxes` = HUD boxes over the map as { left, top, right, bottom } in world units (a sign moves below them);
   * `hide` = boxes under which an attack sign is not drawn at all. */
  function beginSigns(edge = Infinity, view = null, boxes = [], hide = []) {
    signs.length = 0; attackBoxes.length = 0; sheetEdge = edge; screen = view; hidden = hide;
    covers.length = 0;
    for (const b of boxes) covers.push(b.left, b.top, b.right, b.bottom);
  }

  /** The way enemies take around a wall: a dashed trail off the road. */
  function strokeDetour(detour, color, z) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 / Math.min(1, z);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    detour.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    const end = detour.pts[detour.pts.length - 1]; const before = detour.pts[detour.pts.length - 2];
    const len = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    drawArrow(end, (end.x - before.x) / len, (end.y - before.y) / len, 16);
  }

  /** By day: around which walls tonight's attackers will walk. Red and "Offen" while that side is not secured; calm once the towers
   * behind it are enough (`safeSides`: road ids the morning card counts as secured). */
  function drawDetours(state, z, gapSlots, safeSides, quiet = false) {
    if (state.phase !== 'day') return;
    for (const { pathId } of state.wave.attacks) {
      for (const wall of state.paths[pathId].walls) {
        if (!wall.detour || !isRoadBarrierSlot(state, wall.slot)) continue;
        const kinds = walkersAround(state, pathId, wall.detour);
        if (!kinds.length) continue;
        const safe = safeSides?.includes(pathId);
        strokeDetour(wall.detour, alpha(safe ? A.calm : A.preview, 0.85), z);
        // The badge sits beyond the far corner of the way, away from the road.
        if (gapSlots.has(wall.slot) || quiet) continue; // the ring wall preview marks this corner with its own sign; while a building is placed the way speaks for itself
        const slot = state.slots[wall.slot];
        const far = detourCorner(slot, wall.detour);
        const out = Math.hypot(far.x - slot.x, far.y - slot.y) || 1;
        const push = 34 / z;
        drawBadge(far.x + (far.x - slot.x) / out * push, far.y + (far.y - slot.y) / out * push, TEXT.signs.around(kinds.map(type => TEXT.enemies[type].plural), safe), z, A.previewText, safe ? A.calm : A.preview);
      }
    }
  }

  /** One sign per attacked side: "Osten", then every kind with its face and number. It stands beside the road, outside the walls. */
  function drawAttackSigns(state, z, hudEdge, attackEdges, out = 0) {
    if (state.phase !== 'day') return;
    const S = THEME.attackSide.sign;
    for (const atk of state.wave.attacks) {
      if (attackEdges.some(edge => edge.pathId === atk.pathId)) continue;
      const path = state.paths[atk.pathId];
      const kinds = byThreat(atk.counts);
      const face = S.face / z; const font = S.font / z; const pad = S.pad / z; const gap = S.gap / z;
      ctx.font = `800 ${font}px ${THEME.font}`;
      ctx.textBaseline = 'middle';
      const name = sideName(state, atk.pathId);
      const nameW = ctx.measureText(name).width;
      const w = pad * 2 + nameW + kinds.reduce((sum, [, n]) => sum + gap + face + ctx.measureText(String(n)).width, 0);
      const h = face + pad * 0.6;
      const right = Math.min(screen.right, sheetEdge - gap);
      const spot = signSpot(state, path, w, h, (p) => ({ x: Math.max(screen.left + w / 2, Math.min(right - w / 2, p.x)),
        y: belowCovers(covers, p.x, Math.min(Math.max(p.y, hudEdge + h / 2), screen.bottom - h / 2), w, h, gap) }), out);
      let { x } = spot;
      const y = freeRow(signs, x, spot.y, w, h, gap, hudEdge);
      // Beside a corner button the sign steps to the left (no button hides a number); under an open window it would stand in a
      // wrong place: it is not drawn until the window is gone.
      const on = (b) => x - w / 2 < b.right + gap && x + w / 2 > b.left - gap && y - h / 2 < b.bottom && y + h / 2 > b.top;
      for (const b of hidden) if (b.aside && on(b)) x = b.left - gap - w / 2;
      if (hidden.some(b => !b.aside && on(b))) continue;
      attackBoxes.push(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
      ctx.fillStyle = THEME.squad.danger;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
      ctx.strokeStyle = A.previewText; ctx.lineWidth = 2.5 / z; ctx.stroke();
      ctx.fillStyle = A.previewText; ctx.textAlign = 'left';
      let cx = x - w / 2 + pad;
      ctx.fillText(name, cx, y); cx += nameW;
      for (const [type, n] of kinds) {
        cx += gap;
        const image = faces[type];
        if (image.complete && image.naturalWidth) ctx.drawImage(image, cx - face * 0.08, y - face * 0.62, face * 1.16, face * 1.16);
        cx += face;
        ctx.fillText(String(n), cx, y);
        cx += ctx.measureText(String(n)).width;
      }
    }
  }

  /** A slowly turning ring on a place the player should look at, with a label. */
  function drawMark(at, now, z, label, color, above = false) {
    const { ink, radius } = THEME.roadMark;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(now * 0.4);
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.fillStyle = alpha(color, 0.12 + 0.06 * Math.sin(now * 3));
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (label) drawBadge(at.x, at.y + (above ? -1 : 1) * (radius + 16 / z), label, z, ink, color);
  }

  function drawArrow(pos, ux, uy, size) {
    const px = -uy; const py = ux;
    ctx.fillStyle = A.preview;
    ctx.beginPath();
    ctx.moveTo(pos.x + ux * size, pos.y + uy * size);
    ctx.lineTo(pos.x - ux * size * 0.4 + px * size * 0.7, pos.y - uy * size * 0.4 + py * size * 0.7);
    ctx.lineTo(pos.x - ux * size * 0.4 - px * size * 0.7, pos.y - uy * size * 0.4 - py * size * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  function drawBadge(x, y, text, z, ink, fill) {
    const fs = 17 / z;
    ctx.font = `700 ${fs}px ${THEME.font}`;
    const w = ctx.measureText(text).width + fs * 1.2;
    const h = fs * 1.8;
    const rx = x, ry = y;
    // QA 14.12.: a sign never hides under an open side panel – it moves to the free edge of the map (the leader line shows where it belongs).
    x = Math.min(x, sheetEdge - w / 2 - THEME.signs.gap / z);
    // QA-like check 14.12.: a hill sign at the screen corner hid half under the build button.
    if (screen) {
      // QA-like check 14.12. (Frostmark): the weak-point sign ran off the right edge of the screen.
      if (screen.right != null) x = Math.min(x, screen.right - w / 2 - THEME.signs.gap / z);
      x = Math.max(x, screen.left + w / 2 + THEME.signs.gap / z);
      y = Math.min(y, screen.bottom - h / 2);
    }
    const covered = belowCovers(covers, x, y, w, h, THEME.signs.gap / z);
    const moved = covered !== y;
    y = freeRow(signs, x, covered, w, h, THEME.signs.gap / z, moved ? covered - h / 2 : -Infinity);
    if (moved) {
      ctx.strokeStyle = alpha(fill, 0.85);
      ctx.lineWidth = 2 / z;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + fs * 0.05);
    lastBadge[0] = x - w / 2; lastBadge[1] = y - h / 2; lastBadge[2] = x + w / 2; lastBadge[3] = y + h / 2;
  }

  return { beginSigns, strokeDetour, drawDetours, drawAttackSigns, drawMark, drawBadge, attackBoxes, lastBadge };
}
