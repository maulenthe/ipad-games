// DOM layer over the canvas: HUD, shop, title, pause and end screens.
// It reads the state and reports taps through `act(name, arg, element)`; it never changes the state.
import { CONFIG } from './config.js';
import { rerollCost, sellValue, boardBlock, owned, powerOf } from './sim/shop.js';
import { values } from './sim/mods.js';
import { waveDef, bossOf, secondsLeft } from './sim/waves.js';
import { slotCount } from './sim/state.js';
import { coreOpen, dangerOpen, menuOpen } from './sim/meta.js';

const LOCK_ICON = '<svg viewBox="0 0 18 18"><rect x="3.5" y="8" width="11" height="7.5"/><path d="M6 8V5.5a3 3 0 0 1 6 0V8"/></svg>';
const stars = (n) => '★'.repeat(n);
const V = CONFIG.values, MAX = CONFIG.tier.max;
/** A value as the player reads it: „100“, „+15 %“, „−2“. `delta` = always with its sign. */
function show(key, v, delta) {
  const n = String(Math.abs(v)), sign = v < 0 ? '−' : V[key].pct || delta ? '+' : '';
  return `${v || delta ? sign : ''}${n}${V[key].pct ? '\u00a0%' : ''}`;
}

export function createUi(root, { iconUrl, drawMini, act }) {
  root.innerHTML = `
    <div class="hud" hidden>
      <div class="stat stat-life"><span class="label">Leben</span><span class="num"></span><span class="bar"><i></i></span></div>
      <div class="stat stat-time"><span class="label"></span><span class="num"></span><span class="risk"></span></div>
      <div class="stat stat-light"><span class="label">Licht</span><span class="num"></span></div>
    </div>
    <button class="sound" data-act="sound" aria-label="Ton" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="wave" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="cross" d="M16 9l6 6M22 9l-6 6"/></svg></button>
    <button class="pause" data-act="pause" aria-label="Pause" hidden><span class="bars"></span></button>
    <div class="banner"><span class="label">Welle</span><span class="num"></span></div>
    <p class="coach" hidden></p>
    <section class="shop away"></section>
    <div class="layer"></div>`;
  const $ = (sel) => root.querySelector(sel);
  const soundBtn = $('.sound'), pauseBtn = $('.pause'), hud = $('.hud'), shop = $('.shop'), layer = $('.layer'), banner = $('.banner'), coach = $('.coach');
  const lifeNum = $('.stat-life .num'), lifeBar = $('.bar i'), waveLabel = $('.stat-time .label'), timeNum = $('.stat-time .num'), lightNum = $('.stat-light .num'), riskPips = $('.risk');
  const shown = { wave: -1, hp: -1, max: -1, light: -1, time: -1, risk: -1, shy: false };
  let pulseTimer = 0, minis = [], dpr = 1;

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    act(el.dataset.act, el.dataset.arg === undefined ? el.dataset.tab : Number(el.dataset.arg), el);
  });

  function overlay(html, cls = 'dim') { layer.innerHTML = `<div class="overlay ${cls}">${html}</div>`; }

  /** A card: the unit at work (an item: its sign), name, one line, price. The selected card carries the buy button. */
  function card(state, o, i, sel) {
    const unit = o.kind === 'unit', u = unit && !o.sold ? owned(state, o.type) : null, tier = u ? Math.min(MAX, u.tier + 1) : 1;
    const block = o.sold ? '' : boardBlock(state, o), poor = !o.sold && state.light < o.price;
    const def = unit ? CONFIG.units[o.type] : CONFIG.items[o.type];
    let body;
    if (block) body = `<p class="warn">${block === 'slots' ? 'Alle Plätze voll.' : 'Schon ★★★★.'}</p>`;
    else if (unit) {
      const word = def.slow ? 'Bremse' : 'Schaden', now = powerOf(state, o.type, tier);
      body = `<p>${tier === MAX ? def.special : def.text}</p><p class="fact">${word} ${u ? `<s>${powerOf(state, o.type, u.tier)}</s> ` : ''}<b>${now}</b></p>`;
    } else body = Object.keys(def.fx).map(k => { const v = V[k].pct ? Math.round(def.fx[k] * 100) : def.fx[k]; return `<p class="fx${v < 0 ? ' bad' : ''}">${show(k, v, true)}&nbsp;${V[k].name}</p>`; }).join('');
    const foot = sel && !o.sold ? `<span class="btn main buy${poor || block ? ' off' : ''}" role="button" data-act="buy" data-arg="${i}">Kaufen <span class="num">${o.price}</span></span>` : `<span class="price">${o.price}</span>`;
    return `<div class="card${unit ? '' : ' item'}${o.sold ? ' sold' : ''}${poor ? ' poor' : ''}${block ? ' blocked' : ''}${u ? ' up' : ''}${sel ? ' sel' : ''}" role="button" data-act="offer" data-arg="${i}"${unit ? ` style="--unit: var(--u-${o.type})"` : ''}>
      ${unit ? `<canvas class="mini" data-type="${o.type}" data-tier="${tier}"></canvas>` : `<div class="mini"><img src="${iconUrl('item', o.type, 88)}" alt=""></div>`}
      <h3>${def.name}${unit ? ` <span class="stars">${stars(tier)}</span>` : ''}</h3>${body}${foot}</div>`;
  }

  /** The six values; with an item selected: before → after, better in cyan, worse in ember. */
  function valueList(state, item) {
    const now = values(state), next = item ? values(state, item) : now;
    return Object.keys(V).map(k => {
      const d = next[k] - now[k];
      return `<div class="value${d > 0 ? ' better' : d < 0 ? ' worse' : ''}"><img src="${iconUrl('value', k, 24)}" alt=""><span>${V[k].name}</span>${d ? `<s>${show(k, now[k])}</s>` : ''}<b>${show(k, next[k])}</b></div>`;
    }).join('');
  }

  const ui = {
    /** Per frame: only touches the DOM when a number changed (and runs the previews on the cards while the shop is open). */
    frame(state, fx, time, shy) {
      if (minis.length && !shop.classList.contains('away')) for (const c of minis) drawMini(c, c.dataset.type, +c.dataset.tier, time, dpr);
      if (state.wave !== shown.wave) { shown.wave = state.wave; waveLabel.textContent = `Welle ${state.wave}`; }
      if (state.danger !== shown.risk) { shown.risk = state.danger; riskPips.innerHTML = '<i></i>'.repeat(state.danger); }
      const hp = Math.ceil(state.core.hp), max = state.core.maxHp, left = secondsLeft(state);
      if (hp !== shown.hp || max !== shown.max) {
        shown.hp = hp; shown.max = max;
        lifeNum.textContent = hp;
        lifeBar.style.transform = `scaleX(${hp / max})`;
        hud.classList.toggle('low', hp <= max * 0.3);
      }
      if (left !== shown.time) { // the clock of the wave; its last seconds stand out
        shown.time = left; timeNum.textContent = left;
        const last = state.phase === 'wave' && left <= CONFIG.feel.tick && left > 0;
        timeNum.classList.toggle('last', last);
        if (last) { timeNum.classList.remove('beat'); timeNum.getBoundingClientRect(); timeNum.classList.add('beat'); }
      }
      if (state.light !== shown.light) { shown.light = state.light; lightNum.textContent = state.light; }
      if (fx.gained > 0) { // collected light: the counter jumps and settles
        fx.gained = 0;
        lightNum.classList.add('up');
        clearTimeout(pulseTimer);
        pulseTimer = setTimeout(() => lightNum.classList.remove('up'), 40);
      }
      if (shy !== shown.shy) { shown.shy = shy; hud.classList.toggle('shy', shy); } // the core runs behind the numbers
    },

    /** The sound switch shows whether the game is silent. */
    sound(muted) { soundBtn.classList.toggle('muted', muted); soundBtn.setAttribute('aria-pressed', String(!muted)); },

    /** Shows the HUD parts that belong to the phase. `mode`: title | shop | wave | end */
    setMode(mode) {
      hud.hidden = mode !== 'wave';
      soundBtn.hidden = mode === 'title';
      pauseBtn.hidden = mode !== 'wave';
      shop.classList.toggle('away', mode !== 'shop');
      root.classList.toggle('in-shop', mode === 'shop');
      if (mode !== 'wave') { banner.classList.remove('show'); coach.hidden = true; }
    },

    /**
     * Rebuilds the shop: four cards on top; below them your units, your six values, the next wave.
     * `view`: { selected (unit id or null), offer (index or -1), say (first run) }. `fresh` plays the card entrance.
     */
    shop(state, view, fresh) {
      const last = state.last || { collected: 0, interest: 0 }, cost = rerollCost(state);
      const sel = view.selected !== null ? state.units.find(u => u.id === view.selected) : null;
      const offer = view.offer >= 0 ? state.shop.offers[view.offer] : null;
      const slots = Array.from({ length: slotCount(state) }, (_, i) => {
        const u = state.units[i];
        return u ? `<button class="slot full${u === sel ? ' sel' : ''}" data-act="select" data-arg="${u.id}" aria-label="${CONFIG.units[u.type].name}" style="--unit: var(--u-${u.type})"><img src="${iconUrl('unit', u.type)}" alt=""><span class="stars">${stars(u.tier)}</span></button>`
          : '<div class="slot"></div>';
      }).join('');
      const boss = bossOf(state.wave, state.danger);
      const foes = Object.keys(waveDef(state.wave, state.danger).mix).map(t => `<img src="${iconUrl('enemy', t, 28)}" alt="${CONFIG.enemies[t].name}">`).join('');
      shop.innerHTML = `
        <header><h2>Welle ${state.wave - 1} geschafft</h2><span class="got"><b class="num">+${last.collected}</b>${last.interest ? `<span>+${last.interest} Zinsen</span>` : ''}</span>
          <span class="purse"><i></i><b class="num">${state.light}</b></span></header>
        <div class="cards">${state.shop.offers.map((o, i) => card(state, o, i, i === view.offer)).join('')}</div>
        <footer class="panel">
          <div class="squad"><div class="slots">${slots}</div>${sel && state.units.length > 1 ? `<button class="btn small sell" data-act="sell" data-arg="${sel.id}">Verkaufen <span class="num">+${sellValue(sel)}</span></button>` : ''}</div>
          <div class="values">${valueList(state, offer && offer.kind === 'item' && !offer.sold ? offer.type : null)}</div>
          <div class="go">
            <div class="next${boss ? ' boss' : ''}">${foes}</div>
            <div class="tools"><button class="btn small${cost > state.light ? ' off' : ''}" data-act="reroll" aria-label="Neue Angebote">Neu <span class="num">${cost}</span></button>
            <button class="btn main go-btn" data-act="start">Welle ${state.wave}</button></div>
          </div>
        </footer>`;
      shop.classList.toggle('fresh', !!fresh);
      minis = [...shop.querySelectorAll('canvas.mini')];
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of minis) { c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); }
      ui.say(view.say, 'low');
    },

    /** Guided first run: one sentence on a plate (`null` takes it away). */
    say(text, cls = '') {
      coach.hidden = !text;
      if (!text) return;
      coach.textContent = text;
      coach.className = `coach ${cls}`;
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

    /** A tap on an offer the full board cannot take: the slots answer in ember – the way out is to sell one. */
    deny(what) {
      const el = shop.querySelector(what);
      if (!el) return;
      el.classList.remove('deny'); el.getBoundingClientRect(); // a second tap starts the flash again
      el.classList.add('deny');
    },

    banner(state) {
      const boss = bossOf(state.wave, state.danger);
      banner.querySelector('.label').textContent = boss ? CONFIG.enemies[boss].name : 'Welle';
      banner.classList.toggle('boss', !!boss);
      banner.querySelector('.num').textContent = state.wave;
      banner.classList.remove('show'); banner.getBoundingClientRect(); banner.classList.add('show');
    },

    /**
     * Title: the six cores as contour cards, the danger level, one button to play.
     * `meta` = lasting progress, `pick` = { core, danger } of the next run.
     */
    title(hasSave, meta, pick) {
      const play = (off) => `<div class="row">${hasSave ? '<button class="btn main pulse" data-act="resume">Weiter</button>' : ''}
        <button class="btn${hasSave ? '' : ' main pulse'}${off ? ' off' : ''}" data-act="new">${hasSave ? 'Neue Partie' : 'Spielen'}</button></div>`;
      if (!menuOpen(meta)) { // the first runs: the title is the game itself and one button
        overlay(`<h1 class="title">Ricochet Grid</h1>${play(false)}<span class="version">v${CONFIG.version}</span>`, 'menu first');
        return;
      }
      const D = CONFIG.danger.rules, open = coreOpen(meta, pick.core), top = open ? dangerOpen(meta, pick.core) : 0;
      const cores = Object.keys(CONFIG.cores).map(id => {
        const c = CONFIG.cores[id], free = coreOpen(meta, id), best = meta.cores[id] ? meta.cores[id].best : -1;
        const won = Array.from({ length: D.length + 1 }, (_, k) => `<i class="${k <= best ? 'on' : ''}"></i>`).join('');
        return `<button class="core${id === pick.core ? ' sel' : ''}${free ? '' : ' locked'}" data-act="core" data-tab="${id}">
          <img src="${iconUrl('core', id, 56)}" alt=""><span class="label">${c.name}</span>${free ? `<span class="won">${won}</span>` : LOCK_ICON}</button>`;
      }).join('');
      const core = CONFIG.cores[pick.core];
      const what = open ? `<span class="plus">${core.plus}</span><span class="minus">${core.minus}</span>` : `<span class="need">${CONFIG.feats[core.need].text}</span>`;
      const levels = Array.from({ length: D.length + 1 }, (_, k) => `<button class="lvl${k === pick.danger ? ' sel' : ''}${k > top ? ' locked' : ''}" data-act="danger" data-arg="${k}">${k}</button>`).join('');
      const rule = pick.danger ? D[pick.danger - 1].text : 'Die Grundregeln.';
      overlay(`<h1 class="title">Ricochet Grid</h1>
        <div class="cores">${cores}</div>
        <p class="what">${what}</p>
        <div class="risk-row"><span class="label">Gefahr</span><div class="lvls">${levels}</div><span class="rule">${rule}</span></div>
        ${play(!open)}
        <span class="version">v${CONFIG.version}</span>`, 'menu');
    },

    pause(state) {
      const risk = state.danger ? `, Gefahr ${state.danger}` : '';
      overlay(`<h2>Pause</h2><span class="label">Kern ${CONFIG.cores[state.kind].name}${risk}</span>
        <div class="row"><button class="btn main" data-act="pause">Weiter</button><button class="btn" data-act="quit">Zum Titel</button></div>`);
    },

    /** End of a run. `result` = what the run opened (sim/meta.js finishRun). */
    end(state, result) {
      const won = state.phase === 'won', by = state.stats.by;
      // Who did the most damage, and one sentence of advice against it.
      const worst = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
      const why = worst && !won ? `<div class="why"><img src="${iconUrl('enemy', worst, 28)}" alt=""><span class="num">−${by[worst]}</span><p><b>${CONFIG.enemies[worst].name}</b> ${CONFIG.advice[worst]}</p></div>` : '';
      const news = result.cores.map(id => `<span class="new">Neuer Kern: ${CONFIG.cores[id].name}</span>`).join('')
        + (result.danger > 0 ? `<span class="new">Gefahr ${result.danger} ist offen</span>` : '')
        + (result.record ? '<span class="new">Rekord im Endlos-Modus</span>' : '');
      const squad = state.units.map(u => `<span class="mate"><img src="${iconUrl('unit', u.type, 40)}" alt="${CONFIG.units[u.type].name}"><span class="stars">${stars(u.tier)}</span></span>`).join('');
      overlay(`<div class="panel sheet${won ? '' : ' fell'}"><h2 class="${won ? '' : 'fell'}">${won ? 'Geschafft' : 'Kern gefallen'}</h2>
        <div class="facts">
          <div class="stat"><span class="label">Welle</span><span class="num">${state.wave}<i>${state.endless ? '' : `/${CONFIG.waves}`}</i></span></div>
          <div class="stat"><span class="label">Gegner</span><span class="num">${state.stats.kills}</span></div>
          <div class="stat"><span class="label">Licht</span><span class="num">${state.stats.collected}</span></div>
        </div>
        <div class="mates">${squad}</div>
        ${news ? `<div class="news">${news}</div>` : ''}${why}
        <div class="row"><button class="btn main" data-act="new">Neue Partie</button>${won ? '<button class="btn" data-act="endless">Endlos weiter</button>' : ''}<button class="btn" data-act="quit">Zum Titel</button></div></div>`);
    },
    /** Something broke: the game is paused, the save is safe. */
    error() {
      overlay(`<h2 class="fell">Etwas ist schiefgelaufen</h2><span class="label">Dein Spielstand ist gesichert</span>
        <div class="row"><button class="btn main" data-act="reload">Letzten Stand laden</button></div>`);
    },
    clear() { layer.innerHTML = ''; },
  };
  return ui;
}
