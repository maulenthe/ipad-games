// Drawing only – never mutates game state.
import { CONFIG } from './config.js';
import { applyCamera } from './engine/camera.js';
import { hexCorners, pointOnPath } from './sim/map.js';

const DAY = {
  bg: '#0e1116',
  owned: '#7a9a55',
  ownedEdge: '#5f7d40',
  dark: '#1b2029',
  darkEdge: '#262d39',
  road: '#d2b47a',
  roadDark: '#3a3a3a',
  slot: 'rgba(255,255,255,0.55)',
};
const NIGHT = {
  bg: '#070a12',
  owned: '#24365a',
  ownedEdge: '#1b2a48',
  dark: '#0b0f18',
  darkEdge: '#141a26',
  road: '#4a5878',
  roadDark: '#1a1f2b',
  slot: 'rgba(255,255,255,0.35)',
};
const C = {
  house: '#e9c46a', roof: '#c2553c', tower: '#d8dee9', towerTop: '#5e81ac',
  wall: '#a0764a', wallDark: '#6e5033', ruin: '#5b5f66', castle: '#e8e2d0', castleRoof: '#3f5f8f',
  enemy: '#d9473b', enemyEdge: '#3b0f0b', flash: '#ffffff', arrow: '#f4f1e8',
  hpBg: 'rgba(0,0,0,0.55)', hp: '#7bd36b', hpLow: '#e5604f',
  preview: '#ff5a4a', select: '#f2b84b', range: 'rgba(242,184,75,0.12)', rangeEdge: 'rgba(242,184,75,0.6)',
  fire: '#ff8a3d', light: 'rgba(255,196,110,0.22)',
};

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

  function hexPath(cx, cy, inset = 0) {
    const pts = hexCorners(cx, cy, CONFIG.map.regionSize - inset);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 6; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  function drawRegions(state, P, z) {
    for (const r of state.regions) {
      hexPath(r.x, r.y, 2);
      ctx.fillStyle = r.owned ? P.owned : P.dark;
      ctx.fill();
      ctx.lineWidth = 4 / z;
      ctx.strokeStyle = r.owned ? P.ownedEdge : P.darkEdge;
      ctx.stroke();
    }
  }

  function drawRoads(state, P, z, night) {
    const castleR = CONFIG.map.castle.radius;
    ctx.lineCap = 'round';
    for (const p of state.paths) {
      const a = pointOnPath(p, 0);
      const b = pointOnPath(p, p.length - castleR);
      ctx.strokeStyle = P.roadDark;
      ctx.lineWidth = 26;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      // Lit part inside the realm.
      const edge = pointOnPath(p, p.length - CONFIG.map.regionSize * 0.87);
      ctx.strokeStyle = P.road;
      ctx.lineWidth = 24;
      ctx.beginPath(); ctx.moveTo(edge.x, edge.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    if (night) return;
    // Wave preview: attacked roads get red arrows at the border and a count badge.
    for (const atk of state.wave.attacks) {
      const p = state.paths[atk.pathId];
      const n = Object.values(atk.counts).reduce((s, v) => s + v, 0);
      ctx.strokeStyle = 'rgba(255,90,74,0.45)';
      ctx.lineWidth = 8;
      ctx.setLineDash([18, 14]);
      const a = pointOnPath(p, 40);
      const b = pointOnPath(p, p.length - CONFIG.map.regionSize * 0.87);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
      drawArrow(pointOnPath(p, p.length - CONFIG.map.regionSize * 0.98), p.ux, p.uy, 34);
      const badge = pointOnPath(p, p.length - CONFIG.map.regionSize * 1.3);
      drawBadge(badge.x, badge.y, `${n} ${CONFIG.enemies.raider.name}`, z);
    }
  }

  function drawArrow(pos, ux, uy, size) {
    const px = -uy; const py = ux;
    ctx.fillStyle = C.preview;
    ctx.beginPath();
    ctx.moveTo(pos.x + ux * size, pos.y + uy * size);
    ctx.lineTo(pos.x - ux * size * 0.4 + px * size * 0.7, pos.y - uy * size * 0.4 + py * size * 0.7);
    ctx.lineTo(pos.x - ux * size * 0.4 - px * size * 0.7, pos.y - uy * size * 0.4 - py * size * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  function drawBadge(x, y, text, z) {
    const fs = 17 / z;
    ctx.font = `700 ${fs}px -apple-system, system-ui, sans-serif`;
    const w = ctx.measureText(text).width + fs * 1.2;
    const h = fs * 1.8;
    ctx.fillStyle = 'rgba(20,10,10,0.85)';
    ctx.strokeStyle = C.preview;
    ctx.lineWidth = 2 / z;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd9d4';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + fs * 0.05);
  }

  function drawLights(state) {
    const lit = (x, y, r) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, C.light);
      g.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    lit(0, 0, 170);
    for (const s of state.slots) if (s.building && !s.building.ruined) lit(s.x, s.y, 90);
  }

  function drawSlot(state, s, P, z, selected) {
    const R = CONFIG.map.slotRadius;
    if (selected) {
      ctx.strokeStyle = C.select;
      ctx.lineWidth = 4 / z;
      ctx.beginPath(); ctx.arc(s.x, s.y, R + 10, 0, Math.PI * 2); ctx.stroke();
    }
    if (s.building) return;
    ctx.strokeStyle = P.slot;
    ctx.fillStyle = P.slot;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    if (s.kind === 'wall') {
      // Road slot: a dashed bar across the road with a small stake symbol.
      const p = state.paths[s.pathId];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(p.uy, p.ux));
      ctx.beginPath(); ctx.roundRect(-11, -30, 22, 60, 6); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = -1; i <= 1; i++) ctx.fillRect(-2, i * 14 - 5, 4, 10);
      ctx.restore();
      return;
    }
    ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillRect(s.x - 8, s.y - 1.5, 16, 3);
    ctx.fillRect(s.x - 1.5, s.y - 8, 3, 16);
  }

  function hpBar(x, y, w, frac) {
    if (frac >= 1) return;
    ctx.fillStyle = C.hpBg;
    ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
    ctx.fillStyle = frac > 0.35 ? C.hp : C.hpLow;
    ctx.fillRect(x - w / 2, y, w * Math.max(0, frac), 4);
  }

  function drawBuilding(state, s) {
    const b = s.building;
    if (!b) return;
    const flash = b.hit > 0;
    if (b.ruined) {
      ctx.fillStyle = C.ruin;
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.7;
        ctx.fillRect(s.x + Math.cos(ang) * 10 - 6, s.y + Math.sin(ang) * 10 - 5, 12, 10);
      }
      return;
    }
    if (b.type === 'house') {
      ctx.fillStyle = flash ? C.flash : C.house;
      ctx.fillRect(s.x - 18, s.y - 8, 36, 24);
      ctx.fillStyle = flash ? C.flash : C.roof;
      ctx.beginPath(); ctx.moveTo(s.x - 23, s.y - 6); ctx.lineTo(s.x, s.y - 26); ctx.lineTo(s.x + 23, s.y - 6); ctx.closePath(); ctx.fill();
    } else if (b.type === 'archer') {
      ctx.fillStyle = flash ? C.flash : C.tower;
      ctx.beginPath(); ctx.arc(s.x, s.y, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.towerTop;
      ctx.beginPath(); ctx.arc(s.x, s.y, 12, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.fillStyle = flash ? C.flash : C.tower;
        ctx.fillRect(s.x + Math.cos(a) * 22 - 4, s.y + Math.sin(a) * 22 - 4, 8, 8);
      }
    } else if (b.type === 'palisade') {
      const p = state.paths[s.pathId];
      const px = -p.uy; const py = p.ux;
      ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = flash ? C.flash : (i % 2 ? C.wall : C.wallDark);
        const cx = s.x + px * i * 8; const cy = s.y + py * i * 8;
        ctx.beginPath(); ctx.moveTo(cx - p.ux * 6, cy - p.uy * 6); ctx.lineTo(cx + p.ux * 6, cy + p.uy * 6); ctx.stroke();
      }
    }
    hpBar(s.x, s.y + 28, 40, b.hp / b.maxHp);
  }

  function drawCastle(state) {
    const R = CONFIG.map.castle.radius;
    const flash = state.castle.hit > 0;
    ctx.fillStyle = flash ? C.flash : C.castle;
    ctx.fillRect(-R * 0.8, -R * 0.8, R * 1.6, R * 1.6);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath(); ctx.arc(dx * R * 0.8, dy * R * 0.8, R * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.castleRoof;
    ctx.beginPath(); ctx.moveTo(-R * 0.5, -R * 0.1); ctx.lineTo(0, -R * 0.6); ctx.lineTo(R * 0.5, -R * 0.1); ctx.closePath(); ctx.fill();
    ctx.fillRect(-R * 0.4, -R * 0.1, R * 0.8, R * 0.6);
    hpBar(0, R + 12, 70, state.castle.hp / state.castle.maxHp);
  }

  function drawEnemies(state) {
    for (const e of state.enemies) {
      ctx.fillStyle = e.hit > 0 ? C.flash : C.enemy;
      ctx.strokeStyle = C.enemyEdge;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      hpBar(e.x, e.y - 18, 22, e.hp / e.maxHp);
    }
  }

  function drawProjectiles(state) {
    ctx.strokeStyle = C.arrow;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of state.projectiles) {
      const dx = p.tx - p.x; const dy = p.ty - p.y;
      const d = Math.hypot(dx, dy) || 1;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - (dx / d) * 12, p.y - (dy / d) * 12);
    }
    ctx.stroke();
  }

  function drawAbilities(state, z, now) {
    const fr = CONFIG.abilities.fireRain;
    for (const s of state.strikes) {
      const k = 1 - s.t / s.max;
      ctx.strokeStyle = C.fire;
      ctx.lineWidth = 3 / z;
      ctx.setLineDash([10 / z, 8 / z]);
      ctx.beginPath(); ctx.arc(s.x, s.y, fr.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255,138,61,${0.1 + 0.25 * k})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, fr.radius * k, 0, Math.PI * 2); ctx.fill();
    }
    for (const f of state.fx) {
      const k = f.t / f.max;
      if (f.kind === 'blast') {
        ctx.fillStyle = `rgba(255,138,61,${0.55 * k})`;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.15 - 0.15 * k), 0, Math.PI * 2); ctx.fill();
      } else if (f.kind === 'death') {
        ctx.strokeStyle = `rgba(217,71,59,${k})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(f.x, f.y, 10 + (1 - k) * 14, 0, Math.PI * 2); ctx.stroke();
      } else if (f.kind === 'collapse') {
        ctx.fillStyle = `rgba(200,200,200,${0.5 * k})`;
        ctx.beginPath(); ctx.arc(f.x, f.y, 20 + (1 - k) * 30, 0, Math.PI * 2); ctx.fill();
      }
    }
    void now;
  }

  function drawRange(slot) {
    const b = slot.building;
    const def = b && !b.ruined ? CONFIG.buildings[b.type] : null;
    if (!def?.range) return;
    ctx.fillStyle = C.range;
    ctx.strokeStyle = C.rangeEdge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(slot.x, slot.y, def.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  /** view: { selectedSlot: id|null, now: seconds } */
  function draw(state, cam, view) {
    const night = state.phase === 'night' || state.phase === 'lost';
    const P = night ? NIGHT : DAY;
    const z = cam.zoom;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    applyCamera(ctx, cam, dpr);

    drawRegions(state, P, z);
    if (night) drawLights(state);
    drawRoads(state, P, z, night);
    const sel = view.selectedSlot != null ? state.slots[view.selectedSlot] : null;
    if (sel) drawRange(sel);
    for (const s of state.slots) drawSlot(state, s, P, z, sel === s);
    for (const s of state.slots) drawBuilding(state, s);
    drawCastle(state);
    drawEnemies(state);
    drawProjectiles(state);
    drawAbilities(state, z, view.now);
  }

  return { resize, draw };
}
