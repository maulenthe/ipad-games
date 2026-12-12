// Code-Atlas (CEO 08.12.): the life of a building on the board, out of render.js. A new piece is noted when it first
// shows (ART P1 „Aufsetzen“: dust ring, link light, one look at the path); a piece gone since the last frame lifts and
// fades, then a dust ring (ART P2 „Abriss“). Render-side memory only, never saved. render.js draws the piece itself.
import { CONFIG } from './config.js';
import { buildPose, drawDust, drawLink, drawUnlink } from './buildfx.js';
import { drawBuildingShape, setNodeLook } from './buildingview.js';
import { getMap, TERRAIN } from './sim/map.js';
import { def, centerOf } from './sim/network.js';

const A = CONFIG.anim;
const easeOut = (t) => 1 - (1 - t) ** 3;
const MAX_SINKING = 6;

/** The node a new building gets its goods from: its home depot, for a depot or HQ the first linked node. */
function linkHome(net, b) {
  const id = net.homeOf.get(b.id);
  if (id !== undefined && id !== b.id) return net.depotById.get(id) ?? null;
  for (const l of net.links) {
    if (l.a.id === b.id) return l.b;
    if (l.b.id === b.id) return l.a;
  }
  return null;
}

export function createSettle(ctx) {
  const appeared = new Map(); // id -> view time it first showed
  const seen = new Map(); // id -> { b, f, home } – buildings of the last frame
  const sinking = []; // { b, t0, home } – demolished buildings sink and fade
  const settling = []; // ART P1: { b, t0, dust } – buildings set down in the last 1.2 s
  const pathAim = new Map(); // ART P1.5 + R1 „Gewehr ab“: tower id -> angle to the nearest path tile
  let frame = 0;

  /** ART P1: dust ring (only the last `dustLast` of a quick row of builds) and, for a tower, its look at the path. */
  function noteSettle(state, b, now) {
    const D = A.build.dust;
    let quick = 0;
    for (let i = settling.length - 1; i >= 0; i--) {
      if (now - settling[i].t0 > D.dustGap) break;
      quick++;
      if (quick >= D.dustLast) settling[i].dust = false;
    }
    settling.push({ b, t0: now, dust: true });
    if (!def(b.type).tower) return;
    const map = getMap(state.mapId);
    const c = centerOf(b);
    const R = A.build.detail.path;
    let best = Infinity;
    for (let r = Math.floor(c.y - R); r <= c.y + R; r++) {
      for (let col = Math.floor(c.x - R); col <= c.x + R; col++) {
        if (col < 0 || r < 0 || col >= map.cols || r >= map.rows || map.terrainAt(col, r) !== TERRAIN.path) continue;
        const dd = (col + 0.5 - c.x) ** 2 + (r + 0.5 - c.y) ** 2;
        if (dd < best) { best = dd; pathAim.set(b.id, Math.atan2(r + 0.5 - c.y, col + 0.5 - c.x)); }
      }
    }
  }

  return {
    /** New game or loaded save: the buildings that stand appear without animation. */
    reset(state) {
      appeared.clear();
      seen.clear();
      sinking.length = 0;
      settling.length = 0;
      pathAim.clear();
      for (const b of state.buildings) appeared.set(b.id, -1e9);
    },

    /** Start of a frame: the next `see` calls belong to it. Returns the frame number. */
    begin() { return ++frame; },

    /** Long matches: forget pieces gone long ago; `gone(id)` lets the caller forget its own memory of them. */
    prune(state, gone) {
      if (appeared.size <= state.buildings.length * 2 + 16) return;
      const alive = new Set(state.buildings.map((b) => b.id));
      for (const id of appeared.keys()) if (!alive.has(id)) { appeared.delete(id); pathAim.delete(id); gone(id); }
    },

    /** Notes `b` in this frame (and its home for a later demolition); returns its age in view seconds. */
    see(state, b, home, now) {
      let k = seen.get(b.id);
      if (!k) { k = { b, f: 0 }; seen.set(b.id, k); }
      k.b = b; k.f = frame; k.home = home;
      if (!appeared.has(b.id)) { appeared.set(b.id, now); noteSettle(state, b, now); }
      return now - appeared.get(b.id);
    },

    /** ART P1.5 + R1: the angle a tower rests at between waves (towards the nearest path tile), or undefined. */
    restAim(id) { return pathAim.get(id); },

    /**
     * ART P2: buildings not seen this frame start to sink (at most MAX_SINKING at once); `gone(id)` lets the caller
     * forget its own memory of them.
     */
    sweep(state, now, gone) {
      if (seen.size <= state.buildings.length) return;
      for (const [id, k] of seen) {
        if (k.f === frame) continue;
        seen.delete(id);
        gone(id);
        if (sinking.length < MAX_SINKING) sinking.push({ b: k.b, t0: now, home: k.home });
      }
    },

    /** ART P2 „Abriss“: a demolished piece lifts 0.25 tiles and fades, its link goes out, then the dust ring. */
    drawSinking(state, T, now, time, zoom, smoke) {
      const D = A.fx.demolish;
      const dust = A.build.dust;
      for (let i = sinking.length - 1; i >= 0; i--) {
        const k = sinking[i];
        const f = (now - k.t0) / D.life;
        if (f < 0 || f >= 1 + dust.life / D.life) { sinking.splice(i, 1); continue; }
        const s = def(k.b.type).size * T;
        const x = k.b.col * T;
        const y = k.b.row * T;
        if (f >= 1) {
          if (zoom >= A.build.minZoom) drawDust(ctx, x, y, s, T, (f - 1) * D.life / dust.life, smoke);
          continue;
        }
        const home = k.home !== undefined ? state.buildings.find((h) => h.id === k.home) : null;
        if (home) {
          const a = centerOf(home);
          drawUnlink(ctx, a.x * T, a.y * T, x + s / 2, y + s / 2, f, zoom);
        }
        ctx.save();
        ctx.globalAlpha = 1 - f;
        ctx.translate(0, -D.rise * T * easeOut(f));
        setNodeLook({ on: false, glowA: 0, level: k.b.level ?? 1 }); // ART I3: a demolished depot goes dark
        drawBuildingShape(ctx, k.b.type, x, y, s, k.b, time, null);
        ctx.restore();
      }
    },

    /** ART P1.3/P1.4: dust ring when a piece lands, light dot along the link from its home depot (over the buildings). */
    drawSettling(net, T, now, zoom, smoke) {
      for (let i = settling.length - 1; i >= 0; i--) {
        const k = settling[i];
        const age = now - k.t0;
        if (age >= A.build.total || age < 0 || !seen.has(k.b.id)) {
          settling.splice(i, 1);
          continue;
        }
        const pose = buildPose(age);
        const b = k.b;
        const s = def(b.type).size * T;
        if (pose.dust != null && k.dust && zoom >= A.build.minZoom) drawDust(ctx, b.col * T, b.row * T, s, T, pose.dust, smoke);
        if (pose.link == null) continue;
        const home = linkHome(net, b);
        if (!home) continue;
        const a = centerOf(home);
        const c = centerOf(b);
        drawLink(ctx, a.x * T, a.y * T, c.x * T, c.y * T, T, pose.link, Math.hypot(c.x - a.x, c.y - a.y), zoom);
      }
    },
  };
}
