// Drawing only – never mutates game state.
import { CONFIG } from './config.js';
import { applyCamera } from './engine/camera.js';
import { getMap, TERRAIN } from './sim/map.js';
import { getNetwork, def, centerOf, depotStats } from './sim/network.js';
import { capOf } from './sim/tech.js';
import { carrierPos, depotLoadLevel } from './sim/logistics.js';

export const COLORS = {
  bg: '#121a14',
  ground: '#1f2b20',
  grid: 'rgba(255,255,255,0.035)',
  path: '#6e5b3f',
  pathEdge: '#4d3f2b',
  pathDash: 'rgba(255,230,180,0.10)',
  forest: '#1d4a2a',
  forestTree: '#2f6e3d',
  ore: '#4a4d52',
  oreDot: '#8d939b',
  coal: '#1a1b1d',
  coalDot: '#3f4246',
  oil: '#191512',
  oilDrop: '#5a4a3a',
  copper: '#3e2a1f',
  copperDot: '#c8743c',
  brass: '#d4a24c',
  brassDark: '#8a6a2e',
  copperC: '#c8743c',
  steam: 'rgba(240,240,232,0.55)',
  steel: '#59616b',
  steelDark: '#363b42',
  wood: '#7a4f2c',
  outline: 'rgba(0,0,0,0.45)',
  enemy: '#d9604c',
  enemyCore: '#f2a08f',
  hpBack: 'rgba(0,0,0,0.6)',
  hpFill: '#7fd18b',
  ammoBack: 'rgba(0,0,0,0.65)',
  danger: '#ff5a48',
  warn: '#f2b84b',
  ok: '#7fd18b',
  net: 'rgba(212,162,76,0.10)',
  netRing: 'rgba(212,162,76,0.55)',
  valid: 'rgba(127,209,139,0.30)',
  validEdge: 'rgba(127,209,139,0.75)',
  range: 'rgba(240,240,232,0.10)',
  rangeEdge: 'rgba(240,240,232,0.6)',
  gold: '#ffd36b',
  exit: '#c0392b',
};

const tmp = { x: 0, y: 0 };
const LOAD_COLORS = { ok: '#7fd18b', busy: '#f2b84b', full: '#ff5a48' };

// --- Building shapes (also used for build-bar icons) ------------------------

function gear(ctx, x, y, r, teeth, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.78;
    const a2 = a + Math.PI / (teeth * 2);
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    ctx.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function roundBox(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, w * 0.04); ctx.stroke(); }
}

/**
 * Draws a building silhouette into the box (x, y, s) in the current transform.
 * b may be null (icon), otherwise its state (aim, working) is used.
 */
export function drawBuildingShape(ctx, type, x, y, s, b = null, time = 0) {
  const m = s * 0.1;
  const cx = x + s / 2;
  const cy = y + s / 2;
  switch (type) {
    case 'hq': {
      roundBox(ctx, x + m, y + m, s - 2 * m, s - 2 * m, s * 0.12, COLORS.brassDark, COLORS.outline);
      roundBox(ctx, x + m * 2, y + m * 2, s - 4 * m, s - 4 * m, s * 0.08, COLORS.brass);
      ctx.fillStyle = COLORS.steelDark;
      ctx.fillRect(x + s * 0.68, y + m * 0.4, s * 0.12, s * 0.22);
      gear(ctx, cx, cy + s * 0.04, s * 0.24, 9, COLORS.brassDark);
      ctx.fillStyle = COLORS.brass;
      ctx.beginPath(); ctx.arc(cx, cy + s * 0.04, s * 0.08, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'depot': {
      roundBox(ctx, x + m, y + m, s - 2 * m, s - 2 * m, s * 0.2, COLORS.steelDark, COLORS.outline);
      ctx.fillStyle = COLORS.copperC;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.steelDark;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.brass;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.06, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'sawmill': {
      roundBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, s * 0.1, COLORS.wood, COLORS.outline);
      const spin = b && b.working ? time * 6 : 0;
      ctx.save();
      ctx.translate(cx, cy + s * 0.05);
      ctx.rotate(spin);
      gear(ctx, 0, 0, s * 0.27, 10, '#c9cdd2');
      ctx.restore();
      ctx.fillStyle = COLORS.wood;
      ctx.beginPath(); ctx.arc(cx, cy + s * 0.05, s * 0.07, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'boltshop': {
      roundBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, s * 0.1, COLORS.steel, COLORS.outline);
      ctx.fillStyle = COLORS.steelDark;
      ctx.fillRect(x + s * 0.18, y + m * 0.6, s * 0.12, s * 0.2);
      // bolt glyph
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = s * 0.08;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + s * 0.28, y + s * 0.72); ctx.lineTo(x + s * 0.7, y + s * 0.38); ctx.stroke();
      ctx.fillStyle = COLORS.brass;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.78, y + s * 0.3);
      ctx.lineTo(x + s * 0.58, y + s * 0.34);
      ctx.lineTo(x + s * 0.72, y + s * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.lineCap = 'butt';
      break;
    }
    case 'crossbow': {
      ctx.fillStyle = COLORS.steelDark;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.outline; ctx.lineWidth = s * 0.04; ctx.stroke();
      ctx.fillStyle = COLORS.brassDark;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2); ctx.fill();
      const a = b ? b.aim : -Math.PI / 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.strokeStyle = COLORS.brass;
      ctx.lineCap = 'round';
      ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(-s * 0.18, 0); ctx.lineTo(s * 0.36, 0); ctx.stroke(); // stock
      ctx.lineWidth = s * 0.07;
      ctx.beginPath(); ctx.arc(s * 0.02, 0, s * 0.26, -1.15, 1.15); ctx.stroke(); // bow
      ctx.strokeStyle = 'rgba(240,240,232,0.7)';
      ctx.lineWidth = s * 0.025;
      ctx.beginPath();
      ctx.moveTo(s * 0.02 + Math.cos(-1.15) * s * 0.26, Math.sin(-1.15) * s * 0.26);
      ctx.lineTo(-s * 0.08, 0);
      ctx.lineTo(s * 0.02 + Math.cos(1.15) * s * 0.26, Math.sin(1.15) * s * 0.26);
      ctx.stroke();
      ctx.restore();
      ctx.lineCap = 'butt';
      break;
    }
    case 'lab': {
      roundBox(ctx, x + m, y + m * 2, s - 2 * m, s - 3 * m, s * 0.12, '#2c4a52', COLORS.outline);
      // glass flask
      ctx.fillStyle = 'rgba(240,240,232,0.85)';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.06, y + s * 0.26);
      ctx.lineTo(cx + s * 0.06, y + s * 0.26);
      ctx.lineTo(cx + s * 0.06, y + s * 0.42);
      ctx.lineTo(cx + s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.06, y + s * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7fd1c4';
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.14, y + s * 0.56);
      ctx.lineTo(cx + s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.22, y + s * 0.72);
      ctx.lineTo(cx - s * 0.14, y + s * 0.56);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      roundBox(ctx, x + m, y + m, s - 2 * m, s - 2 * m, 6, '#888');
  }
}

/** Enemy silhouette centred at (x, y) with radius r (also used for wave-preview icons). */
export function drawEnemyShape(ctx, type, x, y, r, phase = 0) {
  const d = CONFIG.enemies[type];
  ctx.strokeStyle = COLORS.outline;
  ctx.lineWidth = Math.max(1.5, r * 0.15);
  if (type === 'swarm') {
    // small spiky diamond with fluttering wings
    const w = r * (1.1 + Math.sin(phase * 30) * 0.25);
    ctx.fillStyle = 'rgba(240,240,232,0.45)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.2, w, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.8, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.8, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    return;
  }
  ctx.fillStyle = d.color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLORS.enemyCore;
  ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, Math.PI * 2); ctx.fill();
}

// --- Renderer --------------------------------------------------------------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1;

  function resize(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function visibleRange(cam, map, T) {
    const x0 = cam.x - cam.viewW / 2 / cam.zoom;
    const y0 = cam.y - cam.viewH / 2 / cam.zoom;
    const x1 = cam.x + cam.viewW / 2 / cam.zoom;
    const y1 = cam.y + cam.viewH / 2 / cam.zoom;
    return {
      c0: Math.max(0, Math.floor(x0 / T)),
      r0: Math.max(0, Math.floor(y0 / T)),
      c1: Math.min(map.cols - 1, Math.floor(x1 / T)),
      r1: Math.min(map.rows - 1, Math.floor(y1 / T)),
    };
  }

  function drawTerrain(map, T, vr) {
    const W = map.cols * T;
    const H = map.rows * T;
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, W, H);

    for (let r = vr.r0; r <= vr.r1; r++) {
      for (let c = vr.c0; c <= vr.c1; c++) {
        const t = map.terrainAt(c, r);
        if (t === TERRAIN.ground || t === TERRAIN.path) continue;
        const x = c * T;
        const y = r * T;
        if (t === TERRAIN.forest) {
          ctx.fillStyle = COLORS.forest;
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = COLORS.forestTree;
          for (const [ox, oy] of [[0.28, 0.32], [0.72, 0.38], [0.5, 0.74]]) {
            ctx.beginPath();
            ctx.moveTo(x + ox * T, y + (oy - 0.2) * T);
            ctx.lineTo(x + (ox + 0.15) * T, y + (oy + 0.12) * T);
            ctx.lineTo(x + (ox - 0.15) * T, y + (oy + 0.12) * T);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          const look = {
            [TERRAIN.ore]: [COLORS.ore, COLORS.oreDot],
            [TERRAIN.coal]: [COLORS.coal, COLORS.coalDot],
            [TERRAIN.oil]: [COLORS.oil, COLORS.oilDrop],
            [TERRAIN.copper]: [COLORS.copper, COLORS.copperDot],
          }[t];
          ctx.fillStyle = look[0];
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = look[1];
          for (const [ox, oy] of [[0.25, 0.3], [0.68, 0.24], [0.45, 0.62], [0.78, 0.72], [0.2, 0.8]]) {
            ctx.beginPath();
            ctx.arc(x + ox * T, y + oy * T, T * 0.07, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = vr.c0; c <= vr.c1 + 1; c++) { ctx.moveTo(c * T, vr.r0 * T); ctx.lineTo(c * T, (vr.r1 + 1) * T); }
    for (let r = vr.r0; r <= vr.r1 + 1; r++) { ctx.moveTo(vr.c0 * T, r * T); ctx.lineTo((vr.c1 + 1) * T, r * T); }
    ctx.stroke();

    // Path
    const pts = map.pathPts;
    const line = (w, color, dash) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineJoin = 'miter';
      ctx.setLineDash(dash ?? []);
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * T, pts[0][1] * T);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * T, pts[i][1] * T);
      ctx.stroke();
    };
    line(T * 0.96, COLORS.pathEdge);
    line(T * 0.8, COLORS.path);
    line(T * 0.08, COLORS.pathDash, [T * 0.3, T * 0.3]);
    ctx.setLineDash([]);

    // Entrance arrow + exit gate
    const [sx, sy] = pts[0];
    ctx.fillStyle = COLORS.enemy;
    ctx.beginPath();
    ctx.moveTo((sx + 1.9) * T, sy * T);
    ctx.lineTo((sx + 1.2) * T, (sy - 0.35) * T);
    ctx.lineTo((sx + 1.2) * T, (sy + 0.35) * T);
    ctx.closePath();
    ctx.fill();
    const [ex, ey] = pts[pts.length - 1];
    ctx.fillStyle = COLORS.exit;
    ctx.fillRect((ex - 1.5) * T, (ey - 0.55) * T, T * 0.22, T * 1.1);
  }

  function drawNetwork(state, net, view, T, vr, map) {
    // Covered tiles
    ctx.fillStyle = COLORS.net;
    for (let r = vr.r0; r <= vr.r1; r++) {
      for (let c = vr.c0; c <= vr.c1; c++) {
        if (map.terrainAt(c, r) !== TERRAIN.path && net.covered(c, r)) ctx.fillRect(c * T, r * T, T, T);
      }
    }
    // Depot radii, coloured by load (green / yellow / red)
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    for (const d of net.depots) {
      const c = centerOf(d);
      ctx.strokeStyle = view.valid ? COLORS.netRing : LOAD_COLORS[depotLoadLevel(d)];
      ctx.beginPath();
      ctx.arc(c.x * T, c.y * T, depotStats(d).radius * T, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Load badge on every depot (only in the pure network view)
    if (!view.valid) {
      for (const d of net.depots) {
        const s = def(d.type).size * T;
        const lvl = depotLoadLevel(d);
        ctx.fillStyle = LOAD_COLORS[lvl];
        ctx.beginPath();
        ctx.roundRect(d.col * T + 4, d.row * T - 12, s - 8, 8, 4);
        ctx.fill();
        ctx.fillStyle = COLORS.ammoBack;
        ctx.fillRect(d.col * T + 6 + (s - 12) * Math.min(1, d.load), d.row * T - 10, (s - 12) * (1 - Math.min(1, d.load)), 4);
      }
    }
    // Valid tiles for the selected tool
    if (view.valid) {
      for (let r = vr.r0; r <= vr.r1; r++) {
        for (let c = vr.c0; c <= vr.c1; c++) {
          if (!view.valid[r * map.cols + c]) continue;
          ctx.fillStyle = COLORS.valid;
          ctx.fillRect(c * T + 3, r * T + 3, T - 6, T - 6);
          ctx.strokeStyle = COLORS.validEdge;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(c * T + 3, r * T + 3, T - 6, T - 6);
        }
      }
    }
  }

  function bar(x, y, w, h, frac, color) {
    ctx.fillStyle = COLORS.ammoBack;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  }

  function warnIcon(x, y, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 6); ctx.lineTo(x + 8, y + 8); ctx.lineTo(x - 8, y + 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COLORS.outline; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x - 1, y - 1, 2, 5);
    ctx.fillRect(x - 1, y + 5, 2, 2);
  }

  function drawBuildings(state, net, view, T, time) {
    const blink = Math.floor(time * 3) % 2 === 0;
    for (const b of state.buildings) {
      const d = def(b.type);
      const s = d.size * T;
      const x = b.col * T;
      const y = b.row * T;
      drawBuildingShape(ctx, b.type, x, y, s, b, time);

      // Steam puff while producing
      if (b.working) {
        const ph = (time * 0.8 + b.id * 0.37) % 1;
        ctx.fillStyle = `rgba(240,240,232,${0.5 * (1 - ph)})`;
        ctx.beginPath();
        ctx.arc(x + s * 0.24, y + s * (0.05 - ph * 0.3), s * (0.08 + ph * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }

      if (d.depot && (b.level ?? 1) > 1) {
        ctx.fillStyle = COLORS.gold;
        for (let i = 0; i < b.level; i++) {
          ctx.beginPath(); ctx.arc(x + 9 + i * 9, y + s - 9, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (d.tower) {
        const cap = capOf(state, b, d.tower.ammo);
        const ammo = b.input[d.tower.ammo];
        const frac = ammo / cap;
        const color = ammo < d.tower.ammoPerShot ? COLORS.danger : frac < CONFIG.logistics.lowAmmoAt ? COLORS.warn : CONFIG.goods[d.tower.ammo].color;
        bar(x + 6, y + s - 7, s - 12, 5, frac, color);
        if (ammo < d.tower.ammoPerShot && blink) {
          ctx.strokeStyle = COLORS.danger;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.44, 0, Math.PI * 2); ctx.stroke();
        }
        if (frac < CONFIG.logistics.lowAmmoAt) warnIcon(x + s - 9, y + 2, ammo < d.tower.ammoPerShot ? COLORS.danger : COLORS.warn);
        if (b.prio) {
          ctx.fillStyle = COLORS.gold;
          ctx.font = `700 ${Math.round(s * 0.3)}px -apple-system, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('★', x + 9, y + s * 0.3);
        }
      } else if (d.fp) {
        const g = Object.keys(d.inCap)[0];
        bar(x + 6, y + s - 7, s - 12, 4, b.input[g] / capOf(state, b, g), CONFIG.goods[g].color);
      } else if (d.recipe) {
        let out = 0;
        for (const g in b.output) out += b.output[g];
        bar(x + 6, y + s - 7, s - 12, 4, out / d.outCap, COLORS.steam);
      }

      // Status badge
      let badge = null;
      if (b.status === 'offline') badge = COLORS.danger;
      else if (b.status === 'noInput' || b.status === 'outputFull') badge = COLORS.warn;
      if (badge && (b.status !== 'noInput' || blink)) {
        ctx.fillStyle = badge;
        ctx.beginPath(); ctx.arc(x + s - 7, y + 7, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = COLORS.outline; ctx.lineWidth = 1.5; ctx.stroke();
      }

      if (view.selectedId === b.id) {
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
        if (d.tower) {
          const c = centerOf(b);
          ctx.fillStyle = COLORS.range;
          ctx.strokeStyle = COLORS.rangeEdge;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(c.x * T, c.y * T, d.tower.range * T, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        if (d.depot) {
          const c = centerOf(b);
          ctx.strokeStyle = COLORS.netRing;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(c.x * T, c.y * T, depotStats(b).radius * T, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
  }

  function drawCarriers(state, T) {
    for (const k of state.carriers) {
      carrierPos(k, tmp);
      ctx.fillStyle = CONFIG.goods[k.good].color;
      ctx.beginPath();
      ctx.arc(tmp.x * T, tmp.y * T, T * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawEnemies(state, T, time) {
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const r = CONFIG.enemies[e.type].radius * T;
      const x = e.x * T;
      const y = e.y * T + Math.sin(time * 14 + e.id) * T * 0.03; // little walking bob
      drawEnemyShape(ctx, e.type, x, y, r, time + e.id);
      if (e.hp < e.maxHp) bar(x - Math.max(r, 10), y - r - 8, Math.max(r, 10) * 2, 4, e.hp / e.maxHp, COLORS.hpFill);
    }
  }

  function drawFx(state, T) {
    ctx.lineCap = 'round';
    for (const f of state.fx) {
      const a = Math.max(0, f.ttl / f.max);
      if (f.kind === 'shot') {
        ctx.strokeStyle = `rgba(232,196,138,${a})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(f.x * T, f.y * T); ctx.lineTo(f.x2 * T, f.y2 * T); ctx.stroke();
      } else if (f.kind === 'gold') {
        ctx.fillStyle = `rgba(255,211,107,${a})`;
        ctx.font = `700 ${Math.round(T * 0.34)}px -apple-system, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x * T, (f.y - 0.4 - (1 - a) * 0.6) * T);
      }
    }
    ctx.lineCap = 'butt';
  }

  /** view: { valid: Uint8Array|null, showNet: bool, selectedId, time } */
  function draw(state, cam, view) {
    const T = CONFIG.world.tile;
    const map = getMap(state.mapId);
    const net = getNetwork(state);
    const time = view.time ?? 0;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    applyCamera(ctx, cam, dpr);

    const vr = visibleRange(cam, map, T);
    drawTerrain(map, T, vr);
    if (view.showNet) drawNetwork(state, net, view, T, vr, map);
    drawBuildings(state, net, view, T, time);
    drawCarriers(state, T);
    drawEnemies(state, T, time);
    drawFx(state, T);
  }

  return { resize, draw };
}
