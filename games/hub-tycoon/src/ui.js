// DOM around the map: goal line, hangar, weekend cards, menus. German texts.
import { CONFIG, GAME } from './config.js';
import { CITY } from './sim/geo.js';
import { levelOf } from './sim/state.js';
import { buildPrice, planePrice } from './sim/actions.js';
import { careerLevels, goalText, levelById, LEVELS } from './sim/levels.js';
import { attachInput } from './engine/input.js';
import { paint, whenPainted } from './painting.js';
import { drawAirport } from './airport.js';
import { fitLevel } from './view.js';
import { drawPlane, planeIcon } from './planes.js';
import { shapePath } from './shapes.js';
import { THEME } from './theme.js';

export const el = (tag, attrs = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return n;
};

const PATHS = {
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  star: '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="currentColor"/>',
  terminal: '<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="0.1 5.8" stroke-width="4"/>',
  runway: '<path d="M3 17L21 7M3 7l18 10" stroke-width="4.6"/><circle cx="12" cy="12" r="3.4" fill="var(--c-paper)"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"/>',
};
function icon(name, size = 24) {
  const n = el('span', { class: 'ico', 'aria-hidden': 'true' });
  n.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${PATHS[name]}</svg>`;
  return n;
}

const stars = (earned, size = 24) => el('span', { class: 'stars', role: 'img', 'aria-label': `${earned} von 3 Sternen` },
  ...[1, 2, 3].map((i) => { const s = icon('star', size); if (i <= earned) s.classList.add('on'); return s; }));

const euro = (n) => `${Math.floor(n)} Tsd. €`;

/** A piece of the painting with something on it. `view` returns the part to show, `draw` paints on top. */
function picture(cls, width, height, view, draw) {
  const cv = el('canvas', { class: cls, 'aria-hidden': 'true' });
  cv.width = width * 2; cv.height = height * 2;
  cv.style.width = `${width}px`; cv.style.height = `${height}px`;
  const ctx = cv.getContext('2d');
  const all = () => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const part = { w: width, h: height, ...view };
    paint(ctx, part);
    draw(ctx, part);
  };
  all();
  whenPainted(all);
  return cv;
}

/** A level as a small map with its airports. */
function levelPicture(level, width, height) {
  return picture('map', width, height, fitLevel(level, width, height, { top: 18, bottom: 18, side: 24 }), (ctx, fit) => {
    for (const [id] of level.cities) {
      const p = fit.at[id];
      ctx.fillStyle = THEME.color.shadow;
      ctx.beginPath(); ctx.arc(p.x + 1, p.y + 2, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = THEME.color.paper;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = THEME.color.ink;
      shapePath(ctx, CITY[id].shape, p.x, p.y, 5); ctx.fill();
    }
  });
}

const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

/** The ring as a picture, for the end of a level. */
function ringPicture(share, caption) {
  const n = el('div', { class: 'ring', role: 'img', 'aria-label': `Vollster Ring: ${Math.round(share * 100)} Prozent` });
  n.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="track"/><circle cx="50" cy="50" r="42" class="fill" pathLength="100" stroke-dasharray="${share * 100} 100" transform="rotate(-90 50 50)"/></svg>`;
  n.append(el('span', {}, caption));
  return n;
}

export function createUI(root, on) {
  const hint = el('p', { class: 'hint', role: 'status' });
  // --- Head: goal, money, week | pause, speed, menu ---------------------------
  const goalCount = el('b');
  const goalBar = el('i');
  const goalPlane = el('span', { class: 'marker' }, planeIcon('jet', 22, 0, THEME.color.ink));
  const cash = el('span', { class: 'cash' });
  const days = Array.from({ length: 7 }, () => el('i'));
  const dayName = el('span');
  const week = el('div', { class: 'week' }, dayName, el('span', { class: 'dots', 'aria-hidden': 'true' }, ...days));
  const pause = el('button', { class: 'key', onclick: () => on.pause() });
  const speed = el('button', { class: 'key', 'aria-label': 'Tempo', onclick: () => on.speed() });
  const head = el('header', { class: 'head' },
    el('div', { class: 'strip' }, el('div', { class: 'goal' }, goalCount, el('div', { class: 'bar' }, goalBar, goalPlane)), cash, week),
    hint,
    el('div', { class: 'keys' }, pause, speed, el('button', { class: 'key', 'aria-label': 'Menü', onclick: () => openPause() }, icon('menu'))));

  // --- Foot: hangar and shop ---------------------------------------------------
  const free = el('div', { class: 'free' });
  const shop = el('div', { class: 'shop' });
  const hangar = el('footer', { class: 'hangar' }, free, shop);
  attachInput(free, {
    accepts: (e) => Boolean(e.target.closest('[data-plane]')),
    onDown: (x, y, e) => on.hangarDown(Number(e.target.closest('[data-plane]').dataset.plane), x, y),
    onTap: () => on.hangarTap(), onDragMove: (x, y) => on.dragMove(x, y), onDragEnd: (x, y) => on.dragEnd(x, y), onCancel: () => on.dragCancel(),
  });

  const chip = el('button', { class: 'close-route', onclick: () => on.closeRoute() }, 'Route schließen');
  const yard = el('div', { class: 'yard' });
  const modal = el('div', { class: 'modal' });
  root.append(head, hangar, chip, yard, modal);

  // --- Modal ---------------------------------------------------------------------
  let modalOpen = false;
  function show(kind, ...content) {
    modal.className = `modal open ${kind}`;
    modal.replaceChildren(el('section', { class: 'sheet' }, ...content));
    modalOpen = true;
    on.modal(true);
  }
  function close() {
    modal.classList.remove('open');
    modalOpen = false;
    on.modal(false);
  }
  const button = (label, onclick, main = false) => el('button', { class: main ? 'btn main' : 'btn', onclick }, label);

  function openHome() {
    const { canResume, career, level } = on.session();
    const { next } = careerLevels(career);
    const first = !Object.keys(career.stars).length && !canResume;
    on.home();
    show('home',
      el('h1', {}, GAME.title),
      el('p', { class: 'lead' }, 'Verbinde Städte, bevor ihre Flughäfen überlaufen.'),
      canResume ? button(`Weiter: ${level.title}`, close, true)
        : button(first ? 'Losfliegen' : levelById(next).title, () => { close(); on.start(next); }, true),
      button('Karriere', openCareer),
      el('small', {}, `Version ${GAME.version}`));
  }

  function openCareer() {
    const { levels } = careerLevels(on.session().career);
    show('career',
      el('h2', {}, 'Karriere'),
      el('div', { class: 'levels' }, ...levels.map((level) => el('button', {
        class: 'level', disabled: !level.open, onclick: () => { close(); on.start(level.id); },
      }, levelPicture(levelById(level.id), 248, 112), el('b', {}, level.title), el('span', {}, `${levelById(level.id).goal} Reisende`),
      level.open ? stars(level.stars, 18) : icon('lock', 20)))),
      button('Zurück', openHome));
  }

  function openPause() {
    const { level } = on.session();
    show('small',
      el('h2', {}, level.title),
      el('p', {}, `${goalText(level)}.`),
      button('Weiter', close, true),
      button('Neu starten', () => { close(); on.start(level.id); }),
      button('Hilfe neu zeigen', () => { close(); on.relearn(); }),
      button('Karriere', openCareer));
  }

  function openWeekend(state) {
    show('weekend',
      el('h2', {}, 'Wochenende'),
      el('p', {}, 'Wähle eine Belohnung.'),
      el('div', { class: 'cards' }, ...state.choice.map((id, index) => {
        const perk = CONFIG.perks[id];
        return el('button', { class: 'card', onclick: () => { close(); on.choose(index); } },
          perkArt(perk, index),
          el('b', {}, perk.title), el('span', {}, perk.text));
      })));
  }

  const PLACES = [{ k: 1.5, ox: -760, oy: -560 }, { k: 1.5, ox: -1240, oy: -700 }]; // France, Italy
  function perkArt(perk, index) {
    const ink = THEME.color.ink; const { paper, sun, shadow } = THEME.color;
    return picture('art', 288, 176, PLACES[index % 2], (ctx) => {
      ctx.lineJoin = 'round';
      if (perk.planes) {
        const two = perk.planes.length > 1;
        perk.planes.forEach((type, i) => drawPlane(ctx, type, two ? 92 + i * 104 : 144, two ? 100 - i * 24 : 84, -0.5, two ? 44 : 62, sun, 0, 1, ink));
      } else if (perk.hall) {
        const old = CONFIG.airport.hall;
        ctx.translate(144, 86); ctx.scale(1.5, 1.5);
        drawAirport(ctx, { x: 0, y: 0, shape: 'star', hall: old + perk.hall, n: old + perk.hall, start: -Math.PI / 2, ring: 0, grow: 1, sign: () => 'circle', color: (i) => (i < old ? ink : sun) });
      } else if (perk.ground) {
        ctx.fillStyle = shadow; ctx.beginPath(); ctx.arc(148, 94, 60, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(144, 86, 58, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = sun; ctx.beginPath(); ctx.moveTo(144, 86); ctx.arc(144, 86, 46, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(144, 44); ctx.lineTo(144, 86); ctx.lineTo(144, 114); ctx.stroke();
      } else {
        for (const [x, y] of [[104, 104], [184, 100], [144, 72]]) {
          ctx.fillStyle = shadow; ctx.beginPath(); ctx.arc(x + 4, y + 7, 38, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(x, y, 37, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = sun; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = ink; ctx.font = `700 30px ${THEME.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', x, y + 2);
        }
      }
    });
  }

  function openEnd(state) {
    const level = levelOf(state);
    const { over } = state;
    const after = LEVELS[LEVELS.indexOf(level) + 1];
    const again = () => { close(); on.start(level.id); };
    if (over.won) {
      show('end',
        el('h2', {}, 'Geschafft'), stars(over.stars, 56),
        ringPicture(state.peak, `Vollster Ring: ${Math.round(state.peak * 100)} %`),
        el('p', {}, over.stars === 3 ? 'Kein Flughafen kam in Gefahr.' : `Bleibt jeder Ring unter ${Math.round((over.stars === 2 ? CONFIG.stars.three : CONFIG.stars.two) * 100)} %, gibt es ${over.stars + 1} Sterne.`),
        after ? button(`Weiter: ${after.title}`, () => { close(); on.start(after.id); }, true) : button('Karriere', openCareer, true),
        button('Nochmal', again));
      return;
    }
    show('end',
      el('h2', {}, `${CITY[over.city].name} ist übergelaufen`),
      ringPicture(1, `${state.delivered} von ${level.goal}`),
      el('p', {}, 'Läuft ein roter Ring, zieh ein Flugzeug auf diese Route.'),
      button('Nochmal', again, true),
      button('Karriere', openCareer));
  }

  // --- Live values: write to the DOM only when something changed -------------------
  const last = {};
  const changed = (key, value) => (last[key] === value ? false : ((last[key] = value), true));
  let hintTimer = 0;

  return {
    openHome, openWeekend, openEnd, openPause, close,
    get modalOpen() { return modalOpen; },
    /** A sentence for a moment; the lasting tutorial sentence returns afterwards. */
    toast(text, ms = CONFIG.ui.toastMs) {
      clearTimeout(hintTimer);
      last.toast = text;
      hintTimer = setTimeout(() => { last.toast = null; this.hint(last.lasting ?? null); }, ms);
      hint.textContent = text;
      hint.classList.add('show');
    },
    hint(text) {
      last.lasting = text;
      if (last.toast) return;
      if (text) hint.textContent = text;
      hint.classList.toggle('show', Boolean(text));
    },
    setSpeed(value) {
      pause.replaceChildren(icon(value ? 'pause' : 'play'));
      pause.setAttribute('aria-label', value ? 'Pause' : 'Weiter');
    },
    setRate(rate) { speed.textContent = `${rate}×`; },
    /** Chip next to the tapped route. */
    chip(at) {
      chip.classList.toggle('show', Boolean(at));
      if (at) chip.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, 26px)`;
    },
    /** What can be built at the tapped airport, right beside it. */
    yard(state, id, at) {
      if (!changed('yard', id && `${id}${state.cities[id].terminal}${state.cities[id].runway}${Object.keys(CONFIG.build).map((what) => `${buildPrice(state, what)}${state.cash >= buildPrice(state, what)}`)}`)) return;
      yard.classList.toggle('show', Boolean(id));
      if (!id) return;
      const city = state.cities[id];
      yard.replaceChildren(el('b', {}, CITY[id].name), ...Object.entries(CONFIG.build).map(([what, step]) => {
        const price = buildPrice(state, what); const done = city[what] >= step.max;
        return el('button', { class: !done && state.cash >= price ? 'step' : 'step short', disabled: done, onclick: () => on.build(id, what) },
          icon(what, 40), el('span', {}, el('b', {}, step.name), el('span', {}, step.text)), el('span', { class: 'price' }, done ? 'Gebaut' : euro(price)));
      }));
      const w = yard.offsetWidth; const h = yard.offsetHeight;
      // Beside the airport, where it hides the fewest others.
      const p = at[id]; let best = null;
      for (const dx of [92, -92 - w]) for (const dy of [-h / 2, 20 - h, -20]) {
        const x = Math.max(12, Math.min(innerWidth - w - 12, p.x + dx)); const y = Math.max(100, Math.min(innerHeight - h - 100, p.y + dy));
        let hides = 0;
        for (const c in state.cities) if (at[c].x > x - 50 && at[c].x < x + w + 50 && at[c].y > y - 50 && at[c].y < y + h + 50) hides += c === id ? 5 : 1;
        if (!best || hides < best.hides) best = { x, y, hides };
      }
      yard.style.transform = `translate(${best.x}px, ${best.y}px)`;
    },
    overHangar(x, y) { const r = hangar.getBoundingClientRect(); return x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 16; },
    update(state, view) {
      const level = levelOf(state);
      if (changed('goal', `${state.delivered}/${level.goal}`)) {
        const share = Math.min(1, state.delivered / level.goal);
        goalCount.replaceChildren(String(Math.min(state.delivered, level.goal)), el('span', {}, ` von ${level.goal} Reisenden`));
        goalBar.style.transform = `scaleX(${share})`;
        goalPlane.style.transform = `translateX(${share * 200}px)`;
      }
      if (changed('cash', state.cash === null ? null : Math.floor(state.cash))) {
        cash.hidden = state.cash === null;
        cash.textContent = euro(state.cash ?? 0);
      }
      const day = Math.min(6, Math.floor((state.time / CONFIG.weekSeconds - state.week) * 7));
      if (changed('day', day)) {
        dayName.textContent = DAYS[Math.max(0, day)];
        days.forEach((n, i) => { n.className = i < day ? 'past' : i === day ? 'now' : ''; });
      }

      const parked = state.planes.filter((p) => p.route === null && p.at === null);
      if (changed('free', parked.map((p) => p.id).join() + view.plane)) {
        free.replaceChildren(...parked.map((p) => el('button', { class: view.plane === p.id ? 'plane picked' : 'plane', 'data-plane': p.id,
          'aria-label': `${CONFIG.planes[p.type].name}, frei` }, planeIcon(p.type, 52))));
      }
      if (level.shop && changed('shop', level.shop.map((t) => `${t}${planePrice(state, t)}${state.cash >= planePrice(state, t)}`).join())) {
        shop.replaceChildren(...level.shop.map((type) => {
          const price = planePrice(state, type);
          return el('button', { class: state.cash >= price ? 'buy' : 'buy short', onclick: () => on.buy(type) },
            planeIcon(type, 52), el('span', {}, el('b', {}, CONFIG.planes[type].name), el('span', {}, euro(price))));
        }));
      } else if (!level.shop && changed('shop', '')) shop.replaceChildren();
      const lifted = Boolean(view.planeDrag);
      if (changed('hangar', `${parked.length > 0}${lifted}${Boolean(level.shop)}`)) {
        hangar.classList.toggle('show', parked.length > 0 || lifted || Boolean(level.shop));
        hangar.classList.toggle('drop', lifted);
      }
    },
  };
}
