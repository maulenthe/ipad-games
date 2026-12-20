import { queueView } from './queueview.js';
import { waitingLines } from './sim/queue-symbols.js';
import { freeSpan, pickQueueRow } from './queue-hit.js';
import { boardingCues } from './sim/boarding-cues.js';
// Drawing only – never mutates game state. Style: "Streckennetz auf Kartenpapier" (ART.md).
import { openingGoal } from './sim/early-game.js';
import { drawSprite, loadSprite, planeSpriteNames, rivalPlaneSpriteName, terminalSpriteName } from './sprites.js';
import { CONFIG } from './config.js';
import { cityBlocks, colorWash, disk, drawAirportFacilities, drawPlaneSymbol } from './drawing.js';
import { THEME } from './theme.js';
import { gestureFrame } from './tutorial.js';
import { applyCamera, worldToScreen } from './engine/camera.js';
import { LAND, ATLANTIC_LAND, WATER } from './mapdata.js';
import { CITY, ATLANTIC_BOUNDS, MAP_BOUNDS, project, arcControl, arcPoint, distanceKm } from './sim/geo.js';
import { capacity, queueStatus } from './sim/demand.js';
import { cityPassengers, cityRings } from './sim/airport.js';
import { connectionBonus, nextCityAnnouncement } from './sim/city-rhythm.js';
import { fanFactor, wishTimeLeft } from './sim/wishes.js';
import { drawCitySymbol } from './shapes.js';
import { money } from './sim/format.js';
import { networkFeeRise } from './sim/network-cost.js';
import { routeOpeningCost, reachableAcross } from './sim/actions.js';

const K = THEME.color;
const L = THEME.line;
const RADIUS = { 1: 9, 2: 11, 3: 13.5 }; // screen px by city size
const NEW_CITY_DAYS = 4; // pulse + fade-in duration of a new city
const CHECK_DAYS = 0.3; // how long the income of a landing stays visible
const QUEUE_WIDTH = CONFIG.ui.queueReserveBlocks * (CONFIG.ui.queueDotsPerRow * CONFIG.ui.queueDotPitch + CONFIG.ui.queueBlockGap); // screen pixels
const tmp = { x: 0, y: 0, angle: 0 };
const previewPoint = { x: 0, y: 0, angle: 0 };

const landPaths = LAND.map((poly) => poly.map(([lon, lat]) => project(lon, lat)));
const atlanticPaths = ATLANTIC_LAND.map(poly => poly.map(([lon, lat]) => project(lon, lat)));
const atlanticLabel = project(CONFIG.map.atlanticLabel.lon, CONFIG.map.atlanticLabel.lat);
const waterPaths = WATER.map((poly) => poly.map(([lon, lat]) => project(lon, lat)));
const AREA = THEME.cityArea;
const blocksOf = new Map(); // city id -> house blocks (fixed per city)

export function airportRadius(id, terminal = 0) {
  return RADIUS[CITY[id].size] + terminal * THEME.radius.terminalStep;
}

export function routeColor(route) {
  return THEME.routes[route.colorIndex % THEME.routes.length];
}

/** Gentle ease-in-out for take-off and landing (render only). */
function ease(t) {
  return 0.5 * t + 0.5 * t * t * (3 - 2 * t);
}

export function createRenderer(canvas) {
  const rivalSprite = loadSprite(rivalPlaneSpriteName);
  const planeSprites = Object.fromEntries(Object.entries(planeSpriteNames).map(([type, name]) => [type, loadSprite(name)]));
  const terminalSprites = [1, 2, 3].map((level) => loadSprite(terminalSpriteName(level)));
  const ctx = canvas.getContext('2d');
  // Static map layer, re-rendered only when the camera or viewport changes.
  const mapLayer = document.createElement('canvas');
  const mctx = mapLayer.getContext('2d');
  const queues = new WeakMap();
  const queueOrigins = new Map();
  const queueRows = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let observedState = null;
  let previousPlanes = null;
  let boardingTick = -1;
  let boarding = [];
  let mapKey = '';
  let dpr = 1;
  // Town areas: when each city was first drawn, so a new city fades in (render state only).
  const areaSince = new Map();
  // Growth rings (QA 17.12.): rings drawn per city and when the newest one appeared, so it fades in (render state only).
  const ringsOf = new Map(); // city id -> { n, since }
  let ringVersion = 0;
  let areaState = null;

  function resize(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = mapLayer.width = Math.round(w * dpr);
    canvas.height = mapLayer.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    mapKey = '';
  }

  // Soft coasts (Art 09.12.): the curve runs through the midpoints, the coarse data points steer it.
  function polyPath(c, pts) {
    const n = pts.length;
    c.moveTo((pts[n - 1].x + pts[0].x) / 2, (pts[n - 1].y + pts[0].y) / 2);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % n];
      c.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    }
    c.closePath();
  }

  function landPath(c, atlantic) {
    c.beginPath();
    for (const p of landPaths) polyPath(c, p);
    if (atlantic) for (const p of atlanticPaths) polyPath(c, p);
  }

  /** Opacity of something that appeared at `since`: 0 → 1 in fadeMs (ease-out), at once with reduced motion. */
  function fadeIn(since, now) {
    const t = (now - since) / AREA.fadeMs;
    return t >= 1 || reducedMotion.matches ? 1 : 1 - (1 - Math.max(0, t)) ** 3;
  }

  function areaAlpha(id, now) {
    return fadeIn(areaSince.get(id), now);
  }

  /** The cities of a new game show their areas at once; a city unlocked later fades in. */
  function trackAreas(state, now) {
    const first = areaState !== state;
    if (first) { areaState = state; areaSince.clear(); ringsOf.clear(); }
    let fading = 0;
    for (const id of state.unlocked) {
      if (!areaSince.has(id)) areaSince.set(id, first ? -Infinity : now);
      if (areaAlpha(id, now) < 1) fading = now;
      const n = cityRings(cityPassengers(state, id));
      const rings = ringsOf.get(id);
      if (!rings) ringsOf.set(id, { n, since: -Infinity });
      else if (rings.n !== n) {
        rings.since = n > rings.n ? now : -Infinity; // a new ring fades in, a lost one goes at once
        rings.n = n;
        ringVersion++;
      }
      if (fadeIn(ringsOf.get(id).since, now) < 1) fading = now;
    }
    return `${state.unlocked.length}|${fading}|${ringVersion}`;
  }

  // Town areas (Art 17.12.): a soft disc by city size with a few house blocks, on land only, under everything else.
  function drawCityAreas(c, px, state, now) {
    c.save();
    landPath(c, state.mode === 'transatlantic');
    c.clip();
    c.fillStyle = K.cityArea;
    c.globalAlpha = AREA.alpha;
    c.beginPath(); // one path for all settled areas: overlaps do not darken
    for (const id of state.unlocked) {
      const city = CITY[id];
      if (areaAlpha(id, now) < 1) continue;
      c.moveTo(city.x + AREA.diameter[city.size] / 2 * px, city.y);
      c.arc(city.x, city.y, AREA.diameter[city.size] / 2 * px, 0, Math.PI * 2);
    }
    c.fill();
    for (const id of state.unlocked) {
      const city = CITY[id];
      const alpha = areaAlpha(id, now);
      if (alpha < 1) {
        c.fillStyle = K.cityArea;
        c.globalAlpha = AREA.alpha * alpha;
        c.beginPath(); c.arc(city.x, city.y, AREA.diameter[city.size] / 2 * px, 0, Math.PI * 2); c.fill();
      }
      if (!blocksOf.has(id)) blocksOf.set(id, cityBlocks(id, city.size));
      c.fillStyle = K.cityBlock;
      c.globalAlpha = alpha;
      for (const b of blocksOf.get(id)) c.fillRect(city.x + b.x * px, city.y + b.y * px, b.w * px, b.h * px);
    }
    // Growth rings: one ring outside the area for each step of travellers my airline carries here per day.
    c.strokeStyle = K.cityRing;
    c.lineWidth = AREA.ringWidth * px;
    for (const id of state.unlocked) {
      const city = CITY[id];
      const { n, since } = ringsOf.get(id);
      for (let i = 0; i < n; i++) {
        c.globalAlpha = areaAlpha(id, now) * (i === n - 1 ? fadeIn(since, now) : 1);
        c.beginPath();
        c.arc(city.x, city.y, (AREA.diameter[city.size] / 2 + AREA.ringGap * (i + 1)) * px, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  function renderMapLayer(cam, state, now) {
    const atlantic = state.mode === 'transatlantic';
    const key = `${atlantic}|${cam.x}|${cam.y}|${cam.zoom}|${mapLayer.width}|${mapLayer.height}|${trackAreas(state, now)}`;
    if (key === mapKey) return;
    mapKey = key;
    const c = mctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = colorWash(c, 0, 0, mapLayer.width * 0.35, mapLayer.height, K.seaLight, K.seaDeep);
    c.fillRect(0, 0, mapLayer.width, mapLayer.height);
    applyCamera(c, cam, dpr);
    const px = 1 / cam.zoom;
    const { minX, minY, maxX, maxY } = atlantic ? ATLANTIC_BOUNDS : MAP_BOUNDS;
    drawChartGrid(c, px, atlantic ? CONFIG.map.atlanticExtent : CONFIG.map.extent);
    c.lineJoin = 'round';
    landPath(c, atlantic);
    c.strokeStyle = K.coastShelf;
    c.lineWidth = L.coastShelf * px;
    c.stroke();
    c.fillStyle = colorWash(c, minX, maxY, maxX, minY, K.landLight, K.landShade);
    c.fill();
    drawCityAreas(c, px, state, now);
    landPath(c, atlantic);
    c.strokeStyle = K.coast;
    c.lineWidth = L.coast * px;
    c.stroke();
    c.fillStyle = colorWash(c, minX, minY, maxX, maxY, K.seaLight, K.seaDeep);
    c.beginPath();
    for (const p of waterPaths) polyPath(c, p);
    c.fill();
    c.stroke();
    if (atlantic) {
      c.fillStyle = K.chartLabel;
      c.font = `600 ${13 * px}px system-ui, sans-serif`;
      c.textAlign = 'center';
      c.fillText(CONFIG.map.atlanticLabel.name, atlanticLabel.x, atlanticLabel.y);
    }
  }

  function drawChartGrid(c, px, { lonMin, lonMax, latMin, latMax }) {
    c.beginPath();
    for (let lon = Math.ceil(lonMin / 5) * 5; lon < lonMax; lon += 5) {
      const south = project(lon, latMin);
      const north = project(lon, latMax);
      c.moveTo(south.x, south.y);
      c.lineTo(north.x, north.y);
    }
    for (let lat = Math.ceil(latMin / 5) * 5; lat < latMax; lat += 5) {
      const west = project(lonMin, lat);
      const east = project(lonMax, lat);
      c.moveTo(west.x, west.y);
      c.lineTo(east.x, east.y);
    }
    c.strokeStyle = K.seaRule;
    c.lineWidth = px;
    c.stroke();
  }

  function arcPath(a, b, bend) {
    const A = CITY[a];
    const B = CITY[b];
    const C = arcControl(a, b, bend);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo(C.x, C.y, B.x, B.y);
  }

  function drawRoutes(state, view, px) {
    ctx.lineCap = 'round';
    for (const r of state.routes) {
      const selected = view.selected?.kind === 'route' && view.selected.id === r.id;
      if (selected) {
        ctx.strokeStyle = K.inkFaint;
        ctx.lineWidth = L.routeSelectedHalo * px;
        arcPath(r.a, r.b);
        ctx.stroke();
      }
      ctx.strokeStyle = routeColor(r);
      ctx.lineWidth = L.route * px;
      arcPath(r.a, r.b);
      ctx.stroke();
    }
  }

  function drawPreview(state, view, px, now) {
    const d = view.drag;
    if (!d) return;
    const A = CITY[d.from];
    if (d.jumpedAt !== undefined) drawReachRings(state, d, px, now);
    ctx.setLineDash([10 * px, 9 * px]);
    ctx.lineCap = 'round';
    ctx.lineWidth = L.route * px;
    ctx.strokeStyle = d.valid === false ? K.warn : K.preview;
    if (d.target) {
      ctx.setLineDash([]);
      ctx.strokeStyle = d.valid === false ? K.warn : THEME.routes[nextColorIndex(state)];
      arcPath(d.from, d.target);
    } else {
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(d.wx, d.wy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (d.target && d.valid !== false) drawRouteCost(state, arcPoint(d.from, d.target, 0.5, previewPoint), px);
  }

  /** Transatlantik: after the jump to the ocean view the cities the finger can reach glow for a moment (QA 09.12.). */
  function drawReachRings(state, d, px, now) {
    const t = (now - d.jumpedAt) / CONFIG.ui.reachRingMs;
    if (t < 0 || t >= 1) return;
    ctx.strokeStyle = K.accent;
    ctx.lineWidth = 3 * px;
    ctx.globalAlpha = 1 - t;
    for (const id of reachableAcross(state, d.from)) {
      const c = CITY[id];
      ctx.beginPath();
      ctx.arc(c.x, c.y, (airportRadius(id) + 8 + 14 * t) * px, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Before the finger lifts: what the new route costs today and how much the network costs rise per day. */
  function drawRouteCost(state, at, px) {
    const rise = networkFeeRise(state);
    const lines = ['Route ' + money(routeOpeningCost(state))];
    if (rise > 0) lines.push('Netzkosten +' + money(rise) + ' pro Tag');
    ctx.font = `700 ${14 * px}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4 * px;
    ctx.lineJoin = 'round';
    lines.forEach((text, i) => {
      const y = at.y - (lines.length - i) * 18 * px;
      ctx.strokeStyle = K.labelHalo;
      ctx.strokeText(text, at.x, y);
      ctx.fillStyle = i ? K.warn : K.ink;
      ctx.fillText(text, at.x, y);
    });
  }

  function nextColorIndex(state) {
    const used = new Set(state.routes.map((r) => r.colorIndex));
    for (let i = 0; i < THEME.routes.length; i++) if (!used.has(i)) return i;
    return state.routes.length % THEME.routes.length;
  }

  function drawPlane(x, y, angle, color, px, type, size = 1, sprite = planeSprites[type]) {
    const diameter = CONFIG.ui.planeSpritePx[type] * px * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.save();
    ctx.shadowColor = K.aircraftShadow;
    ctx.shadowOffsetY = 2 * dpr;
    ctx.shadowBlur = 3 * dpr;
    ctx.rotate(Math.PI / 2); // Aircraft sprites face north; the route angle points east at zero.
    const drawn = drawSprite(ctx, sprite, 0, 0, diameter);
    if (!drawn) {
      ctx.rotate(-Math.PI / 2);
      drawPlaneSymbol(ctx, diameter / 2.5, color, 2 * px);
    }
    ctx.restore();
    if (drawn) disk(ctx, -diameter * 0.26, 0, 2.5 * px, color);
    ctx.restore();
  }

  /** The income of a landing rises above the aircraft as a coin with its amount. */
  function drawIncome(x, y, amount, px, alpha) {
    ctx.globalAlpha = alpha;
    const label = '+' + money(amount);
    ctx.font = `700 ${14 * px}px ${THEME.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    disk(ctx, x - 9 * px, y, 6.5 * px, K.gold, K.white, 1.5 * px);
    ctx.lineWidth = 4 * px;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = K.labelHalo;
    ctx.strokeText(label, x, y);
    ctx.fillStyle = K.goodInk;
    ctx.fillText(label, x, y);
    ctx.globalAlpha = 1;
  }

  /** A short white trail behind an aircraft in the air. */
  function drawContrail(p, t, px) {
    const U = CONFIG.ui;
    ctx.lineCap = 'round';
    ctx.strokeStyle = K.white;
    for (let i = 0; i < U.contrailSteps; i++) {
      const head = t - U.contrailLength * i / U.contrailSteps;
      if (head <= 0) break;
      const tail = Math.max(0, t - U.contrailLength * (i + 1) / U.contrailSteps);
      arcPoint(p.from, p.to, head, tmp);
      ctx.beginPath();
      ctx.moveTo(tmp.x, tmp.y);
      arcPoint(p.from, p.to, tail, tmp);
      ctx.lineTo(tmp.x, tmp.y);
      ctx.globalAlpha = 0.45 * (1 - i / U.contrailSteps);
      ctx.lineWidth = (3.5 - 2.5 * i / U.contrailSteps) * px;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawRival(state, px) {
    const rival = state.competition ?? state.competitionPlan;
    if (!rival) return;
    const { a, b, since } = rival;
    ctx.save();
    ctx.strokeStyle = state.competition ? K.rival : K.rivalPreview;
    ctx.lineWidth = L.rival * px;
    ctx.setLineDash(L.rivalDash.map(segment => segment * px));
    arcPath(a, b, L.rivalArcBend);
    ctx.stroke();
    ctx.restore();
    if (!state.competition) return;

    const { model } = CONFIG.competition;
    const aircraft = CONFIG.planes[model];
    const flight = distanceKm(a, b) / aircraft.speed;
    const cycle = flight + aircraft.turnaroundDays;
    const elapsed = Math.max(0, state.day - since) / cycle;
    const outward = Math.floor(elapsed) % 2 === 0;
    const t = Math.min(1, (elapsed % 1) * cycle / flight);
    arcPoint(outward ? a : b, outward ? b : a, t, tmp, L.rivalArcBend);
    drawPlane(tmp.x, tmp.y, tmp.angle, K.rival, px, model, 0.8, rivalSprite);
  }

  /** World position and heading of an aircraft as drawn: in the air on its arc, on the ground beside the terminal. */
  function planePoint(state, p, px, out) {
    if (p.mode === 'air') return arcPoint(p.from, p.to, ease(p.t), out);
    const rad = (airportRadius(p.from, state.airports[p.from].upgrades.terminal) + 12) * px;
    arcPoint(p.from, p.to, 0, out);
    out.x = CITY[p.from].x + Math.cos(out.angle) * rad;
    out.y = CITY[p.from].y + Math.sin(out.angle) * rad;
    return out;
  }

  /** The aircraft under the finger (screen px), or null. Aircraft that already change route are left out. */
  function pickPlane(state, cam, sx, sy) {
    const px = 1 / cam.zoom;
    let best = null;
    let bestD = CONFIG.ui.planeHitPx;
    for (const p of state.planes) {
      if (p.route === null || p.pendingRoute !== null) continue;
      planePoint(state, p, px, tmp);
      const at = worldToScreen(cam, tmp.x, tmp.y);
      const d = Math.hypot(at.x - sx, at.y - sy);
      if (d < bestD) { bestD = d; best = { id: p.id, d }; }
    }
    return best;
  }

  function drawPlanes(state, px) {
    for (const p of state.planes) {
      if (p.route === null) continue;
      const r = state.routes.find((q) => q.id === p.route);
      if (!r) continue;
      const color = routeColor(r);
      if (p.mode === 'air') drawContrail(p, ease(p.t), px); // uses tmp, so before planePoint
      planePoint(state, p, px, tmp);
      if (p.mode === 'air') {
        // The aircraft climbs after take-off and sinks before landing.
        drawPlane(tmp.x, tmp.y, tmp.angle, color, px, p.type, 1);
      } else {
        // Parked at the gate, pointing to the next destination.
        drawPlane(tmp.x, tmp.y, tmp.angle, color, px, p.type, 0.8);
        const T = CONFIG.planes[p.type];
        const since = T.turnaroundDays - p.wait;
        if (p.mode === 'ground' && p.lastRevenue > 0 && since >= 0 && since < CHECK_DAYS) {
          const k = since / CHECK_DAYS;
          drawIncome(CITY[p.from].x + 14 * px, CITY[p.from].y - (22 + CONFIG.ui.incomeRisePx * k) * px, p.lastRevenue, px, 1 - k * k);
        }
      }
    }
  }

  /** An aircraft on the finger: the target route glows, the aircraft follows the finger 1:1. */
  function drawPlaneDrag(state, view, px) {
    const d = view.planeDrag;
    if (!d) return;
    const route = d.target === null ? null : state.routes.find((r) => r.id === d.target);
    if (route) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = d.forecast?.reason ? K.warn : routeColor(route);
      ctx.lineWidth = L.route * 3 * px;
      ctx.lineCap = 'round';
      arcPath(route.a, route.b);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    drawPlane(d.wx, d.wy, -Math.PI / 2, route ? routeColor(route) : K.preview, px, d.type, 1.2);
  }

  function drawConnections(state, view, px, now) {
    const announcement = nextCityAnnouncement(state);
    ctx.lineWidth = 2 * px;
    ctx.setLineDash([5 * px, 6 * px]);
    for (const id of state.unlocked) {
      const connection = state.airports[id].connection;
      if (!connection) continue;
      const from = CITY[id];
      const to = CITY[connection.dest];
      ctx.strokeStyle = K.hintLine;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    if (announcement) {
      const city = CITY[announcement.id];
      disk(ctx, city.x, city.y, airportRadius(city.id) * px, K.queuePaper, K.accent, 2 * px);
      drawCitySymbol(ctx, city.id, city.x, city.y, 5 * px);
      ctx.setLineDash([]);
      ctx.textAlign = 'left';
      ctx.font = `700 ${14 * px}px ${THEME.font}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = K.ink;
      ctx.fillText(city.name + ' · +' + announcement.days + ' T', city.x + 18 * px, city.y);
    }
    ctx.setLineDash([]);

    for (const id of state.unlocked) {
      const connection = state.airports[id].connection;
      if (!connection) continue;
      const city = CITY[id];
      const y = city.y - (airportRadius(id) + 7) * px;
      // The marker pulses while the welcome bonus lasts and then stays calm: a late city has no penalty.
      const calm = reducedMotion.matches || connectionBonus(state, connection) === 0;
      ctx.globalAlpha = calm ? 1 : 0.75 + 0.25 * Math.sin(now / 260);
      disk(ctx, city.x, y, 8 * px, K.panel, K.accent, 2 * px);
      ctx.font = `700 ${11 * px}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = K.accent;
      ctx.fillText('!', city.x, y);
      ctx.globalAlpha = 1;
    }
  }

  /** A wish: a dashed line to its destination and a badge with the destination symbol; the ring is the time left. */
  function drawWishes(state, px) {
    for (const wish of state.wishes?.list ?? []) {
      const from = CITY[wish.from];
      const to = CITY[wish.to];
      ctx.strokeStyle = K.gold;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2 * px;
      ctx.setLineDash([3 * px, 6 * px]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const r = THEME.radius.wishBadge * px;
      const y = from.y - (airportRadius(wish.from) + 7) * px - r;
      disk(ctx, from.x, y, r, K.panel, K.inkFaint, 1.5 * px);
      ctx.strokeStyle = K.gold;
      ctx.lineWidth = 4 * px;
      ctx.beginPath();
      ctx.arc(from.x, y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * wishTimeLeft(state, wish));
      ctx.stroke();
      drawCitySymbol(ctx, wish.to, from.x, y, r * 0.5);
    }
  }

  function drawAirports(state, cam, view, px, now) {
    const showOpeningPair = openingGoal(state) === 'route';
    const left = cam.x - cam.viewW / 2 * px;
    const right = cam.x + cam.viewW / 2 * px;
    const top = cam.y - cam.viewH / 2 * px;
    const bottom = cam.y + cam.viewH / 2 * px;
    const free = freeSpan(left, right, view.panelSide, CONFIG.camera.panelFitRight * px);
    ctx.textBaseline = 'middle';
    for (const id of state.unlocked) {
      const c = CITY[id];
      const ap = state.airports[id];
      const r = airportRadius(id, ap.upgrades.terminal) * px;
      const age = state.day - (ap.since ?? 0);
      const fresh = ap.since > 0 && age < NEW_CITY_DAYS;
      const appear = fresh ? Math.min(1, age / 1.2) : 1;

      if (fresh && !state.rhythm) {
        const k = (now / 1100) % 1;
        ctx.strokeStyle = K.ink;
        ctx.globalAlpha = 0.45 * (1 - k);
        ctx.lineWidth = 2 * px;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + (8 + 30 * k) * px, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (showOpeningPair && CONFIG.tutorial.cities.includes(id)) {
        ctx.strokeStyle = K.accent;
        ctx.lineWidth = 2 * px;
        ctx.setLineDash(CONFIG.earlyGame.goalDash.map(length => length * px));
        ctx.beginPath(); ctx.arc(c.x, c.y, r + CONFIG.earlyGame.goalRingOffset * px, 0, 2 * Math.PI); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Airport disc with the city symbol.
      const active = (view.selected?.kind === 'airport' && view.selected.id === id)
        || (view.drag && (view.drag.target === id || view.drag.from === id));
      const rr = r * (active ? 1.18 : 1) * (0.6 + 0.4 * appear);
      ctx.globalAlpha = appear;
      drawAirportFacilities(ctx, c.x, c.y, rr, ap.upgrades, px);
      const terminalSprite = terminalSprites[ap.upgrades.terminal - 1];
      if (terminalSprite) drawSprite(ctx, terminalSprite, c.x, c.y - rr * 0.95, rr * 2.6);
      disk(ctx, c.x, c.y, rr, K.white, K.ink, L.airportOutline * px);
      drawCitySymbol(ctx, id, c.x, c.y, rr * 0.45);
      if (state.hubs.includes(id)) {
        // Hubs get a double ring (ART.md).
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = L.airportOutline * px;
        ctx.beginPath();
        ctx.arc(c.x, c.y, rr + 4 * px, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Label with a paper halo.
      const fs = (c.size === 3 ? 16 : 14) * px;
      ctx.font = `600 ${fs}px ${THEME.font}`;
      ctx.textAlign = 'left';
      const labelWidth = ctx.measureText(c.name).width;
      const onRight = c.x + r + 11 * px + Math.max(labelWidth, QUEUE_WIDTH * px) <= free.right - 8 * px;
      const lx = onRight ? c.x + r + 11 * px : c.x - r - 11 * px - labelWidth;
      ctx.lineWidth = 4 * px;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = K.labelHalo;
      ctx.strokeText(c.name, lx, c.y);
      ctx.fillStyle = K.ink;
      ctx.fillText(c.name, lx, c.y);
      if (fanFactor(state, id) > 1) { // fans from a fulfilled wish: a small gold heart next to the name
        ctx.fillStyle = K.gold;
        ctx.textAlign = onRight ? 'left' : 'right';
        ctx.fillText('♥', onRight ? lx + labelWidth + 4 * px : lx - 4 * px, c.y);
        ctx.textAlign = 'left';
      }
      const swing = state.swings?.current;
      if (swing?.city === id) { // demand swing: an arrow next to the name, faint while it is only announced
        const shift = (fanFactor(state, id) > 1 ? 20 : 4) * px;
        ctx.fillStyle = swing.factor > 1 ? K.goodInk : K.danger;
        if (state.lastDay < swing.from) ctx.globalAlpha *= 0.45;
        ctx.textAlign = onRight ? 'left' : 'right';
        ctx.fillText(swing.factor > 1 ? '▲' : '▼', onRight ? lx + labelWidth + shift : lx - shift, c.y);
        ctx.textAlign = 'left';
      }
      ctx.globalAlpha = 1;

      const cap = capacity(id, state);
      let record = queues.get(ap);
      if (!record || record.tick !== state.tick || record.cap !== cap) {
        const status = queueStatus(ap, cap, state.rhythm);
        const lines = waitingLines(state, id);
        record = { tick: state.tick, cap, status, lines, view: queueView(lines, status, cap) };
        queues.set(ap, record);
      }
      if (c.x < left || c.x > right || c.y < top || c.y > bottom) continue;
      // Left of the city the row ends at the city, so it never reaches into a neighbour's line.
      const queueEnd = onRight ? null : c.x - r - 5 * px;
      drawQueue(id, record, onRight ? lx : free.left + 9 * px, queueEnd, c.x, c.y, rr, bottom - CONFIG.camera.hudBottom * px, px);
    }
  }

  function queueColor(colorIndex) {
    return colorIndex === null ? K.danger : colorIndex < 0 ? K.inkSoft : THEME.routes[colorIndex % THEME.routes.length];
  }

  /** One dot: filled = a full group of travellers, open = fewer. A white edge keeps it readable on land, sea and lines. */
  function queueDot(x, y, color, px, open = false) {
    const radius = CONFIG.ui.queueDotRadius * px;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = K.white;
    ctx.fill();
    if (open) {
      ctx.lineWidth = 1.4 * px;
      ctx.strokeStyle = color;
      ctx.stroke();
      return;
    }
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = K.white;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawQueue(cityId, { status, lines, view }, x0, xEnd, cityX, cityY, cityRadius, bottomLimit, px) {
    if (!status.waiting) return;
    const u = CONFIG.ui;
    const pitch = u.queueDotPitch * px;
    const gap = u.queueBlockGap * px;
    const width = view.columns * pitch + Math.max(0, view.blocks.length - 1) * gap;
    if (xEnd !== null) x0 = Math.max(x0, xEnd - width);
    // A single arc makes terminal pressure visible without a large table on the map.
    const ring = cityRadius + u.queueRingOffset * px;
    ctx.strokeStyle = K.inkFaint;
    ctx.lineWidth = u.queueRingWidth * px;
    ctx.beginPath(); ctx.arc(cityX, cityY, ring, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = view.full ? K.queueAlert : K.accent;
    ctx.beginPath(); ctx.arc(cityX, cityY, ring, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * view.fill); ctx.stroke();
    if (!view.blocks.length) return;
    // Below the name, or above it when the rows would run under the fleet bar.
    const height = (view.rows - 1) * pitch;
    const below = cityY + 16 * px + height + 6 * px <= bottomLimit;
    const rowY = below ? cityY + 16 * px : cityY - 16 * px - height;
    queueRows.push({ city: cityId, left: x0 - 8 * px, right: x0 + width + 8 * px, y: rowY + height / 2, halfHeight: height / 2 + 12 * px });
    const origins = boarding.length ? new Map() : null;
    if (origins) queueOrigins.set(cityId, origins);
    let x = x0 + pitch / 2;
    view.blocks.forEach((block, index) => {
      const color = queueColor(block.colorIndex);
      if (origins && lines[index]?.next) origins.set(lines[index].next, { x, y: rowY });
      const dots = block.full + (block.part ? 1 : 0);
      for (let i = 0; i < dots; i++) {
        queueDot(x + (i % u.queueDotsPerRow) * pitch, rowY + Math.floor(i / u.queueDotsPerRow) * pitch, color, px, i >= block.full);
      }
      x += block.columns * pitch + gap;
    });
  }

  function updateBoarding(state, now) {
    if (observedState !== state) {
      observedState = state; previousPlanes = null; boardingTick = -1; boarding = [];
    }
    boarding = boarding.filter(cue => now - cue.start < CONFIG.ui.boardingCueMs);
    if (state.tick !== boardingTick) {
      boardingTick = state.tick;
      const observed = boardingCues(previousPlanes, state.planes);
      previousPlanes = observed.next;
      if (!reducedMotion.matches) {
        const room = Math.max(0, CONFIG.ui.boardingCueLimit - boarding.length);
        for (const cue of observed.cues.slice(0, room)) boarding.push({ ...cue, start: now });
      }
    }
    if (reducedMotion.matches) boarding = [];
  }

  function drawBoarding(state, px, now) {
    for (const cue of boarding) {
      const plane = state.planes.find(item => item.id === cue.planeId && item.mode === 'air');
      if (!plane || !CITY[cue.from] || !CITY[cue.dest]) continue;
      const t = Math.max(0, Math.min(1, (now - cue.start) / CONFIG.ui.boardingCueMs));
      arcPoint(plane.from, plane.to, ease(plane.t), tmp);
      const start = queueOrigins.get(cue.from)?.get(plane.to) ?? CITY[cue.from];
      const x = start.x + (tmp.x - start.x) * t;
      const y = start.y + (tmp.y - start.y) * t;
      const route = state.routes.find(item => item.id === plane.route);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      queueDot(x, y, route ? routeColor(route) : K.inkSoft, px);
      ctx.restore();
    }
  }

  // Tutorial finger (Art 16.12.): a dashed arc to the gesture's target, a white finger gliding along it.
  const gestureArc = { ax: 0, ay: 0, cx: 0, cy: 0, bx: 0, by: 0 };
  const gestureAt = { progress: 0, alpha: 0 };
  function gestureColor(state, g) {
    return g.tap ? routeColor(state.routes[0]) : THEME.routes[nextColorIndex(state)];
  }

  function placeGesture(g, px) {
    const G = CONFIG.tutorial.gesture;
    const B = CITY[g.to];
    const a = gestureArc;
    a.bx = B.x; a.by = B.y;
    if (g.from) {
      const A = CITY[g.from];
      const C = arcControl(g.from, g.to); // the same arc the route will take
      a.ax = A.x; a.ay = A.y; a.cx = C.x; a.cy = C.y;
      return;
    }
    a.ax = B.x + G.tapFrom[0] * px; a.ay = B.y + G.tapFrom[1] * px;
    a.cx = (a.ax + B.x) / 2 - (B.y - a.ay) * 0.25;
    a.cy = (a.ay + B.y) / 2 + (B.x - a.ax) * 0.25;
  }

  function drawGestureArc(state, view, px) {
    const g = view.gesture;
    if (!g) return;
    placeGesture(g, px);
    const a = gestureArc;
    ctx.globalAlpha = CONFIG.tutorial.gesture.arcAlpha;
    ctx.strokeStyle = gestureColor(state, g);
    ctx.lineWidth = L.route * px;
    ctx.lineCap = 'round';
    ctx.setLineDash([10 * px, 9 * px]);
    ctx.beginPath();
    ctx.moveTo(a.ax, a.ay);
    ctx.quadraticCurveTo(a.cx, a.cy, a.bx, a.by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  function drawGestureFinger(view, px, now) {
    const g = view.gesture;
    if (!g) return;
    const G = CONFIG.tutorial.gesture;
    const f = gestureAt;
    if (reducedMotion.matches) { f.progress = g.tap ? 1 : 0; f.alpha = 1; } // still: the finger rests where the gesture starts
    else gestureFrame((now - g.since) / 1000, f);
    const a = gestureArc;
    const t = f.progress;
    const u = 1 - t;
    const x = u * u * a.ax + 2 * u * t * a.cx + t * t * a.bx;
    const y = u * u * a.ay + 2 * u * t * a.cy + t * t * a.by;
    const r = G.fingerRadius * px * (g.tap && t === 1 ? G.pressScale : 1);
    ctx.save();
    ctx.globalAlpha = f.alpha;
    ctx.shadowColor = K.aircraftShadow;
    ctx.shadowOffsetY = 3 * dpr;
    ctx.shadowBlur = 10 * dpr;
    disk(ctx, x, y, r, K.white, K.preview, 1.5 * px); // the rim keeps the finger visible on a white city disc
    ctx.restore();
  }

  function draw(state, cam, view, now = 0) {
    renderMapLayer(cam, state, now);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mapLayer, 0, 0);
    applyCamera(ctx, cam, dpr);
    const px = 1 / cam.zoom;
    drawRoutes(state, view, px);
    drawRival(state, px);
    drawPreview(state, view, px, now);
    drawGestureArc(state, view, px);
    drawConnections(state, view, px, now);
    drawWishes(state, px);
    drawPlanes(state, px);
    updateBoarding(state, now);
    queueOrigins.clear();
    queueRows.length = 0;
    drawAirports(state, cam, view, px, now);
    drawBoarding(state, px, now);
    drawPlaneDrag(state, view, px);
    drawGestureFinger(view, px, now);
  }

  return { resize, draw, pickPlane, pickQueue: (x, y) => pickQueueRow(queueRows, x, y) };
}
