// Draws the network on the poster. Reads the state, never changes it.
import { CONFIG } from './config.js';
import { CITY } from './sim/geo.js';
import { levelOf } from './sim/state.js';
import { nextRoute } from './sim/network.js';
import { THEME } from './theme.js';
import { shapePath } from './shapes.js';
import { drawBackdrop } from './backdrop.js';
import { drawPlane } from './planes.js';
import { chipSpot, fitLevel, onArc, planeOnScreen } from './view.js';

const C = THEME.color;
const S = THEME.size;
const TAU = Math.PI * 2;
const SEGMENTS = 24;
const tmp = { x: 0, y: 0, angle: 0 };
const clamp = (v) => Math.max(0, Math.min(1, v));

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const back = document.createElement('canvas');
  let w = 1; let h = 1; let dpr = 1;
  let fit = null; let backKey = '';
  const shown = new Map(); // eased values of the picture (ring, birth of a city, route flash), by key
  const pops = []; // rising "+3" after a landing

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = back.width = Math.round(w * dpr);
    canvas.height = back.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    backKey = '';
  }

  /** The view of a level; the poster behind it is painted only when level or size change. */
  function setLevel(level) {
    if (backKey === level.id) return fit;
    fit = fitLevel(level, w, h);
    const b = back.getContext('2d');
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackdrop(b, level.look, fit);
    backKey = level.id;
    shown.clear();
    return fit;
  }

  /** The title: Europe on the right, calm sea with the sun on the left for the words. */
  function setHome(level) {
    if (backKey === `home ${level.look}`) return;
    const b = back.getContext('2d');
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = w / 2500;
    drawBackdrop(b, level.look, { w, h, k, ox: w * 0.98, oy: h * 0.5 }, false);
    backKey = `home ${level.look}`;
  }

  function strokeArc(a, b, width, color) {
    ctx.beginPath();
    for (let i = 0; i <= SEGMENTS; i++) {
      onArc(fit, a, b, i / SEGMENTS, tmp);
      if (i) ctx.lineTo(tmp.x, tmp.y); else ctx.moveTo(tmp.x, tmp.y);
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawRoute(state, route, view, now) {
    const color = THEME.routes[route.color % THEME.routes.length];
    const flown = state.planes.some((p) => p.route === route.id);
    const target = view.planeDrag?.target === route.id || view.route === route.id;
    const age = clamp((now - (shown.get(`r${route.id}`) ?? shown.set(`r${route.id}`, now).get(`r${route.id}`))) / 260);
    const extra = (target ? 6 : 0) + (1 - age) * 7;
    if (view.planeDrag || view.plane) strokeArc(route.a, route.b, S.casing + 16, 'rgba(255,244,220,0.45)');
    strokeArc(route.a, route.b, S.casing + extra, C.paper);
    if (!flown) ctx.setLineDash([2, 13]);
    strokeArc(route.a, route.b, S.route + extra * 0.7, color);
    ctx.setLineDash([]);
  }

  function drawProfit(route) {
    const at = chipSpot(fit, route.a, route.b);
    const value = Math.round(route.profit);
    const text = `${value > 0 ? '+' : ''}${value}`.replace('-', '−');
    ctx.font = `700 14px ${THEME.font}`;
    const width = ctx.measureText(text).width + 34;
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.roundRect(at.x - width / 2, at.y - 13, width, 26, 13); ctx.fill();
    ctx.fillStyle = C.sun;
    ctx.beginPath(); ctx.arc(at.x - width / 2 + 14, at.y, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = value < 0 ? C.alarm : C.good;
    ctx.textAlign = 'left';
    ctx.fillText(text, at.x - width / 2 + 25, at.y + 1);
  }

  /** The waiting hall: every seat is visible, so the player sees how much room is left. */
  function drawHall(state, id, p) {
    const { waiting } = state.cities[id];
    const cols = Math.ceil(state.hall / 2);
    const dir = fit.side[id];
    const over = Math.max(0, waiting.length - state.hall);
    const width = cols * S.slot + 12;
    const x0 = !dir ? p.x - width / 2 : dir > 0 ? p.x + S.ring + 2 : p.x - S.ring - 2 - width;
    const y0 = dir ? p.y - S.slot - 5 : p.y + S.ring + 8;
    const rows = 2 + Math.min(3, Math.ceil(over / cols));
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.roundRect(x0, y0, width, 2 * S.slot + 10, 9); ctx.fill();
    if (over) {
      ctx.fillStyle = C.alarm;
      ctx.beginPath(); ctx.roundRect(x0, y0 + 2 * S.slot + 12, width, (rows - 2) * S.slot + 8, 9); ctx.fill();
    }
    const n = Math.max(state.hall, waiting.length);
    for (let i = 0; i < n && i < rows * cols; i++) {
      const row = Math.floor(i / cols); const col = i % cols;
      const x = x0 + 6 + (dir >= 0 ? col + 0.5 : cols - col - 0.5) * S.slot;
      const y = y0 + 5 + (row + 0.5) * S.slot + (row > 1 ? 6 : 0);
      if (i >= waiting.length) {
        ctx.fillStyle = C.seat;
        ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
        continue;
      }
      const route = nextRoute(state, id, waiting[i]);
      ctx.fillStyle = row > 1 ? C.paper : route ? THEME.routes[route.color % THEME.routes.length] : C.ink;
      shapePath(ctx, CITY[waiting[i]].shape, x, y, S.symbol);
      ctx.fill();
    }
  }

  function drawCity(state, id, view, now, dt) {
    const p = fit.at[id];
    const city = state.cities[id];
    const key = `c${id}`;
    if (!shown.has(key)) shown.set(key, now);
    const born = clamp((now - shown.get(key)) / 280);
    const ease = 1 - (1 - born) ** 3;
    drawHall(state, id, p);

    const held = view.press === id || view.drag?.from === id || view.drag?.target === id;
    const r = S.ring * (0.7 + 0.3 * ease) + (held ? 5 : 0);
    // The ring the player fears: it fills clockwise and runs back when the hall empties.
    const ringKey = `q${id}`;
    const ring = (shown.get(ringKey) ?? 0) + (city.ring - (shown.get(ringKey) ?? 0)) * Math.min(1, dt * 12);
    shown.set(ringKey, ring);
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 4, 0, TAU); ctx.fill();
    if (view.drag && !held && view.drag.from !== id) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9, 0, TAU); ctx.stroke();
    }
    if (ring > 0.004) {
      ctx.lineCap = 'butt';
      ctx.lineWidth = S.ringWidth;
      ctx.strokeStyle = C.alarmPale;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 1, 0, TAU); ctx.stroke();
      ctx.strokeStyle = C.alarm;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 1, -Math.PI / 2, -Math.PI / 2 + TAU * ring); ctx.stroke();
      ctx.lineCap = 'round';
    }
    ctx.fillStyle = C.ink;
    shapePath(ctx, CITY[id].shape, p.x, p.y, S.city * 0.72);
    ctx.fill();

  }

  function drawName(state, id) {
    const p = fit.at[id];
    const y = p.y - S.ring - 15;
    ctx.font = `700 17px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = C.paper;
    ctx.strokeText(CITY[id].name, p.x, y);
    ctx.fillStyle = C.ink;
    ctx.fillText(CITY[id].name, p.x, y);
    if (state.rush?.city === id) drawFlag(levelOf(state).rushName, p.x, y - 27);
  }

  /** A crowd is announced by a flag above the airport. */
  function drawFlag(text, x, y) {
    ctx.font = `700 14px ${THEME.font}`;
    const width = ctx.measureText(text).width + 24;
    ctx.fillStyle = C.sun;
    ctx.beginPath(); ctx.moveTo(x - width / 2, y - 13); ctx.lineTo(x + width / 2, y - 13); ctx.lineTo(x + width / 2 - 8, y);
    ctx.lineTo(x + width / 2, y + 13); ctx.lineTo(x - width / 2, y + 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.fillText(text, x - 3, y + 1);
  }

  function drawAircraft(state, plane, view) {
    if (view.planeDrag?.id === plane.id || !planeOnScreen(state, fit, plane, tmp)) return;
    const route = state.routes.find((r) => r.id === plane.route);
    const color = route ? THEME.routes[route.color % THEME.routes.length] : C.inkSoft;
    const size = S.plane[plane.type];
    if (view.plane === plane.id || view.pressPlane === plane.id) {
      ctx.fillStyle = C.sun;
      ctx.beginPath(); ctx.arc(tmp.x, tmp.y, size + 12, 0, TAU); ctx.fill();
    }
    drawPlane(ctx, plane.type, tmp.x, tmp.y, tmp.angle, size, color);
    if (plane.to && plane.load.length) { // how full it is
      const width = size * 1.5; const y = tmp.y + size + 9;
      ctx.lineCap = 'round';
      ctx.lineWidth = 8; ctx.strokeStyle = C.paper;
      ctx.beginPath(); ctx.moveTo(tmp.x - width / 2, y); ctx.lineTo(tmp.x + width / 2, y); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = color;
      ctx.beginPath(); ctx.moveTo(tmp.x - width / 2, y);
      ctx.lineTo(tmp.x - width / 2 + width * (plane.load.length / CONFIG.planes[plane.type].seats), y); ctx.stroke();
    }
  }

  function drawDrag(state, view) {
    const d = view.drag;
    const from = fit.at[d.from];
    if (d.target) {
      strokeArc(d.from, d.target, S.casing + 4, C.paper);
      strokeArc(d.from, d.target, S.route + 2, d.valid ? d.color : C.inkSoft);
      return;
    }
    for (const [width, color] of [[S.casing, C.paper], [S.route, d.color]]) {
      ctx.lineWidth = width; ctx.strokeStyle = color;
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }
  }

  /** The lifted aircraft follows the finger 1:1, a little above it so the finger does not hide it. */
  function drawLifted(state, view) {
    const d = view.planeDrag;
    const route = state.routes.find((r) => r.id === d.target);
    const size = S.plane[d.type] * 1.35;
    ctx.fillStyle = C.shadow;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, size * 0.8, size * 0.3, 0, 0, TAU); ctx.fill();
    drawPlane(ctx, d.type, d.x, d.y - 34, -0.35, size, route ? THEME.routes[route.color % THEME.routes.length] : C.ink);
  }

  /** Tutorial: a finger shows the gesture between two points. */
  function drawFinger(finger, now) {
    const t = (now % 1900) / 1900;
    const m = clamp((t - 0.12) / 0.6); const go = m * m * (3 - 2 * m);
    const { from, to } = finger;
    const x = from.x + (to.x - from.x) * go; const y = from.y + (to.y - from.y) * go;
    ctx.globalAlpha = Math.min(1, t * 9, (1 - t) * 6);
    ctx.lineWidth = 6; ctx.strokeStyle = C.paper;
    ctx.setLineDash([1, 14]);
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, TAU); ctx.fill();
    ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** The one big shape of the title poster: an aircraft that pulls its route across Europe. */
  function drawTitlePlane() {
    const x = w * 0.74; const y = h * 0.4; const r = Math.min(w * 0.19, h * 0.34);
    for (const [width, color] of [[r * 0.2, C.paper], [r * 0.11, THEME.routes[0]]]) {
      ctx.lineWidth = width; ctx.strokeStyle = color;
      ctx.beginPath(); ctx.moveTo(w * 0.4, h * 1.1); ctx.quadraticCurveTo(w * 0.56, h * 0.62, x, y); ctx.stroke();
    }
    drawPlane(ctx, 'jet', x, y, -0.62, r, THEME.routes[0]);
  }

  let last = 0;
  function draw(state, view, now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (view.home) setHome(levelOf(state)); else setLevel(levelOf(state));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.textBaseline = 'middle';
    if (view.home) { drawTitlePlane(); return; }
    for (const route of state.routes) drawRoute(state, route, view, now);
    if (view.drag) drawDrag(state, view);
    for (const id in state.cities) drawCity(state, id, view, now, dt);
    for (const plane of state.planes) drawAircraft(state, plane, view);
    if (state.cash !== null) for (const route of state.routes) drawProfit(route);
    for (const id in state.cities) drawName(state, id);

    ctx.font = `700 20px ${THEME.font}`;
    ctx.textAlign = 'center';
    for (let i = pops.length - 1; i >= 0; i--) {
      const age = (now - pops[i].at) / 900;
      if (age >= 1) { pops.splice(i, 1); continue; }
      const p = fit.at[pops[i].city];
      ctx.globalAlpha = Math.min(1, (1 - age) * 3);
      ctx.lineWidth = 6; ctx.strokeStyle = C.paper; ctx.fillStyle = C.good;
      const y = p.y + S.ring + 22 - 14 * (1 - (1 - age) ** 3);
      ctx.strokeText(pops[i].text, p.x, y);
      ctx.fillText(pops[i].text, p.x, y);
      ctx.globalAlpha = 1;
    }
    if (view.finger) drawFinger(view.finger, now);
    if (view.planeDrag) drawLifted(state, view);
  }

  return {
    resize, setLevel, draw,
    get fit() { return fit; },
    forget() { shown.clear(); pops.length = 0; },
    pop(city, text) { if (pops.length < 12) pops.push({ city, text, at: performance.now() }); },
  };
}
