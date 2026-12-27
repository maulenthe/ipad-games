// DOM layer over the canvas: HUD, shop, title, menu, "So spielst du", questions and end screens.
// It reads the state and reports taps through `act(name, arg, element)`; it never changes the state.
// Every word comes from texts.js, every number from the sim.
import { CONFIG } from './config.js';
import { TEXT, num, pct } from './texts.js';
import { rerollCost, sellValue, boardBlock, owned, powerOf } from './sim/shop.js';
import { values, interestPer, interestCap } from './sim/mods.js';
import { waveDef, bossOf, secondsLeft } from './sim/waves.js';
import { slotCount } from './sim/state.js';
import { coreOpen, dangerOpen, menuOpen } from './sim/meta.js';

const LOCK_ICON = '<svg viewBox="0 0 18 18"><rect x="3.5" y="8" width="11" height="7.5"/><path d="M6 8V5.5a3 3 0 0 1 6 0V8"/></svg>';
const CLOSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const LT = '<i class="lt"></i>'; // the sign of light before every amount of it
/** Stars of a unit as drawn shapes (their width never hangs on a font). */
const stars = (n) => `<span class="stars" role="img" aria-label="${n}">${'<i></i>'.repeat(n)}</span>`;
const V = CONFIG.values, MAX = CONFIG.tier.max;
/** A value as the player reads it: „100“, „+15 %“, „−2“. */
const show = (key, v) => (V[key].pct ? pct(v / 100) : num(v));
/** What an item changes, one entry per value: [{ text, bad }]. */
const itemFx = (id) => Object.keys(CONFIG.items[id].fx).map(k => {
  const v = CONFIG.items[id].fx[k], text = `${V[k].pct ? pct(v) : `${v < 0 ? '−' : '+'}${num(Math.abs(v))}`}\u00a0${TEXT.values[k].name}`;
  return { text: k === 'armor' ? `${text} (${TEXT.armorHit(v)})` : text, bad: v < 0 }; // armour says what it does to a hit, also below zero
});

export function createUi(root, { iconUrl, drawMini, drawHelp, act }) {
  root.innerHTML = `
    <div class="hud" hidden>
      <div class="stat stat-life"><span class="label">${TEXT.life}</span><span class="num"></span><span class="bar"><i></i></span></div>
      <div class="stat stat-time"><span class="label"></span><span class="num"><b></b><i>${TEXT.seconds}</i></span><span class="risk"></span></div>
      <div class="stat stat-light"><span class="label">${TEXT.light}</span><span class="num">${LT}<b></b></span></div>
    </div>
    <button class="menu-btn" data-act="menu" aria-label="${TEXT.menu}" hidden><span class="bars"></span></button>
    <div class="banner"><span class="label"></span><span class="num"></span></div>
    <section class="shop away"></section>
    <div class="coach" hidden><p></p><button class="btn main ok" data-act="ok">${TEXT.ok}</button></div>
    <div class="finger" hidden></div>
    <div class="layer"></div>`;
  const $ = (sel) => root.querySelector(sel);
  const menuBtn = $('.menu-btn'), hud = $('.hud'), shop = $('.shop'), layer = $('.layer'), banner = $('.banner'), coach = $('.coach'), finger = $('.finger');
  const lifeNum = $('.stat-life .num'), lifeBar = $('.bar i'), waveLabel = $('.stat-time .label'), timeNum = $('.stat-time .num'), timeText = $('.stat-time .num b'), lightNum = $('.stat-light .num'), lightText = $('.stat-light .num b'), riskPips = $('.risk');
  const shown = { wave: -1, hp: -1, max: -1, light: -1, time: -1, risk: -1 };
  let pulseTimer = 0, minis = [], pics = [], dpr = 1, pointAt = '', banded = false;

  /** The room of a line in the band of the numbers: from the clock to the light (measured anew when one of them changes its width). */
  function place() {
    if (!banded || coach.hidden) { coach.style.left = coach.style.right = ''; return; }
    const box = root.getBoundingClientRect(), a = $('.stat-time').getBoundingClientRect(), b = $('.stat-light').getBoundingClientRect();
    coach.style.left = `${Math.round(a.right - box.left + 12)}px`; coach.style.right = `${Math.round(box.right - b.left + 12)}px`;
  }

  root.addEventListener('click', (e) => {
    if (e.target.matches('.overlay.dim') && e.target.querySelector('.foes')) { act('no'); return; } // a tap beside the list of enemies closes it
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    act(el.dataset.act, el.dataset.arg === undefined ? el.dataset.tab : Number(el.dataset.arg), el);
  });

  /** One line of a list: sign, name, one or two sentences (lookup, enemies of the next wave). */
  const entry = (icon, name, what, more = '') => `<div class="entry"><img src="${icon}" alt=""><div><b>${name}</b><p>${what}</p>${more ? `<p class="more">${more}</p>` : ''}</div></div>`;

  function overlay(html, cls = 'dim') {
    root.classList.toggle('covered', cls === 'dim'); // a sheet lies over the game: the plate and the finger of the guide step back
    layer.innerHTML = `<div class="overlay ${cls}">${html}</div>`;
    pics = [...layer.querySelectorAll('.pic canvas')];
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of pics) { c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); }
  }

  /** A card: the unit at work (an item: its sign), name, what it does, price. The selected card carries the buy button. */
  function card(state, o, i, sel) {
    const unit = o.kind === 'unit', u = unit && !o.sold ? owned(state, o.type) : null, tier = u ? Math.min(MAX, u.tier + 1) : 1;
    const block = o.sold ? '' : boardBlock(state, o), lack = o.sold ? 0 : o.price - state.light, poor = lack > 0;
    const name = unit ? TEXT.units[o.type].name : TEXT.items[o.type];
    let body;
    if (block) body = `<p class="warn">${block === 'slots' ? TEXT.full : TEXT.maxed}</p>`;
    else if (unit) {
      const def = CONFIG.units[o.type], word = def.slow ? TEXT.slow : TEXT.damage, now = powerOf(state, o.type, tier);
      body = `<p>${tier === MAX ? TEXT.units[o.type].special : TEXT.units[o.type].text}</p><p class="fact">${word} ${u ? `<s>${powerOf(state, o.type, u.tier)}</s> ` : ''}<b>${now}</b></p>`;
    } else body = itemFx(o.type).map(f => `<p class="fx${f.bad ? ' bad' : ''}">${f.text}</p>`).join('');
    const foot = !sel || o.sold ? `<span class="price">${LT}${num(o.price)}</span>`
      : `<span class="btn main buy${poor || block ? ' off' : ''}" role="button" data-act="buy" data-arg="${i}">${poor && !block ? `${TEXT.lacks} <span class="num">${LT}${num(lack)}</span>` : `${TEXT.buy} <span class="num">${LT}${num(o.price)}</span>`}</span>`;
    return `<div class="card${unit ? '' : ' item'}${o.sold ? ' sold' : ''}${poor ? ' poor' : ''}${block ? ' blocked' : ''}${u ? ' up' : ''}${sel ? ' sel' : ''}" role="button" data-act="offer" data-arg="${i}"${unit ? ` style="--unit: var(--u-${o.type})"` : ''}>
      <div class="mini">${unit ? `<canvas data-type="${o.type}" data-tier="${tier}"></canvas>` : `<img src="${iconUrl('item', o.type, 88)}" alt="">`}</div>
      <h3>${name}${unit ? ` ${stars(tier)}` : ''}</h3>${body}${foot}</div>`;
  }

  /** The six values; with an item selected: before → after, better in cyan, worse in ember. */
  function valueList(state, item) {
    const now = values(state), next = item ? values(state, item) : now;
    return Object.keys(V).map(k => {
      const d = next[k] - now[k];
      return `<div class="value${d > 0 ? ' better' : d < 0 ? ' worse' : ''}"><img src="${iconUrl('value', k, 24)}" alt=""><span>${TEXT.values[k].name}</span>${d ? `<s>${show(k, now[k])}</s>` : ''}<b>${show(k, next[k])}</b></div>`;
    }).join('');
  }

  /** Places the pointing finger of the guided run on the element `pointAt` names (or hides it). */
  function point() {
    const el = pointAt && root.querySelector(pointAt);
    finger.hidden = !el;
    if (!el) return;
    const r = el.getBoundingClientRect(), b = root.getBoundingClientRect();
    finger.style.transform = `translate(${Math.round(r.left - b.left + r.width / 2)}px, ${Math.round(r.top - b.top + r.height * 0.62)}px)`;
  }

  const ui = {
    /** Per frame: only touches the DOM when a number changed. */
    frame(state, fx) {
      let moved = false; // the clock or the light changed its width: the line between them takes its new room
      if (state.wave !== shown.wave) { shown.wave = state.wave; waveLabel.textContent = state.endless ? TEXT.waveN(state.wave) : TEXT.waveOf(state.wave, CONFIG.waves); moved = true; }
      if (state.danger !== shown.risk) { shown.risk = state.danger; riskPips.innerHTML = '<i></i>'.repeat(state.danger); }
      const hp = Math.ceil(state.core.hp), max = state.core.maxHp, left = secondsLeft(state);
      if (hp !== shown.hp || max !== shown.max) {
        shown.hp = hp; shown.max = max;
        lifeNum.textContent = num(hp);
        lifeBar.style.transform = `scaleX(${hp / max})`;
        hud.classList.toggle('low', hp <= max * 0.3);
      }
      if (left !== shown.time) { // the clock of the wave; its last seconds stand out
        shown.time = left; timeText.textContent = num(left);
        const last = state.phase === 'wave' && left <= CONFIG.feel.tick && left > 0;
        timeNum.classList.toggle('last', last);
        if (last) { timeNum.classList.remove('beat'); timeNum.getBoundingClientRect(); timeNum.classList.add('beat'); }
      }
      if (state.light !== shown.light) { moved ||= String(state.light).length !== String(shown.light).length; shown.light = state.light; lightText.textContent = num(state.light); }
      if (moved && banded) place();
      if (fx.gained > 0) { // collected light: the counter jumps and settles
        fx.gained = 0;
        lightNum.classList.add('up');
        clearTimeout(pulseTimer);
        pulseTimer = setTimeout(() => lightNum.classList.remove('up'), 40);
      }
    },

    /** Per frame: the small moving pictures (cards of the shop, cards of "So spielst du"). `calm` = they stand still. */
    tick(time, calm) {
      const t = calm ? 1.3 : time;
      if (minis.length && !shop.classList.contains('away')) for (const c of minis) drawMini(c, c.dataset.type, +c.dataset.tier, t, dpr);
      for (const c of pics) drawHelp(c, c.dataset.pic, t, dpr);
    },

    /** Shows the HUD parts that belong to the phase. `mode`: title | shop | wave | end */
    setMode(mode) {
      hud.hidden = mode !== 'wave';
      menuBtn.hidden = mode !== 'wave' && mode !== 'shop';
      shop.classList.toggle('away', mode !== 'shop');
      root.classList.toggle('in-shop', mode === 'shop');
      if (mode !== 'wave' && mode !== 'end') banner.classList.remove('show');
      if (mode !== 'wave' && mode !== 'shop') { ui.say(null); ui.mark(''); }
    },

    /**
     * Rebuilds the shop: on top what the wave brought, new cards and your light; four cards; below them your units,
     * your six values and the way into the next wave.
     * `view`: { selected (unit id or null), offer (index or -1), needBuy (guided run: buy before the wave) }.
     * `fresh` plays the card entrance.
     */
    shop(state, view, fresh) {
      const last = state.last || { collected: 0, interest: 0 }, cost = rerollCost(state);
      const sel = view.selected !== null ? state.units.find(u => u.id === view.selected) : null;
      const offer = view.offer >= 0 && !state.shop.offers[view.offer].sold ? state.shop.offers[view.offer] : null;
      // A unit card is chosen: its place on the board shows what the buy would do (a new place, or one star more).
      const aim = offer && offer.kind === 'unit' && !boardBlock(state, offer) ? offer.type : '', twin = aim && owned(state, aim);
      const top = Math.max(1, ...state.units.map(u => u.dealt));
      const slots = Array.from({ length: slotCount(state) }, (_, i) => {
        const u = state.units[i];
        // What it did in the last wave: its damage as a number and as a bar (the strongest one is full).
        const did = u && u.dealt > 0 ? `<span class="dealt num">${num(Math.round(u.dealt))}</span><i class="share" style="transform: scaleX(${(u.dealt / top).toFixed(3)})"></i>` : '';
        if (u) return `<button class="slot full${u === sel ? ' sel' : ''}${u === twin ? ' aim' : ''}" data-act="select" data-arg="${u.id}" aria-label="${TEXT.units[u.type].name}" style="--unit: var(--u-${u.type})">${did}<img src="${iconUrl('unit', u.type)}" alt="">${stars(u === twin ? u.tier + 1 : u.tier)}</button>`;
        return aim && !twin && i === state.units.length ? `<div class="slot aim" style="--unit: var(--u-${aim})"><img src="${iconUrl('unit', aim)}" alt="">${stars(1)}</div>` : '<div class="slot"></div>';
      }).join('');
      // An own unit is chosen: in place of the values stands what it is, what it does and what selling pays.
      const info = !sel ? '' : `<div class="unit-info" style="--unit: var(--u-${sel.type})"><img src="${iconUrl('unit', sel.type, 48)}" alt="">
        <div><b>${TEXT.units[sel.type].name} ${stars(sel.tier)}</b><p>${TEXT.units[sel.type].what}</p><p class="fact">${CONFIG.units[sel.type].slow ? TEXT.slow : TEXT.damage} <b>${powerOf(state, sel.type, sel.tier)}</b></p>${sel.dealt > 0 ? `<p class="fact">${TEXT.lastWave(Math.round(sel.dealt))}</p>` : ''}</div>
        ${state.units.length < 2 ? `<span class="dim">${TEXT.lastUnit}</span>` : `${sellValue(sel) ? '' : `<span class="dim">${TEXT.starter}</span>`}<button class="btn small sell" data-act="sell" data-arg="${sel.id}">${TEXT.sell}${sellValue(sel) ? ` <span class="num">${LT}+${num(sellValue(sel))}</span>` : ''}</button>`}</div>`;
      const boss = bossOf(state.wave, state.danger);
      const foes = Object.keys(waveDef(state.wave, state.danger).mix).map(t => `<img src="${iconUrl('enemy', t, 28)}" alt="${TEXT.enemies[t].name}">`).join('');
      // What the wave brought: all light of the wave, the part that was swept up at its end, interest – and its boss.
      const beat = !last.boss ? '' : `<span class="boss${last.down ? ' down' : ''}">${last.down ? TEXT.bossDown(TEXT.enemies[last.boss].name, last.down * CONFIG.enemies[last.boss].light) : TEXT.bossLeft(TEXT.enemies[last.boss].name)}</span>`;
      shop.innerHTML = `
        <header><h2>${TEXT.done(state.wave - 1)}</h2><span class="got"><b class="num">${LT}+${num(last.collected)}</b>${last.swept ? `<span>${TEXT.swept(last.swept)}</span>` : ''}${last.interest ? `<span>${TEXT.interestOf(last.interest, interestPer(state), interestCap(state))}</span>` : ''}${beat}</span>
          <button class="btn small reroll${cost > state.light ? ' off' : ''}" data-act="reroll">${TEXT.reroll} <span class="num">${LT}${num(cost)}</span></button>
          <span class="purse">${LT}<b class="num">${num(state.light)}</b></span></header>
        <div class="cards">${state.shop.offers.map((o, i) => card(state, o, i, i === view.offer)).join('')}</div>
        <footer class="panel">
          <div class="squad">${state.units.some(u => u.dealt > 0) ? `<span class="label legend">${TEXT.dealt}</span>` : ''}<div class="slots">${slots}</div></div>
          ${info || `<div class="values">${valueList(state, offer && offer.kind === 'item' ? offer.type : null)}</div>`}
          <div class="go">
            <button class="btn small next${boss ? ' boss' : ''}" data-act="foes"><span class="see">${boss ? TEXT.showBoss : TEXT.showFoes}</span><span class="signs">${foes}</span></button>
            <button class="btn main go-btn${view.needBuy ? ' off' : ''}" data-act="start">${TEXT.start(state.wave)}</button>
          </div>
        </footer>`;
      shop.classList.toggle('fresh', !!fresh);
      minis = [...shop.querySelectorAll('.mini canvas')];
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of minis) { c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); }
      point();
    },

    /**
     * One sentence at a time (`null` takes it away). In a running wave (`band`) it stands in the band of the numbers,
     * between the clock and the light: nothing of the field lies under it. While the wave waits and in the shop it
     * stands on a plate.
     * `opts`: guide (a step of the guided run: in the shop it takes the place of the header), ok (label of a button
     * that says yes), bold (said again, bolder), icon (data URL before the text). The way out of the guided run is in
     * the menu, never beside the button that says yes.
     */
    say(text, { guide = false, ok = '', bold = false, icon = '', band = false } = {}) {
      coach.hidden = !text;
      root.classList.toggle('guiding', !!text && guide);
      if (!text) return;
      const html = `${icon ? `<img src="${icon}" alt="">` : ''}<span>${text}</span>`, p = coach.firstElementChild, yes = coach.querySelector('.ok');
      if (p.innerHTML !== html) p.innerHTML = html;
      yes.hidden = !ok; if (ok) yes.textContent = ok;
      coach.classList.toggle('bold', bold);
      coach.classList.toggle('big', !!ok);
      coach.classList.toggle('band', band);
      banded = band;
      place();
      if (guide && !band) shop.style.setProperty('--plate', `${coach.offsetWidth}px`); // the guided shop: the header keeps that room free
    },

    /** A wave begins: the life is full again. After a wave that cost life the bar fills up where the player can see it. */
    refill(show) {
      hud.classList.remove('refill');
      if (!show) return;
      hud.getBoundingClientRect(); // the bar starts from where it stood
      hud.classList.add('refill');
    },

    /** Guided run: what the step points at. clock | life light up in the HUD; card | buy | go get the tapping finger. */
    mark(what, arg = 0) {
      hud.classList.toggle('mark-clock', what === 'clock');
      hud.classList.toggle('mark-life', what === 'life');
      shop.classList.toggle('mark-star', what === 'star');
      pointAt = what === 'card' ? `.card[data-arg="${arg}"] .mini` : what === 'buy' ? '.card.sel .buy' : what === 'go' ? '.go-btn' : '';
      point();
    },

    /** Bought: the card flies to its slot (an item: to the values) in 220 ms, the target flashes white. Call after shop(). */
    flyToSlot(fromRect, html, slotIndex) {
      const slot = slotIndex < 0 ? shop.querySelector('.values') : shop.querySelectorAll('.slot')[slotIndex];
      if (!slot) return;
      const to = slot.getBoundingClientRect();
      const ghost = document.createElement('div');
      ghost.className = 'card ghost';
      ghost.innerHTML = html;
      ghost.style.cssText = `left:${fromRect.left}px;top:${fromRect.top}px;width:${fromRect.width}px;height:${fromRect.height}px`;
      document.body.appendChild(ghost);
      ghost.getBoundingClientRect(); // start value is on screen before the move begins
      const s = Math.min(to.width, to.height) / fromRect.width;
      ghost.style.transform = `translate(${to.left - fromRect.left}px, ${to.top - fromRect.top}px) scale(${s})`;
      ghost.style.opacity = '0.2';
      setTimeout(() => { ghost.remove(); slot.classList.add('flash'); }, 220);
    },

    /** A tap that cannot work: the thing that stands in the way answers (the purse, the slots, the cards). */
    deny(what) {
      const el = shop.querySelector(what);
      if (!el) return;
      el.classList.remove('deny'); el.getBoundingClientRect(); // a second tap starts the answer again
      el.classList.add('deny');
    },

    /** The banner of a wave: its number (a boss wave: the name of the boss). `beaten` = a boss has just fallen: "Rammbock besiegt". */
    banner(state, beaten = '') {
      const boss = beaten || bossOf(state.wave, state.danger);
      banner.querySelector('.label').textContent = boss ? TEXT.enemies[boss].name : TEXT.wave;
      banner.classList.toggle('boss', !!boss); banner.classList.toggle('word', !!beaten);
      banner.querySelector('.num').textContent = beaten ? TEXT.beaten : num(state.wave);
      banner.classList.remove('show'); banner.getBoundingClientRect(); banner.classList.add('show');
    },

    /**
     * Title: one button to play; below it the way into "So spielst du" and the sound switch. After the first runs:
     * the six cores as contour cards and the danger level. `meta` = lasting progress, `pick` = { core, danger }.
     */
    title(hasSave, meta, pick, muted) {
      const play = (off) => `<div class="row">${hasSave ? `<button class="btn main pulse" data-act="resume">${TEXT.resume}</button>` : ''}
        <button class="btn${hasSave ? '' : ' main pulse'}${off ? ' off' : ''}" data-act="${hasSave ? 'ask' : 'new'}"${hasSave ? ' data-tab="newRun"' : ''}>${hasSave ? TEXT.newRun : TEXT.play}</button></div>
        <div class="row quiet"><button class="btn small" data-act="manual">${TEXT.manual}</button><button class="btn small" data-act="sound">${muted ? TEXT.soundOff : TEXT.soundOn}</button></div>`;
      const foot = `<span class="version">${TEXT.version(CONFIG.version)}</span>`;
      if (!menuOpen(meta)) { // the first runs: the title is the game itself and one button
        overlay(`<h1 class="title">${TEXT.title}</h1>${play(false)}${foot}`, 'menu first');
        return;
      }
      const n = CONFIG.danger.levels, open = coreOpen(meta, pick.core), top = open ? dangerOpen(meta, pick.core) : 0;
      const cores = Object.keys(CONFIG.cores).map(id => {
        const free = coreOpen(meta, id), best = meta.cores[id] ? meta.cores[id].best : -1;
        const won = Array.from({ length: n + 1 }, (_, k) => `<i class="${k <= best ? 'on' : ''}"></i>`).join('');
        return `<button class="core${id === pick.core ? ' sel' : ''}${free ? '' : ' locked'}" data-act="core" data-tab="${id}">
          <img src="${iconUrl('core', id, 56)}" alt=""><span class="label">${TEXT.cores[id].name}</span>${free ? `<span class="won">${won}</span>` : LOCK_ICON}</button>`;
      }).join('');
      const core = TEXT.cores[pick.core];
      const what = open ? `<span class="plus">${core.plus}</span><span class="minus">${core.minus}</span>` : `<span class="need">${TEXT.locked} ${TEXT.feats[CONFIG.cores[pick.core].need]}</span>`;
      const levels = Array.from({ length: n + 1 }, (_, k) => `<button class="lvl${k === pick.danger ? ' sel' : ''}${k > top ? ' locked' : ''}" data-act="danger" data-arg="${k}">${k}</button>`).join('');
      const rule = pick.danger ? TEXT.dangers[pick.danger - 1] : TEXT.baseRules;
      overlay(`<h1 class="title">${TEXT.title}</h1>
        <div class="cores">${cores}</div>
        <p class="what">${what}</p>
        <div class="risk-row"><span class="label">${TEXT.danger}</span><div class="lvls">${levels}</div><span class="rule">${rule}</span></div>
        ${play(!open)}${foot}`, 'menu');
    },

    /** One line under the danger levels (a tap on a locked level says what opens it). */
    rule(text) { const el = layer.querySelector('.rule'); if (el) el.textContent = text; },

    /** The menu: the game stands still. In a wave it is the pause. */
    menu(state, muted, inWave, guiding) {
      overlay(`<div class="panel sheet menu-sheet"><h2>${inWave ? TEXT.pause : TEXT.menu}</h2>
        <span class="label">${state.endless ? TEXT.waveN(state.wave) : TEXT.waveOf(state.wave, CONFIG.waves)}</span>
        <div class="grid">
          <button class="btn main wide" data-act="menu">${TEXT.resume}</button>
          <button class="btn" data-act="manual">${TEXT.manual}</button><button class="btn" data-act="sound">${muted ? TEXT.soundOff : TEXT.soundOn}</button>
          <button class="btn${guiding ? '' : ' wide'}" data-act="quit">${TEXT.toTitle}</button>${guiding ? `<button class="btn" data-act="skip">${TEXT.skip}</button>` : ''}
          <span class="label wide">${TEXT.ends}</span>
          ${guiding ? '' : `<button class="btn" data-act="ask" data-tab="intro">${TEXT.intro}</button>`}<button class="btn${guiding ? ' wide' : ''}" data-act="ask" data-tab="restart">${TEXT.restart}</button>
        </div>
        <span class="version">${TEXT.version(CONFIG.version)}</span></div>`);
    },

    /** A question before something is lost. `kind` = key in TEXT.ask. */
    ask(kind) {
      const a = TEXT.ask[kind];
      overlay(`<div class="panel sheet ask"><h2>${a.q}</h2><p>${a.sub}</p>
        <div class="row"><button class="btn" data-act="no">${TEXT.back}</button><button class="btn main" data-act="yes" data-tab="${kind}">${a.yes}</button></div></div>`);
    },

    /**
     * "So spielst du". `m` = { lookup (false = the five cards), page (card index), tab (lookup tab) }.
     * The cards show the game itself (drawHelp); the lookup lists every unit, item, enemy, value and sign.
     */
    manual(m) {
      const head = `<header><h2>${TEXT.manual}</h2><div class="seg"><button class="btn small${m.lookup ? '' : ' on'}" data-act="how" data-tab="cards">${TEXT.howTab}</button><button class="btn small${m.lookup ? ' on' : ''}" data-act="how" data-tab="lookup">${TEXT.lookup}</button></div>
        <button class="x" data-act="how" data-tab="close" aria-label="${TEXT.close}">${CLOSE_ICON}</button></header>`;
      if (!m.lookup) {
        const n = TEXT.cards.length, c = TEXT.cards[m.page], last = m.page === n - 1;
        overlay(`<div class="panel manual">${head}
          <div class="how"><div class="pic"><canvas data-pic="${c.id}"></canvas></div><div class="say"><h3>${c.title}</h3>${c.lines.map(l => `<p>${l}</p>`).join('')}</div></div>
          <footer><button class="btn${m.page ? '' : ' gone'}" data-act="page" data-arg="${m.page - 1}">${TEXT.back}</button><span class="dots">${TEXT.cardOf(m.page + 1, n)}</span>
            <button class="btn main" data-act="${last ? 'how' : 'page'}" ${last ? 'data-tab="lookup"' : `data-arg="${m.page + 1}"`}>${last ? TEXT.lookup : TEXT.next}</button></footer></div>`);
        return;
      }
      const lists = {
        units: () => Object.keys(CONFIG.units).map(t => entry(iconUrl('unit', t, 40), TEXT.units[t].name, TEXT.units[t].what)),
        items: () => Object.keys(CONFIG.items).map(t => entry(iconUrl('item', t, 40), TEXT.items[t], itemFx(t).map(f => f.text).join(', '))),
        enemies: () => Object.keys(CONFIG.enemies).filter(t => t !== 'half').map(t => entry(iconUrl('enemy', t, 40), TEXT.enemies[t].name, TEXT.enemies[t].what)),
        signs: () => [...Object.keys(V).map(k => entry(iconUrl('value', k, 40), TEXT.values[k].name, TEXT.values[k].what)), ...Object.keys(TEXT.signs).map(k => entry(iconUrl('sign', k, 40), TEXT.signs[k].name, TEXT.signs[k].what))],
      };
      const tabs = Object.keys(lists).map(t => `<button class="btn small${t === m.tab ? ' on' : ''}" data-act="tab" data-tab="${t}">${TEXT.tabs[t]}</button>`).join('');
      overlay(`<div class="panel manual">${head}<div class="tabs">${tabs}</div><div class="list list-${m.tab}">${lists[m.tab]().join('')}</div></div>`);
    },

    /** What the next wave brings: every enemy kind with its sign, its name, what it does and what helps. */
    foes(state) {
      const list = Object.keys(waveDef(state.wave, state.danger).mix).map(t => entry(iconUrl('enemy', t, 40), TEXT.enemies[t].name, TEXT.enemies[t].what, TEXT.enemies[t].tip));
      const boss = bossOf(state.wave, state.danger); // a boss wave: first what counts
      overlay(`<div class="panel sheet foes"><h2>${TEXT.waveN(state.wave)}</h2>${boss ? `<p class="boss-rule">${TEXT.bossRule(TEXT.enemies[boss].name, CONFIG.enemies[boss].light)}</p>` : ''}<div class="foe-list">${list.join('')}</div>
        <div class="row"><button class="btn main" data-act="no">${TEXT.back}</button></div></div>`);
    },

    /** End of a run. `result` = what the run opened (sim/meta.js finishRun), `adv` = why it was lost (sim/advice.js). */
    end(state, result, adv) {
      const won = state.phase === 'won';
      let why = '';
      if (!won && adv) { // who took the most life in the last wave, and one sentence of advice
        const tip = adv.tip === 'units' ? TEXT.adviceUnits(adv.units) : adv.tip === 'light' ? TEXT.adviceLight(adv.spare) : adv.worst ? TEXT.enemies[adv.worst].tip : '';
        why = `<div class="why">${adv.worst ? `<img src="${iconUrl('enemy', adv.worst, 28)}" alt="">` : ''}<p>${adv.worst ? `<b>${TEXT.hurtBy(TEXT.enemies[adv.worst].name, adv.dmg)}</b>` : ''}<span>${tip}</span></p></div>`;
      }
      const news = result.cores.map(id => `<span class="new">${TEXT.newCore(TEXT.cores[id].name)}</span>`).join('')
        + (result.danger > 0 ? `<span class="new">${TEXT.dangerOpen(result.danger)}</span>` : '')
        + (result.cores.length || result.danger > 0 ? `<span>${TEXT.chooseNew}</span>` : '')
        + (result.record ? `<span class="new">${TEXT.record}</span>` : '');
      const squad = state.units.map(u => `<span class="mate" style="--unit: var(--u-${u.type})"><img src="${iconUrl('unit', u.type, 40)}" alt="${TEXT.units[u.type].name}">${stars(u.tier)}</span>`).join('');
      const boss = won && state.last && state.last.boss ? `<p class="boss-end">${TEXT.endBoss(TEXT.enemies[state.last.boss].name, state.last.down)}</p>` : '';
      overlay(`<div class="panel sheet${won ? '' : ' fell'}"><h2 class="${won ? '' : 'fell'}">${won ? TEXT.won : TEXT.lost}</h2>${boss}
        <div class="facts">
          <div class="stat"><span class="label">${TEXT.wave}</span><span class="num">${num(state.wave)}<i>${state.endless ? '' : `/${CONFIG.waves}`}</i></span></div>
          <div class="stat"><span class="label">${TEXT.foes}</span><span class="num">${num(state.stats.kills)}</span></div>
          <div class="stat"><span class="label">${TEXT.light}</span><span class="num">${num(state.stats.collected)}</span></div>
        </div>
        <div class="mates">${squad}</div>
        ${news ? `<div class="news">${news}</div>` : ''}${why}
        <div class="row"><button class="btn main" data-act="new">${TEXT.again}</button>${won ? `<button class="btn" data-act="endless">${TEXT.endless}</button>` : ''}<button class="btn" data-act="quit">${TEXT.toTitle}</button></div></div>`);
    },

    /** Something broke: the game is paused. `dropped` = the run could not be kept (it broke twice). */
    error(dropped) {
      overlay(`<div class="panel sheet fell"><h2 class="fell">${TEXT.error.title}</h2><p>${dropped ? TEXT.error.reset : TEXT.error.saved}</p>
        <div class="row"><button class="btn main" data-act="reload">${TEXT.error.reload}</button></div></div>`);
    },
    clear() { layer.innerHTML = ''; pics = []; root.classList.remove('covered'); },
    /** The window changed: `band` = lower edge of the band of the numbers in window px; the pointing finger moves with its target. */
    resize(band) {
      if (band !== undefined) root.style.setProperty('--band', `${Math.round(band - root.getBoundingClientRect().top)}px`);
      place(); point();
    },
  };
  return ui;
}
