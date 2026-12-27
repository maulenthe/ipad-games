// DOM around the map: goal line, hangar, weekend cards, menu, manual, career. Every word comes from texts.js.
import { CONFIG, GAME } from './config.js';
import { CITY } from './sim/geo.js';
import { hallOf, levelOf, weekSeconds } from './sim/state.js';
import { buildPrice, planePrice } from './sim/actions.js';
import { careerLevels, levelById, starsFor, LEVELS } from './sim/levels.js';
import { attachInput } from './engine/input.js';
import { drawHomeAirport, plotSpot, tagSpot } from './career.js';
import { whenPainted } from './painting.js';
import { buildPicture, cardPicture, cityPicture, perkPicture, planePicture, signPicture } from './pictures.js';
import { planeIcon } from './planes.js';
import { THEME } from './theme.js';
import { TEXT, money } from './texts.js';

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
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  star: '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="currentColor"/>',
  turn: '<rect x="3.5" y="7" width="17" height="10" rx="2"/><path d="M8 3.6c3-1.6 6.4-1 8.4 1M16.6 2.2v2.6H14" stroke-width="2"/>',
};
function icon(name, size = 24) {
  const n = el('span', { class: 'ico', 'aria-hidden': 'true' });
  n.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${PATHS[name]}</svg>`;
  return n;
}

const stars = (earned, size = 24) => el('span', { class: 'stars', role: 'img', 'aria-label': TEXT.starsLabel(earned) },
  ...[1, 2, 3].map((i) => { const s = icon('star', size); if (i <= earned) s.classList.add('on'); return s; }));

/** The ring as a picture, for the end of a level. */
function ringPicture(share, caption) {
  const n = el('div', { class: 'ring', role: 'img', 'aria-label': caption });
  n.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="track"/><circle cx="50" cy="50" r="42" class="fill" pathLength="100" stroke-dasharray="${share * 100} 100" transform="rotate(-90 50 50)"/></svg>`;
  n.append(el('span', {}, caption));
  return n;
}

export function createUI(root, on) {
  const hint = el('p', { class: 'hint', role: 'status' });
  // --- Head: goal, money, week | one sentence | pause, speed, menu ---------------
  const goalCount = el('b');
  const goalBar = el('i');
  const goalPlane = el('span', { class: 'marker' }, planeIcon('jet', 22, 0, THEME.color.ink));
  // The stars the level would give right now: they fade when a ring passes its mark.
  const goalStars = stars(3, 17);
  const bar = el('div', { class: 'bar' }, goalBar, goalPlane);
  const goal = el('div', { class: 'goal' }, goalCount, el('div', { class: 'track' }, bar, goalStars));
  const cash = el('span', { class: 'cash', 'aria-label': TEXT.cashLabel });
  const days = Array.from({ length: 7 }, () => el('i'));
  const dayName = el('span');
  const week = el('div', { class: 'week' }, dayName, el('span', { class: 'dots', 'aria-hidden': 'true' }, ...days));
  const pause = el('button', { class: 'key', 'data-act': 'pause', onclick: () => on.pause() });
  const speed = el('button', { class: 'key', 'data-act': 'speed', 'aria-label': TEXT.speed, onclick: () => on.speed() });
  const head = el('header', { class: 'head' },
    el('div', { class: 'strip' }, goal, cash, week),
    hint,
    el('div', { class: 'keys' }, pause, speed, el('button', { class: 'key', 'data-act': 'menu', 'aria-label': TEXT.menu, onclick: () => openMenu() }, icon('menu'))));

  // --- Foot: free aircraft and shop -----------------------------------------------
  const free = el('div', { class: 'free', 'data-label': TEXT.parkHere });
  const shop = el('div', { class: 'shop' });
  const hangar = el('footer', { class: 'hangar' }, free, shop);
  attachInput(free, {
    accepts: (e) => Boolean(e.target.closest('[data-plane]')),
    onDown: (x, y, e) => on.hangarDown(Number(e.target.closest('[data-plane]').dataset.plane), x, y),
    onTap: () => on.hangarTap(), onDragMove: (x, y) => on.dragMove(x, y), onDragEnd: (x, y) => on.dragEnd(x, y), onCancel: () => on.dragCancel(),
  });

  const chip = el('button', { class: 'close-route', 'data-act': 'close-route', onclick: () => on.closeRoute() }, TEXT.closeRoute(0));
  const preview = el('div', { class: 'preview', 'aria-hidden': 'true' });
  const yard = el('div', { class: 'yard' });
  const skip = el('button', { class: 'skip', 'data-act': 'skip', onclick: () => on.skip() }, TEXT.skip);
  // The hand of the guide: its fingertip is the top left of the box.
  const finger = el('div', { class: 'finger', 'aria-hidden': 'true' });
  finger.innerHTML = '<i></i><svg width="46" height="58" viewBox="0 0 46 58"><path d="M14 3.5c-2.8 0-4.8 2-4.8 5v22.3l-2.6-2.4c-1.9-1.7-4.6-1.5-6 .5-1.200 1.800-1 4 .4 5.800l10 13.800c2.200 3 5.500 4.700 9.200 4.700h9.600c6.200 0 10.700-4.500 10.700-10.700V27.800c0-2.800-2-4.700-4.500-4.700-1 0-1.900.3-2.600.8-.5-2.200-2.300-3.600-4.400-3.600-1 0-1.900.3-2.700.9-.7-1.900-2.400-3.100-4.300-3.100-.8 0-1.600.2-2.200.6V8.500c0-3-2-5-4.800-5z"/></svg>';
  const modal = el('div', { class: 'modal' });
  root.append(head, hangar, chip, yard, skip, preview, finger, modal);
  document.querySelector('.rotate-hint').replaceChildren(icon('turn', 72), el('p', {}, TEXT.rotate));

  // --- Sheets ---------------------------------------------------------------------
  let kind = ''; // which sheet is open ('' = none)
  let career = null; // the open career picture: { canvas, ctx, done, stars, grow, at }
  function show(name, ...content) {
    career = null;
    modal.className = `modal open ${name}`;
    modal.replaceChildren(el('section', { class: 'sheet' }, ...content.filter(Boolean)));
    kind = name;
    on.modal(true);
  }
  function close() {
    modal.classList.remove('open');
    kind = ''; career = null;
    on.modal(false);
  }
  const button = (label, act, onclick, main = false) => el('button', { class: main ? 'btn main' : 'btn', 'data-act': act, onclick }, label);
  const levelNo = (id) => LEVELS.findIndex((l) => l.id === id) + 1;

  /** Ask before something is lost. */
  function ask(what, yes, back) {
    const t = TEXT.ask[what];
    show('ask', el('h2', {}, t.q), el('p', {}, t.sub), button(t.yes, 'yes', yes, true), button(TEXT.back, 'no', back));
  }
  /** Start something else: asks first if a level is running. */
  const leave = (what, go, back) => (on.session().canResume ? ask(what, go, back) : go());

  function openHome() {
    const { canResume, career: c, level } = on.session();
    const { next } = careerLevels(c);
    on.home();
    const main = canResume ? button(`${TEXT.resume}: ${TEXT.level[level.id]}`, 'play', close, true)
      : !c.learned ? button(TEXT.play, 'play', () => on.intro(), true)
        : next ? button(TEXT.levelName(levelNo(next), TEXT.level[next]), 'play', () => on.start(next), true)
          : button(TEXT.career, 'career', () => openCareer(), true);
    show('home',
      el('h1', {}, TEXT.title),
      el('p', { class: 'lead' }, TEXT.lead),
      main,
      c.learned && (canResume || next) ? button(TEXT.career, 'career', () => openCareer()) : null,
      button(TEXT.manual, 'manual', () => openManual(openHome)),
      el('small', { class: 'version' }, TEXT.version(GAME.version)));
  }

  function openMenu() {
    const { level, career: c } = on.session();
    const again = () => { close(); on.start(level.id); };
    show('menu',
      el('h2', {}, levelNo(level.id) ? TEXT.levelName(levelNo(level.id), TEXT.level[level.id]) : TEXT.level[level.id]),
      el('p', {}, TEXT.goal(level.goal)),
      button(TEXT.resume, 'resume', close, true),
      // In the guided flight "Neu starten" is the way to begin it again: a second button for the same thing would only puzzle.
      button(TEXT.restart, 'restart', () => ask(levelNo(level.id) ? 'restart' : 'restartIntro', again, openMenu)),
      levelNo(level.id) ? button(TEXT.intro, 'intro', () => ask('intro', () => on.intro(), openMenu)) : null,
      button(TEXT.manual, 'manual', () => openManual(openMenu)),
      button(c.learned ? TEXT.career : TEXT.toTitle, 'leave', () => (c.learned ? openCareer() : openHome())),
      el('small', { class: 'version' }, TEXT.version(GAME.version)));
  }

  // --- "So spielst du": five cards, then the lookup -------------------------------
  function openManual(back, tab = 'cards', at = 0) {
    const tabs = el('div', { class: 'tabs' },
      el('button', { class: tab === 'cards' ? 'tab on' : 'tab', 'data-act': 'tab', 'data-tab': 'cards', onclick: () => openManual(back, 'cards') }, TEXT.howTab),
      ...Object.keys(TEXT.tabs).map((id) => el('button', { class: tab === id ? 'tab on' : 'tab', 'data-act': 'tab', 'data-tab': id, onclick: () => openManual(back, id) }, TEXT.tabs[id])));
    const x = el('button', { class: 'key x', 'data-act': 'close', 'aria-label': TEXT.close, onclick: back }, icon('close'));
    const entry = (pic, name, ...what) => el('div', { class: 'entry' }, pic, el('div', {}, el('b', {}, name), ...what.map((w) => el('span', {}, w))));
    let body;
    if (tab === 'cards') {
      const card = TEXT.cards[at];
      body = [
        el('div', { class: 'card-view' }, cardPicture(card.id), el('div', { class: 'lines' }, el('h3', {}, card.title), ...card.lines.map((line) => el('p', {}, line)))),
        el('footer', {},
          at > 0 ? button(TEXT.back, 'prev', () => openManual(back, 'cards', at - 1)) : el('span'),
          el('span', { class: 'dots', 'aria-hidden': 'true' }, ...TEXT.cards.map((_, i) => el('i', { class: i === at ? 'now' : '' }))),
          at < TEXT.cards.length - 1 ? button(TEXT.next, 'next', () => openManual(back, 'cards', at + 1), true) : button(TEXT.lookup, 'next', () => openManual(back, 'signs'), true)),
      ];
    } else if (tab === 'signs') {
      body = [el('div', { class: 'list' }, ...Object.keys(TEXT.signs).map((id) => entry(signPicture(id), TEXT.signs[id].name, TEXT.signs[id].what)))];
    } else if (tab === 'cities') {
      const where = (id) => LEVELS.map((l, i) => (l.cities.some(([c]) => c === id) ? i + 1 : 0)).filter(Boolean);
      body = [el('div', { class: 'list four' }, ...Object.keys(CONFIG.cities).map((id) => entry(cityPicture(CITY[id].shape), TEXT.city[id], TEXT.cityIn(where(id)))))];
    } else if (tab === 'planes') {
      body = [el('div', { class: 'list one' }, ...Object.keys(CONFIG.planes).map((id) => entry(planePicture(id), TEXT.plane[id].name, TEXT.planeFacts(id), TEXT.planeCost(id)))),
        el('p', { class: 'note' }, TEXT.ticket)];
    } else if (tab === 'build') {
      body = [el('div', { class: 'list one' }, ...Object.keys(CONFIG.build).map((id) => entry(buildPicture(id), TEXT.build[id].name, TEXT.buildFacts[id]))),
        el('p', { class: 'note' }, TEXT.buildNote)];
    } else {
      body = [el('div', { class: 'list' }, ...Object.keys(CONFIG.perks).map((id) => entry(perkPicture(id), TEXT.perk[id].title, TEXT.perk[id].text))),
        el('p', { class: 'note' }, TEXT.perkNote)];
    }
    show('manual', el('header', {}, el('h2', {}, TEXT.manual), x), tabs, ...body);
    modal.dataset.tab = tab;
  }

  function openWeekend(state) {
    show('weekend',
      // The sheet is a strip at the top, over the goal line: no airport, no shop card and no key lies under it.
      el('div', { class: 'ask-row' }, el('h2', {}, TEXT.weekend.title), el('p', {}, state.level === CONFIG.intro.id ? TEXT.weekend.first : TEXT.weekend.sub)),
      // Every card says what it is, and in its second line what it changes in the game as it stands ("Jetzt …"). A tap chooses at once.
      ...state.choice.map((id, index) => el('button', { class: 'card', 'data-act': 'perk', onclick: () => { close(); on.choose(index); } },
        perkPicture(id),
        el('span', { class: 'words' }, el('b', {}, TEXT.perk[id].title), el('span', { class: 'now' }, on.perkNow(id))))));
  }

  /** advice: { code, city?, n?, plane? } from sim/advice.js. */
  function openEnd(state, advice, grown) {
    const level = levelOf(state);
    const { over } = state;
    const again = () => { close(); on.start(level.id); };
    if (state.level === CONFIG.intro.id) {
      // The guided flight ends like every level: with its stars and the sentence about the next one.
      show('end', el('h2', {}, TEXT.end.won), stars(over.stars, 56), el('p', {}, TEXT.end.intro), el('p', { class: 'note' }, TEXT.end.practice),
        button(TEXT.end.toCareer, 'next', () => openCareer(), true));
    } else if (over.won) {
      show('end',
        el('h2', {}, grown === LEVELS.length - 1 ? TEXT.end.all : TEXT.end.won), stars(over.stars, 56),
        ringPicture(state.peak, TEXT.end.peak(state.peak)),
        el('p', {}, over.stars === 3 ? TEXT.end.best : TEXT.end.more(over.stars)),
        state.cash === null ? null : el('p', { class: 'note' }, TEXT.end.cash(state.cash)),
        button(TEXT.next, 'next', () => openCareer(grown), true),
        button(TEXT.again, 'again', again));
    } else {
      const a = TEXT.end.advice;
      const tip = advice.code === 'noWay' ? (advice.n === 1 ? a.noWayOne(TEXT.city[advice.city]) : a.noWay(advice.n, TEXT.city[advice.city]))
        : advice.code === 'parked' ? a.parked : advice.code === 'rich' ? a.rich(advice.n, TEXT.plane[advice.plane].name) : a.thin(TEXT.city[advice.city]);
      show('end',
        el('h2', {}, TEXT.end.lost(TEXT.city[over.city])),
        ringPicture(1, TEXT.goalCount(state.delivered, level.goal)),
        el('p', {}, tip),
        button(TEXT.again, 'again', again, true),
        button(TEXT.career, 'career', () => openCareer()));
    }
  }

  /** dropped: the running level was removed because it broke the game. */
  function openError(dropped, go) {
    show('error', el('h2', {}, TEXT.error.title), el('p', {}, dropped ? TEXT.error.dropped : TEXT.error.saved), button(TEXT.error.reload, 'reload', go, true));
  }

  // --- Career: your airport grows -------------------------------------------------
  /** grown: index of the level whose part rises now (after its first win), or null. */
  function openCareer(grown = null) {
    const { career: c } = on.session();
    const data = careerLevels(c);
    const canvas = el('canvas', { class: 'airfield', 'aria-hidden': 'true' });
    const tags = data.levels.map((level, i) => (level.done ? el('button', {
      class: 'tag', 'data-act': 'replay', 'aria-label': TEXT.home.replay(i + 1, TEXT.level[level.id], level.stars),
      onclick: () => leave('play', () => on.start(level.id), () => openCareer()),
    }, el('b', {}, String(i + 1)), stars(level.stars, 17)) : null));
    const next = data.next && levelById(data.next);
    const note = el('p', { class: 'grown' });
    // The staked plot is a preview, not a button: a note says what will stand there, and after which level.
    const plot = next ? el('p', { class: 'plot' }, TEXT.home.nextPart(levelNo(next.id), TEXT.home.parts[levelNo(next.id)])) : null;
    on.home();
    career = { canvas, ctx: canvas.getContext('2d'), tags, note, plot, part: next ? levelNo(next.id) : 0, done: data.levels.map((l) => l.done), stars: data.levels.map((l) => l.stars), grow: null, from: 0, w: 0, h: 0 };
    modal.className = 'modal open career';
    modal.replaceChildren(canvas,
      el('div', { class: 'career-title' }, el('h2', {}, TEXT.home.title), el('p', { class: 'sub' }, TEXT.home.sub), el('p', {}, icon('star', 20), TEXT.home.stars(data.stars, LEVELS.length * 3)), note),
      plot,
      el('button', { class: 'key x', 'data-act': 'close', 'aria-label': TEXT.back, onclick: openHome }, icon('close')),
      ...tags.filter(Boolean),
      next ? el('button', { class: 'next', 'data-act': 'play', onclick: () => leave('play', () => on.start(next.id), () => openCareer()) },
        el('span', { class: 'what' }, el('b', {}, TEXT.levelName(levelNo(next.id), TEXT.level[next.id])), el('span', {}, TEXT.goal(next.goal))),
        el('span', { class: 'go' }, icon('play'), TEXT.play)) // it is the button that starts the level, and it looks like one
        : el('p', { class: 'next done' }, data.stars === LEVELS.length * 3 ? TEXT.home.perfect : TEXT.home.done));
    kind = 'career';
    on.modal(true);
    if (grown !== null && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      career.grow = { part: grown + 1, g: 0 };
      career.from = performance.now();
      modal.classList.add('growing');
      modal.addEventListener('pointerdown', endGrowth, { once: true, capture: true });
    }
    if (grown !== null) note.textContent = TEXT.home.grown(TEXT.home.parts[grown + 1]);
    layoutCareer();
    whenPainted(() => { if (career) paintCareer(); });
  }
  function endGrowth(e) {
    if (!career?.grow) return;
    e?.stopPropagation(); // the tap that skips the moment does nothing else
    career.grow = null;
    career.note.textContent = ''; // said while it rose
    modal.classList.remove('growing');
    paintCareer();
  }
  function layoutCareer() {
    const c = career; const w = window.innerWidth; const h = window.innerHeight; const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.w = w; c.h = h;
    c.canvas.width = Math.round(w * dpr); c.canvas.height = Math.round(h * dpr);
    c.tags.forEach((tag, i) => { if (!tag) return; const p = tagSpot(i, w, h); tag.style.left = `${Math.round(p.x)}px`; tag.style.top = `${Math.round(p.y)}px`; });
    if (c.plot) { const p = plotSpot(c.part, w, h); c.plot.style.left = `${Math.round(Math.max(110, Math.min(w - 110, p.x)))}px`; c.plot.style.top = `${Math.round(Math.min(h - 150, p.y))}px`; }
    paintCareer();
  }
  function paintCareer() {
    const c = career; const dpr = c.canvas.width / c.w;
    c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHomeAirport(c.ctx, c.w, c.h, c.done, c.stars, c.grow);
  }

  // --- Live values: write to the DOM only when something changed -------------------
  const last = {};
  const changed = (key, value) => (last[key] === value ? false : ((last[key] = value), true));
  let hintTimer = 0;
  let marked = null;

  return {
    openHome, openCareer, openWeekend, openEnd, openMenu, openManual, openError, close,
    get modalOpen() { return kind !== ''; },
    get kind() { return kind; },
    /** A sentence of the moment stands in the head. */
    get toasting() { return Boolean(last.toast); },
    /** A sentence for a moment; the lasting sentence of the guide returns afterwards. */
    toast(text, ms = CONFIG.ui.toastMs) {
      clearTimeout(hintTimer);
      last.toast = text; last.hint = undefined; // the field shows other words now: the next sentence of the guide is written again
      hintTimer = setTimeout(() => { last.toast = null; this.hint(last.lasting ?? null, last.bold); }, ms);
      hint.textContent = text;
      hint.className = 'hint show';
    },
    /** Before a move is made: what it means, in a few short lines beside the finger. lines: [{ text, warn }] or null. */
    preview(lines, x = 0, y = 0) {
      const key = lines ? lines.map((l) => l.text).join('|') : '';
      if (changed('preview', key)) {
        preview.replaceChildren(...(lines ?? []).map((l) => el('span', { class: l.warn ? 'warn' : '' }, l.text)));
        preview.classList.toggle('show', Boolean(lines));
      }
      if (lines) preview.style.transform = `translate(${Math.max(170, Math.min(window.innerWidth - 170, x))}px, ${Math.max(150, y)}px) translate(-50%, -100%)`;
    },
    /** Drop the sentence of the moment (a new level begins). */
    hush() { clearTimeout(hintTimer); last.toast = null; last.hint = undefined; this.hint(null); },
    /** The sentence of the guide. bold: said again, more clearly. */
    hint(text, bold = false) {
      last.lasting = text; last.bold = bold;
      if (last.toast) return;
      if (!changed('hint', `${text}|${bold}`)) return;
      if (text) hint.textContent = text;
      hint.className = `hint${text ? ' show' : ''}${text && bold ? ' bold' : ''}`;
    },
    skip(show) { if (changed('skip', show)) skip.classList.toggle('show', show); },
    /** The finger of the guide at (x, y); alpha 0 hides it; press 0–1 = how far it is pressed down. */
    finger(x, y, alpha, press = 0) {
      if (!alpha) { if (changed('finger', 0)) finger.style.opacity = 0; return; }
      last.finger = 1;
      finger.style.opacity = alpha;
      finger.style.transform = `translate(${x - 14}px, ${y - 4}px)`;
      if (changed('press', press > 0.5)) finger.classList.toggle('down', press > 0.5);
    },
    /** A sun ring around a thing of the head or the foot: 'goal', 'cash', 'shop:jet' or null. */
    mark(what) {
      if (!changed('mark', what)) return;
      marked?.classList.remove('marked');
      marked = what === 'goal' ? goal : what === 'stars' ? goalStars : what === 'cash' ? cash : what?.startsWith('shop:') ? shop.querySelector(`[data-type="${what.slice(5)}"]`) : null;
      marked?.classList.add('marked');
    },
    /** Middle of a parked aircraft in the foot, or null. */
    planeSpot(id) {
      const r = free.querySelector(`[data-plane="${id}"]`)?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
    },
    setSpeed(value) {
      pause.replaceChildren(icon(value ? 'pause' : 'play'));
      pause.setAttribute('aria-label', value ? TEXT.pause : TEXT.resume);
    },
    setRate(rate) { speed.textContent = TEXT.rate(rate); },
    /** Chip next to the tapped route. */
    /** The button at a tapped route. planes: aircraft on it – the button says what closing does to them. */
    chip(at, planes = 0) {
      chip.classList.toggle('show', Boolean(at));
      if (at && changed('chip', planes)) chip.textContent = TEXT.closeRoute(planes);
      if (at) chip.style.transform = `translate(${Math.max(200, Math.min(window.innerWidth - 200, at.x))}px, ${at.y}px) translate(-50%, 26px)`;
    },
    /** What can be built at the tapped airport, right beside it: effect before and after, and the price. */
    yard(state, id, at) {
      if (changed('yard', id)) {
        yard.classList.toggle('show', Boolean(id));
        last.yardAt = null;
        if (!id) return;
        // The steps stay the same nodes while the sheet is open; only their words change.
        yard.replaceChildren(el('b', {}, TEXT.city[id]), ...Object.keys(CONFIG.build).map((what) => el('button', { class: 'step', 'data-act': 'build', 'data-what': what, onclick: () => on.build(id, what) },
          buildPicture(what), el('span', {}, el('b', {}, TEXT.build[what].name), el('span', { class: 'gain' })), el('span', { class: 'price' }, el('span', { class: 'cost' }), el('small')))),
          // The rule about prices stands on the sheet before the first step is built.
          el('small', { class: 'note' }, TEXT.buildDearer));
        last.yardWords = undefined;
      }
      if (!id) return;
      const city = state.cities[id]; const hall = hallOf(state, id);
      const words = Object.entries(CONFIG.build).map(([what, step]) => {
        const price = buildPrice(state, what); const done = city[what] >= step.max;
        return { what, done, short: !done && state.cash < price, gain: done ? TEXT.built : TEXT.build[what].gain(hall, hall + step.hall), cost: done ? '' : money(price), lacks: !done && state.cash < price ? TEXT.lacks(price - state.cash) : '' };
      });
      if (!changed('yardWords', JSON.stringify(words))) return;
      for (const w of words) {
        const node = yard.querySelector(`[data-what="${w.what}"]`);
        node.className = w.done ? 'step done' : w.short ? 'step short' : 'step';
        node.disabled = w.done;
        node.querySelector('.gain').textContent = w.gain; node.querySelector('.cost').textContent = w.cost; node.querySelector('small').textContent = w.lacks;
      }
      const w = yard.offsetWidth; const h = yard.offsetHeight;
      // Beside the airport, where it hides the fewest others. It keeps its place while it is open, unless it grew out of the screen.
      if (last.yardAt === id && last.yardW >= w) return;
      last.yardAt = id; last.yardW = w;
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
    /** Once per frame while a sheet is open: the new part of the airport rises. */
    tick(now) {
      if (!career?.grow) return;
      career.grow.g = Math.min(1, (now - career.from) / 1500);
      paintCareer();
      if (career.grow.g >= 1) endGrowth();
    },
    resize() { if (career) layoutCareer(); },
    update(state, view) {
      const level = levelOf(state);
      if (changed('goal', `${state.delivered}/${level.goal}`)) {
        const share = Math.min(1, state.delivered / level.goal);
        goalCount.replaceChildren(String(Math.min(state.delivered, level.goal)), el('span', {}, TEXT.goalOf(level.goal)));
        goalBar.style.transform = `scaleX(${share})`;
        goalPlane.style.transform = `translateX(${share * bar.offsetWidth}px)`;
      }
      if (changed('stars', starsFor(state.peak))) {
        [...goalStars.children].forEach((n, i) => n.classList.toggle('on', i < last.stars));
        goalStars.setAttribute('aria-label', TEXT.starsLabel(last.stars));
      }
      if (changed('cash', state.cash)) {
        cash.hidden = state.cash === null;
        cash.textContent = money(state.cash ?? 0);
      }
      // While the reward waits the week is over: the head says "Wochenende", like the sheet.
      const day = state.choice ? 7 : Math.max(0, Math.min(6, Math.floor((state.time / weekSeconds(level) - state.week) * 7)));
      if (changed('day', day)) {
        dayName.textContent = day === 7 ? TEXT.weekend.title : TEXT.days[day];
        days.forEach((n, i) => { n.className = i < day ? 'past' : i === day ? 'now' : ''; });
      }

      const parked = state.planes.filter((p) => p.route === null && p.at === null);
      if (changed('free', parked.map((p) => p.id).join() + view.plane)) {
        free.replaceChildren(...parked.map((p) => el('button', { class: view.plane === p.id ? 'plane picked' : 'plane', 'data-plane': p.id, 'data-act': 'plane',
          'aria-label': TEXT.planeFree(TEXT.plane[p.type].name) }, planeIcon(p.type, 52))));
      }
      // The cards of the shop stay the same nodes: a finger that rests on one while its price changes still buys.
      if (changed('shop', level.shop ? `${state.level} ${level.shop}` : '')) {
        shop.replaceChildren(...(level.shop ?? []).map((type) => el('button', { class: 'buy', 'data-act': 'buy', 'data-type': type, onclick: () => on.buy(type) },
          planeIcon(type, 52), el('span', {}, el('b', {}, TEXT.plane[type].name, el('span', { class: 'cost' })), el('span', { class: 'line' }, el('span', {}, TEXT.plane[type].fact), el('span', { class: 'then' }))))));
        for (const type of level.shop ?? []) { last[`cost ${type}`] = last[`short ${type}`] = undefined; }
        last.mark = undefined; // the marked card is a new node
      }
      for (const card of shop.children) {
        const type = card.dataset.type; const price = planePrice(state, type);
        // Under the price stands the next one: every buy makes every aircraft dearer, and the card shows it before the buy.
        if (changed(`cost ${type}`, price)) { card.querySelector('.cost').textContent = money(price); card.querySelector('.then').textContent = TEXT.then(planePrice({ bought: state.bought + 1 }, type)); }
        if (changed(`short ${type}`, state.cash < price)) card.classList.toggle('short', state.cash < price);
      }
      const lifted = Boolean(view.planeDrag);
      if (changed('hangar', `${parked.length > 0}${lifted}${Boolean(level.shop)}`)) {
        hangar.classList.toggle('show', parked.length > 0 || lifted || Boolean(level.shop));
        hangar.classList.toggle('drop', lifted);
      }
    },
  };
}
