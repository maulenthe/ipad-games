// DOM layer over the canvas: HUD, workshop dock, tree, title, pause and end screens.
// It reads the state and reports taps through `act(name, arg, element)`; it never changes the state.
// The layer covers the whole window; `layout()` tells it where the field lies (for plates that point at the field).
import { CONFIG } from './config.js';
import { rerollCost, sellValue, boardBlock, starTarget, powerOf } from './sim/shop.js';
import { nodeOpen, hasNode, canTake, nodesLeft } from './sim/tree.js';
import { levelCost } from './sim/step.js';
import { waveDef } from './sim/waves.js';
import { slotCount, unlocked } from './sim/state.js';
import { coreOpen, dangerOpen, menuOpen } from './sim/meta.js';

const LOCK_ICON = '<svg viewBox="0 0 18 18"><rect x="3.5" y="8" width="11" height="7.5"/><path d="M6 8V5.5a3 3 0 0 1 6 0V8"/></svg>';
const stars = (n) => '★'.repeat(n);
const nb = (text) => text.replace(/ %/g, '\u00a0%'); // a number keeps its per cent sign on its line
const UNIT_WORD = { ram: 'Rammen', shot: 'Schuss', burn: 'Brand', pulse: 'Welle', cut: 'Schnitt', slow: 'Bremse' };

export function createUi(root, { iconUrl, drawMini, act }) {
  root.innerHTML = `
    <div class="hud" hidden>
      <div class="stat stat-wave"><span class="label">Welle</span><span class="num"><b></b><i></i></span><span class="risk"></span></div>
      <div class="stat stat-core"><span class="label">Kern</span><span class="num"><b></b><i></i></span></div>
      <div class="stat stat-light"><span class="label">Licht</span><span class="num"></span><span class="xp"><i></i></span></div>
    </div>
    <button class="sound" data-act="sound" aria-label="Ton" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="wave" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="cross" d="M16 9l6 6M22 9l-6 6"/></svg></button>
    <div class="banner"><span class="label">Welle</span><span class="num"></span></div>
    <div class="controls" hidden>
      <button class="btn" data-act="speed" aria-label="Tempo"></button>
      <button class="btn" data-act="pause" aria-label="Pause"><span class="bars"></span></button>
    </div>
    <div class="info away"></div>
    <p class="coach" hidden></p>
    <section class="dock panel away"></section>
    <div class="layer"></div>`;
  const $ = (sel) => root.querySelector(sel);
  const soundBtn = $('.sound'), hud = $('.hud'), dock = $('.dock'), controls = $('.controls'), layer = $('.layer'), banner = $('.banner'), info = $('.info');
  const waveNum = $('.stat-wave b'), waveOf = $('.stat-wave i'), coreNum = $('.stat-core b'), coreOf = $('.stat-core i');
  const lightNum = $('.stat-light .num'), xpBar = $('.xp i');
  const shown = { wave: -1, hp: -1, max: -1, light: -1, xp: -1, risk: -1 };
  const riskPips = $('.risk'), coach = $('.coach');
  const field = { x: 0, y: 0, scale: 1 };
  let pulseTimer = 0, minis = [], dpr = 1;

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    act(el.dataset.act, el.dataset.arg === undefined ? el.dataset.tab : Number(el.dataset.arg), el);
  });

  function overlay(html, cls = 'dim') {
    layer.innerHTML = `<div class="overlay ${cls}">${html}</div>`;
  }

  /** The one sentence on a card: what the unit does, what one more star brings, or why it cannot be bought. */
  function cardText(state, o, def, twin) {
    const block = o.sold ? '' : boardBlock(state, o);
    if (block) return `<p class="warn">${block === 'slots' ? 'Alle Plätze voll.' : 'Schon ★★★★.'}</p>`;
    if (o.kind !== 'unit' || !twin) return `<p>${nb(def.text)}</p>`;
    return `<p class="up">${twin.tier + 1 === CONFIG.tier.max ? def.special : def.slow ? 'Bremst stärker.' : 'Doppelt so stark.'}</p>`;
  }

  function offerCard(state, o, i, sel) {
    const unit = o.kind === 'unit', def = unit ? CONFIG.units[o.type] : CONFIG.modules[o.type];
    const twin = unit && !o.sold ? starTarget(state, o.type) : null, tier = twin ? twin.tier + 1 : 1;
    const cls = `${o.sold ? ' sold' : ''}${!o.sold && state.light < o.price ? ' poor' : ''}${!o.sold && boardBlock(state, o) ? ' blocked' : ''}`
      + `${twin ? ' up' : ''}${unit ? '' : ' boost'}${sel ? ' sel' : ''}`;
    // A unit runs on its path in a small field at the top of its card; a boost shows its sign.
    const top = unit ? `<canvas class="mini" data-type="${o.type}" data-tier="${tier}"></canvas>` : `<img src="${iconUrl('mod', o.type)}" alt="">`;
    return `<button class="card${cls}" data-act="offer" data-arg="${i}">
      ${top}<h3>${def.name}${unit ? ` <span class="stars">${stars(tier)}</span>` : ''}</h3>
      ${cardText(state, o, def, twin)}<span class="price">${o.price}</span></button>`;
  }

  /** Main number of a unit type at `tier` stars, with its word (card detail). */
  function power(type, tier) {
    const def = CONFIG.units[type], key = def.slow ? 'slow' : ['ram', 'shot', 'burn', 'pulse', 'cut'].find(k => def[k]);
    return [UNIT_WORD[key], powerOf(type, tier)];
  }

  /** The strip above the dock: what the selected card or unit does in numbers, or what the last wave brought. */
  function infoStrip(state, view) {
    const o = view.offer >= 0 ? state.shop.offers[view.offer] : null;
    const u = !o && view.selected !== null ? state.units.find(x => x.id === view.selected) : null;
    if (o && !o.sold) {
      const unit = o.kind === 'unit', def = unit ? CONFIG.units[o.type] : CONFIG.modules[o.type];
      const twin = unit ? starTarget(state, o.type) : null, can = state.light >= o.price && !boardBlock(state, o);
      let what = `<p>${nb(def.text)}</p>`;
      if (unit) {
        const [word, now] = power(o.type, twin ? twin.tier : 1), next = twin ? power(o.type, twin.tier + 1)[1] : now;
        what = `<p class="num-line"><span>${twin ? `${stars(twin.tier)} → <b>${stars(twin.tier + 1)}</b>` : `<b>${stars(1)}</b>`}</span><span>${word} ${twin ? `${now} → <b>${next}</b>` : `<b>${now}</b>`}</span></p><p>${def.how}</p>`;
      }
      return `<img src="${unit ? iconUrl('unit', o.type, 64) : iconUrl('mod', o.type)}" alt=""><div class="what"><h3>${def.name}</h3>${what}</div>
        <button class="btn main${can ? '' : ' off'}" data-act="buy" data-arg="${view.offer}">Kaufen <span class="num">${o.price}</span></button>`;
    }
    if (u) {
      const def = CONFIG.units[u.type], [word, now] = power(u.type, u.tier);
      return `<img src="${iconUrl('unit', u.type, 64)}" alt=""><div class="what"><h3>${def.name} <span class="stars">${stars(u.tier)}</span></h3>
        <p class="num-line"><span>${word} <b>${now}</b></span></p><p>${def.how}</p></div>
        ${state.units.length > 1 ? `<button class="btn" data-act="sell" data-arg="${u.id}">Verkaufen <span class="num">+${sellValue(u)}</span></button>` : ''}`;
    }
    const last = state.last;
    if (!last) return '';
    const got = last.collected + last.swept;
    return `<p class="sum">${got ? `<span><b class="num">+${got}</b> Licht</span>` : ''}
      ${last.interest ? `<span><b class="num">+${last.interest}</b> Zinsen fürs Sparen</span>` : ''}
      ${last.extra ? `<span><b class="num">+${last.extra}</b> Licht vom Baum</span>` : ''}
      ${last.points ? `<span class="pt"><b class="num">+${last.points}</b> Baum-Punkt</span>` : ''}</p>`;
  }

  const ui = {
    /** Remembers where the field lies in the window (plates point at things on the field). */
    layout(view) { field.x = view.x; field.y = view.y; field.scale = view.scale; },

    /** Per frame: only touches the DOM when a number changed (and runs the previews on the cards while the workshop is open). */
    frame(state, fx, time) {
      if (minis.length && !dock.classList.contains('away')) for (const c of minis) drawMini(c, c.dataset.type, +c.dataset.tier, time, dpr);
      if (state.wave !== shown.wave) { shown.wave = state.wave; waveNum.textContent = state.wave; waveOf.textContent = state.endless ? '∞' : `/${CONFIG.waves}`; }
      if (state.danger !== shown.risk) { shown.risk = state.danger; riskPips.innerHTML = '<i></i>'.repeat(state.danger); }
      const hp = Math.ceil(state.core.hp), max = state.core.maxHp;
      if (hp !== shown.hp || max !== shown.max) {
        shown.hp = hp; shown.max = max;
        coreNum.textContent = hp; coreOf.textContent = max === CONFIG.core.hp ? '' : `/${max}`;
        coreNum.classList.toggle('low', hp <= max * 0.3);
      }
      if (state.light !== shown.light) { shown.light = state.light; lightNum.textContent = state.light; }
      if (fx.gained > 0) { // collected light has arrived: the counter jumps and settles
        fx.gained = 0;
        lightNum.classList.add('up');
        clearTimeout(pulseTimer);
        pulseTimer = setTimeout(() => lightNum.classList.remove('up'), 40);
      }
      // Collected light is experience: the thin line under the counter fills up to the next tree point.
      const xp = Math.min(1, state.xp / levelCost(state.level + 1));
      if (xp !== shown.xp) { shown.xp = xp; xpBar.style.transform = `scaleX(${xp})`; }
    },

    /** The sound switch shows whether the game is silent. */
    sound(muted) { soundBtn.classList.toggle('muted', muted); soundBtn.setAttribute('aria-pressed', String(!muted)); },

    /** Shows the HUD parts that belong to the phase. `mode`: title | shop | wave | end */
    setMode(mode, speed = 1) {
      hud.hidden = soundBtn.hidden = mode === 'title';
      controls.hidden = mode !== 'wave';
      dock.classList.toggle('away', mode !== 'shop');
      info.classList.toggle('away', mode !== 'shop');
      controls.firstElementChild.textContent = `${speed}×`;
      if (mode !== 'shop' && mode !== 'wave') coach.hidden = true;
      if (mode !== 'wave') banner.classList.remove('show'); // a wave left early takes its number with it
    },

    /**
     * Rebuilds the workshop: your units left, four offers in the middle, the next wave and its button right.
     * `view`: { selected (unit id or null), offer (index or -1), say (guided first run) }. `fresh` plays the card entrance.
     */
    shop(state, view, fresh) {
      const slots = Array.from({ length: slotCount(state) }, (_, i) => {
        const u = state.units[i];
        return u
          ? `<button class="slot full${u.id === view.selected ? ' sel' : ''}" data-act="select" data-arg="${u.id}" aria-label="${CONFIG.units[u.type].name}"><img src="${iconUrl('unit', u.type, 64)}" alt=""><span class="stars">${stars(u.tier)}</span></button>`
          : '<div class="slot"></div>';
      }).join('');
      const boosts = state.modules.map(m => `<img src="${iconUrl('mod', m.id, 32)}" alt="${CONFIG.modules[m.id].name}">`).join('');
      const def = waveDef(state.wave, state.danger);
      const boss = Object.keys(def.mix).find(t => CONFIG.enemies[t].boss);
      const foes = Object.keys(def.mix).map(t => `<span class="foe"><img src="${iconUrl('enemy', t, 28)}" alt="${CONFIG.enemies[t].name}">${def.mix[t]}</span>`).join('');
      const cost = rerollCost(state), bare = !unlocked(state, 'shop'), tree = unlocked(state, 'tree') && nodesLeft(state) > 0;
      const start = `<button class="btn main pulse go-btn${view.say && view.say.to === 'unit' ? ' off' : ''}" data-act="start">Welle starten</button>`;
      dock.classList.toggle('bare', bare);
      dock.innerHTML = `
        <div class="squad">${bare ? '' : `<div class="slots">${slots}</div>${boosts ? `<div class="boosts">${boosts}</div>` : ''}`}</div>
        <div class="cards">${bare ? '' : state.shop.offers.map((o, i) => offerCard(state, o, i, i === view.offer)).join('')}</div>
        <div class="go">
          <div class="next">${boss ? `<span class="label boss">${CONFIG.enemies[boss].name}</span>` : ''}${foes}</div>
          ${bare ? '' : `<div class="tools">
            <button class="btn small${cost > state.light ? ' off' : ''}" data-act="reroll" aria-label="Neue Angebote">Neu <span class="num">${cost}</span></button>
            ${tree ? `<button class="btn small tree-btn${state.points ? ' hot' : ''}" data-act="tree">Baum${state.points ? ` <span class="num">${state.points}</span>` : ''}</button>` : ''}
          </div>`}
          ${start}
        </div>`;
      dock.classList.toggle('fresh', !!fresh);
      minis = [...dock.querySelectorAll('canvas.mini')];
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const c of minis) { c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); }
      info.innerHTML = bare ? '' : infoStrip(state, view);
      info.classList.toggle('detail', view.offer >= 0 || view.selected !== null);
      root.style.setProperty('--dock', `${dock.offsetHeight}px`); // the strip sits right above the dock
      // First run: one sentence at the thing it is about – the unit, the start button, a card, the tree.
      const say = view.say, text = say && say.text;
      coach.hidden = !text;
      if (!text) return;
      const sel = { start: '[data-act="start"]', card: '.card:not(.sold):not(.poor):not(.blocked)', tree: '[data-act="tree"]' }[say.to];
      const el = sel && dock.querySelector(sel);
      if (say.to === 'unit' || !el) { ui.say(text, state.units[0].x, state.units[0].y); return; }
      const box = root.getBoundingClientRect(), at = el.getBoundingClientRect();
      coach.textContent = text;
      coach.className = 'coach down';
      coach.style.transform = `translate(${Math.round(Math.min(at.left - box.left, box.width - 330))}px, ${Math.round(at.top - box.top - 62)}px)`;
    },

    /** Guided first run: one sentence beside the point (x, y) of the field; `null` takes it away. */
    say(text, x, y) {
      coach.hidden = !text;
      if (!text) return;
      coach.textContent = text;
      coach.className = 'coach side';
      const px = field.x + x * field.scale, py = field.y + y * field.scale;
      const left = px + 62 > root.clientWidth - 330; // near the right rim the plate sits left of the point
      coach.classList.toggle('left', left);
      coach.style.transform = `translate(${Math.round(left ? px - 62 - coach.offsetWidth : px + 62)}px, ${Math.round(py - 21)}px)`;
    },

    /** Bought: the card flies to its slot (a boost: to the row of boosts) in 220 ms, the target flashes white. Call after shop(). */
    flyToSlot(fromRect, html, slotIndex) {
      const slot = slotIndex < 0 ? dock.querySelector('.boosts img:last-child') : dock.querySelectorAll('.slot')[slotIndex];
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
    deny() {
      const slots = dock.querySelector('.slots');
      if (!slots) return;
      slots.classList.remove('deny');
      slots.getBoundingClientRect(); // a second tap starts the flash again
      slots.classList.add('deny');
    },

    banner(state) {
      const boss = Object.keys(waveDef(state.wave, state.danger).mix).find(t => CONFIG.enemies[t].boss);
      banner.querySelector('.label').textContent = boss ? CONFIG.enemies[boss].name : 'Welle';
      banner.classList.toggle('boss', !!boss);
      banner.querySelector('.num').textContent = state.wave;
      banner.classList.remove('show');
      banner.getBoundingClientRect();
      banner.classList.add('show');
    },

    /** The tree: three branches of four nodes, top to bottom. A tap on an open node takes it for one point. */
    tree(state) {
      const branches = Object.values(CONFIG.tree).map(b => `<div class="branch" style="--lit:${b.nodes.filter(n => hasNode(state, n.id)).length}"><span class="label">${b.name}</span>${b.nodes.map(n => {
        const has = hasNode(state, n.id), open = nodeOpen(state, n.id), can = canTake(state, n.id);
        return `<button class="node${has ? ' has' : open ? ' open' : ' locked'}${can ? ' can' : ''}" data-act="node" data-tab="${n.id}">
          <img src="${iconUrl('node', n.id, 32)}" alt=""><span>${nb(n.text)}</span></button>`;
      }).join('')}</div>`).join('');
      const pts = state.points;
      overlay(`<div class="panel tree-sheet"><div class="tree-head"><h2>Baum</h2>
          <span class="label">${pts ? `<b>${pts}</b> ${pts === 1 ? 'Punkt' : 'Punkte'} frei` : 'Licht sammeln gibt Punkte'}</span></div>
        <div class="branches">${branches}</div>
        <button class="btn main" data-act="closeTree">Fertig</button></div>`, 'dim tree-layer');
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
      const risk = state && state.danger ? `, Gefahr ${state.danger}` : '';
      overlay(`<h2>Pause</h2>${state ? `<span class="label">Kern ${CONFIG.cores[state.kind].name}${risk}</span>` : ''}
        <div class="row"><button class="btn main" data-act="pause">Weiter</button><button class="btn" data-act="quit">Zum Titel</button></div>`);
    },

    /** End of a run. `result` = what the run opened (sim/meta.js finishRun). */
    end(state, result) {
      const won = state.phase === 'won', h = state.stats.hitsFrom, leak = state.stats.leak, n = CONFIG.leakParts;
      const most = Math.max(1, ...leak);
      // The small frame: the damage of each side as a number, and a mark on every section the enemies came through
      // (as bright as its share of the damage).
      const side = (c, i) => `<span class="${c}${h[i] ? '' : ' zero'}">${h[i]}</span>` + Array.from({ length: n }, (_, k) => {
        const v = leak[i * n + k], from = (100 * k) / n + 2, len = 100 / n - 4;
        return v ? `<i class="${c}" style="opacity:${(0.3 + 0.7 * v / most).toFixed(2)};${i % 2 ? `top:${from}%;height:${len}%` : `left:${from}%;width:${len}%`}"></i>` : '';
      }).join('');
      // Who did the most damage, and one sentence of advice against it.
      const worst = Object.keys(state.stats.by).sort((a, b) => state.stats.by[b] - state.stats.by[a])[0];
      const why = worst ? `<div class="why"><img src="${iconUrl('enemy', worst, 28)}" alt=""><span class="num">${state.stats.by[worst]}</span><p><b>${CONFIG.enemies[worst].name}</b> ${CONFIG.advice[worst]}</p></div>` : '';
      const news = result.cores.map(id => `<span class="new">Neuer Kern: ${CONFIG.cores[id].name}</span>`).join('')
        + (result.danger > 0 ? `<span class="new">Gefahr ${result.danger} ist offen</span>` : '')
        + (result.record ? '<span class="new">Rekord im Endlos-Modus</span>' : '');
      overlay(`<div class="panel sheet${won ? '' : ' fell'}"><h2 class="${won ? '' : 'fell'}">${won ? 'Kern gehalten' : 'Kern gefallen'}</h2>
        <div class="facts">
          <div class="stat"><span class="label">Welle</span><span class="num">${state.wave}<i>${state.endless ? '' : `/${CONFIG.waves}`}</i></span></div>
          <div class="stat"><span class="label">Kern</span><span class="num">${Math.ceil(state.core.hp)}</span></div>
          <div class="stat"><span class="label">Gegner</span><span class="num">${state.stats.kills}</span></div>
        </div>
        ${news ? `<div class="news">${news}</div>` : ''}
        ${won ? '' : `<span class="label">Hier kamen sie durch</span>
        <div class="hits">${side('n', 0)}${side('e', 1)}${side('s', 2)}${side('w', 3)}<svg viewBox="0 0 20 20"><polygon points="10,1.5 17.4,5.75 17.4,14.25 10,18.5 2.6,14.25 2.6,5.75"/></svg></div>${why}`}
        <div class="row"><button class="btn main pulse" data-act="new">Neue Partie</button>${won ? '<button class="btn" data-act="endless">Endlos weiter</button>' : ''}<button class="btn" data-act="quit">Zum Titel</button></div></div>`);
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
