// Draws the network on the painted map. Reads the state, never changes it.
import { CONFIG } from './config.js';
import { CITY } from './sim/geo.js';
import { hallOf, levelOf } from './sim/state.js';
import { nextRoute } from './sim/network.js';
import { THEME, routeColor } from './theme.js';
import { starsFor } from './sim/levels.js';
import { TEXT, profit } from './texts.js';
import { paint, whenPainted } from './painting.js';
import { drawAirport, drawRing, drawTooMany } from './airport.js';
import { drawPlane, place, sprite } from './planes.js';
import { bandOpen, bandRadius, chipSpot, fitLevel, planeOnScreen, traceArc } from './view.js';

const C = THEME.color;
const S = THEME.size;
const TAU = Math.PI * 2;
const FLAG_STAYS = 6000;
const CLOUDS = [[0, 0.2, 1.1], [0.42, 0.66, 1.45], [0.74, 0.34, 0.9]]; // start, height, size
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const tmp = { x: 0, y: 0, angle: 0 };
const clamp = (v) => Math.max(0, Math.min(1, v));

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // The painting lies in its own canvas below: the browser keeps it, a frame only draws what moves.
  const back = document.createElement('canvas');
  back.id = 'painting';
  canvas.before(back);
  let w = 1; let h = 1; let dpr = 1;
  let fit = null; let backKey = '';
  const flag = { city: null, until: 0 }; // the airport of the last crowd: its flag stays FLAG_STAYS ms after the last traveller
  const shown = new Map(); // eased values of the picture (ring, birth of a city, route flash), by key
  const pops = []; // rising "+3" after a landing
  let missed = null; // where a drag ended on nothing

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = back.width = Math.round(w * dpr);
    canvas.height = back.height = Math.round(h * dpr);
    canvas.style.width = back.style.width = `${w}px`; canvas.style.height = back.style.height = `${h}px`;
    backKey = '';
  }

  function paintBack(key, view) {
    const b = back.getContext('2d');
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(b, view);
    backKey = key;
  }

  /** The view of a level; the painting behind it is drawn only when level or size change. */
  function setLevel(level) {
    if (backKey === level.id) return fit;
    fit = fitLevel(level, w, h);
    paintBack(level.id, fit);
    shown.clear();
    return fit;
  }

  /** The title: western and southern Europe, the Atlantic on the left for the words. */
  function setHome() {
    if (backKey === 'home') return;
    const k = Math.max(w / 1400, h / 830);
    paintBack('home', { w, h, k, ox: -110 * k, oy: Math.max(h - CONFIG.map.h * k, -200 * k) });
  }
  whenPainted(() => { backKey = ''; });

  function strokeArc(a, b, width, color, dx = 0, dy = 0) {
    traceArc(ctx, fit, a, b, dx, dy);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawRoute(state, route, view, now) {
    const color = routeColor(route);
    const flown = state.planes.some((p) => p.route === route.id);
    const target = view.planeDrag?.target === route.id || view.route === route.id;
    const age = clamp((now - (shown.get(`r${route.id}`) ?? shown.set(`r${route.id}`, now).get(`r${route.id}`))) / 260);
    const extra = (target ? 5 : 0) + (1 - age) * 7;
    if (view.planeDrag || view.plane) strokeArc(route.a, route.b, S.casing + 14, 'rgba(255,250,238,0.5)');
    strokeArc(route.a, route.b, S.casing + 4, C.shadow, 2, 5);
    strokeArc(route.a, route.b, S.casing, C.shadow, 2, 4);
    strokeArc(route.a, route.b, S.casing + extra, C.paper);
    if (!flown) ctx.setLineDash([2, 13]);
    strokeArc(route.a, route.b, S.route + extra * 0.7, color);
    ctx.setLineDash([]);
  }

  /** What a route earned this week, beside its line. No landing yet: no tag. The tag swells for a moment when its number changes. */
  function drawProfit(route, now, routes) {
    if (!route.profit) return;
    const at = chipSpot(fit, route.a, route.b, routes);
    const key = `p${route.id}`; const seen = shown.get(key);
    if (!seen || seen.v !== route.profit) shown.set(key, { v: route.profit, at: seen ? now : -1e9 });
    const swell = calm.matches ? 0 : Math.max(0, 1 - (now - shown.get(key).at) / 320);
    const text = TEXT.perWeek(profit(route.profit)); // the sign counts one week: it says so
    ctx.font = `700 ${15 + swell * 3}px ${THEME.font}`;
    const width = ctx.measureText(text).width + 22; const high = 28 + swell * 4;
    for (const [color, dy] of [[C.shadow, 3], [C.paper, 0]]) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(at.x - width / 2, at.y - high / 2 + dy, width, high, 9); ctx.fill();
    }
    ctx.fillStyle = route.profit < 0 ? C.alarmInk : C.good;
    ctx.textAlign = 'center';
    ctx.fillText(text, at.x, at.y + 1);
  }

  /** Move a value of the picture towards its goal, from wherever it is. */
  function ease(key, goal, dt) {
    const v = shown.get(key) ?? goal;
    const next = Math.abs(goal - v) < 0.002 ? goal : v + (goal - v) * Math.min(1, dt * 12);
    shown.set(key, next);
    return next;
  }

  // One object for all airports of a frame.
  const stand = { x: 0, y: 0, shape: '', hall: 0, start: 0, gap: 0, n: 0, shown: 0, terminal: 0, runway: 0, ring: 0, stars: 3, grow: 1, sign: null, color: null };
  let crowd = null; let crowdOf = null; let crowdAt = '';
  stand.sign = (i) => CITY[crowd[i]].shape;
  stand.color = (i) => { const route = nextRoute(crowdOf, crowdAt, crowd[i]); return route ? routeColor(route) : null; }; // a traveller has the colour of the route, exactly

  function drawCity(state, id, view, now, dt) {
    const p = fit.at[id];
    const city = state.cities[id];
    const key = `c${id}`;
    if (!shown.has(key)) shown.set(key, now);
    const born = clamp((now - shown.get(key)) / 280);
    const held = view.press === id || view.city === id || view.drag?.from === id || view.drag?.target === id;
    crowd = city.waiting; crowdOf = state; crowdAt = id;
    stand.x = p.x; stand.y = p.y; stand.shape = CITY[id].shape; stand.hall = hallOf(state, id); stand.terminal = city.terminal; stand.runway = city.runway; 
    const open = bandOpen(state, fit, id, stand.hall); stand.start = open.start; stand.gap = open.gap;
    stand.n = crowd.length;
    stand.shown = ease(`n${id}`, crowd.length, dt);
    stand.ring = ease(`q${id}`, city.ring, dt);
    stand.stars = starsFor(state.peak);
    stand.grow = 0.7 + 0.3 * (1 - (1 - born) ** 3) + (held ? 0.16 : 0);
    if (view.drag && !held) {
      ctx.strokeStyle = C.paper; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, bandRadius(stand.hall) + S.bandWidth / 2 + 7, 0, TAU); ctx.stroke();
    }
    drawAirport(ctx, stand);
  }

  /** Ink on a soft light rim, readable on every colour of the painting. */
  function drawText(text, x, y, size = 18, color = C.ink) {
    const width = text.length * size * 0.75 + 24;
    place(ctx, sprite(`text ${text} ${size} ${color}`, width, size * 2, (g, s) => {
      g.font = `700 ${size}px ${THEME.font}`; g.textAlign = 'center';
      g.lineWidth = 3.5; g.strokeStyle = g.fillStyle = C.paper;
      g.shadowColor = C.paper; g.shadowBlur = 4 * s;
      g.strokeText(text, 0, 1); g.strokeText(text, 0, 1);
      g.shadowColor = 'transparent'; g.fillStyle = color;
      g.fillText(text, 0, 1);
    }), x, y);
  }

  function drawName(state, id, dt) {
    const p = fit.at[id]; const at = fit.name[id];
    // The name stays close until the crowd reaches its side; bigger halls push it further.
    const hall = hallOf(state, id);
    const wide = bandRadius(hall) - S.band;
    const crowded = state.cities[id].ring > 0 || state.cities[id].waiting.length > (bandOpen(state, fit, id, hall).gap ? 0 : hall * 0.58); // beside a short route the crowd may start at the name
    const near = ease(`m${id}`, crowded ? wide : S.city - S.band - S.bandWidth / 2 + (at.dx ? 3 : 0) + state.cities[id].terminal * 7 + (at.dx && state.cities[id].runway ? 32 : 0), dt);
    drawText(TEXT.city[id], at.x + at.dx * near, at.y + at.dy * near);
    // The flag says what comes: "Messe +7" counts down while the travellers arrive, and stays a moment after the last one.
    if (state.rush?.city === id) { flag.city = id; flag.until = performance.now() + FLAG_STAYS; }
    if (flag.city === id && (state.rush?.city === id || performance.now() < flag.until)) {
      const left = state.rush?.city === id ? state.rush.left : 0;
      drawFlag(left ? `${TEXT.rush[state.level]} +${left}` : TEXT.rush[state.level], p, fit.flag[id], bandRadius(hall), Math.abs(at.y - p.y) + near);
    }
  }

  /** A crowd is announced by a flag at the airport: above it on a pole, or where no neighbour stands (`fit.flag`). */
  function drawFlag(text, p, f, reach, name) {
    ctx.font = `700 19px ${THEME.font}`;
    const width = ctx.measureText(text).width + 30;
    const far = f.dx ? reach + 16 + width / 2 : f.own ? name + 32 : reach + 36;
    const x = p.x + f.dx * far; const y = p.y + f.dy * far;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - f.dx * (width / 2 - 2), y - f.dy * 12); ctx.lineTo(x - f.dx * (width / 2 + 12), y - f.dy * 26); ctx.stroke();
    for (const [color, dy] of [[C.shadow, 4], [C.sun, 0]]) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(x - width / 2, y - 14 + dy); ctx.lineTo(x + width / 2, y - 14 + dy); ctx.lineTo(x + width / 2 - 8, y + dy);
      ctx.lineTo(x + width / 2, y + 14 + dy); ctx.lineTo(x - width / 2, y + 14 + dy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'center';
    ctx.fillText(text, x - 3, y + 1);
  }

  function drawAircraft(state, plane, view) {
    if (view.planeDrag?.id === plane.id || !planeOnScreen(state, fit, plane, tmp)) return;
    const route = state.routes.find((r) => r.id === plane.route);
    const color = route ? routeColor(route) : C.inkSoft;
    const size = S.plane[plane.type];
    if (view.plane === plane.id || view.pressPlane === plane.id) {
      ctx.fillStyle = C.sun;
      ctx.beginPath(); ctx.arc(tmp.x, tmp.y, size + 11, 0, TAU); ctx.fill();
    }
    drawPlane(ctx, plane.type, tmp.x, tmp.y, tmp.angle, size, color, plane.load.length / CONFIG.planes[plane.type].seats, plane.to ? 1 : 0.25);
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
    const color = route ? routeColor(route) : C.sun;
    drawPlane(ctx, d.type, d.x, d.y - 34, -0.35, size, color, 0, 1.6);
  }

  /** The guide points at the thing itself: a dotted way for a drag, a ring around what the sentence speaks of. The finger is DOM (ui.js). */
  function drawMark(mark, now) {
    const beat = calm.matches ? 0.5 : (now % 1400) / 1400;
    if (mark.from) {
      for (const [width, color] of [[mark.bold ? 12 : 9, C.ink], [mark.bold ? 7 : 5, C.paper]]) {
        ctx.lineWidth = width; ctx.strokeStyle = color; ctx.globalAlpha = color === C.ink ? 0.35 : 1;
        ctx.setLineDash([1, 15]);
        ctx.beginPath(); ctx.moveTo(mark.from.x, mark.from.y); ctx.lineTo(mark.to.x, mark.to.y); ctx.stroke();
      }
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    if (mark.ring) {
      const r = mark.ring.r + 5 * Math.sin(beat * Math.PI);
      ctx.lineWidth = mark.bold ? 7 : 5; ctx.strokeStyle = C.paper;
      ctx.beginPath(); ctx.arc(mark.ring.x, mark.ring.y, r + 3, 0, TAU); ctx.stroke();
      ctx.lineWidth = mark.bold ? 4.5 : 3; ctx.strokeStyle = C.sun;
      ctx.beginPath(); ctx.arc(mark.ring.x, mark.ring.y, r + 3, 0, TAU); ctx.stroke();
    }
  }

  /** The title picture: an aircraft pulls its route across the painting. */
  function drawTitlePlane() {
    const x = w * 0.72; const y = h * 0.42; const r = Math.min(w * 0.15, h * 0.28);
    for (const [width, color, d] of [[r * 0.24, C.shadow, r * 0.09], [r * 0.2, C.paper, 0], [r * 0.115, THEME.routes[0], 0]]) {
      ctx.lineWidth = width; ctx.strokeStyle = color;
      ctx.beginPath(); ctx.moveTo(w * 0.3 + d, h * 1.1 + d); ctx.quadraticCurveTo(w * 0.5 + d, h * 0.62 + d, x + d, y + d); ctx.stroke();
    }
    drawPlane(ctx, 'jet', x, y, -0.62, r, THEME.routes[0], 0, 1, C.ink);
  }

  /** Cloud shadows drift over the land. A soft little picture, drawn large. */
  function drawClouds(now) {
    const cloud = sprite('cloud', 240, 150, (g, s) => {
      g.shadowColor = '#17404e'; g.shadowBlur = 26 * s; g.shadowOffsetX = 4000 * s; g.translate(-4000, 0);
      for (const [cx, cy, rx, ry] of [[-34, 6, 44, 17], [10, -10, 38, 19], [40, 10, 40, 13]]) { g.beginPath(); g.ellipse(cx, cy, rx, ry, -0.12, 0, TAU); g.fill(); }
    });
    const t = calm.matches ? 0 : now / 1000;
    ctx.globalAlpha = 0.2;
    for (const [from, high, size] of CLOUDS) {
      const wide = 760 * size; const span = w + wide;
      ctx.drawImage(cloud, ((from * span + t * 7) % span) - wide, high * h - wide * 0.3, wide, wide * 0.625);
    }
    ctx.globalAlpha = 1;
  }

  let last = 0;
  function draw(state, view, now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (view.home) setHome(); else setLevel(levelOf(state));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.textBaseline = 'middle';
    drawClouds(now);
    if (view.home) { drawTitlePlane(); return; }
    for (const route of state.routes) drawRoute(state, route, view, now);
    if (view.drag) drawDrag(state, view);
    for (const id in state.cities) drawCity(state, id, view, now, dt);
    // Signs with the profit lie under the aircraft: an aircraft is never hidden by one.
    if (fit.net !== state.net) { fit.chips = {}; fit.net = state.net; } // the network changed: the signs look for their places again
    if (state.cash !== null) for (const route of state.routes) drawProfit(route, now, state.routes);
    for (const plane of state.planes) drawAircraft(state, plane, view);
    // A running ring is the alarm: it shows above aircraft that stand at the airport.
    for (const id in state.cities) if (state.cities[id].ring > 0.004) drawRing(ctx, fit.at[id].x, fit.at[id].y, hallOf(state, id), ease(`q${id}`, state.cities[id].ring, 0));
    // The ring and the dotted way of the guide lie under names and numbers: what the guide points at stays readable.
    if (view.mark) drawMark(view.mark, now);
    for (const id in state.cities) drawTooMany(ctx, fit.at[id].x, fit.at[id].y, hallOf(state, id), state.cities[id].waiting.length);
    for (const id in state.cities) drawName(state, id, dt);

    for (let i = pops.length - 1; i >= 0; i--) {
      const age = (now - pops[i].at) / 900;
      if (age >= 1) { pops.splice(i, 1); continue; }
      const p = fit.at[pops[i].city]; const { dx, dy } = fit.pop[pops[i].city];
      const out = bandRadius(hallOf(state, pops[i].city)) + 30 + (calm.matches ? 12 : 12 * (1 - (1 - age) ** 3));
      ctx.globalAlpha = Math.min(1, (1 - age) * 3);
      drawText(pops[i].text, p.x + dx * out, p.y + dy * out, 21, C.good);
      ctx.globalAlpha = 1;
    }
    if (missed && now - missed.at < 700) {
      // Let go where no airport (or no route) is: a small empty place says so and fades.
      const age = (now - missed.at) / 700;
      ctx.globalAlpha = Math.min(1, (1 - age) * 2.5);
      ctx.lineWidth = 3; ctx.strokeStyle = C.paper; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(missed.x, missed.y, S.city, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 4; ctx.strokeStyle = C.ink;
      ctx.beginPath(); ctx.moveTo(missed.x - 7, missed.y - 7); ctx.lineTo(missed.x + 7, missed.y + 7); ctx.moveTo(missed.x + 7, missed.y - 7); ctx.lineTo(missed.x - 7, missed.y + 7); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (view.planeDrag) drawLifted(state, view);
  }

  return {
    resize, setLevel, draw, chipAt: (route) => chipSpot(fit, route.a, route.b),
    get fit() { return fit; },
    forget() { shown.clear(); pops.length = 0; missed = null; flag.city = null; },
    miss(x, y) { missed = { x, y, at: performance.now() }; },
    pop(city, text) { if (pops.length < 12) pops.push({ city, text, at: performance.now() }); },
  };
}
