// DOM layer over the canvas: HUD, workshop dock, level-up cards, title, pause and end screens.
// It reads the state and reports taps through `act(name, arg, element)`; it never changes the state.
import { CONFIG } from './config.js';
import { rerollCost, sellValue, moduleValue, boardBlock, mergeResult, mergeTarget, owned, powerOf, powerLabel, fitOffer } from './sim/shop.js';
import { setCount, setLevel, placeable } from './sim/mods.js';
import { nodeLevel, nodeMax, nodeCost, nodeOpen, nodeParent, nodeInfo, canUpgrade } from './sim/tree.js';
import { levelCost, perkGain } from './sim/step.js';
import { waveDef, wagerKind } from './sim/waves.js';
import { slotCount, unlocked } from './sim/state.js';
import { coreOpen, dangerOpen, archiveCost, menuOpen } from './sim/meta.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const LOCK_ICON = '<svg viewBox="0 0 18 18"><rect x="3.5" y="8" width="11" height="7.5"/><path d="M6 8V5.5a3 3 0 0 1 6 0V8"/></svg>';
const pct = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)} %`;

export function createUi(root, { iconUrl, act }) {
  root.innerHTML = `
    <div class="hud" hidden>
      <div class="stat stat-wave"><span class="label">Welle</span><span class="num"><b></b><i></i></span><span class="risk"></span></div>
      <div class="stat stat-core"><span class="label">Kern</span><span class="num"><b></b><i></i></span></div>
      <div class="stat stat-light"><span class="label">Licht</span><span class="num"></span><span class="xp"><i></i></span></div>
    </div>
    <div class="banner"><span class="label">Welle</span><span class="num"></span></div>
    <div class="controls" hidden>
      <button class="btn" data-act="speed" aria-label="Tempo"></button>
      <button class="btn" data-act="pause" aria-label="Pause"><span class="bars"></span></button>
    </div>
    <div class="sum away"></div>
    <p class="coach" hidden></p>
    <section class="dock panel away"></section>
    <div class="layer"></div>`;
  const $ = (sel) => root.querySelector(sel);
  const hud = $('.hud'), dock = $('.dock'), controls = $('.controls'), layer = $('.layer'), banner = $('.banner'), sum = $('.sum');
  const waveNum = $('.stat-wave b'), waveOf = $('.stat-wave i'), coreNum = $('.stat-core b'), coreOf = $('.stat-core i');
  const lightNum = $('.stat-light .num'), xpBar = $('.xp i');
  const shown = { wave: -1, hp: -1, max: -1, light: -1, xp: -1, risk: -1 };
  const riskPips = $('.risk'), coach = $('.coach');
  let scale = 1;
  let pulseTimer = 0;

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    act(el.dataset.act, el.dataset.arg === undefined ? el.dataset.tab : Number(el.dataset.arg), el);
  });

  function overlay(html, cls = 'dim') {
    layer.innerHTML = `<div class="overlay ${cls}">${html}</div>`;
  }

  /** Parts on the way to the next tier as small pips in the corner of the slot. */
  function pips(u) {
    if (u.tier >= CONFIG.tier.max || u.copies === 1 << (u.tier - 1)) return '';
    const have = u.copies - (1 << (u.tier - 1)), need = 1 << (u.tier - 1);
    return `<span class="pips">${'<i class="on"></i>'.repeat(have)}${'<i></i>'.repeat(need - have)}</span>`;
  }

  /** Keyword marks of an offer with the size of the set after the purchase; a mark glows when a set bonus starts. */
  function tagMarks(state, tags, adds) {
    return tags.map(t => {
      const now = setCount(state, t), then = now + (adds ? 1 : 0);
      const hot = adds && setLevel(t, then) > setLevel(t, now);
      return `<span class="${hot ? 'hot' : ''}">${CONFIG.sets[t].name} ${then}</span>`;
    }).join('');
  }

  function offerCard(state, o, i, fit) {
    const unit = o.kind === 'unit', def = unit ? CONFIG.units[o.type] : CONFIG.modules[o.type];
    const twin = unit && !o.sold ? mergeTarget(state, o.type) : null, to = unit && !o.sold ? mergeResult(state, o.type) : 0;
    // Two reasons a card cannot be bought, shown apart: too little light (price struck) or no room on the board (a mark says why).
    const block = o.sold ? '' : boardBlock(state, o);
    const cls = `${o.sold ? ' sold' : ''}${!o.sold && state.light < o.price ? ' poor' : ''}${block ? ' blocked' : ''}${state.shop.lock === i ? ' locked' : ''}`
      + `${to ? ' merge' : ''}${unit ? '' : ` rare-${def.rarity}`}`;
    // The player owns this unit: the card shows what one more part does (new tier, or parts on the way).
    let body = `<p>${def.text}</p>`, tag = tagMarks(state, def.tags, !unit || !owned(state, o.type));
    if (to) {
      body = to === CONFIG.tier.max
        ? `<p class="gain"><span class="label">Stufe</span><b>${ROMAN[twin.tier]} → IV</b></p><p class="special">${def.special}</p>`
        : `<p class="gain"><span class="label">Stufe</span><b>${ROMAN[twin.tier]} → ${ROMAN[to]}</b><span class="label">${powerLabel(o.type)}</span><b>${powerOf(o.type, twin.tier)} → ${powerOf(o.type, to)}</b></p>`;
      tag = '<span class="hot">Verschmelzen</span>';
    } else if (twin) {
      body = `<p class="gain"><span class="label">Stufe ${ROMAN[twin.tier + 1]}</span><b>${twin.copies + 1} / ${1 << twin.tier}</b></p><p class="special">Teile für die nächste Stufe.</p>`;
      tag = '<span class="hot">Teil</span>';
    }
    if (block) tag = `<span class="warn">${block === 'slots' ? 'Plätze voll' : 'Stufe IV erreicht'}</span>`;
    // Buying help (waves 1–5): one offer carries the mark and says why it fits this board.
    else if (fit && fit.i === i) tag = `<span class="fit">${fit.why === 'merge' ? 'Passt: verschmilzt' : fit.why === 'role' ? `Passt: ${CONFIG.roles[def.role].name} fehlt` : 'Passt jetzt'}</span>`;
    // The role of a unit as a sign beside its name: close guard, area, hunter, economy.
    const role = unit ? `<span class="role"><img src="${iconUrl('role', def.role, 16)}" alt="">${CONFIG.roles[def.role].name}</span>` : '';
    const icon = unit ? iconUrl('unit', o.type, 64, to || (twin ? twin.tier : 1)) : iconUrl('mod', o.type);
    return `<article class="card${cls}${fit && fit.i === i ? ' fits' : ''}" data-act="buy" data-arg="${i}">
      <button class="lock" data-act="lock" data-arg="${i}" aria-label="Angebot sperren">${LOCK_ICON}</button>
      <div class="top"><img src="${icon}" alt=""><div><h3>${def.name}</h3>${role}</div></div>${body}
      <div class="foot"><div class="tags">${tag}</div><div class="price${o.deal ? ' deal' : ''}">${o.price}</div></div>
    </article>`;
  }

  /** Tab "Aufstellung": the six keyword sets and every module the player owns. */
  function loadout(state, selMod) {
    const sets = Object.keys(CONFIG.sets).map(t => {
      const set = CONFIG.sets[t], n = setCount(state, t), level = setLevel(t, n);
      const marks = set.at.map((at, k) => `<i class="${k < level ? 'on' : ''}">${at}</i>`).join('');
      const value = level ? (set.flat ? `+${set.values[level - 1]}` : pct(set.values[level - 1])) : '';
      return `<div class="set${level ? ' on' : ''}"><span class="label">${set.name} <b>${n}</b></span><span class="marks">${marks}</span>
        <span class="bonus">${value ? `${value} ${set.text}` : `ab ${set.at[0]}: ${set.text}`}</span></div>`;
    }).join('');
    // One sign per module (a run may hold twenty and more); a tap shows name, effect and sale value below them.
    const mods = state.modules.map((mod, i) => `<button class="chip rare-${CONFIG.modules[mod.id].rarity}${i === selMod ? ' sel' : ''}" data-act="module" data-arg="${i}" aria-label="${CONFIG.modules[mod.id].name}">
        <img src="${iconUrl('mod', mod.id, 32)}" alt="">${mod.id === 'stock' ? `<b>${mod.value}</b>` : ''}</button>`).join('');
    // The selected module: name, effect and sale value right below the signs.
    const mod = state.modules[selMod], value = mod ? moduleValue(state, mod) : -1;
    const about = mod ? `<div class="about"><p class="hint"><b>${CONFIG.modules[mod.id].name}</b> ${CONFIG.modules[mod.id].text}</p>
        ${value >= 0 ? `<button class="btn" data-act="sellModule" data-arg="${selMod}">Verkaufen <span class="num">+${value}</span></button>` : ''}</div>` : '';
    return `<div class="loadout"><div class="sets">${sets}</div>
      <div class="kit"><div class="mods">${mods || '<p class="hint">Noch kein Modul. Module stehen im Shop zwischen den Einheiten.</p>'}</div>${about}</div></div>`;
  }

  /** Leitstand and mirror walls are set on the field itself; one line says how. */
  function howToPlace(state) {
    const free = Math.min(placeable(state), state.units.length), walls = state.bands.length;
    return free || walls
      ? `${free ? `Ziehe Einheit 1${free > 1 ? `–${free}` : ''} oder ihre Spitze.` : ''}${walls ? ' Ziehe eine Bande, tippe zum Drehen.' : ''}`
      : 'Ziehe an einer Einheit: Du zielst. Der Leitstand im Baum gibt den Startpunkt frei.';
  }

  /** Value of a tree node at a level, as the player reads it. */
  function nodeValue(node, level) {
    const v = node.step * level;
    if (node.pct) return pct(v);
    return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
  }

  /** Tab "Baum": three branches as trees with paths and locks, below them the selected node with before → after. */
  function tree(state, selNode) {
    const T = CONFIG.tree, X = (i) => 16 + T.cols[i] * 70, Y = (i) => T.rows[i] * 50;
    const branches = Object.entries(T.branches).map(([key, branch]) => {
      const links = branch.nodes.map((node, i) => (T.parent[i] < 0 ? '' :
        `<line x1="${X(T.parent[i]) + 22}" y1="${Y(T.parent[i]) + 22}" x2="${X(i) + 22}" y2="${Y(i) + 22}" class="${nodeLevel(state, node.id) ? 'on' : nodeOpen(state, node.id) ? 'open' : ''}"/>`)).join('');
      const nodes = branch.nodes.map((node, i) => {
        const level = nodeLevel(state, node.id), max = nodeMax(node), open = nodeOpen(state, node.id);
        const cls = `${open ? '' : ' locked'}${level ? ' has' : ''}${level >= max ? ' max' : ''}${node.id === selNode ? ' sel' : ''}${open && canUpgrade(state, node.id) ? ' can' : ''}`;
        const lv = Array.from({ length: max }, (_, k) => `<i class="${k < level ? 'on' : ''}"></i>`).join('');
        return `<button class="node${cls}" style="left:${X(i)}px;top:${Y(i)}px" data-act="node" data-tab="${node.id}" aria-label="${node.name}">
          <img src="${iconUrl('node', node.id, 32)}" alt=""><span class="lv">${lv}</span></button>`;
      }).join('');
      return `<div class="branch"><span class="label">${branch.name}</span><div class="twigs"><svg viewBox="0 0 216 194">${links}</svg>${nodes}</div></div>`;
    }).join('');
    const { node } = nodeInfo(selNode), level = nodeLevel(state, node.id), max = nodeMax(node), cost = nodeCost(state, node.id);
    const parent = nodeParent(node.id);
    const action = cost < 0 ? '<span class="label">Voll ausgebaut</span>'
      : !nodeOpen(state, node.id) ? `<span class="label">Erst: ${parent.name}</span>`
        : `<button class="btn${state.light < cost ? ' off' : ''}" data-act="upgrade" data-tab="${node.id}">Ausbauen <span class="num">${cost}</span></button>`;
    return `<div class="tree"><div class="branches">${branches}</div>
      <div class="detail"><img src="${iconUrl('node', node.id, 32)}" alt="">
        <div class="what"><h3>${node.name} <span class="label">${level}/${max}</span></h3><p>${node.text}</p></div>
        <div class="delta num">${nodeValue(node, level)}${cost < 0 ? '' : ` → <b>${nodeValue(node, level + 1)}</b>`}</div>
        ${action}</div></div>`;
  }

  const ui = {
    /** Puts the DOM layer exactly on the field. */
    layout(view) {
      root.style.left = `${view.x}px`; root.style.top = `${view.y}px`;
      root.style.width = `${view.w}px`; root.style.height = `${view.h}px`;
      scale = view.scale;
    },

    /** Per frame: only touches the DOM when a number changed. */
    frame(state, fx) {
      if (state.wave !== shown.wave) { shown.wave = state.wave; waveNum.textContent = state.wave; waveOf.textContent = state.endless ? '∞' : `/${CONFIG.waves}`; }
      // Danger level of the run: one ember mark per level under the wave.
      if (state.danger !== shown.risk) { shown.risk = state.danger; riskPips.innerHTML = '<i></i>'.repeat(state.danger); }
      const hp = Math.ceil(state.core.hp), max = state.core.maxHp;
      if (hp !== shown.hp || max !== shown.max) {
        shown.hp = hp; shown.max = max;
        coreNum.textContent = hp; coreOf.textContent = max === CONFIG.core.hp ? '' : `/${max}`;
        coreNum.classList.toggle('low', hp <= max * 0.3);
      }
      if (state.light !== shown.light) {
        shown.light = state.light; lightNum.textContent = state.light;
      }
      if (fx.gained > 0) { // a number of collected light has arrived: the counter jumps and settles
        fx.gained = 0;
        lightNum.classList.add('up');
        clearTimeout(pulseTimer);
        pulseTimer = setTimeout(() => lightNum.classList.remove('up'), 40);
      }
      // Collected light is experience: a thin line under the counter fills up to the next level.
      const xp = Math.min(1, state.xp / levelCost(state.level + 1));
      if (xp !== shown.xp) { shown.xp = xp; xpBar.style.transform = `scaleX(${xp})`; }
    },

    /** Shows the HUD parts that belong to the phase. `mode`: title | shop | wave | level | end */
    setMode(mode, speed = 1) {
      hud.hidden = mode === 'title';
      controls.hidden = mode !== 'wave';
      dock.classList.toggle('away', mode !== 'shop');
      sum.classList.toggle('away', mode !== 'shop');
      controls.firstElementChild.textContent = `${speed}×`;
      if (mode !== 'shop' && mode !== 'wave') coach.hidden = true;
      if (mode !== 'wave') banner.classList.remove('show'); // a wave left early takes its number with it
    },

    /**
     * Rebuilds the workshop. `view`: { selected (unit id), tab ('shop' | 'tree' | 'loadout'), module (index), node (tree node id) }.
     * `fresh` plays the card entrance (new offers).
     */
    shop(state, view, fresh) {
      const slots = Array.from({ length: slotCount(state) }, (_, i) => {
        const u = state.units[i];
        return u
          ? `<button class="slot full${u.id === view.selected ? ' sel' : ''}" data-act="select" data-arg="${u.id}" aria-label="${CONFIG.units[u.type].name} ${ROMAN[u.tier]}"><img src="${iconUrl('unit', u.type, 64, u.tier)}" alt="">${pips(u)}</button>`
          : '<div class="slot"></div>';
      }).join('');
      const sel = state.units.find(u => u.id === view.selected);
      const def = waveDef(state.wave, state.danger);
      const boss = Object.keys(def.mix).find(t => CONFIG.enemies[t].boss);
      // The wager adds one elite (even waves from wave 6) or more of everything; the preview counts it in.
      const elite = wagerKind(state.wave) === 'elite', more = state.wager && !elite ? 1 + CONFIG.wager.enemies : 1;
      const mix = state.wager && elite ? { ...def.mix, elite: (def.mix.elite || 0) + 1 } : def.mix;
      const foes = Object.keys(mix).map(t => `<span class="foe"><img src="${iconUrl('enemy', t, 28)}" alt="${CONFIG.enemies[t].name}">${CONFIG.enemies[t].boss ? mix[t] : Math.ceil(mix[t] * more)}</span>`).join('');
      const compass = [...def.edges].map(c => `<i class="${c.toLowerCase()}"></i>`).join('');
      const cost = rerollCost(state);
      // What the left column says: the sale of the selected unit, or how to look at a path.
      let info = view.tab === 'loadout' ? `<p class="hint">${howToPlace(state)}</p>`
        : state.wave <= 3 && !view.say ? '<p class="hint">Zieh an einer Einheit: Du zielst.</p>' : '';
      if (sel) info = `<button class="btn" data-act="sell" data-arg="${sel.id}">Verkaufen <span class="num">+${sellValue(state, sel)}</span></button>`;
      // First run: a tab appears with the wave that opens it, and glows in that workshop.
      const tab = (id, name, key, n) => (!unlocked(state, key) ? '' : `<button class="tab${view.tab === id ? ' on' : ''}${state.intro && state.wave === CONFIG.intro[key] && view.tab !== id ? ' new' : ''}" data-act="tab" data-tab="${id}">${name}${n === undefined ? '' : ` <b>${n}</b>`}</button>`);
      const fit = fitOffer(state), bare = !unlocked(state, 'shop');
      const start = `<button class="btn main pulse${view.say && view.say.to === 'unit' ? ' off' : ''}" data-act="start">Welle starten</button>`;
      // First workshop of the first run: nothing to buy yet – the field, the unit and one button.
      dock.classList.toggle('bare', bare);
      dock.innerHTML = bare ? `<div class="go"><div class="next"><span class="label">Welle 1</span>${foes}</div>${start}</div>` : `
        <div class="head"><span class="label">Einheiten <b>${state.units.length}</b>/${slotCount(state)}</span></div>
        <div class="head tabs">${tab('shop', 'Shop', 'shop')}${tab('tree', 'Baum', 'tree')}${tab('loadout', 'Aufstellung', 'mods', state.modules.length)}
          ${view.tab === 'shop' ? `<button class="btn small${cost > state.light ? ' off' : ''}" data-act="reroll">Neu würfeln <span class="num">${cost}</span></button>` : ''}</div>
        <div class="head"><span class="label${boss ? ' boss' : ''}">${boss ? CONFIG.enemies[boss].name : 'Nächste Welle'}</span><span class="compass">${compass}</span></div>
        <div class="squad"><div class="slots">${slots}</div>${info}</div>
        ${view.tab === 'shop' ? `<div class="cards">${state.shop.offers.map((o, i) => offerCard(state, o, i, fit)).join('')}</div>`
          : view.tab === 'tree' ? tree(state, view.node) : loadout(state, view.module)}
        <div class="go">
          <div class="next">${foes}</div>
          ${unlocked(state, 'wager') ? `<button class="btn wager${state.wager ? ' on' : ''}" data-act="wager"><span>Wette</span><small>${elite ? '+1 Elite' : `${pct(CONFIG.wager.enemies)} Gegner`} · ${pct(CONFIG.wager.light)} Licht</small></button>` : ''}
          ${start}
        </div>`;
      dock.classList.toggle('fresh', !!fresh);
      dock.classList.toggle('tall', view.tab === 'tree');
      // More than four offers: narrower cards in a higher dock, so that every card keeps its text and its price.
      const many = view.tab === 'shop' && state.shop.offers.length > 4;
      dock.classList.toggle('many', many);
      sum.classList.toggle('lift', many);
      sum.classList.toggle('high', view.tab === 'tree');
      // What the last wave brought, as one quiet line above the dock.
      const last = state.last;
      const part = (label, n, sign = '+') => (n ? `<span class="label">${label}<span class="num">${sign}${n}</span></span>` : '');
      // First run: one sentence at the thing it is about – the unit, the start button, a card, a new tab.
      const say = view.say && (view.tab === 'shop' || bare) ? view.say : null, text = say && say.text;
      coach.hidden = !text;
      if (text) {
        const u = state.units[0], sel = { start: '[data-act="start"]', card: '.card.fits, .card:not(.sold):not(.poor):not(.blocked)', 'tab-tree': '[data-tab="tree"]', 'tab-loadout': '[data-tab="loadout"]' }[say.to];
        const el = sel && dock.querySelector(sel), box = root.getBoundingClientRect(), at = el ? el.getBoundingClientRect() : box;
        if (say.to === 'unit' || !el) ui.say(text, u.x, u.y);
        else { // above the thing it means (in place of the wave summary)
          coach.textContent = text;
          coach.className = 'coach down';
          coach.style.transform = `translate(${Math.round(Math.min(at.left - box.left, box.width - 330))}px, ${Math.round(at.top - box.top - 62)}px)`;
        }
      }
      sum.innerHTML = text ? '' : last ? part('Gesammelt', last.collected) + part('Nachlese', last.swept) + part('Zins', last.interest)
        + part('Bonus', last.extra) + part('Kredit', last.loan, '−') + part('Gestohlen', last.stolen, '−') : '';
    },

    /** Guided first run: one sentence beside the point (x, y) of the field; `null` takes it away. */
    say(text, x, y) {
      coach.hidden = !text;
      if (!text) return;
      coach.textContent = text;
      coach.className = 'coach side';
      const left = x * scale + 62 > root.clientWidth - 330; // near the right rim the plate sits left of the point
      coach.classList.toggle('left', left);
      coach.style.transform = `translate(${Math.round(left ? x * scale - 62 - coach.offsetWidth : x * scale + 62)}px, ${Math.round(y * scale - 21)}px)`;
    },

    /** Bought: the card flies to its slot (a module: to its tab) in 220 ms, the target flashes white. Call after shop(). */
    flyToSlot(fromRect, html, slotIndex) {
      const slot = slotIndex < 0 ? dock.querySelectorAll('.tab')[2] : dock.querySelectorAll('.slot')[slotIndex];
      if (!slot) return;
      const to = slot.getBoundingClientRect();
      const ghost = document.createElement('article');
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

    /** Level-up: one of three cards, one tap. Every card shows its value now → after the pick. */
    level(state) {
      const cards = state.cards.map((id, i) => {
        const p = CONFIG.perks[id], [now, then] = perkGain(state, id), show = (v) => (p.value.includes('%') ? pct(v) : Math.ceil(v));
        return `<button class="perk" data-act="pick" data-arg="${i}"><span class="label">${p.name}</span><span class="num">${p.value}</span>
          <span class="what">${p.text}<span class="delta num">${show(now)} → <b>${show(then)}</b></span></span></button>`;
      }).join('');
      overlay(`<span class="label">Level ${state.level - state.picks + 1}</span><div class="perks">${cards}</div>`, 'dim levelup');
    },

    /**
     * Title: the six cores as contour cards, the danger level, one button to play.
     * `meta` = lasting progress, `pick` = { core, danger } of the next run.
     */
    title(hasSave, meta, pick) {
      if (!menuOpen(meta)) { // the first runs: the title is the game itself and one button
        overlay(`<h1 class="title">Ricochet Grid</h1>
          <div class="row">${hasSave ? '<button class="btn main pulse" data-act="resume">Weiter</button>' : ''}
            <button class="btn${hasSave ? '' : ' main pulse'}" data-act="new">${hasSave ? 'Neue Partie' : 'Spielen'}</button></div>
          <span class="version">v${CONFIG.version}</span>`, 'menu first');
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
        <div class="row">${hasSave ? '<button class="btn main pulse" data-act="resume">Weiter</button>' : ''}
          <button class="btn${hasSave ? '' : ' main pulse'}${open ? '' : ' off'}" data-act="new">${hasSave ? 'Neue Partie' : 'Spielen'}</button>
          <button class="btn" data-act="archive">Archiv <span class="num shard">${meta.shards}</span></button></div>
        <span class="version">v${CONFIG.version}</span>`, 'menu');
    },

    /** Archive: lasting boni for core splinters. One row per item: level, now → next, price. */
    archive(meta) {
      const items = Object.keys(CONFIG.archive.items).map(id => {
        const item = CONFIG.archive.items[id], level = meta.archive[id] || 0, cost = archiveCost(meta, id);
        const val = (n) => (item.pct ? pct(item.step * n) : `+${item.step * n}`);
        const lv = item.costs.map((_, k) => `<i class="${k < level ? 'on' : ''}"></i>`).join('');
        const delta = item.costs.length === 1 ? (level ? 'offen' : '') : cost < 0 ? val(level) : `${level ? val(level) : '0'} → <b>${val(level + 1)}</b>`;
        return `<button class="item${cost < 0 ? ' max' : meta.shards < cost ? ' poor' : ''}" data-act="buyArchive" data-tab="${id}">
          <img src="${iconUrl('archive', id, 32)}" alt=""><span class="name">${item.name}<span class="lv">${lv}</span></span>
          <span class="what">${item.text}</span><span class="delta num">${delta}</span>
          ${cost < 0 ? '' : `<span class="price num shard">${cost}</span>`}</button>`;
      }).join('');
      overlay(`<div class="arch-head"><h2>Archiv</h2><div class="stat"><span class="label">Kern-Splitter</span><span class="num shard">${meta.shards}</span></div></div>
        <div class="items">${items}</div>
        <div class="row"><button class="btn main" data-act="back">Zurück</button></div>`, 'dim arch');
    },

    pause(state) {
      const risk = state && state.danger ? `, Gefahr ${state.danger}` : '';
      overlay(`<h2>Pause</h2>${state ? `<span class="label">Kern ${CONFIG.cores[state.kind].name}${risk}</span>` : ''}
        <div class="row"><button class="btn main" data-act="pause">Weiter</button><button class="btn" data-act="quit">Zum Titel</button></div>`);
    },

    /** End of a run. `result` = what the run paid into the archive and what it opened (sim/meta.js finishRun). */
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
          <div class="stat"><span class="label">Integrität</span><span class="num">${Math.ceil(state.core.hp)}</span></div>
          <div class="stat"><span class="label">Gegner</span><span class="num">${state.stats.kills}</span></div>
          <div class="stat"><span class="label">Kern-Splitter</span><span class="num shard">+${result.gain || state.banked}</span></div>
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
