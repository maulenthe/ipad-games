// Code-Atlas (Scheibe 32, 13.12.): the text on the map in one layer – POLISH 2 labels (suggestions, gaps; signfit.js
// moves them off cards and the HUD) and ART Z plate signs (platesigns.js: outside their thing, chips, budget, fade).
// From render.js. createSignLayer(ctx) → { labelQ, signQ (queues, emptied by render.js each frame), labels (screen rects
// drawn, tests/sign-cover.mjs), drawLabels(T, cam, avoid), drawPlateSigns(state, T, cam, now, touching),
// tapSign(x, y, now), gapPill(text, x, y, color, size) }.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { fitRect } from './signfit.js';
import { placeSigns, drawSigns, chipAt, buildingSignAt } from './platesigns.js';

export function createSignLayer(ctx) {
  // POLISH 2 „Schilder“ (QA 05.–06.12.): map labels (ghost „8 Turmplätze“, gap „Kein Weg zum HQ“) are drawn last, over
  // icons, enemies and marks, and move off open cards and the HUD (view.avoid, screen rects).
  const labelQ = []; // this frame's labels: { gap, prio, text, x, y, edge, size } (world px; pill: y = bottom, gap: y = centre)
  const placed = []; // avoid rects of this frame: cards and HUD, then every label already placed
  const labels = []; // screen rects { text, left, top, right, bottom } of the labels drawn (tests/sign-cover.mjs)
  const signQ = []; // ART Z: this frame's text signs { text, mark, kind, x, y, r (world px of the thing), alpha, key }
  let signsShown = []; // ART Z3: the placed signs of the last frame (a tap on a chip opens it)
  const signOpen = { key: null, until: 0 }; // ART Z3: the chip opened by a tap, for CONFIG.mapSigns.tapSeconds
  const signBorn = new Map(); // ART Z5: sign key -> view time it first showed (fade and grow in)
  let signDim = 1; // ART Z5: alpha of the tip signs, eased to CONFIG.mapSigns.dim while a finger works on the map
  let signLast = 0;

  /** Text on a dark rounded plate (world coordinates, centred at x, bottom at y). */
  function pill(text, x, y, T, edge) {
    ctx.font = `700 ${Math.round(T * 0.27)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + T * 0.36;
    const h = T * 0.46;
    ctx.fillStyle = THEME.panel;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.fillText(text, x, y - h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  /** A pill label with text in `color`, centred at (x, y) in world px; the font keeps ≥ 13 screen px. */
  function gapPill(text, x, y, color, size) {
    const w = ctx.measureText(text).width + size * 1.1;
    const h = size * 1.5;
    ctx.fillStyle = THEME.panel;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.1;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + size * 0.04);
  }

  /**
   * POLISH 2 „Schilder“: the queued map labels as the last world layer. A label under a card or the HUD moves to the
   * nearest free place next to it (signfit.js); with no free place it is left out (the card says the same).
   */
  function drawLabels(T, cam, avoid) {
    labels.length = 0;
    placed.length = 0;
    if (avoid) for (const a of avoid) placed.push(a);
    if (!labelQ.length) return;
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    const z = cam.zoom;
    const view = { left: 0, top: 0, right: cam.viewW, bottom: cam.viewH };
    // The preview label first, then gaps, then suggestions: a later label moves off the earlier ones, too.
    labelQ.sort((a, b) => a.prio - b.prio);
    for (const l of labelQ) {
      let w, h, top;
      if (l.gap) {
        ctx.font = `700 ${l.size}px ${THEME.font}`;
        w = ctx.measureText(l.text).width + l.size * 1.1;
        h = l.size * 1.5;
        top = l.y - h / 2;
      } else {
        ctx.font = `700 ${Math.round(T * 0.27)}px ${THEME.font}`;
        w = ctx.measureText(l.text).width + T * 0.36;
        h = T * 0.46;
        top = l.y - h;
      }
      const sx = (l.x - w / 2 - cam.x) * z + cam.viewW / 2;
      const sy = (top - cam.y) * z + cam.viewH / 2;
      const r = { left: sx, top: sy, right: sx + w * z, bottom: sy + h * z };
      const m = fitRect(r, placed, view);
      if (!m) continue;
      const x = l.x + m.dx / z;
      const y = l.y + m.dy / z;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = l.alpha ?? 1;
      if (l.gap) gapPill(l.text, x, y, l.edge, l.size);
      else pill(l.text, x, y, T, l.edge);
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'alphabetic';
      const q = { text: l.text, left: r.left + m.dx, top: r.top + m.dy, right: r.right + m.dx, bottom: r.bottom + m.dy };
      labels.push(q);
      placed.push(q);
    }
  }

  /**
   * ART Z „Schilder auf der Platte“: the text signs of this frame (signQ) outside their thing, never on a building,
   * after the labels (they move off them); chips when zoomed far out, past CONFIG.mapSigns.budget, until a tap.
   */
  function drawPlateSigns(state, T, cam, now, touching) {
    signsShown = [];
    const C = CONFIG.mapSigns;
    signDim += ((touching ? C.dim : 1) - signDim) * Math.min(1, Math.max(0, now - signLast) / C.dimEase);
    signLast = now;
    for (const k of signBorn.keys()) if (!signQ.some((s) => s.key === k)) signBorn.delete(k);
    if (!signQ.length) return;
    const z = cam.zoom;
    const sx = (x) => (x - cam.x) * z + cam.viewW / 2;
    const sy = (y) => (y - cam.y) * z + cam.viewH / 2;
    const boxes = [];
    let home = null;
    for (const b of state.buildings) {
      const n = (CONFIG.buildings[b.type]?.size ?? 1) * T * z;
      const r = { left: sx(b.col * T), top: sy(b.row * T), right: sx(b.col * T) + n, bottom: sy(b.row * T) + n };
      boxes.push(r);
      if (b.type === 'hq') home = { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
    }
    ctx.font = `700 ${CONFIG.mapSigns.font}px ${THEME.font}`;
    const signs = signQ.map((s) => {
      if (!signBorn.has(s.key)) signBorn.set(s.key, now);
      const e = 1 - (1 - Math.min(1, (now - signBorn.get(s.key)) / C.appear)) ** 3; // ART Z5: 180 ms, ease-out
      return { ...s, x: sx(s.x), y: sy(s.y), r: s.r * z, alpha: (s.alpha ?? 1) * e * (s.kind === 'tip' ? signDim : 1), grow: C.grow + (1 - C.grow) * e };
    });
    signsShown = placeSigns(signs, { boxes, avoid: placed, view: { left: 0, top: 0, right: cam.viewW, bottom: cam.viewH },
      home: home ?? { x: cam.viewW / 2, y: cam.viewH / 2 }, tile: T * z, zoom: z, measure: (s) => ctx.measureText(s).width,
      open: now < signOpen.until ? signOpen.key : null });
    drawSigns(ctx, signsShown, (x, y) => ({ x: cam.x + (x - cam.viewW / 2) / z, y: cam.y + (y - cam.viewH / 2) / z }), z);
    for (const p of signsShown) labels.push({ text: p.sign.text, chip: p.chip, ...p.rect });
  }

  /**
   * ART Z3: a tap on a sign chip shows its text for CONFIG.mapSigns.tapSeconds; true when a chip was hit.
   * POLISH (QA 16.12.): a sign of a building (⚠ „leer“) selects it – { select: id }.
   */
  function tapSign(x, y, now) {
    const id = buildingSignAt(signsShown, x, y);
    if (id != null) return { select: id };
    const key = chipAt(signsShown, x, y);
    if (key == null) return false;
    signOpen.key = key;
    signOpen.until = now + CONFIG.mapSigns.tapSeconds;
    return true;
  }

  return { labelQ, signQ, labels, drawLabels, drawPlateSigns, tapSign, gapPill };
}
