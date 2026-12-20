// DOM layer over the canvas: HUD, workshop dock, title, pause and end screens.
// It reads the state and reports taps through `on.act(name, data)`; it never changes the state.
import { CONFIG } from './config.js';
import { rerollCost, sellValue, canBuy, mergeResult, mergeTarget, powerOf, powerLabel } from './sim/shop.js';
import { waveDef } from './sim/waves.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const LOCK_ICON = '<svg viewBox="0 0 18 18"><rect x="3.5" y="8" width="11" height="7.5"/><path d="M6 8V5.5a3 3 0 0 1 6 0V8"/></svg>';

export function createUi(root, { iconUrl, act }) {
  root.innerHTML = `
    <div class="hud" hidden>
      <div class="stat stat-wave"><span class="label">Welle</span><span class="num"><b></b><i></i></span></div>
      <div class="stat stat-core"><span class="label">Kern</span><span class="num"></span></div>
      <div class="stat stat-light"><span class="label">Licht</span><span class="num"></span></div>
    </div>
    <div class="banner"><span class="label">Welle</span><span class="num"></span></div>
    <div class="controls" hidden>
      <button class="btn" data-act="speed" aria-label="Tempo"></button>
      <button class="btn" data-act="pause" aria-label="Pause"><span class="bars"></span></button>
    </div>
    <section class="dock panel away"></section>
    <div class="layer"></div>`;
  const $ = (sel) => root.querySelector(sel);
  const hud = $('.hud'), dock = $('.dock'), controls = $('.controls'), layer = $('.layer'), banner = $('.banner');
  const waveNum = $('.stat-wave b'), waveOf = $('.stat-wave i'), coreNum = $('.stat-core .num'), lightNum = $('.stat-light .num');
  const shown = { wave: -1, hp: -1, light: -1 };
  let pulseTimer = 0;

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    act(el.dataset.act, el.dataset.arg === undefined ? undefined : Number(el.dataset.arg), el);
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

  const ui = {
    /** Puts the DOM layer exactly on the field. */
    layout(view) {
      root.style.left = `${view.x}px`; root.style.top = `${view.y}px`;
      root.style.width = `${view.w}px`; root.style.height = `${view.h}px`;
    },

    /** Per frame: only touches the DOM when a number changed. */
    frame(state, fx) {
      if (state.wave !== shown.wave) { shown.wave = state.wave; waveNum.textContent = state.wave; waveOf.textContent = `/${CONFIG.waves}`; }
      const hp = Math.ceil((state.core.hp / state.core.maxHp) * 100);
      if (hp !== shown.hp) { shown.hp = hp; coreNum.textContent = hp; coreNum.classList.toggle('low', hp <= 30); }
      if (state.light !== shown.light) {
        const up = state.light > shown.light && shown.light >= 0;
        shown.light = state.light; lightNum.textContent = state.light;
        if (up && fx.gained > 0) { // collected light: the counter jumps and settles
          fx.gained = 0;
          lightNum.classList.add('up');
          clearTimeout(pulseTimer);
          pulseTimer = setTimeout(() => lightNum.classList.remove('up'), 40);
        }
      }
    },

    /** Shows the HUD parts that belong to the phase. `mode`: title | shop | wave */
    setMode(mode, speed = 1) {
      hud.hidden = mode === 'title';
      controls.hidden = mode !== 'wave';
      dock.classList.toggle('away', mode !== 'shop');
      controls.firstElementChild.textContent = `${speed}×`;
    },

    /** Rebuilds the workshop. `fresh` plays the card entrance (new offers). */
    shop(state, selected, fresh) {
      const full = state.units.length >= CONFIG.slots;
      const slots = Array.from({ length: CONFIG.slots }, (_, i) => {
        const u = state.units[i];
        return u
          ? `<button class="slot full${u.id === selected ? ' sel' : ''}" data-act="select" data-arg="${u.id}" aria-label="${CONFIG.units[u.type].name} ${ROMAN[u.tier]}"><img src="${iconUrl('unit', u.type, 64, u.tier)}" alt="">${pips(u)}</button>`
          : '<div class="slot"></div>';
      }).join('');
      const sel = state.units.find(u => u.id === selected);
      const cards = state.shop.offers.map((o, i) => {
        const def = CONFIG.units[o.type], twin = o.sold ? null : mergeTarget(state, o.type), to = o.sold ? 0 : mergeResult(state, o.type);
        const cls = `${o.sold ? ' sold' : ''}${!o.sold && !canBuy(state, i) ? ' poor' : ''}${state.shop.lock === i ? ' locked' : ''}${to ? ' merge' : ''}`;
        // The player owns this unit: the card shows what one more part does (new tier, or parts on the way).
        let body = `<p>${def.text}</p>`, tag = def.tags.map(t => `<span>${t}</span>`).join('');
        if (to) {
          body = to === CONFIG.tier.max
            ? `<p class="gain"><span class="label">Stufe</span><b>${ROMAN[twin.tier]} → IV</b></p><p class="special">${def.special}</p>`
            : `<p class="gain"><span class="label">Stufe</span><b>${ROMAN[twin.tier]} → ${ROMAN[to]}</b><span class="label">${powerLabel(o.type)}</span><b>${powerOf(o.type, twin.tier)} → ${powerOf(o.type, to)}</b></p>`;
          tag = '<span class="hot">Verschmelzen</span>';
        } else if (twin) {
          const need = 1 << twin.tier; // parts for the next tier
          body = `<p class="gain"><span class="label">Stufe ${ROMAN[twin.tier + 1]}</span><b>${twin.copies + 1} / ${need}</b></p><p class="special">Teile für die nächste Stufe.</p>`;
          tag = '<span class="hot">Teil</span>';
        }
        return `<article class="card${cls}" data-act="buy" data-arg="${i}">
          <button class="lock" data-act="lock" data-arg="${i}" aria-label="Angebot sperren">${LOCK_ICON}</button>
          <img src="${iconUrl('unit', o.type, 64, to || (twin ? twin.tier : 1))}" alt="">
          <h3>${def.name}</h3>${body}
          <div class="foot"><div class="tags">${tag}</div><div class="price">${o.price}</div></div>
        </article>`;
      }).join('');
      const def = waveDef(state.wave);
      const foes = Object.keys(def.mix).map(t => `<span class="foe"><img src="${iconUrl('enemy', t, 28)}" alt="${CONFIG.enemies[t].name}">${def.mix[t]}</span>`).join('');
      const boss = Object.keys(def.mix).find(t => CONFIG.enemies[t].boss);
      const compass = [...def.edges].map(c => `<i class="${c.toLowerCase()}"></i>`).join('');
      const last = state.last;
      const sum = last ? `<div class="sum">
          <span class="label">Gesammelt<span class="num">+${last.collected}</span></span>
          <span class="label">Nachlese<span class="num">+${last.swept}</span></span>
          <span class="label">Zins<span class="num">+${last.interest}</span></span></div>` : '';
      const cost = rerollCost(state);
      dock.innerHTML = `
        <div class="head"><span class="label">Aufstellung <b>${state.units.length}</b>/${CONFIG.slots}</span></div>
        <div class="head"><span class="label">Werkstatt</span>${sum}</div>
        <div class="head"><span class="label${boss ? ' boss' : ''}">${boss ? CONFIG.enemies[boss].name : 'Nächste Welle'}</span><span class="compass">${compass}</span></div>
        <div class="squad"><div class="slots">${slots}</div>
          ${sel ? `<button class="btn" data-act="sell" data-arg="${sel.id}">Verkaufen <span class="num">+${sellValue(sel)}</span></button>`
            : '<p class="hint">Tippe eine Einheit an: Du siehst ihre Bahn.</p>'}
        </div>
        <div class="cards">${cards}</div>
        <div class="go">
          <div class="next">${foes}</div>
          <button class="btn${cost > state.light ? ' off' : ''}" data-act="reroll">Neu würfeln <span class="num">${cost}</span></button>
          <button class="btn main pulse" data-act="start">Welle starten</button>
        </div>`;
      dock.classList.toggle('fresh', !!fresh);
    },

    /** Bought: the card flies to its slot in 220 ms, the slot flashes white. Call after shop(). */
    flyToSlot(fromRect, html, slotIndex) {
      const slot = dock.querySelectorAll('.slot')[slotIndex];
      if (!slot) return;
      const to = slot.getBoundingClientRect();
      const ghost = document.createElement('article');
      ghost.className = 'card ghost';
      ghost.innerHTML = html;
      ghost.style.cssText = `left:${fromRect.left}px;top:${fromRect.top}px;width:${fromRect.width}px;height:${fromRect.height}px`;
      document.body.appendChild(ghost);
      ghost.getBoundingClientRect(); // start value is on screen before the move begins
      const s = to.width / fromRect.width;
      ghost.style.transform = `translate(${to.left - fromRect.left}px, ${to.top - fromRect.top}px) scale(${s})`;
      ghost.style.opacity = '0.2';
      setTimeout(() => { ghost.remove(); slot.classList.add('flash'); }, 220);
    },

    banner(state) {
      const boss = Object.keys(waveDef(state.wave).mix).find(t => CONFIG.enemies[t].boss);
      banner.querySelector('.label').textContent = boss ? CONFIG.enemies[boss].name : 'Welle';
      banner.classList.toggle('boss', !!boss);
      banner.querySelector('.num').textContent = state.wave;
      banner.classList.remove('show');
      banner.getBoundingClientRect();
      banner.classList.add('show');
    },

    title(hasSave) {
      overlay(`<h1 class="title">Ricochet Grid</h1>
        <div class="row">${hasSave ? '<button class="btn main pulse" data-act="resume">Weiter</button><button class="btn" data-act="new">Neue Partie</button>'
          : '<button class="btn main pulse" data-act="new">Spielen</button>'}</div>
        <span class="version">v${CONFIG.version}</span>`, 'apart');
    },
    pause() {
      overlay(`<h2>Pause</h2><div class="row"><button class="btn main" data-act="pause">Weiter</button><button class="btn" data-act="quit">Zum Titel</button></div>`);
    },
    end(state) {
      const won = state.phase === 'won', h = state.stats.hitsFrom;
      const side = (c, i) => `<span class="${c}${h[i] ? '' : ' zero'}">${h[i]}</span>`;
      overlay(`<h2 class="${won ? '' : 'fell'}">${won ? 'Kern gehalten' : 'Kern gefallen'}</h2>
        <div class="facts">
          <div class="stat"><span class="label">Welle</span><span class="num">${state.wave}<i>/${CONFIG.waves}</i></span></div>
          <div class="stat"><span class="label">Integrität</span><span class="num">${Math.ceil((state.core.hp / state.core.maxHp) * 100)}</span></div>
          <div class="stat"><span class="label">Gegner</span><span class="num">${state.stats.kills}</span></div>
        </div>
        <span class="label">Schaden am Kern nach Seite</span>
        <div class="hits">${side('n', 0)}${side('e', 1)}${side('s', 2)}${side('w', 3)}</div>
        <div class="row"><button class="btn main pulse" data-act="new">Neue Partie</button><button class="btn" data-act="quit">Zum Titel</button></div>`);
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
