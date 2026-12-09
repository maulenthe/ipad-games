// NK-080 render-only village life: by day the troops drill on the training yard of their barracks,
// and every farm sends a cart of food along the lanes to the nearest barracks (and back empty).
// Draws only, never changes state.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { col, villageLanes, lanePoint } from './landscape.js';
import { villageProps } from './village-props.js';
import { castleProjectLevel } from './sim/campaign.js';

const L = THEME.life;

/** Day places of the troops: rows on the yard of their barracks. Map troop id -> [x, y]; troops without a yard are left out. */
export function drillSpots(state, T) {
  const yards = new Map();
  for (const p of villageProps(state, T)) if (p.kind === 'yard') yards.set(p.slot, p);
  const squads = new Map();
  for (const t of state.troops) {
    if (!yards.has(t.home)) continue;
    if (!squads.has(t.home)) squads.set(t.home, []);
    squads.get(t.home).push(t);
  }
  const spots = new Map();
  for (const [home, squad] of squads) {
    const yard = yards.get(home);
    squad.forEach((t, i) => {
      const row = Math.floor(i / L.row);
      const inRow = Math.min(L.row, squad.length - row * L.row);
      spots.set(t.id, [yard.x + (i % L.row - (inRow - 1) / 2) * L.spacing, yard.y + row * L.rowGap]);
    });
  }
  return spots;
}

/** Small drill motion: a step forward with the spear and back, out of step with the neighbour. */
export function drillOffset(id, now) {
  const k = Math.sin(now * L.drill + id * 1.3);
  return [Math.max(0, k) * L.lunge, -Math.max(0, k) * L.lunge * 0.6];
}

let cartKey = '';
let carts = [];

/** The lane chain from a building up to the keep (lane objects in walking order). */
function chain(byId, id) {
  const out = [];
  for (let l = byId.get(id); l; l = byId.get(l.parent)) out.push(l);
  return out;
}

/** Points along the lanes from one building to another, via their common lane or the keep. */
export function laneRoute(state, fromId, toId) {
  const byId = new Map(villageLanes(state).map((l) => [l.seed, l]));
  const up = chain(byId, fromId);
  const down = chain(byId, toId);
  // Drop the shared part near the keep: the cart turns at the first common building.
  while (up.length && down.length && up[up.length - 1] === down[down.length - 1]) { up.pop(); down.pop(); }
  const raw = [];
  for (const l of up) for (let i = 0; i <= L.cartSteps; i++) raw.push(lanePoint(l, 1 - i / L.cartSteps));
  for (const l of down.reverse()) for (let i = 0; i <= L.cartSteps; i++) raw.push(lanePoint(l, i / L.cartSteps));
  // The cart stays in sight: it starts and stops beside the buildings and drives round the keep's yard, not through it.
  const from = state.slots[fromId]; const to = state.slots[toId];
  const ring = THEME.keep.yard[castleProjectLevel(state)] + L.keepClear;
  const pts = [];
  let lastAngle = null;
  for (const [x, y] of raw) {
    if (Math.hypot(x - from.x, y - from.y) < L.doorClear || Math.hypot(x - to.x, y - to.y) < L.doorClear) continue;
    const ey = y / L.ringFlat; // the yard is drawn as a flat oval
    if (Math.hypot(x, ey) < ring) { lastAngle ??= Math.atan2(ey, x); continue; }
    if (lastAngle !== null) {
      // Arc from where the lane met the ring to where it leaves it, the short way round.
      let d = Math.atan2(ey, x) - lastAngle;
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      const n = Math.ceil(Math.abs(d) * ring / 16);
      for (let i = 0; i <= n; i++) {
        const a = lastAngle + d * i / n;
        pts.push([Math.cos(a) * ring, Math.sin(a) * ring * L.ringFlat]);
      }
      lastAngle = null;
    }
    pts.push([x, y]);
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, len };
}

/** One cart per standing farm (at most L.carts) to its nearest standing barracks. Cached until the village changes. */
export function foodCarts(state) {
  const standing = (type) => state.slots.filter((s) => s.building?.type === type && !s.building.ruined);
  const farms = standing('farm');
  const barracks = standing('barracks');
  const key = villageLanes(state).length + '|' + castleProjectLevel(state) + '|' + farms.map((s) => s.id).join(',') + '|' + barracks.map((s) => s.id + ':' + s.x).join(',');
  if (key === cartKey) return carts;
  cartKey = key;
  carts = [];
  if (!barracks.length) return carts;
  for (const f of farms.slice(0, L.carts)) {
    let best = barracks[0];
    for (const b of barracks) if (Math.hypot(b.x - f.x, b.y - f.y) < Math.hypot(best.x - f.x, best.y - f.y)) best = b;
    const route = laneRoute(state, f.id, best.id);
    if (route.pts.length > 1) carts.push({ farm: f.id, barracks: best.id, ...route });
  }
  return carts;
}

/** Point on a route at distance d, with the heading. */
function along(route, d) {
  const { pts } = route;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const seg = Math.hypot(bx - ax, by - ay);
    if (d <= seg || i === pts.length - 1) {
      const k = seg ? Math.min(1, d / seg) : 0;
      return [ax + (bx - ax) * k, ay + (by - ay) * k, Math.atan2(by - ay, bx - ax)];
    }
    d -= seg;
  }
  return [pts[0][0], pts[0][1], 0];
}

/** Food carts on the lanes by day: full with sacks to the barracks, empty back to the farm. */
export function drawCarts(ctx, state, now, t) {
  if (t >= 0.6) return;
  const fade = 1 - t / 0.6;
  for (const c of foodCarts(state)) {
    const phase = (now * L.cartSpeed / c.len + c.farm * 0.37) % 2;
    const loaded = phase < 1;
    const [x, y, a] = along(c, (loaded ? phase : 2 - phase) * c.len);
    const dir = loaded ? 1 : -1; // the carter walks ahead of the cart
    const hx = Math.cos(a) * dir; const hy = Math.sin(a) * dir;
    oval(ctx, x + 2, y + 4, 10, 3.5, col('hillShade', t, 0.45 * fade));
    // Carter in front, pulling.
    const px = x + hx * 12; const py = y + hy * 9;
    oval(ctx, px + 1.5, py + 3, 3.4, 1.6, col('hillShade', t, 0.4 * fade));
    oval(ctx, px, py - 1, 2.6, 3.6, col('villagerAlt', t, fade));
    oval(ctx, px, py - 6, 1.9, 1.9, col('rockLight', t, fade));
    // Wheels, box, and sacks while loaded.
    oval(ctx, x - 5, y + 2, 2.6, 2.6, col('trunk', t, fade));
    oval(ctx, x + 5, y + 2, 2.6, 2.6, col('trunk', t, fade));
    ctx.globalAlpha = fade;
    ctx.fillStyle = col('stake', t); ctx.fillRect(x - 8, y - 5, 16, 6);
    ctx.fillStyle = col('stakeLight', t); ctx.fillRect(x - 8, y - 5, 16, 1.6);
    ctx.globalAlpha = 1;
    if (loaded) {
      oval(ctx, x - 3.5, y - 7, 3.6, 3, col('field', t, fade));
      oval(ctx, x + 3.5, y - 7, 3.6, 3, col('field', t, fade));
      oval(ctx, x, y - 10, 3.4, 2.8, col('field', t, fade));
    }
  }
}
