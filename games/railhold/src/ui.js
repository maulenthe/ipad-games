// DOM above the canvas: journey bar, tray, tickets (1 of 2), title and end. Writes only on change.
import { CONFIG } from './config.js';
import { TEXT } from './text.js';
import { icon } from './render.js';
import { canvas, engine } from './paint.js';
import { price, sellPrice, station, upPrice } from './sim/state.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const dpr = Math.min(2, window.devicePixelRatio || 1);
function picture(w, h, paint) { const c = canvas(w * dpr, h * dpr), g = c.getContext('2d'); c.style.width = `${w}px`; c.style.height = `${h}px`; g.scale(dpr, dpr); paint(g, w, h); return c; }

export function createUi(root, on) {
  const bar = el('div', 'bar'), clock = el('b', 'clock'), way = el('div', 'way'), marker = el('div', 'marker');
  const stops = Array.from({ length: CONFIG.waves.count }, () => { const d = el('i'); if ((way.childElementCount + 1) % CONFIG.special.every === 0 && way.childElementCount + 1 < CONFIG.waves.count) d.className = 'fork'; way.append(d); return d; });
  marker.append(picture(34, 24, (g) => engine(g, 17, 11, 0, 'bolt', 0.95)));
  way.append(marker);
  bar.append(clock, way);
  const ctl = el('div', 'ctl'), fresh = el('button', 'text'), speed = el('button', 'round'), pause = el('button', 'round');
  fresh.textContent = TEXT.fresh; speed.setAttribute('aria-label', TEXT.speed); pause.setAttribute('aria-label', TEXT.pause);
  ctl.append(fresh, speed, pause);
  // The bar: the purse, then five things with their price.
  const tray = el('div', 'tray'), slots = {}, purse = el('div', 'purse'), gold = el('b');
  purse.append(picture(30, 34, (g) => icon(g, 'sack', 15, 17, 0.8)), gold); purse.setAttribute('aria-label', TEXT.gold); tray.append(purse);
  for (const k of ['bolt', 'shell', 'line', 'train', 'wagon']) {
    const b = el('button', 'slot'), n = el('b');
    b.append(picture(50, 48, (g) => (CONFIG.wares[k] ? icon(g, `ware${k}`, 25, 24, 1.1) : icon(g, k, 25, 24, 0.95))), n);
    b.setAttribute('aria-label', TEXT.buy[k]);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); on.lift(k, e); });
    slots[k] = { b, n }; tray.append(b);
  }
  const cut = el('button', 'cut', TEXT.remove), toast = el('div', 'toast'), sheet = el('div', 'sheet'), title = el('div', 'title');
  const tools = el('div', 'tools'), up = el('button'), sell = el('button'), upCost = el('b'), sellGain = el('b');
  const coin = () => picture(18, 20, (g) => icon(g, 'sack', 9, 10, 0.5));
  up.append(TEXT.up, coin(), upCost); sell.append(TEXT.sell, coin(), sellGain); tools.append(up, sell);
  up.onclick = on.up; sell.onclick = on.sell;
  const first = el('p'); title.append(el('h1', '', TEXT.title), first);
  root.append(bar, ctl, tray, cut, tools, toast, title, sheet);
  const seen = new Map();
  const set = (key, v, f) => { if (seen.get(key) !== v) { seen.set(key, v); f(v); } };
  let sure = 0, toastTimer = 0, open = null;

  pause.onclick = on.pause; speed.onclick = on.speed; cut.onclick = on.cut;
  fresh.onclick = () => { if (Date.now() < sure) { sure = 0; fresh.textContent = TEXT.fresh; on.fresh(); } else { sure = Date.now() + 3500; fresh.textContent = TEXT.sure; setTimeout(() => { if (Date.now() >= sure) fresh.textContent = TEXT.fresh; }, 3600); } };

  function button(text, f, main) { const b = el('button', main ? 'main' : 'text', text); b.onclick = f; return b; }

  function card(kind, i) { // low cards at the foot of the screen: the map above shows both places
    const b = el('button', 'card'), [name, line] = TEXT.special[kind], text = el('div');
    text.append(el('h2', '', name), el('p', '', line)); b.append(el('i', '', String(i + 1)), text);
    b.onclick = () => on.reward(i);
    return b;
  }

  function sheetFor(state, resume) {
    const key = resume ? 'resume' : state.phase;
    if (key === open) return;
    open = key; sheet.replaceChildren(); sheet.className = `sheet ${key}`;
    title.classList.toggle('on', key === 'intro');
    if (key === 'reward') {
      sheet.append(card(state.offer[0], 0), card(state.offer[1], 1));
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

  let shownGold = 0;
  return {
    /** Tower pictures for the bar, once the painted sheets are there. */
    setSprites(sp) { for (const k of ['bolt', 'shell']) { const c = slots[k].b.querySelector('canvas'), g = c.getContext('2d'), q = 1.5 * dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; const w = 84 * q / 2 * 1.32; g.drawImage(sp[k].c, c.width / 2 - w / 2, c.height * 0.94 - w * 0.82, w, w); } },
    setTitleArt(img) { sheet.style.setProperty('--art', `url("${img.src}")`); sheet.dataset.art = '1'; },
    toast(text, kind) {
      toast.textContent = text; toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('on'), 1500);
      const b = slots[kind]?.b; if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    },
    update(s, ui, hand, view) {
      if (!view.slotX) { const b = slots.bolt.b.getBoundingClientRect(); view.slotX = b.x + b.width / 2; } // where the guiding finger starts
      sheetFor(s, ui.resume);
      const live = (s.phase === 'play' || s.phase === 'intro') && !ui.resume;
      set('live', live, (v) => root.classList.toggle('live', v));
      set('intro', s.phase === 'intro', (v) => root.classList.toggle('intro', v));
      const left = Math.max(0, Math.ceil(s.waveAt - s.t));
      set('clock', s.wave < CONFIG.waves.count ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '', (v) => { clock.textContent = v; });
      set('soon', left <= 10 && s.wave < CONFIG.waves.count, (v) => clock.classList.toggle('soon', v));
      set('wave', s.wave, (v) => stops.forEach((d, i) => d.classList.toggle('past', i < v)));
      const W = CONFIG.waves, span = s.wave === 0 ? s.t / W.first - 1 : s.wave - (s.waveAt - s.t) / W.every;
      set('way', Math.round(Math.max(-0.7, Math.min(W.count - 1, span)) * 40) / 40, (v) => { marker.style.transform = `translateX(${v * 24}px)`; });
      set('first', s.towers.length ? 1 : 0, (v) => { first.textContent = TEXT.first[v]; });
      set('gold', Math.floor(s.gold), (v) => { gold.textContent = v; if (v > shownGold + 2) { purse.classList.remove('bump'); void purse.offsetWidth; purse.classList.add('bump'); } shownGold = v; });
      for (const k in slots) {
        const shut = k === 'shell' && !s.depots.some((d) => d.ware === 'shell'), spare = k === 'line' ? s.freeLines : s.tray[k] || 0, cost = price(s, k);
        set(k, shut ? '' : spare ? `${spare}×` : cost, (v) => { slots[k].n.textContent = v; slots[k].b.classList.toggle('spare', spare > 0); slots[k].b.hidden = shut; });
        set(`${k}?`, !shut && s.gold >= cost, (v) => slots[k].b.classList.toggle('none', !v));
      }
      set('armed', hand.armed, (v) => { for (const k in slots) slots[k].b.classList.toggle('armed', k === v); });
      set('pause', ui.paused, (v) => { root.classList.toggle('paused', v); pause.dataset.icon = v ? 'go' : 'pause'; pause.setAttribute('aria-label', v ? TEXT.go : TEXT.pause); });
      set('speed', ui.speed, (v) => { speed.textContent = `${v}×`; });
      const l = hand.selected && s.lines.find((x) => x.id === hand.selected);
      set('cut', l ? l.id : 0, (v) => cut.classList.toggle('on', !!v));
      const t = hand.picked && s.phase === 'play' ? station(s, hand.picked) : null;
      set('tools', t ? t.id : 0, (v) => tools.classList.toggle('on', !!v));
      if (t) {
        const max = t.level >= CONFIG.towers.maxLevel, below = view.oy + (t.y + 118) * view.k < view.h - 70;
        set('upCost', max ? 0 : upPrice(t), (v) => { upCost.textContent = v; up.hidden = !v; });
        set('upOk', s.gold >= upPrice(t), (v) => up.classList.toggle('none', !v));
        set('sellGain', sellPrice(t), (v) => { sellGain.textContent = `+${v}`; });
        set('toolsAt', `${Math.round(Math.max(150, Math.min(view.w - 150, view.ox + t.x * view.k)))}px, ${Math.round(view.oy + (t.y + (below ? 46 : -112)) * view.k)}px`, (v) => { tools.style.transform = `translate(${v}) translateX(-50%)`; });
      }
      if (l) { hand.handle(l, cutAt); set('cutAt', `${Math.round(Math.max(90, Math.min(view.w - 90, view.ox + cutAt.x * view.k)))}px, ${Math.round(Math.min(view.h - 60, view.oy + cutAt.y * view.k + 22))}px`, (v) => { cut.style.transform = `translate(${v}) translateX(-50%)`; }); }
    },
  };
}
const cutAt = { x: 0, y: 0, a: 0 };
