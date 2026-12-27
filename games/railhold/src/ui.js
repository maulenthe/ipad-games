// DOM above the canvas: head (next attack, journey), the one line that speaks, the bar with prices, the sheet of a
// tapped tower, and the big sheets (title, pause, question, special choice, end). Writes only on change.
// Every tap target carries data-act: main.js gets act(name, arg), the smoke test measures them.
import { CONFIG } from './config.js';
import { TEXT, num } from './text.js';
import { icon } from './render.js';
import { canvas, engine } from './paint.js';
import { price, station } from './sim/state.js';
import { towerSheet } from './show.js';
import { createManual } from './manual.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const dpr = Math.min(2, window.devicePixelRatio || 1);
/** A small canvas picture inside a plain block, so no layout ever depends on the canvas itself. */
export function picture(w, h, paint) {
  const box = el('span', 'pic'), c = canvas(w * dpr, h * dpr), g = c.getContext('2d');
  box.style.width = `${w}px`; box.style.height = `${h}px`; g.scale(dpr, dpr); paint(g, w, h); box.append(c);
  return box;
}
const coin = () => picture(16, 18, (g) => icon(g, 'sack', 8, 9, 0.46));

export function createUi(root, act, view) {
  const button = (name, text, cls = 'text', arg) => { const b = el('button', cls, text); b.dataset.act = name; if (arg !== undefined) b.dataset.arg = arg; return b; };

  // Head: which attack comes when, and the journey through all of them. Every fifth stop is a fork (special choice).
  const bar = el('div', 'bar'), when = el('b', 'when'), clock = el('span', 'clock'), way = el('div', 'way'), marker = el('div', 'marker');
  const stops = Array.from({ length: CONFIG.waves.count }, (_, i) => { const d = el('i'); if ((i + 1) % CONFIG.special.every === 0 && i + 1 < CONFIG.waves.count) d.className = 'fork'; way.append(d); return d; });
  marker.append(picture(34, 24, (g) => engine(g, 17, 11, 0, 'bolt', 0.95)));
  const life = el('span', 'life'), lifeN = el('b'); life.append(picture(40, 24, (g) => icon(g, 'life', 20, 12, 0.82)), lifeN); life.setAttribute('aria-label', TEXT.foeLife);
  way.append(marker); bar.append(when, clock, life, way);
  const ctl = el('div', 'ctl'), speed = button('speed', '', 'pill'), menu = button('menu', '', 'round');
  speed.setAttribute('aria-label', TEXT.speed); menu.setAttribute('aria-label', TEXT.pause); menu.dataset.icon = 'pause';
  ctl.append(speed, menu);

  // The one line that speaks: a step of the intro, a tip, or the reason why something did not work.
  const say = el('div', 'say'), words = el('p'), skip = button('skip', TEXT.skip);
  say.append(words, skip);

  // The bar: the purse, then five things with name and price.
  const tray = el('div', 'tray'), slots = {}, purse = el('div', 'purse'), gold = el('b');
  const have = el('div'); have.append(el('small', '', TEXT.gold), gold);
  purse.append(picture(30, 34, (g) => icon(g, 'sack', 15, 17, 0.8)), have); tray.append(purse);
  for (const k of ['bolt', 'shell', 'line', 'train', 'wagon']) {
    const b = button('lift', undefined, 'slot', k), n = el('b'), cost = el('span', 'cost'), text = el('div'), art = picture(46, 46, (g) => (CONFIG.wares[k] ? icon(g, `ware${k}`, 23, 23, 1.05) : icon(g, k, 23, 23, 0.9)));
    cost.append(coin(), n); text.append(el('small', '', TEXT.buy[k]), cost); b.append(art, text);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); act('lift', k, e); });
    slots[k] = { b, n, art }; tray.append(b);
  }

  // While something hangs on the finger the bar is the place to give it up.
  const drop = el('div', 'drop', TEXT.cancelHere);
  // A tapped line. A tapped tower: its sheet lies where the bar is, so it hides nothing of the valley. Upgrade left, sell far right, each at its fixed place.
  const cut = button('cut', TEXT.remove, 'cut');
  const tools = el('div', 'tools'), name = el('h3'), vals = el('p'), note = el('p', 'note'), lack = el('p', 'lack'), up = button('up', undefined, 'act'), sell = button('sell', undefined, 'act'), shutBtn = button('closeTower', TEXT.close, 'text'), upText = el('span'), upCost = el('b'), upCoin = coin(), sellText = el('span'), sellGain = el('b'), about = el('div', 'about');
  up.append(upText, upCoin, upCost); sell.append(sellText, coin(), sellGain); about.append(name, vals, note, lack); tools.append(about, up, sell, shutBtn);

  const sheet = el('div', 'sheet');
  root.append(bar, ctl, say, tray, drop, cut, tools, sheet);
  const manual = createManual(sheet, view, button);

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && b.dataset.act !== 'lift' && !b.disabled) act(b.dataset.act, b.dataset.arg);
  });

  const seen = new Map();
  const set = (key, v, f) => { if (seen.get(key) !== v) { seen.set(key, v); f(v); } };
  let toastTimer = 0, toast = '', open = null, shownGold = 0;

  function card(kind, i) { // low cards at the foot of the screen: the map above shows both places
    const b = button('reward', undefined, 'card', i), [title, line] = TEXT.special[kind], text = el('div');
    text.append(el('h2', '', title), el('p', '', line)); b.append(el('i', '', String(i + 1)), text);
    return b;
  }
  function panel(...kids) { const box = el('div', 'panel'); box.append(...kids.filter(Boolean)); return box; }

  /** Builds the big sheet. `key` names it: title, menu, ask:<what>, manual, reward, won, lost, or '' for none. */
  function sheetFor(key, s, ui) {
    if (key === open) return;
    open = key; sheet.replaceChildren(); sheet.className = `sheet ${key.split(':')[0]}`;
    if (!key) return;
    if (key === 'title') {
      const saved = ui.saved;
      sheet.append(panel(el('h1', '', TEXT.title), el('p', 'lead', TEXT.tagline), ui.note && el('p', 'note', ui.note), saved && el('p', 'small', TEXT.saved(s)),
        button(saved ? 'resume' : 'play', saved ? TEXT.resume : TEXT.play, 'main'), saved && button('fresh', TEXT.fresh), button('manual', TEXT.manual)), el('p', 'ver', TEXT.version));
    } else if (key === 'menu') {
      const m = TEXT.menu;
      sheet.append(panel(el('h2', '', m.title), button('go', m.go, 'main'), button('restart', m.restart), button('intro', m.intro), button('manual', m.manual), button('home', m.home), el('p', 'ver', TEXT.version)));
    } else if (key.startsWith('ask:')) {
      const what = key.slice(4), [title, line, yes] = TEXT.ask[what];
      sheet.append(panel(el('h2', '', title), el('p', 'lead', line), button('yes', yes, 'main', what), button('no', TEXT.ask.back)));
    } else if (key === 'error') sheet.append(panel(el('h2', '', TEXT.errorTitle), el('p', 'lead', ui.note), button('reload', TEXT.reload, 'main')));
    else if (key === 'manual') manual.open();
    else if (key === 'reward') { const take = button('take', TEXT.take, 'take'); take.disabled = true; sheet.append(card(s.offer[0], 0), card(s.offer[1], 1), take); }
    else if (key === 'won' || key === 'lost') {
      const stats = el('div', 'stats');
      for (const [n, label] of TEXT.stats(s)) { const d = el('div'); d.append(el('b', '', n), el('small', '', label)); stats.append(d); }
      sheet.append(panel(el('h1', '', TEXT[key]), el('p', 'lead', key === 'won' ? TEXT.wonWhy(s) : TEXT.lostWhy(s.stats.why)), key === 'lost' && el('p', 'advice', TEXT.advice(s.stats.why)), stats,
        button('again', TEXT.again, 'main'), button('home', TEXT.home)));
    }
    void sheet.offsetWidth; sheet.classList.add('on'); // the sheet fades in from where it stands
  }

  const drawSlot = (k, sp) => { // the painted tower in its slot
    const c = slots[k].art.firstChild, g = c.getContext('2d'), w = c.width * 1.55;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
    g.drawImage(sp[k].c, c.width / 2 - w / 2, c.height * 0.93 - w * 0.78, w, w);
  };

  return {
    manual,
    /** Tower pictures for the bar, once the painted sheets are there. */
    setSprites(sp) { drawSlot('bolt', sp); drawSlot('shell', sp); },
    setTitleArt(img) { sheet.style.setProperty('--art', `url("${img.src}")`); sheet.dataset.art = '1'; },
    /** A short answer in the speaking line: why something did not work. The slot of that thing shakes. */
    toast(text, kind) {
      toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast = ''; }, 2200);
      const b = slots[kind]?.b; if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    },
    /** The sheet of the tower says no: the line with the missing gold shakes. */
    refuse() { lack.classList.remove('shake'); void lack.offsetWidth; lack.classList.add('shake'); },
    /** The short answer has been read. */
    hush() { toast = ''; clearTimeout(toastTimer); },
    /** Is this point of the screen on the bar (where a carried thing is given up)? */
    onBar(x, y) { const r = drop.getBoundingClientRect(); return y >= r.top - 6 && x >= r.left - 6 && x <= r.right + 6; },
    update(s, ui, hand, guide) {
      const v = view.view;
      if (!v.slotX) { const b = slots.bolt.b.getBoundingClientRect(); v.slotX = b.x + b.width / 2; } // where the guiding finger starts
      const key = ui.sheet || (s.phase === 'won' || s.phase === 'lost' || s.phase === 'reward' ? s.phase : '');
      sheetFor(key, s, ui);
      set('pick', key === 'reward' ? ui.pick : -2, (x) => { if (x > -2) { sheet.querySelectorAll('.card').forEach((c, i) => c.classList.toggle('picked', i === x)); sheet.querySelector('.take').disabled = x < 0; } });
      const live = !ui.sheet && (s.phase === 'play' || s.phase === 'intro' || s.phase === 'reward');
      set('live', live, (x) => root.classList.toggle('live', x));
      set('quiet', s.phase !== 'play', (x) => root.classList.toggle('quiet', x)); // no clock before the first line and during the special choice
      set('choice', s.phase === 'reward', (x) => root.classList.toggle('choice', x)); // the two cards lie where the bar is

      // The speaking line: reason > step of the intro > special choice > tip.
      const step = guide.step, line = !live ? '' : toast || (step ? TEXT.guide[step] : s.phase === 'reward' ? TEXT.reward : ui.news || (guide.tip ? TEXT.tips[guide.tip] : ''));
      set('say', line, (x) => { if (x) words.textContent = x; say.classList.toggle('on', !!x); root.classList.toggle('speaks', !!x); });
      set('sayKind', toast ? 'why' : guide.bold ? 'bold' : '', (x) => { say.dataset.kind = x; });
      set('skip', live && !toast && !!step, (x) => { skip.hidden = !x; });
      set('mark', !live ? '' : step === 'gold' || step === 'loot' ? 'purse' : !step && !ui.news && guide.tip === 'tough' ? 'life' : '', (x) => { purse.classList.toggle('mark', x === 'purse'); life.classList.toggle('mark', x === 'life'); root.classList.toggle('lifted', x === 'life'); });
      set('life', s.plan ? Math.round(CONFIG.enemies.runner.hp * s.plan.hp) : 0, (x) => { lifeN.textContent = num(x); life.hidden = !x; });

      const last = s.wave >= CONFIG.waves.count;
      set('when', last ? 0 : s.wave + 1, (x) => { when.textContent = x ? TEXT.attack(x) : TEXT.lastAttack; });
      const left = Math.max(0, Math.ceil(s.waveAt - s.t));
      set('clock', last ? -1 : left, (x) => { clock.textContent = x < 0 ? '' : TEXT.inTime(x); });
      set('soon', left <= 10 && !last, (x) => clock.classList.toggle('soon', x));
      set('wave', s.wave, (x) => stops.forEach((d, i) => d.classList.toggle('past', i < x)));
      const W = CONFIG.waves, span = s.wave === 0 ? s.t / W.first - 1 : s.wave - (s.waveAt - s.t) / W.every;
      set('way', Math.round(Math.max(-0.7, Math.min(W.count - 1, span)) * 40) / 40, (x) => { marker.style.transform = `translateX(${x * 20}px)`; });

      set('gold', Math.floor(s.gold), (x) => { gold.textContent = num(x); if (x > shownGold) { purse.classList.remove('bump'); void purse.offsetWidth; purse.classList.add('bump'); } shownGold = x; });
      for (const k in slots) {
        const shut = (k === 'shell' && !s.depots.some((d) => d.ware === 'shell')) || (s.guide && (k === 'train' || k === 'wagon')), spare = k === 'line' ? s.freeLines : s.tray[k] || 0, cost = price(s, k);
        set(k, shut ? -1 : spare ? 1e6 + spare : cost, () => { slots[k].n.textContent = shut ? '' : spare ? TEXT.free(spare) : num(cost); slots[k].b.classList.toggle('spare', spare > 0); slots[k].b.hidden = shut; });
        set(`${k}?`, !shut && s.gold >= cost, (x) => slots[k].b.classList.toggle('none', !x));
      }
      set('armed', hand.armed, (x) => { for (const k in slots) slots[k].b.classList.toggle('armed', k === x); });
      set('speed', ui.speed, (x) => { speed.textContent = TEXT.times(x); });

      const l = live && hand.selected && s.lines.find((x) => x.id === hand.selected);
      set('cut', l ? l.id : 0, (x) => cut.classList.toggle('on', !!x));
      if (l) { hand.handle(l, cutAt); set('cutAt', `${Math.round(Math.max(96, Math.min(v.w - 96, v.ox + cutAt.x * v.k)))}px, ${Math.round(Math.max(64, Math.min(v.h - 130, v.oy + cutAt.y * v.k + 22)))}px`, (x) => { cut.style.transform = `translate(${x}) translateX(-50%)`; }); }

      const t = live && hand.picked && s.phase === 'play' ? station(s, hand.picked) : null;
      set('tools', t ? t.id : 0, (x) => { tools.classList.toggle('on', !!x); root.classList.toggle('sheeted', !!x); seen.delete('sheet'); });
      if (t) set('sheet', t.level * 1e7 + Math.floor(s.gold) * 4 + (t.ware === 'shell' ? 2 : 0) + (ui.sellSure === t.id ? 1 : 0), () => { // the words change only with level, gold and the question
        const info = towerSheet(s, t), sure = ui.sellSure === t.id;
        name.textContent = info.title; vals.textContent = info.vals.join(' · ');
        note.textContent = info.place; note.hidden = !info.place; lack.textContent = info.lack ? TEXT.noGold(info.lack) : ''; lack.hidden = !info.lack;
        upText.textContent = info.up ? TEXT.up : TEXT.full; upCost.textContent = info.up ? num(info.up) : ''; upCoin.hidden = !info.up; up.disabled = !info.up; up.classList.toggle('none', info.lack > 0);
        sellText.textContent = sure ? TEXT.sellSure : TEXT.sell; sellGain.textContent = TEXT.plus(info.sell); sell.classList.toggle('sure', sure);
      });
      set('drop', live && hand.dragging(), (x) => { drop.classList.toggle('on', x); root.classList.toggle('carrying', x); });
    },
  };
}
const cutAt = { x: 0, y: 0, a: 0 };
