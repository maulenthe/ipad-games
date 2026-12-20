// The wall under the finger: fixed corners and a live end that follows the finger 1:1.
// View state only – reads the game state, never changes it. The build runs through applyAction('buildWallPath').
import { CONFIG } from './config.js';
import { screenToWorld } from './engine/camera.js';
import { planWallLine, shortReason, wallCost } from './sim/wall-line.js';
import { edgePoint, snapWallPoint } from './sim/wall-snap.js';

const D = CONFIG.placement.wallLine;
const reachOf = (cam) => Math.max(D.snap, D.fingerSnap / cam.zoom);
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/** Finger down at screen (sx, sy): the wall starts there, or at the wall end, gate post or building it touches. */
export function beginDraft(state, cam, sx, sy) {
  const p = snapWallPoint(state, screenToWorld(cam, sx, sy), null, null, reachOf(cam));
  return { pts: [{ x: p.x, y: p.y }], anchor: p.centre ?? null, ref: p.ref ?? null, end: p, finger: { x: sx, y: sy },
    reason: null, why: null, fixedCost: 0, fixedLength: 0, cost: 0, length: 0, cornerAt: -1, snapAt: -1 };
}

function fix(draft, point, cost, now) {
  const from = draft.pts.at(-1);
  draft.ref = Math.atan2(point.y - from.y, point.x - from.x);
  draft.fixedCost += cost;
  draft.fixedLength += dist(from, point);
  draft.pts.push({ x: point.x, y: point.y });
  draft.cornerAt = now;
}

/** Finger at screen (sx, sy): the live end, its snap, length, price and (when it cannot stand) the reason in three words. */
export function moveDraft(state, cam, draft, sx, sy, now = 0) {
  const raw = screenToWorld(cam, sx, sy);
  const reach = reachOf(cam);
  draft.finger.x = sx; draft.finger.y = sy;
  // A wall from a building leaves it on the side of the finger.
  if (draft.anchor && draft.pts.length === 1) draft.pts[0] = edgePoint(draft.anchor, raw);
  let from = draft.pts.at(-1);
  let end = snapWallPoint(state, raw, from, draft.ref, reach);
  const left = { ...state, gold: state.gold - draft.fixedCost };
  let length = dist(from, end);
  // Longer than one wall may be: a corner on the way, so the wall keeps following the finger.
  let plan = null;
  if (length > D.maxLength) {
    const k = D.maxLength / length;
    const corner = { x: from.x + (end.x - from.x) * k, y: from.y + (end.y - from.y) * k };
    const piece = planWallLine(left, from, corner, true);
    if (piece.reason) plan = piece; // what stops the wall on the way, not its length
    else if (draft.pts.length <= D.maxCorners) {
      fix(draft, corner, piece.cost, now);
      left.gold -= piece.cost;
      from = draft.pts.at(-1);
      end = snapWallPoint(state, raw, from, draft.ref, reach);
      length = dist(from, end);
    }
  }
  if (!plan && (length >= 1 || draft.pts.length === 1)) plan = planWallLine(left, from, end, true);
  if (end.snap !== draft.end.snap || (end.snap && end.snap !== 'angle' && dist(end, draft.end) > 1)) draft.snapAt = now;
  draft.end = end;
  draft.reason = plan?.reason ? shortReason(plan.reason) : null;
  draft.why = plan?.reason ?? null; // the full sentence, for the toast after the finger lifts
  draft.length = draft.fixedLength + length;
  draft.cost = draft.fixedCost + (plan ? plan.cost ?? wallCost(state, length) : 0);
  return draft;
}

/** The finger rests: the live end becomes a corner when the piece can stand. Returns true when a corner was set. */
export function holdDraft(state, draft, now = 0) {
  if (draft.reason || draft.pts.length > D.maxCorners) return false;
  const from = draft.pts.at(-1);
  if (dist(from, draft.end) < D.minLength) return false;
  fix(draft, draft.end, draft.cost - draft.fixedCost, now);
  return true;
}

/** Finger up: the points of the drawn wall. A last piece that is red or too short to stand is left out; null when no piece is left. */
export function draftPoints(draft) {
  const pts = draft.pts.map(({ x, y }) => ({ x, y }));
  if (!draft.reason && dist(pts.at(-1), draft.end) >= D.minLength) pts.push({ x: draft.end.x, y: draft.end.y });
  return pts.length > 1 ? pts : null;
}
