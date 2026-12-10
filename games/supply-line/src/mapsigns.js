// Signs at the screen edge: gate and entrance signs, pointers to bosses off screen (moved from ui.js, Code-Umbau Scheibe 13).
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { enemyIcon } from './uiparts.js';

/** Signs go into root before `before` (the alarm button). handlers: onGateSign(route, kind), onBossTap(id). */
export function createMapSigns(root, handlers, before) {
  // QA 2026-12-01 (Eisenkessel): gate signs at the screen edge (src/gatesign.js). Tap: the camera glides to the gate.
  const gateEls = [];
  let lastGates = '';
  function setGateSigns(list) {
    const key = list.map((g) => `${g.kind}|${g.route}|${Math.round(g.x)}|${Math.round(g.y)}|${Math.round(g.angle * 20)}|${g.name}|${g.halfW}|${g.boss}|${g.pulse}|${!!g.thin}`).join(';');
    if (key === lastGates) return;
    lastGates = key;
    while (gateEls.length < list.length) {
      const arr = el('i', { class: 'garr' });
      const name = el('b', {});
      const mark = el('span', { class: 'gheart' }, '♥');
      const dome = el('span', { class: 'gboss hidden' }); // ART E3.2: dome icon of the boss on this route
      const btn = el('button', { class: 'gate-sign hidden', onclick: () => handlers.onGateSign?.(btn.dataset.route | 0, btn.dataset.kind) },
        arr, mark, name, dome);
      gateEls.push({ btn, arr, name, mark, dome, boss: null });
      root.insertBefore(btn, before);
    }
    gateEls.forEach((g, i) => {
      const s = list[i];
      g.btn.classList.toggle('hidden', !s);
      if (!s) return;
      g.btn.dataset.route = String(s.route);
      g.btn.dataset.kind = s.kind ?? 'gate';
      // Art 2026-12-03: an entrance sign shows only the arrow (the » said the same); a gate keeps its ♥.
      // The width follows the text (gatesign.js signHalfW), the sign is centred on its point.
      const entry = s.kind === 'entry';
      g.btn.classList.toggle('entry', entry);
      g.btn.classList.toggle('thin', !!s.thin); // POLISH 2: see-through over enemies
      g.mark.classList.toggle('hidden', entry);
      g.btn.style.width = `${2 * s.halfW}px`;
      g.btn.setAttribute('aria-label', entry ? t('Zum {name}: hier kommen die Gegner', { name: s.name }) : t('Zum {name}', { name: s.name }));
      g.btn.style.transform = `translate(${Math.round(s.x - s.halfW)}px, ${Math.round(s.y)}px)`;
      g.arr.style.transform = `rotate(${s.angle}rad)`;
      if (g.name.textContent !== s.name) g.name.textContent = s.name;
      if (g.boss !== s.boss) {
        g.boss = s.boss;
        g.dome.replaceChildren(...(s.boss ? [enemyIcon(s.boss, CONFIG.gateSign.size.boss)] : []));
        g.dome.classList.toggle('hidden', !s.boss);
        g.btn.classList.toggle('has-boss', !!s.boss);
        if (!s.boss) g.btn.classList.remove('boss-in');
      }
      if (s.pulse) { // the first sight in a boss wave: the frame pulses 2× (style.css)
        g.btn.classList.remove('boss-in');
        void g.btn.offsetWidth;
        g.btn.classList.add('boss-in');
      }
    });
  }

  // ART E3.2: pointers at the screen edge to bosses off screen – circle with the dome icon and a small arrow; tap = glide.
  const ptrEls = [];
  let lastPtrs = '';
  function setBossPointers(list) {
    const key = list.map((p) => `${p.id}|${Math.round(p.x)}|${Math.round(p.y)}|${Math.round(p.angle * 20)}`).join(';');
    if (key === lastPtrs) return;
    lastPtrs = key;
    while (ptrEls.length < list.length) {
      const arr = el('i', { class: 'bp-arr' });
      const icon = el('span', { class: 'bp-icon' });
      const btn = el('button', { class: 'boss-ptr hidden', 'aria-label': t('Zum Boss'), onclick: () => handlers.onBossTap?.(Number(btn.dataset.id)) },
        el('span', { class: 'bp-ring' }, icon), arr);
      ptrEls.push({ btn, arr, icon, type: null });
      root.insertBefore(btn, before);
    }
    ptrEls.forEach((p, i) => {
      const s = list[i];
      p.btn.classList.toggle('hidden', !s);
      if (!s) return;
      p.btn.dataset.id = String(s.id);
      if (p.type !== s.type) { p.type = s.type; p.icon.replaceChildren(enemyIcon(s.type, 18)); }
      p.btn.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
      p.arr.style.transform = `rotate(${s.angle}rad)`;
    });
  }
  return { setGateSigns, setBossPointers };
}
