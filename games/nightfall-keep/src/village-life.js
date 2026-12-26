// NK-080 render-only village life: by day the troops drill on the training yard of their barracks,
// and every farm sends a cart of food along the lanes to the nearest barracks (and back empty).
// NK-109: the people of each house walk to the nearest workplaces, work there, and carry their goods home.
// NK-112: in the morning they step out of their doors; the nearest mend what the night hit; idle people meet at the well.
// Draws only, never changes state.
import { THEME, alpha } from './theme.js';
import { oval, drawPool } from './drawing.js';
import { col, rnd, villageLanes, lanePoint } from './landscape.js';
import { villageProps } from './village-props.js';
import { keepStage } from './sim/keep.js';
import { linkedPairs } from './sim/synergies.js';
import { CONFIG } from './config.js';
import { TEXT } from './texts.js';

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
  const from = state.slots[fromId]; const to = state.slots[toId] ?? { x: 0, y: 0 }; // toId -1: the keep
  const ring = THEME.keep.yard[keepStage(state)] + L.keepClear;
  const pts = [];
  let lastAngle = null;
  // Arc round the yard from where the lane met the ring to the direction of (x, ey), the short way round.
  const arcTo = (x, ey) => {
    let d = Math.atan2(ey, x) - lastAngle;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    const n = Math.ceil(Math.abs(d) * ring / 16);
    for (let i = 0; i <= n; i++) {
      const a = lastAngle + d * i / n;
      pts.push([Math.cos(a) * ring, Math.sin(a) * ring * L.ringFlat]);
    }
    lastAngle = null;
  };
  for (const [x, y] of raw) {
    if (Math.hypot(x - from.x, y - from.y) < L.doorClear || Math.hypot(x - to.x, y - to.y) < L.doorClear) continue;
    const ey = y / L.ringFlat; // the yard is drawn as a flat oval
    if (Math.hypot(x, ey) < ring) { lastAngle ??= Math.atan2(ey, x); continue; }
    if (lastAngle !== null) arcTo(x, ey);
    pts.push([x, y]);
  }
  if (lastAngle !== null && toId !== -1) arcTo(to.x, to.y / L.ringFlat); // the building stands right beside the yard
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, len };
}

/** One cart per standing farm (at most L.carts) to its nearest standing barracks. Cached until the village changes. */
export function foodCarts(state) {
  const standing = (type) => state.slots.filter((s) => s.building?.type === type && !s.building.ruined);
  const farms = standing('farm');
  const barracks = standing('barracks');
  const key = villageLanes(state).length + '|' + keepStage(state) + '|' + farms.map((s) => s.id).join(',') + '|' + barracks.map((s) => s.id + ':' + s.x).join(',');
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

// --- NK-109 villagers ---------------------------------------------------------------------------------------------

/** Workplaces and the prop their people work at (a field, the stumps towards the forest, the ore cart, the stones). */
const SPOT = { farm: 'field', lumber: 'stump', mine: 'ore', mason: 'stones' };
const TUNIC = ['villager', 'villagerAlt', 'villagerMoss'];
let folkKey = '';
let folk = [];

/**
 * The people of the village: L.perHouse per standing house (at most L.villagers). Each goes to one of the
 * nearest standing workplaces (or to the keep when there is none) along the lanes. Cached until the village changes.
 */
export function villagers(state, T) {
  const standing = state.slots.filter((s) => s.building && !s.building.ruined && s.kind !== 'wall');
  const key = keepStage(state) + '|' + standing.map((s) => s.id + s.building.type + s.x + ',' + s.y).join(';');
  if (key === folkKey) return folk;
  folkKey = key;
  folk = [];
  const props = villageProps(state, T);
  const work = standing.filter((s) => SPOT[s.building.type]);
  // NK-111: a pair bonus between home and workplace (house beside farm, mine beside house) shows when the carrier gets home.
  const pairs = linkedPairs(state);
  const pairGold = (h, w) => {
    for (const [a, b] of pairs) {
      const rule = CONFIG.synergies.bonuses[a.building.type];
      if (rule.effect === 'income' && ((a.id === h.id && b.id === w.id) || (a.id === w.id && b.id === h.id))) return rule.amount;
    }
    return 0;
  };
  // NK-112: without work the people meet at the well or the market on the village green (the keep before there is one).
  const green = props.filter((p) => p.kind === 'well' || p.kind === 'market');
  for (const h of standing.filter((s) => s.building.type === 'house')) {
    const near = [...work].sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    for (let k = 0; k < L.perHouse && folk.length < L.villagers; k++) {
      const w = near.length ? near[k % near.length] : null;
      const meet = !w && green.length ? green[(h.id + k) % green.length] : null;
      const route = meet ? straightRoute(h, meet, L.greenClear) : laneRoute(state, h.id, w ? w.id : -1);
      if (route.pts.length < 2) {
        // Close neighbours (or a house beside the keep yard): the lanes are too short, so walk straight across.
        Object.assign(route, straightRoute(h, w ?? { x: 0, y: 0 }, w ? L.doorClear : THEME.keep.yard[keepStage(state)] + L.keepClear));
      }
      const spots = w ? props.filter((p) => p.slot === w.id && p.kind === SPOT[w.building.type]) : [];
      if (spots.length) {
        // Walk off the lane onto the field or to the forest edge; the farthest stump is where he cuts now.
        const p = w.building.type === 'lumber'
          ? spots.reduce((a, b) => (Math.hypot(b.x - w.x, b.y - w.y) > Math.hypot(a.x - w.x, a.y - w.y) ? b : a))
          : spots[(h.id + k) % spots.length];
        const [lx, ly] = route.pts[route.pts.length - 1];
        const end = [p.x + (rnd(h.id, 40 + k) - 0.5) * 10, p.y + 6];
        route.pts.push(end);
        route.len += Math.hypot(end[0] - lx, end[1] - ly);
      }
      const pair = w ? pairGold(h, w) : 0;
      folk.push({ id: folk.length, key: h.id + ':' + k, home: h.id, work: w ? w.id : -1, job: w ? w.building.type : meet ? 'green' : 'keep', pair,
        look: (h.id + k) % TUNIC.length, offset: rnd(h.id, 50 + k), ...route });
    }
  }
  return folk;
}

/** A straight walk from the door of `h` towards `to`, stopping `clear` px short of it. */
function straightRoute(h, to, clear) {
  const d = Math.hypot(to.x - h.x, to.y - h.y) || 1;
  const stop = Math.max(L.doorClear + 10, d - clear);
  const at = (k) => [h.x + (to.x - h.x) / d * k, h.y + (to.y - h.y) / d * k];
  return { pts: [at(L.doorClear), at(stop)], len: stop - L.doorClear };
}

/**
 * Where a villager is at time `now`: 'out' to work, 'work' at the spot, 'back' home with goods, or 'home' (unseen).
 * `d` is the distance from the door along the route (`route`, when it is not his way to work).
 * NK-112 `dawn` ({ at, mends }): after a night everyone starts at home and steps out one by one; a mender first
 * walks to the building hit in the night, hammers there for L.mendTime and comes home, then goes to work as usual.
 */
export function villagerPose(v, now, dawn = null) {
  const walk = v.len / L.walkSpeed;
  const period = 2 * walk + L.workTime + L.homeTime;
  let p = now + v.offset * period;
  if (dawn) {
    p = now - dawn.at - L.dawnDelay - v.offset * L.dawnStagger;
    if (p < 0) return { act: 'home', since: Infinity };
    const m = dawn.mends.get(v.key);
    if (m) {
      const mw = m.len / L.walkSpeed;
      if (p < mw) return walkPose(m, p * L.walkSpeed, 1);
      if (p < mw + L.mendTime) { const [x, y] = m.pts[m.pts.length - 1]; return { act: 'work', job: 'mend', x, y, d: m.len, face: v.id % 2 ? 1 : -1, route: m }; }
      if (p < 2 * mw + L.mendTime) return walkPose(m, m.len - (p - mw - L.mendTime) * L.walkSpeed, -1);
      p -= 2 * mw + L.mendTime;
    }
  }
  p %= period;
  if (p < walk) { const d = p * L.walkSpeed; const [x, y, a] = along(v, d); return { act: 'out', x, y, d, face: Math.cos(a) < 0 ? -1 : 1 }; }
  if (p < walk + L.workTime) { const [x, y] = v.pts[v.pts.length - 1]; return { act: 'work', x, y, d: v.len, face: v.id % 2 ? 1 : -1 }; }
  if (p < 2 * walk + L.workTime) {
    const d = v.len - (p - walk - L.workTime) * L.walkSpeed;
    const [x, y, a] = along(v, d);
    return { act: 'back', x, y, d, face: Math.cos(a) < 0 ? 1 : -1 };
  }
  return { act: 'home', since: p - 2 * walk - L.workTime };
}

/** A mender on his way (dir 1) to the building or back home (dir -1), hammer on the shoulder. */
function walkPose(route, d, dir) {
  const [x, y, a] = along(route, d);
  return { act: 'out', job: 'mend', x, y, d, face: (Math.cos(a) < 0 ? -1 : 1) * dir, route };
}

/**
 * NK-112: who mends what this morning. For each building hit in the night that still stands (most damage first),
 * the nearest free villager walks there – to his own house, he just steps out of the door. At most L.menders.
 * Map villager key -> route { slot, pts, len }.
 */
export function mendRoutes(state, folk) {
  const out = new Map();
  for (const row of state.report?.damagedBuildings ?? []) {
    if (out.size >= L.menders) break;
    const slot = state.slots[row.slot];
    if (!slot?.building || slot.building.ruined) continue;
    let best = null;
    for (const v of folk) {
      if (out.has(v.key)) continue;
      const h = state.slots[v.home];
      if (!best || Math.hypot(slot.x - h.x, slot.y - h.y) < Math.hypot(slot.x - state.slots[best.home].x, slot.y - state.slots[best.home].y)) best = v;
    }
    if (!best) break;
    const h = state.slots[best.home];
    let route;
    if (h.id === slot.id) route = straightRoute(h, { x: h.x, y: h.y + L.doorClear * 3 }, L.doorClear * 2 - 10);
    else {
      route = laneRoute(state, h.id, slot.id);
      const end = route.pts[route.pts.length - 1];
      if (route.pts.length < 2 || Math.hypot(end[0] - slot.x, end[1] - slot.y) > L.mendReach) route = straightRoute(h, slot, L.doorClear);
    }
    out.set(best.key, { slot: slot.id, ...route });
  }
  return out;
}

/** NK-112: the morning after a night at time `at` (Infinity: not yet, all stay in): who mends what, for villagerPose, homeRun and mendSmoke. */
export function startDawn(state, folk, at) {
  return { at, folk, mends: mendRoutes(state, folk) };
}

/** NK-112: the smoke left over a hit building at dawn (0..1) thins while its mender works and is gone when he is done. */
export function mendSmoke(dawn, slotId, now) {
  if (!dawn?.mends.size) return 0;
  let left = 0;
  for (const v of dawn.folk) {
    const m = dawn.mends.get(v.key);
    if (m?.slot !== slotId) continue;
    const start = dawn.at + L.dawnDelay + v.offset * L.dawnStagger + m.len / L.walkSpeed;
    left = Math.max(left, Math.min(1, 1 - (now - start) / L.mendTime));
  }
  return left;
}

// NK-110 dusk: when the night starts, everyone out hurries home with a lantern; a house lights up when its people are in.

/** Run speed home from `d` px out: never slower than L.runSpeed, and home within L.runMax seconds. */
const runSpeed = (d) => Math.max(L.runSpeed, d / L.runMax);

/** A villager after dusk (`duskAt`): runs home along the route from where the night found him, then stays in. */
export function homeRun(v, now, duskAt, dawn = null) {
  if (!Number.isFinite(duskAt)) return { act: 'home' };
  const start = villagerPose(v, duskAt, dawn);
  if (start.act === 'home') return start;
  const d = start.d - (now - duskAt) * runSpeed(start.d);
  if (d <= 0) return { act: 'home' };
  const [x, y, a] = along(start.route ?? v, d);
  return { act: 'run', x, y, d, face: Math.cos(a) < 0 ? 1 : -1 };
}

/** When the last person of each house is back in after dusk: Map house slot id -> time. */
export function homeArrivals(folk, duskAt, dawn = null) {
  const out = new Map();
  for (const v of folk) {
    const start = villagerPose(v, duskAt, dawn);
    const at = start.act === 'home' ? duskAt : duskAt + start.d / runSpeed(start.d);
    out.set(v.home, Math.max(out.get(v.home) ?? -Infinity, at));
  }
  return out;
}

let seenPhase = null;
let duskAt = -Infinity;
let arrivals = new Map();
let dawn = null; // NK-112: { at, mends } from the last morning; null before the first night of this session

/** How much a house's night light is on (0..1): it comes on when its people are home. Lit outside a dusk. */
export function homeLight(slotId, now) {
  const at = arrivals.get(slotId);
  return at === undefined ? 1 : Math.max(0, Math.min(1, (now - at) / L.lightFade));
}

/** NK-112: smoke left over a building hit in the night until its mender is done (0..1); 0 at night and for the rest. */
export function morningSmoke(state, slotId, now) {
  return state.phase === 'day' ? mendSmoke(dawn, slotId, now) : 0;
}

/** Villagers by day: little people with a tool on the way out, working at the spot, carrying goods home. At dusk they run home. */
export function drawVillagers(ctx, state, T, now, t, z = 1, waiting = false) {
  if (state.phase === 'night' && seenPhase === 'day') { duskAt = now; arrivals = homeArrivals(villagers(state, T), now, dawn); }
  // The morning starts when the player closes the morning report (`waiting` = a panel is open), so he sees the mending.
  if (state.phase === 'day' && seenPhase === 'night') dawn = startDawn(state, villagers(state, T), Infinity);
  if (dawn?.at === Infinity && !waiting) dawn.at = now;
  if (state.phase !== 'night') arrivals.clear();
  seenPhase = state.phase;
  if (state.phase === 'night') {
    for (const v of villagers(state, T)) {
      const pose = homeRun(v, now, duskAt, dawn);
      if (pose.act === 'run') drawFolk(ctx, v, pose, now, t);
    }
    return;
  }
  if (t >= 0.6) return;
  ctx.globalAlpha = 1 - t / 0.6;
  const folk = villagers(state, T);
  for (const v of folk) {
    const pose = villagerPose(v, now, dawn);
    if (pose.act !== 'home') drawFolk(ctx, v, pose, now, t);
  }
  const fade = 1 - t / 0.6;
  for (const v of folk) {
    if (!v.pair) continue;
    const pose = villagerPose(v, now, dawn);
    if (pose.act === 'home' && pose.since < L.tagTime) pairTag(ctx, v, pose.since / L.tagTime, fade, z);
  }
  ctx.globalAlpha = 1;
}

/** NK-111: "+3 Gold" rises at the door when a carrier from a paired workplace gets home (the pair's extra gold each morning). */
function pairTag(ctx, v, k, fade, z) {
  const [x, y] = v.pts[0];
  ctx.globalAlpha = fade * Math.min(1, (1 - k) * 2);
  ctx.font = `800 ${L.tagSize / z}px ${THEME.font}`; // same size on screen at every zoom
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = TEXT.plus(v.pair, TEXT.hud.gold);
  const ty = y - 26 - k * L.tagRise / z;
  ctx.lineWidth = 4 / z; ctx.strokeStyle = THEME.ui.text; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, ty);
  ctx.fillStyle = THEME.landscape.lamp;
  ctx.fillText(text, x, ty);
}

function drawFolk(ctx, v, { act, x: wx, y: wy, face, job = v.job }, now, t) {
  // Drawn at origin and scaled, so the people read beside the large building pictures.
  ctx.save(); ctx.translate(wx, wy); ctx.scale(L.folkScale, L.folkScale);
  figure(ctx, v, act, face, now, t, job);
  ctx.restore();
}

function figure(ctx, v, act, face, now, t, job) {
  const x = 0; const y = 0;
  const walking = act !== 'work';
  const step = walking ? Math.sin(now * L.step * (act === 'run' ? L.runStep : 1) + v.id) : 0;
  const swing = act === 'work' ? 0.5 + 0.5 * Math.sin(now * L.swing + v.id) : 0; // 1 = tool raised, 0 = struck
  const stoop = act === 'work' ? (1 - swing) * 1.4 : 0;
  const by = y - 2 - Math.abs(step) * 0.6;
  oval(ctx, x + 1.5, y + 3.2, 3.8, 1.6, col('hillShade', t, 0.4));
  oval(ctx, x - 1.2 + step * 1.2, y + 1.4, 1, 1.7, col('hood', t));
  oval(ctx, x + 1.2 - step * 1.2, y + 1.4, 1, 1.7, col('hood', t));
  oval(ctx, x, by, 2.8, 3.8, col(TUNIC[v.look], t));
  const hx = x + face * stoop; const hy = by - 5.2 + stoop;
  oval(ctx, hx, hy, 2.1, 2.1, col('skin', t));
  if (job === 'farm') oval(ctx, hx, hy - 1.3, 3.6, 1.2, col('field', t)); // straw hat
  else oval(ctx, hx - face * 0.4, hy - 1, 2.3, 1.4, col('hood', t)); // cap
  if (act === 'back') { carry(ctx, job, x, by, face, t); return; }
  if (act === 'run') { lantern(ctx, x + face * 3.4, by + 0.5, now, v.id, t); return; }
  if (job === 'keep' || job === 'green') return;
  // Tool: on the shoulder while walking, swung at work (hoe, axe or pick).
  const a = act === 'work' ? face * (-0.6 + (1 - swing) * 2.8) : -face * 0.7;
  const hand = [x + face * 2.2, by - 1];
  const reach = job === 'mend' ? 6 : 8; // the hammer is shorter than hoe, axe and pick
  const tip = [hand[0] + Math.sin(a) * reach, hand[1] - Math.cos(a) * reach];
  ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
  // Axe blade on one side; hammer head (thick, both sides), hoe and pick (thin, both sides).
  ctx.strokeStyle = col(job === 'farm' ? 'rockShade' : 'rock', t);
  ctx.lineWidth = job === 'lumber' || job === 'mend' ? 2.6 : 1.6;
  const ux = Math.cos(a) * 2.4; const uy = Math.sin(a) * 2.4;
  const front = job === 'mend' ? 0.6 : 1; const back = job === 'lumber' ? 0 : front;
  ctx.beginPath(); ctx.moveTo(tip[0] - ux * back, tip[1] - uy * back); ctx.lineTo(tip[0] + ux * front, tip[1] + uy * front); ctx.stroke();
  if (act === 'work' && swing < 0.15) {
    // A puff of earth, chips or stone dust where the tool strikes.
    oval(ctx, tip[0] + face * 2, tip[1] + 1, 2.2, 1.4, col(job === 'farm' ? 'dirtLight' : job === 'lumber' || job === 'mend' ? 'stakeLight' : 'rockLight', t, 0.8));
  }
}

/** A lantern held out in front: warm light on the ground around the running villager. */
function lantern(ctx, x, y, now, id, t) {
  const flicker = 0.85 + 0.15 * Math.sin(now * 13 + id * 2.3);
  drawPool(ctx, x, y + 4, L.lampGlow, L.lampGlow * 0.6, 0.8 * flicker * t);
  oval(ctx, x, y + 0.4, 3.6, 3.6, alpha(THEME.landscape.lamp, 0.5 * flicker));
  ctx.strokeStyle = col('hood', t); ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(x, y - 2.6); ctx.lineTo(x, y - 0.8); ctx.stroke();
  oval(ctx, x, y + 0.4, 1.5, 1.8, THEME.landscape.lamp);
}

/** What a villager carries home: a sheaf, a log, a sack of ore, a stone block, or a basket from the keep. */
function carry(ctx, job, x, by, face, t) {
  const sx = x - face * 1.5; const sy = by - 5;
  if (job === 'farm') { oval(ctx, sx, sy - 2, 2.4, 4, col('field', t)); oval(ctx, sx, sy - 1, 2.8, 0.8, col('furrow', t)); }
  else if (job === 'lumber') {
    ctx.fillStyle = col('trunk', t); ctx.fillRect(sx - 6, sy - 1.2, 12, 2.6);
    oval(ctx, sx + 6 * face, sy + 0.1, 1.2, 1.4, col('stakeLight', t));
  } else if (job === 'mine') { oval(ctx, sx, sy, 2.8, 2.6, col('stake', t)); oval(ctx, sx, sy - 1.6, 0.9, 0.8, THEME.village.oreGlint); }
  else if (job === 'mason') { ctx.fillStyle = col('rock', t); ctx.fillRect(x - 2.6, by - 11, 5.2, 3.6); ctx.fillStyle = col('rockLight', t); ctx.fillRect(x - 2.6, by - 11, 5.2, 1.2); }
  else oval(ctx, x + face * 3, by + 0.5, 2.2, 1.8, col('stake', t)); // basket
}
