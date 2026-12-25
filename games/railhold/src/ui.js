// DOM above the canvas: journey bar, tray, tickets (1 of 2), title and end. Writes only on change.
import { CONFIG } from './config.js';
import { TEXT } from './text.js';
import { icon } from './render.js';
import { canvas, trainCar, PAPER, warePath } from './paint.js';
import { buildPath } from './sim/route.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const dpr = Math.min(2, window.devicePixelRatio || 1);
function picture(w, h, paint) { const c = canvas(w * dpr, h * dpr), g = c.getContext('2d'); c.style.width = `${w}px`; c.style.height = `${h}px`; g.scale(dpr, dpr); paint(g, w, h); return c; }

export function createUi(root, on) {
  const bar = el('div', 'bar'), clock = el('b', 'clock'), way = el('div', 'way'), marker = el('div', 'marker');
  const stops = Array.from({ length: CONFIG.waves.count }, () => { const d = el('i'); way.append(d); return d; });
  marker.append(picture(34, 24, (g) => trainCar(g, 17, 11, 0, 'bolt', true, 1, 1)));
  way.append(marker);
  bar.append(clock, way);
  const ctl = el('div', 'ctl'), fresh = el('button', 'text'), speed = el('button', 'round'), pause = el('button', 'round');
  fresh.textContent = TEXT.fresh; speed.setAttribute('aria-label', TEXT.speed); pause.setAttribute('aria-label', TEXT.pause);
  ctl.append(fresh, speed, pause);
  const tray = el('div', 'tray'), slots = {};
  for (const k of ['line', 'train', 'wagon', 'up']) {
    const b = el('button', 'slot'), n = el('b');
    b.append(picture(44, 44, (g) => icon(g, k, 22, 22, k === 'line' ? 1.05 : 1)), n);
    b.setAttribute('aria-label', TEXT.tray[k]);
    if (k !== 'line') b.addEventListener('pointerdown', (e) => { e.preventDefault(); on.lift(k, e); });
    slots[k] = { b, n }; tray.append(b);
  }
  const cut = el('button', 'cut', TEXT.remove), toast = el('div', 'toast'), sheet = el('div', 'sheet'), title = el('div', 'title');
  title.append(el('h1', '', TEXT.title), el('p', '', TEXT.first));
  root.append(bar, ctl, tray, cut, toast, title, sheet);
  const seen = new Map();
  const set = (key, v, f) => { if (seen.get(key) !== v) { seen.set(key, v); f(v); } };
  let sure = 0, toastTimer = 0, open = null;

  pause.onclick = on.pause; speed.onclick = on.speed; cut.onclick = on.cut;
  fresh.onclick = () => { if (Date.now() < sure) { sure = 0; fresh.textContent = TEXT.fresh; on.fresh(); } else { sure = Date.now() + 3500; fresh.textContent = TEXT.sure; setTimeout(() => { if (Date.now() >= sure) fresh.textContent = TEXT.fresh; }, 3600); } };

  function button(text, f, main) { const b = el('button', main ? 'main' : 'text', text); b.onclick = f; return b; }

  function ticket(kind, i) {
    const b = el('button', 'ticket'), [name, line] = TEXT.reward[kind];
    b.append(picture(300, 170, (g) => scene(g, kind)), el('h2', '', name), el('p', '', line));
    b.onclick = () => { b.classList.add('taken'); setTimeout(() => on.reward(i), 130); };
    return b;
  }

  function sheetFor(state, resume) {
    const key = resume ? 'resume' : state.phase;
    if (key === open) return;
    open = key; sheet.replaceChildren(); sheet.className = `sheet ${key}`;
    title.classList.toggle('on', key === 'intro');
    if (key === 'reward') {
      const row = el('div', 'tickets'); row.append(ticket(state.offer[0], 0), ticket(state.offer[1], 1));
      sheet.append(el('h2', 'ask', TEXT.choose), row);
    } else if (key === 'resume') {
      const box = el('div', 'panel'); box.append(el('h1', '', TEXT.title), el('p', '', TEXT.held(state.wave)), button(TEXT.resume, on.resume, true), button(TEXT.fresh, on.fresh));
      sheet.append(box);
    } else if (key === 'won' || key === 'lost') {
      const box = el('div', 'panel');
      box.append(el('h1', '', TEXT[key]), el('p', '', key === 'won' ? TEXT.wonWhy(state.gate) : TEXT.lostWhy(state.stats.why)));
      if (key === 'lost') box.append(el('p', 'small', TEXT.held(Math.max(0, state.wave - 1))));
      box.append(button(TEXT.again, on.fresh, true)); sheet.append(box);
    } else return;
    requestAnimationFrame(() => sheet.classList.add('on'));
  }

  return {
    setTitleArt(img) { sheet.style.setProperty('--art', `url("${img.src}")`); sheet.dataset.art = '1'; },
    toast(text, kind) {
      toast.textContent = text; toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('on'), 1500);
      const b = slots[kind]?.b; if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    },
    update(s, ui, hand, view) {
      sheetFor(s, ui.resume);
      const live = s.phase === 'play' && !ui.resume;
      set('live', live, (v) => root.classList.toggle('live', v));
      set('intro', s.phase === 'intro', (v) => root.classList.toggle('intro', v));
      const left = Math.max(0, Math.ceil(s.waveAt - s.t));
      set('clock', s.wave < CONFIG.waves.count ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '', (v) => { clock.textContent = v; });
      set('soon', left <= 10 && s.wave < CONFIG.waves.count, (v) => clock.classList.toggle('soon', v));
      set('wave', s.wave, (v) => stops.forEach((d, i) => d.classList.toggle('past', i < v)));
      const W = CONFIG.waves, span = s.wave === 0 ? s.t / W.first - 1 : s.wave - (s.waveAt - s.t) / W.every;
      set('way', Math.round(Math.max(-0.7, Math.min(W.count - 1, span)) * 40) / 40, (v) => { marker.style.transform = `translateX(${v * 24}px)`; });
      for (const k in slots) {
        const n = k === 'line' ? s.freeLines : s.tray[k];
        set(k, n, (v) => { slots[k].n.textContent = v; slots[k].b.classList.toggle('none', v < 1); if (k !== 'line') slots[k].b.hidden = v < 1; });
      }
      set('armed', hand.armed, (v) => { for (const k in slots) slots[k].b.classList.toggle('armed', k === v); });
      set('pause', ui.paused, (v) => { root.classList.toggle('paused', v); pause.dataset.icon = v ? 'go' : 'pause'; pause.setAttribute('aria-label', v ? TEXT.go : TEXT.pause); });
      set('speed', ui.speed, (v) => { speed.textContent = `${v}×`; });
      const l = hand.selected && s.lines.find((x) => x.id === hand.selected);
      set('cut', l ? l.id : 0, (v) => cut.classList.toggle('on', !!v));
      if (l) { hand.handle(l, cutAt); set('cutAt', `${Math.round(Math.max(90, Math.min(view.w - 90, view.ox + cutAt.x * view.k)))}px, ${Math.round(Math.min(view.h - 60, view.oy + cutAt.y * view.k + 22))}px`, (v) => { cut.style.transform = `translate(${v}) translateX(-50%)`; }); }
    },
  };
}
const cutAt = { x: 0, y: 0, a: 0 };

/** Picture of a ticket: what the reward does on the map, in the map's own signs. */
function scene(g, kind) {
  g.fillStyle = '#A9B79B'; g.fillRect(0, 0, 300, 170);
  g.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const x = (i * 97) % 320, y = (i * 53) % 180; g.strokeStyle = i % 3 ? 'rgba(216,203,160,.38)' : 'rgba(110,127,120,.20)'; g.lineWidth = 10 + (i % 5) * 5; g.beginPath(); g.moveTo(x - 35, y + 6); g.quadraticCurveTo(x, y - 5, x + 35, y - 3); g.stroke(); }
  const rail = (pts, color, core) => {
    const p = buildPath(pts.map(([x, y]) => ({ x, y })));
    g.beginPath(); p.xs.forEach((x, i) => g[i ? 'lineTo' : 'moveTo'](x, p.ys[i])); g.lineJoin = 'round';
    g.strokeStyle = PAPER; g.lineWidth = 15; g.stroke(); g.strokeStyle = color; g.lineWidth = 11; g.stroke(); if (core) { g.strokeStyle = PAPER; g.lineWidth = 3; g.stroke(); }
  };
  const stop = (x, y, r = 17, fill = 1) => { g.fillStyle = PAPER; warePath(g, 'bolt', x, y, r + 3); g.fill(); g.fillStyle = '#CFC8B4'; warePath(g, 'bolt', x, y, r); g.fill(); g.save(); g.clip(); g.fillStyle = Y; g.fillRect(x - r, y + r - 2 * r * fill, 2 * r, 2 * r); g.restore(); };
  const Y = CONFIG.wares.bolt.color;
  if (kind === 'line') { rail([[52, 112], [240, 124]], Y); rail([[52, 112], [150, 44], [250, 44]], Y, true); stop(52, 112, 24); stop(240, 124, 17, 0.6); stop(150, 44); stop(250, 44); }
  else if (kind === 'train') { rail([[40, 92], [262, 92]], Y); stop(38, 92, 24); stop(264, 92); trainCar(g, 112, 92, 0, 'bolt', true, 1, 1.7); trainCar(g, 194, 92, 0, 'bolt', true, 1, 1.7); }
  else if (kind === 'wagon') { rail([[-10, 92], [310, 92]], Y); trainCar(g, 214, 92, 0, 'bolt', true, 1, 2.1); trainCar(g, 160, 92, 0, 'bolt', false, 1, 2.1); trainCar(g, 109, 92, 0, 'bolt', false, 1, 2.1); }
  else { g.strokeStyle = 'rgba(246,241,228,.8)'; g.lineWidth = 3; g.setLineDash([2, 9]); g.beginPath(); g.arc(150, 88, 62, 0, 7); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(150, 88, 74, 0, 7); g.stroke(); stop(150, 88, 36); icon(g, 'up', 150, 88, 1.7); }
}
