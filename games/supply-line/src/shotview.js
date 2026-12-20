// Shots on the map (moved out of render.js, Code-Atlas Scheibe 17, 12.12.): acid puddles, mines, mortar shells and the
// short effects of state.fx (Tesla arcs, flames and acid, flak shells, blasts, crossbow bolts, refill, gold, convoy).
// render.js calls them in its layer order with the frame's context, zoom and frame number; they never change state.
import { CONFIG } from './config.js';
import { THEME, hexAlpha } from './theme.js';
import { t } from './i18n.js';
import { zigzag } from './fxview.js';

const A = CONFIG.anim;
const TAU = Math.PI * 2;
const easeOut = (x) => 1 - (1 - x) * (1 - x) * (1 - x);
const READY_TEXT = t('bereit');
const BROOD_FADE = A.broodBurn.fade;

export function drawPuddles(ctx, state, T, now) {
  const r = CONFIG.combat.puddleRadius * T;
  for (const p of state.puddles) {
    const fade = Math.min(1, p.ttl / 0.5);
    ctx.globalAlpha = fade * (0.8 + 0.2 * Math.sin(now * 6 + p.id));
    ctx.fillStyle = THEME.puddle;
    ctx.beginPath(); ctx.ellipse(p.x * T, p.y * T, r, r * 0.7, 0, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMines(ctx, state, T, now) {
  if (!state.mines.length) return;
  const pulse = 0.6 + 0.4 * Math.sin(now * 4);
  // Leistung (Endlos W18: 15 mines = 45 calls): all shells in one path, all red cores in one path
  const r = T * 0.12;
  const core = T * 0.045;
  ctx.beginPath();
  for (const m of state.mines) { ctx.moveTo(m.x * T + r, m.y * T); ctx.arc(m.x * T, m.y * T, r, 0, TAU); }
  ctx.fillStyle = THEME.shell;
  ctx.strokeStyle = THEME.steelLight;
  ctx.lineWidth = 1.5;
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  for (const m of state.mines) { ctx.moveTo(m.x * T + core, m.y * T); ctx.arc(m.x * T, m.y * T, core, 0, TAU); }
  ctx.globalAlpha = pulse;
  ctx.fillStyle = THEME.danger;
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * ART F2 Dampfmörser: a steam ring at the muzzle when the shell leaves; the shell (dark, copper rim) flies an arc,
 * its ground shadow stays on the straight line – the shadow shows the height; the shell grows 20 % at the apex.
 */
export function drawShells(ctx, state, T, zoomNow) {
  const M = A.fx.mortar;
  for (const k of state.shells) {
    const p = Math.min(1, k.t / k.dur);
    if (k.t < M.ringLife) {
      const f = k.t / M.ringLife;
      ctx.globalAlpha = M.ringAlpha * (1 - f);
      ctx.strokeStyle = THEME.fx.steam;
      ctx.lineWidth = Math.max(1.5, T * 0.05);
      ctx.beginPath(); ctx.arc(k.x0 * T, k.y0 * T, T * (M.ring[0] + (M.ring[1] - M.ring[0]) * easeOut(f)), 0, TAU); ctx.stroke();
    }
    const x = (k.x0 + (k.x - k.x0) * p) * T;
    const ground = (k.y0 + (k.y - k.y0) * p) * T;
    const arc = Math.sin(p * Math.PI);
    const lift = arc * A.shellArc * T;
    ctx.globalAlpha = M.shadowAlpha;
    ctx.fillStyle = THEME.shade;
    ctx.beginPath(); ctx.ellipse(x, ground, M.shadow * T / 2 * 1.2, M.shadow * T / 2 * 0.7, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    const r = Math.max(M.shell * T / 2, 3 / zoomNow) * (1 + M.apexGrow * arc);
    ctx.fillStyle = THEME.fx.shell;
    ctx.strokeStyle = THEME.fx.shellRim;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, ground - lift, r, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Shots and short effects of state.fx; frameNo seeds the Tesla zigzag, airIds = living flyers (bolts aim at the lifted body). */
export function drawFx(ctx, state, T, zoomNow, frameNo, airIds, signs) {
  ctx.lineCap = 'round';
  for (const f of state.fx) {
    const a = Math.max(0, f.ttl / f.max);
    if (f.kind === 'bolt') {
      // ART F2 Tesla: the coil flashes 80 ms, then a zigzag arc per jump (5 segments, new each frame), 40 ms apart
      const X = A.fx.tesla;
      const age = f.max - f.ttl;
      if (age < X.orbTime) {
        ctx.globalAlpha = 1 - age / X.orbTime;
        ctx.fillStyle = THEME.fx.arc;
        ctx.beginPath(); ctx.arc(f.pts[0] * T, f.pts[1] * T, X.orb * T, 0, TAU); ctx.fill();
      }
      const seed = frameNo * 7 + f.seed; // same zigzag for glow and core, a new one each frame
      for (let pass = 0; pass < 2; pass++) {
        ctx.globalAlpha = a * (pass ? 1 : X.glowAlpha);
        ctx.strokeStyle = THEME.fx.arc;
        ctx.lineWidth = pass ? X.width : X.glow;
        ctx.beginPath();
        for (let i = 2, hop = 0; i < f.pts.length; i += 2, hop++) {
          if (age < Math.min(hop * X.hop, f.max * 0.5)) break;
          zigzag(ctx, f.pts[i - 2] * T, f.pts[i - 1] * T, f.pts[i] * T, f.pts[i + 1] * T, X.segs, X.jitter * T, seed + hop * 13);
        }
        ctx.stroke();
      }
    } else if (f.kind === 'ball') {
      // Chain G cannon: the ball flies straight to the end of its range; a pale powder trail fades behind it
      const q = 1 - a;
      const bx = (f.x + (f.x2 - f.x) * q) * T;
      const by = (f.y + (f.y2 - f.y) * q) * T;
      ctx.globalAlpha = 0.45 * a;
      ctx.strokeStyle = THEME.goods.powder;
      ctx.lineWidth = T * 0.14;
      ctx.beginPath(); ctx.moveTo(f.x * T, f.y * T); ctx.lineTo(bx, by); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = THEME.steelDark;
      ctx.beginPath(); ctx.arc(bx, by, T * 0.11, 0, TAU); ctx.fill();
    } else if (f.kind === 'pulse' || f.kind === 'heal') {
      ctx.globalAlpha = a * 0.7;
      ctx.strokeStyle = f.kind === 'pulse' ? THEME.bolt : THEME.heal;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, f.r * T * (1 - a * 0.5), 0, TAU); ctx.stroke();
    } else if (f.kind === 'flame') {
      // ART F2: flame parts (yellow → orange → red) or acid drops fly out in the cone; fixed per shot, no jitter
      const P = f.acid ? A.fx.acid : A.fx.flame;
      const p = 1 - a;
      for (let i = 0; i < P.parts; i++) {
        const h = Math.sin((i + 1) * 12.9898 + f.x * 78.233 + f.y * 37.719) * 43758.5453;
        const rnd = h - Math.floor(h);
        const d = (p * 0.6 + i / P.parts) % 1;
        const ang = f.a + (rnd - 0.5) * f.cone * 0.85;
        const dist = f.r * T * (0.12 + 0.88 * d);
        const rad = T * (f.acid ? P.from + (P.to - P.from) * rnd : P.from + (P.to - P.from) * d) / (f.acid ? 2 : 1);
        ctx.globalAlpha = P.alpha * (1 - d * 0.8) * Math.min(1, a * 2);
        ctx.fillStyle = f.acid ? THEME.fx.acid : THEME.fx.flames[d < 0.33 ? 0 : d < 0.66 ? 1 : 2];
        ctx.beginPath(); ctx.arc(f.x * T + Math.cos(ang) * dist, f.y * T + Math.sin(ang) * dist, rad, 0, TAU); ctx.fill();
      }
    } else if (f.kind === 'flak') {
      // ART B3.5: muzzle flash for 60 ms, then the olive shell flies with a gold tracer and no ground shadow
      // (it flies high). The burst itself (ring = blast radius, puff, sparks) comes from fxview.js.
      const AIR = A.fx.air;
      const age = f.max - f.ttl;
      const y2 = f.y2 - AIR.lift; // flak hits only air enemies, drawn lifted (POLISH 5)
      const ang = Math.atan2(y2 - f.y, f.x2 - f.x);
      const mx = f.x + Math.cos(ang) * 0.42;
      const my = f.y + Math.sin(ang) * 0.42;
      if (age < AIR.muzzle) {
        ctx.globalAlpha = 1 - age / AIR.muzzle;
        ctx.fillStyle = THEME.fx.muzzle;
        ctx.beginPath(); ctx.arc(mx * T, my * T, AIR.muzzleR * T, 0, TAU); ctx.fill();
      }
      const p = age / (f.max * AIR.flight);
      if (p < 1) {
        const sx = mx + (f.x2 - mx) * p;
        const sy = my + (y2 - my) * p;
        const back = Math.min(AIR.tracer, Math.hypot(sx - mx, sy - my));
        const tx = sx - Math.cos(ang) * back;
        const ty = sy - Math.sin(ang) * back;
        const g = ctx.createLinearGradient(sx * T, sy * T, tx * T, ty * T);
        g.addColorStop(0, hexAlpha(THEME.fx.tracer, AIR.tracerAlpha));
        g.addColorStop(1, hexAlpha(THEME.fx.tracer, 0));
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1, T * 0.04);
        ctx.beginPath(); ctx.moveTo(sx * T, sy * T); ctx.lineTo(tx * T, ty * T); ctx.stroke();
        ctx.fillStyle = THEME.goods.flak;
        ctx.beginPath(); ctx.arc(sx * T, sy * T, (AIR.shell / 2) * T, 0, TAU); ctx.fill();
      }
    } else if (f.kind === 'blast') {
      // ART F3 Mörser-Einschlag: orange ring 0 → splash radius (splinters and scorch: fxview.js)
      ctx.globalAlpha = a * A.fx.blast.ringAlpha;
      ctx.strokeStyle = THEME.fx.impact;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, f.r * T * easeOut(1 - a), 0, TAU); ctx.stroke();
    } else if (f.kind === 'shot') {
      // ART F2 Armbrust: a golden bolt flies from the tower to the target, with a short tail
      const B = A.fx.bolt;
      const q = Math.min(1, (1 - a) / B.flight);
      let dx = (f.x2 - f.x) * T;
      let dy = (f.y2 - f.y - (airIds.has(f.id) ? A.fx.air.lift : 0)) * T; // a bolt at a flyer flies to its body
      if (f.miss) { // Probe „Sperrfeuer“: the flyer dodged – the bolt flies on past it, a little to the side
        const M = A.fx.air.miss;
        const l = Math.hypot(dx, dy) || 1;
        const side = ((f.id & 1) ? 1 : -1) * M.side * T;
        const nx = -dy / l;
        const ny = dx / l;
        dx = dx * M.past + nx * side;
        dy = dy * M.past + ny * side;
      }
      const len = Math.hypot(dx, dy) || 1;
      const hx = f.x * T + dx * q;
      const hy = f.y * T + dy * q;
      const ux = dx / len;
      const uy = dy / len;
      const fade = q < 1 ? 1 : a / (1 - B.flight);
      ctx.strokeStyle = THEME.fx.bolt;
      if (zoomNow >= A.fx.minZoom) {
        const tl = Math.min(B.tail * T, len * q);
        ctx.globalAlpha = B.tailAlpha * fade;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hx - ux * tl, hy - uy * tl); ctx.lineTo(hx, hy); ctx.stroke();
      }
      const bl = Math.min(B.len * T, len * q);
      ctx.globalAlpha = fade;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hx - ux * bl, hy - uy * bl); ctx.lineTo(hx, hy); ctx.stroke();
    } else if (f.kind === 'refill') {
      // Spielgefühl 2026-12-01: supply arrived, the tower can fire again – green ring and „bereit“.
      const p = 1 - a;
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = THEME.ok;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, T * (0.45 + 0.4 * easeOut(p)), 0, TAU); ctx.stroke();
      ctx.fillStyle = THEME.ok;
      ctx.font = `700 ${Math.round(T * 0.26)}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.fillText(READY_TEXT, f.x * T, (f.y - 0.75 - p * 0.3) * T);
    } else if (f.kind === 'gold') {
      ctx.globalAlpha = a;
      ctx.fillStyle = THEME.gold;
      ctx.font = `700 ${Math.round(T * 0.3)}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x * T, (f.y - 0.4 - (1 - a) * 0.5) * T);
    } else if (f.kind === 'broodBurn') {
      // Probe „Feuer am Osttor“: the count stands still while it grows, then fades (no rise: it is refreshed per kill).
      ctx.globalAlpha = Math.min(1, f.ttl / BROOD_FADE);
      ctx.fillStyle = THEME.warn;
      ctx.font = `700 ${Math.round(T * 0.34)}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.fillText(t('🔥 {n} Brut verbrannt', { n: f.n }), f.x * T, (f.y - 0.9) * T);
    } else if (f.kind === 'convoy') {
      // Probe Tross: a wagon fell (green ring, ART AK3: crates pop, 3 bolts fly to the HQ) or got through (warm ring).
      // The words stand on a plate sign (ART Z1, `signs`).
      const p = 1 - a;
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = f.ok ? THEME.ok : THEME.warn;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, T * (0.5 + 0.6 * easeOut(p)), 0, TAU); ctx.stroke();
      if (f.ok && f.n > 0 && zoomNow >= A.fx.loot.minZoom) drawLoot(ctx, state, f, T);
      if (signs) {
        const w = state.wave + 1;
        const pct = Math.round(CONFIG.enemies.convoy.convoy.shift * 100);
        const text = !f.ok ? t('⚠ Tross durch · Welle {w} +{p} %', { w, p: pct })
          : f.n > 0 ? t('✓ +{n} Bolzen · Welle {w} −{p} %', { n: f.n, w, p: pct }) : t('✓ Tross gefallen · Welle {w} −{p} %', { w, p: pct });
        signs.push({ text, mark: f.ok ? '✓' : '⚠', kind: f.ok ? 'good' : 'lack', x: f.x * T, y: f.y * T, r: T * 0.5, alpha: Math.min(1, a * 3), up: true, key: `convoy${f.x.toFixed(1)}|${f.y.toFixed(1)}` });
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
}

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const CRATE_X = [-0.62, 0, 0.62]; // the wagon's crates (× its radius, enemyview.js drawConvoy)
const lootPose = { alpha: 1, dy: 0, scale: 1, shadowOff: 1, shadowA: 1, corners: null, dust: null, link: null, detail: null };

/** The HQ a convoy's loot flies to (world tiles, centre) or null. */
function lootHome(state) {
  const hq = state.buildings.find((b) => b.type === 'hq' && !b.outpost);
  if (!hq) return null;
  const n = CONFIG.buildings.hq.size / 2;
  return { x: hq.col + n, y: hq.row + n };
}

/**
 * ART AK3 (Art 16.12.) „Beute-Moment“: the 3 crates pop open (scale 1 → popScale, fading), then 3 bolt goods fly an
 * arc from the crates to the HQ, ease-in-out, `stagger` s apart, and fade out as they land. Off screen they leave
 * the picture towards the HQ (the canvas cuts them). Pure drawing of a state.fx entry.
 */
function drawLoot(ctx, state, f, T) {
  const L = A.fx.loot;
  const home = lootHome(state);
  if (!home) return;
  const c = THEME.enemies.convoy;
  const age = f.max - f.ttl;
  const r = CONFIG.enemies.convoy.radius;
  if (age < L.pop) {
    const k = age / L.pop;
    const sc = 1 + (L.popScale - 1) * k;
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = c.crate;
    ctx.strokeStyle = THEME.outline;
    ctx.lineWidth = 1.5;
    for (const dx of CRATE_X) {
      const w = r * 0.6 * sc * T;
      const h = r * 0.42 * sc * T;
      const cx = (f.x + dx * r) * T;
      const cy = (f.y - r * 0.2) * T;
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
    }
  }
  ctx.fillStyle = c.bolt;
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = 1;
  for (let i = 0; i < L.n; i++) {
    const k = (age - L.pop - i * L.stagger) / L.fly;
    if (k < 0 || k >= 1) continue;
    const e = easeInOut(k);
    const x0 = f.x + CRATE_X[i % CRATE_X.length] * r;
    const y0 = f.y - r * 0.4;
    // quadratic arc: the control point 2 × arc above the middle puts the apex `arc` tiles above the straight line
    const mx = (x0 + home.x) / 2;
    const my = (y0 + home.y) / 2 - 2 * L.arc;
    const u = 1 - e;
    const gx = u * u * x0 + 2 * u * e * mx + e * e * home.x;
    const gy = u * u * y0 + 2 * u * e * my + e * e * home.y;
    ctx.globalAlpha = Math.min(1, ((1 - k) * L.fly) / L.fade);
    ctx.beginPath(); ctx.arc(gx * T, gy * T, L.good * T, 0, TAU); ctx.fill(); ctx.stroke();
  }
}

/**
 * ART AK3: the HQ's pose while the loot lands (scale 1 → pulseScale → 1 over `pulse` s after the first good
 * arrives), or null. render.js draws the HQ with it like a landing piece.
 */
export function lootPulse(state, zoomNow) {
  const L = A.fx.loot;
  if (zoomNow < L.minZoom) return null;
  for (const f of state.fx) {
    if (f.kind !== 'convoy' || !f.ok || !(f.n > 0)) continue;
    const k = (f.max - f.ttl - L.pop - L.fly) / L.pulse;
    if (k < 0 || k >= 1) continue;
    lootPose.scale = 1 + (L.pulseScale - 1) * Math.sin(k * Math.PI);
    return lootPose;
  }
  return null;
}
