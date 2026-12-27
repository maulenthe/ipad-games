// "So spielst du": five cards, each with a real piece of the valley drawn by the game's own renderer, then the
// lookup with every thing, place, enemy and sign. All words and numbers come from text.js (which reads config.js).
import { CONFIG } from './config.js';
import { TEXT } from './text.js';
import { canvas } from './paint.js';
import { createRenderer, icon } from './render.js';
import { createFx } from './fx.js';
import { createHand } from './hand.js';
import { newGame, station } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { step } from './sim/step.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const run = (s, sec) => { for (let i = 0; i < sec * CONFIG.tickRate; i++) { step(s); s._ev.length = 0; } };
const foe = (s, road, kind, d, off = 0) => s.enemies.push({ id: s.nextId++, road, kind, d, hp: CONFIG.enemies[kind].hp, max: CONFIG.enemies[kind].hp, off });
/** A small game that already runs: one tower on the first hill with its line. */
function started() {
  const s = newGame(11), h = CONFIG.hills[0];
  applyAction(s, { type: 'build', ware: 'bolt', x: h.x, y: h.y });
  applyAction(s, { type: 'line', stops: ['d0', s.towers[0].id] });
  run(s, 6);
  return s;
}

// One picture per card: a state, what the hand does in it, and the piece of the world to show (centre x/y, width `span`).
const SHOTS = {
  goal: { x: 450, y: 395, span: 500, make() { const s = started(); s.gate = 17; for (const [d, off] of [[250, 4], [290, -5], [318, 6], [352, -2]]) foe(s, 'sw', 'runner', d, off); foe(s, 'sw', 'brute', 205); return { s }; } },
  touch: { x: 440, y: 232, span: 440, make() {
    const s = newGame(11), h = CONFIG.hills[0];
    applyAction(s, { type: 'build', ware: 'bolt', x: h.x, y: h.y });
    return { s, hand(q) { const d = s.depots[0]; q.down(d.x, d.y); q.move(d.x - 20, d.y - 110); q.move(h.x + 16, h.y + 30); } };
  } },
  gold: { x: 345, y: 232, span: 470, make() {
    const s = started(), at = s.towers[0], mill = station(s, 'ymill');
    return { s, hand(q) { q.down(at.x, at.y); q.move(at.x - 70, at.y + 100); q.move(mill.x + 18, mill.y - 8); } };
  } },
  danger: { x: 935, y: 208, span: 470, make() {
    const s = started(), mine = station(s, 'ymine');
    applyAction(s, { type: 'line', stops: ['d0', 'ymine'] }); run(s, 9);
    mine.hp = 0; mine.down = true; mine.stock = 0;
    for (const [d, off] of [[236, 3], [262, -6], [300, 5]]) foe(s, 'ne', 'runner', d, off);
    foe(s, 'ne', 'brute', 205);
    s.plan = { n: 4, hp: 1.3, groups: [{ road: 'ne', runner: 6, swarm: 0, brute: 1 }] }; s.waveAt = s.t + 14;
    return { s };
  } },
  tips: { x: 400, y: 150, span: 470, make() { const s = started(); return { s, hand(q) { q.picked = s.towers[0].id; } }; } },
};
const W = 440, H = 300;

/** Draws a piece of a game with the renderer of the game and returns it as one canvas. `def` = { x, y, span, make }. */
function shot(def, view, w = W, h = H, finger = true) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), bg = canvas(1, 1), fg = canvas(1, 1), fx = createFx();
  const { s, hand: move } = def.make(), hand = createHand({ get: () => s, fx, changed() {}, hint() {} });
  const r = createRenderer(bg, fg, fx, hand, { w, h, x: def.x, y: def.y, span: def.span, finger });
  r.setArt(...view.getArt());
  move?.(hand);
  for (let i = 0; i < 45; i++) r.draw(s, 0, 1 / 60, true); // springs and rings come to rest
  const out = canvas(w * dpr, h * dpr), g = out.getContext('2d');
  g.drawImage(bg, 0, 0); g.drawImage(fg, 0, 0);
  return out;
}

/** The app icon: the first tower on its hill and the train that feeds it, straight from the game (scenes.mjs writes the files). */
export function appIcon(view, size) {
  return shot({ x: 408, y: 170, span: 240, make() { const s = started(); s.plan = null; s.towers[0].stock = 30; const t = s.lines[0].trains[0]; t.pos = 118; t.dir = 1; t.wait = 0; t.cargo = 12; return { s }; } }, view, size, size, false);
}

/** A 56 px picture for one entry of the lookup: the painted building where there is one, else the drawn sign. */
function sign(kind, view) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), c = canvas(56 * dpr, 56 * dpr), g = c.getContext('2d'), sp = view.sprites?.[kind], land = view.getArt()[1]?.terrain;
  g.scale(dpr, dpr); g.imageSmoothingQuality = 'high';
  if (sp) g.drawImage(sp.c, 2, 4, 52, 52);
  else if (kind === 'hill' && land?.[0]) g.drawImage(land[0], 2, 12, 52, 52 * land[0].height / land[0].width);
  else icon(g, kind, 28, 28, 1.1);
  return c;
}

export function createManual(sheet, view, button) {
  let page = 0, tab = '';
  const box = el('div', 'book');
  const shots = {};

  function draw() {
    const cards = TEXT.cards, head = el('header'), body = el('div', tab ? 'look' : 'leaf'), foot = el('footer');
    head.append(el('h2', '', tab ? TEXT.lookup : TEXT.manual), button('closeManual', TEXT.close, 'text x'));
    if (!tab) {
      const c = cards[page], pic = el('div', 'shot'), copy = el('div', 'copy');
      pic.append(shots[c.id] ??= shot(SHOTS[c.id], view));
      copy.append(el('small', '', TEXT.cardOf(page + 1, cards.length)), el('h3', '', c.title));
      if (c.text) copy.append(el('p', '', c.text));
      if (c.list) { const ol = el('ol'); for (const t of c.list) ol.append(el('li', '', t)); copy.append(ol); }
      body.append(pic, copy);
      const dots = el('div', 'dots'); cards.forEach((_, i) => dots.append(el('i', i === page ? 'on' : '')));
      const last = page === cards.length - 1, look = button('manualLook', TEXT.lookup, 'text');
      if (last) look.style.visibility = 'hidden'; // the main button leads there: one way, one name
      foot.append(look, dots, button('manualNext', last ? TEXT.lookup : TEXT.next, 'main'));
    } else {
      const tabs = el('nav', 'tabs');
      for (const k in TEXT.tabs) { const b = button('manualTab', TEXT.tabs[k], k === tab ? 'tab on' : 'tab', k); tabs.append(b); }
      const list = el('div', 'list');
      for (const [kind, name, line] of TEXT.look[tab]) {
        const e = el('div', 'entry'), pic = el('span', 'pic'), text = el('div');
        pic.append(sign(kind, view)); text.append(el('b', '', name), el('p', '', line)); e.append(pic, text); list.append(e);
      }
      body.append(tabs, list);
      foot.append(button('manualCards', TEXT.manual, 'text'));
    }
    box.replaceChildren(head, body, foot);
  }

  return {
    open() { page = 0; tab = ''; for (const k in shots) delete shots[k]; draw(); sheet.append(box); },
    /** A tap inside the manual. Returns false for anything that is not its own. */
    act(name, arg) {
      if (name === 'manualNext') { if (page < TEXT.cards.length - 1) page++; else tab = Object.keys(TEXT.tabs)[0]; }
      else if (name === 'manualLook') tab = Object.keys(TEXT.tabs)[0];
      else if (name === 'manualCards') { tab = ''; page = 0; }
      else if (name === 'manualTab' && TEXT.tabs[arg]) tab = arg;
      else return false;
      draw();
      return true;
    },
  };
}
