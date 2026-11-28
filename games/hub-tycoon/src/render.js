// Drawing only – never mutates game state.
import { CONFIG } from './config.js';
import { applyCamera } from './engine/camera.js';
import { LAND, WATER } from './mapdata.js';
import { CITY, project, arcControl, arcPoint, MAP_BOUNDS } from './sim/geo.js';
import { capacity } from './sim/demand.js';
import { waitingTotal } from './sim/state.js';

const COLORS = {
  sea: '#0d141a',
  land: '#16212b',
  coast: '#2a3b4b',
  airport: '#f2f4f7',
  airportLocked: 'rgba(242,244,247,0.12)',
  ring: 'rgba(255,255,255,0.14)',
  ok: '#e8ebf0',
  warn: '#ffb347',
  full: '#ff5a4f',
  label: 'rgba(232,235,240,0.92)',
  labelShadow: 'rgba(13,20,26,0.95)',
  preview: 'rgba(255,255,255,0.75)',
  previewBad: 'rgba(255,90,79,0.8)',
  planeOutline: '#0d141a',
};

const RADIUS = { 1: 8, 2: 10.5, 3: 13 }; // screen px by city size
const WARN_SHARE = 0.7;
const tmp = { x: 0, y: 0, angle: 0 };

// Pre-projected coastline paths (world coordinates).
const landPaths = LAND.map((poly) => poly.map(([lon, lat]) => project(lon, lat)));
const waterPaths = WATER.map((poly) => poly.map(([lon, lat]) => project(lon, lat)));

export function airportRadius(id) {
  return RADIUS[CITY[id].size];
}

export function drawShape(ctx, shape, x, y, r) {
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (shape === 'square') ctx.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
  else if (shape === 'triangle') {
    ctx.moveTo(x, y - r * 1.1);
    ctx.lineTo(x + r * 1.05, y + r * 0.8);
    ctx.lineTo(x - r * 1.05, y + r * 0.8);
    ctx.closePath();
  } else if (shape === 'diamond') {
    ctx.moveTo(x, y - r * 1.2);
    ctx.lineTo(x + r * 1.0, y);
    ctx.lineTo(x, y + r * 1.2);
    ctx.lineTo(x - r * 1.0, y);
    ctx.closePath();
  }
  ctx.fill();
}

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

  function polyPath(pts) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  function drawMap(px) {
    ctx.fillStyle = COLORS.land;
    ctx.strokeStyle = COLORS.coast;
    ctx.lineWidth = 1.5 * px;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const p of landPaths) polyPath(p);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.sea;
    ctx.beginPath();
    for (const p of waterPaths) polyPath(p);
    ctx.fill();
    ctx.stroke();
  }

  function arcPath(a, b) {
    const A = CITY[a];
    const B = CITY[b];
    const C = arcControl(a, b);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo(C.x, C.y, B.x, B.y);
  }

  function drawRoutes(state, view, px) {
    ctx.lineCap = 'round';
    for (const r of state.routes) {
      const selected = view.selected?.kind === 'route' && view.selected.id === r.id;
      if (selected) {
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 12 * px;
        arcPath(r.a, r.b);
        ctx.stroke();
      }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = (selected ? 6 : 4.5) * px;
      arcPath(r.a, r.b);
      ctx.stroke();
    }
  }

  function drawPreview(view, px) {
    const d = view.drag;
    if (!d) return;
    const A = CITY[d.from];
    ctx.setLineDash([10 * px, 8 * px]);
    ctx.lineWidth = 4 * px;
    ctx.strokeStyle = d.valid === false ? COLORS.previewBad : COLORS.preview;
    if (d.target) {
      arcPath(d.from, d.target);
    } else {
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(d.wx, d.wy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawPlane(x, y, angle, color, px, size = 1) {
    const s = 11 * px * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(s * 1.25, 0);
    ctx.lineTo(-s * 0.8, s * 0.75);
    ctx.lineTo(-s * 0.4, 0);
    ctx.lineTo(-s * 0.8, -s * 0.75);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5 * px;
    ctx.strokeStyle = COLORS.planeOutline;
    ctx.stroke();
    ctx.restore();
  }

  function drawPlanes(state, px) {
    for (const p of state.planes) {
      if (p.route === null) continue;
      const r = state.routes.find((q) => q.id === p.route);
      if (!r) continue;
      if (p.mode === 'air') {
        arcPoint(p.from, p.to, p.t, tmp);
        drawPlane(tmp.x, tmp.y, tmp.angle, r.color, px);
      } else {
        // Parked at the gate: a little way out from the airport, pointing to the next destination.
        const rad = (airportRadius(p.from) + 10) * px;
        arcPoint(p.from, p.to, 0, tmp);
        const x = CITY[p.from].x + Math.cos(tmp.angle) * rad;
        const y = CITY[p.from].y + Math.sin(tmp.angle) * rad;
        drawPlane(x, y, tmp.angle, r.color, px, 0.8);
      }
    }
  }

  function drawAirports(state, view, px, now) {
    ctx.textBaseline = 'middle';
    for (const id of state.unlocked) {
      const c = CITY[id];
      const ap = state.airports[id];
      const r = airportRadius(id) * px;
      const total = waitingTotal(ap);
      const cap = capacity(id);
      const share = Math.min(1, total / cap);

      // New-city pulse.
      const age = state.day - (ap.since ?? 0);
      if (age < 4 && ap.since > 0) {
        const k = (now / 900) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
        ctx.lineWidth = 2 * px;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + (8 + 28 * k) * px, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Terminal gauge ring.
      const ringR = r + 5 * px;
      ctx.lineWidth = 4 * px;
      ctx.strokeStyle = COLORS.ring;
      ctx.beginPath();
      ctx.arc(c.x, c.y, ringR, 0, Math.PI * 2);
      ctx.stroke();
      if (share > 0) {
        let col = COLORS.ok;
        if (ap.full) col = (Math.floor(now / 400) % 2) ? COLORS.full : '#ff8a80';
        else if (share >= WARN_SHARE) col = COLORS.warn;
        ctx.strokeStyle = col;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(c.x, c.y, ringR, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
        ctx.stroke();
      }

      const selected = view.selected?.kind === 'airport' && view.selected.id === id;
      const isTarget = view.drag && (view.drag.target === id || view.drag.from === id);
      ctx.fillStyle = COLORS.airport;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * (selected || isTarget ? 1.15 : 1), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.color;
      drawShape(ctx, c.shape, c.x, c.y, r * 0.42);

      // Label.
      const fs = (c.size === 3 ? 15 : 13.5) * px;
      ctx.font = `600 ${fs}px -apple-system, system-ui, sans-serif`;
      ctx.textAlign = 'left';
      const lx = c.x + ringR + 6 * px;
      ctx.lineWidth = 4 * px;
      ctx.strokeStyle = COLORS.labelShadow;
      ctx.strokeText(c.name, lx, c.y);
      ctx.fillStyle = COLORS.label;
      ctx.fillText(c.name, lx, c.y);

      drawQueue(ap, c, lx, c.y + fs * 0.95, px);
    }
  }

  // Waiting passengers as destination symbols, one icon per `paxPerIcon`.
  function drawQueue(ap, c, x0, y0, px) {
    if (ap.waiting.length === 0) return;
    const U = CONFIG.ui;
    const byDest = new Map();
    for (const b of ap.waiting) byDest.set(b.dest, (byDest.get(b.dest) ?? 0) + b.n);
    const step = 11 * px;
    const perRow = 8;
    let i = 0;
    let drawn = 0;
    let rest = 0;
    for (const [dest, n] of byDest) {
      const icons = Math.max(1, Math.round(n / U.paxPerIcon));
      const D = CITY[dest];
      ctx.fillStyle = D.color;
      for (let k = 0; k < icons; k++) {
        if (drawn >= U.maxIconsPerAirport) { rest += n - k * U.paxPerIcon; break; }
        const col = i % perRow;
        const row = Math.floor(i / perRow);
        drawShape(ctx, D.shape, x0 + 4 * px + col * step, y0 + 5 * px + row * step, 4 * px);
        i++;
        drawn++;
      }
    }
    if (rest > 0) {
      ctx.font = `600 ${11 * px}px -apple-system, system-ui, sans-serif`;
      ctx.fillStyle = COLORS.label;
      const row = Math.floor((i - 1) / perRow);
      ctx.fillText(`+${Math.round(rest)}`, x0 + perRow * step + 2 * px, y0 + 5 * px + row * step);
    }
  }

  function draw(state, cam, view, now = 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.sea;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    applyCamera(ctx, cam, dpr);
    const px = 1 / cam.zoom;
    drawMap(px);
    drawRoutes(state, view, px);
    drawPreview(view, px);
    drawPlanes(state, px);
    drawAirports(state, view, px, now);
  }

  return { resize, draw };
}

export { MAP_BOUNDS };
