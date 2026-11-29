// DOM HUD + menus. Large touch targets, German texts.
import { GAME, CONFIG } from './config.js';
import { buildOptions, rebuildCost } from './sim/actions.js';

/** German number format (1.250 / 0,6). */
export const fmt = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

const el = (tag, attrs = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  n.append(...children);
  return n;
};

export function createUI(root, handlers) {
  // --- Top bar -------------------------------------------------------------
  const resPill = el('div', { class: 'pill' });
  const resources = el('div', { class: 'hud-resources', id: 'hud-resources' }, resPill);
  const speedButtons = [0, 1, 2, 3].map((s) =>
    el('button', { class: 'btn speed', 'data-speed': s, onclick: () => handlers.onSpeed(s) },
      s === 0 ? '❚❚' : `${s}×`));
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-title pill' }, GAME.title, el('span', { class: 'hud-ver' }, `v${GAME.version}`)),
    resources,
    el('div', { class: 'hud-right' }, ...speedButtons,
      el('button', { class: 'btn', onclick: () => openMenu() }, '☰')),
  );
  root.append(bar);

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast' });
  root.append(toast);
  let toastTimer = 0;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  // --- Modal ---------------------------------------------------------------
  const modal = el('div', { class: 'modal hidden' });
  root.append(modal);
  function openModal(...content) {
    modal.replaceChildren(el('div', { class: 'panel' }, ...content));
    modal.classList.remove('hidden');
    handlers.onModal?.(true);
  }
  function closeModal() {
    modal.classList.add('hidden');
    handlers.onModal?.(false);
  }
  modal.addEventListener('pointerdown', (e) => { if (e.target === modal) closeModal(); });

  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Neues Spiel?'),
        el('p', {}, 'Der aktuelle Spielstand geht verloren.'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Ja, neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel'),
      el('button', { class: 'btn wide', onclick: openExport }, 'Spielstand exportieren'),
      el('button', { class: 'btn wide', onclick: openImport }, 'Spielstand importieren'),
      el('button', { class: 'btn wide', onclick: () => { handlers.onToggleDebug(); closeModal(); } }, 'Entwickler: FPS-Anzeige'),
      el('p', { class: 'muted' }, `Version ${GAME.version} · Autosave aktiv`),
    );
  }

  function openExport() {
    const code = handlers.getExportCode();
    const ta = el('textarea', { readonly: '' });
    ta.value = code;
    openModal(
      el('h2', {}, 'Spielstand exportieren'),
      el('p', {}, 'Diesen Code sicher aufbewahren, z. B. in Notizen.'),
      ta,
      el('button', { class: 'btn wide', onclick: async () => {
        try { await navigator.clipboard.writeText(code); showToast('Kopiert'); }
        catch { ta.select(); showToast('Bitte manuell kopieren'); }
      } }, 'Kopieren'),
      el('button', { class: 'btn wide', onclick: openMenu }, 'Zurück'),
    );
  }

  function openImport() {
    const ta = el('textarea', { placeholder: 'Code hier einfügen' });
    openModal(
      el('h2', {}, 'Spielstand importieren'),
      ta,
      el('button', { class: 'btn wide', onclick: () => {
        const err = handlers.onImport(ta.value);
        if (err) showToast(err); else { closeModal(); showToast('Spielstand geladen'); }
      } }, 'Laden'),
      el('button', { class: 'btn wide', onclick: openMenu }, 'Zurück'),
    );
  }

  // --- Bottom-right main action -------------------------------------------
  const mainBtn = el('button', { class: 'btn main-action', onclick: () => handlers.onMainAction() }, '');
  root.append(mainBtn);

  // --- Ability bar (night) ---------------------------------------------------
  const fr = CONFIG.abilities.fireRain;
  const abilityBtn = el('button', { class: 'btn ability', onclick: () => handlers.onArmAbility('fireRain') },
    el('span', { class: 'ab-icon' }, fr.icon), el('span', { class: 'ab-name' }, fr.name), el('span', { class: 'ab-cd' }, ''));
  const abilityBar = el('div', { class: 'ability-bar hidden' }, abilityBtn);
  root.append(abilityBar);

  // --- Hint banner -------------------------------------------------------------
  const hint = el('div', { class: 'hint hidden' });
  root.append(hint);

  // --- Slot sheet (day) ------------------------------------------------------
  const sheet = el('div', { class: 'sheet hidden' });
  root.append(sheet);

  function statLine(def) {
    const parts = [];
    if (def.income) parts.push(`+${def.income} Gold/Morgen`);
    if (def.range) parts.push(`${def.damage} Schaden alle ${fmt(def.interval)} s · Reichweite ${fmt(def.range)}`);
    parts.push(`${def.hp} LP`);
    return parts.join(' · ');
  }

  function openSlot(state, slot) {
    const isWall = slot.kind === 'wall';
    const title = isWall ? 'Straßenplatz' : 'Bauplatz';
    const close = el('button', { class: 'btn sheet-close', onclick: () => handlers.onCloseSlot() }, '✕');
    const body = [];
    const b = slot.building;
    if (!b) {
      for (const type of buildOptions(slot)) {
        const def = CONFIG.buildings[type];
        const afford = state.gold >= def.cost;
        body.push(el('button', { class: `btn option${afford ? '' : ' poor'}`, onclick: () => handlers.onBuild(slot.id, type) },
          el('span', { class: 'opt-icon' }, def.icon),
          el('span', { class: 'opt-text' },
            el('span', { class: 'opt-name' }, def.name),
            el('span', { class: 'opt-desc' }, def.desc),
            el('span', { class: 'opt-stat' }, statLine(def))),
          el('span', { class: 'opt-cost' }, `🪙 ${def.cost}`)));
      }
    } else {
      const def = CONFIG.buildings[b.type];
      body.push(el('div', { class: 'info' },
        el('div', { class: 'opt-name' }, `${def.icon} ${def.name}${b.ruined ? ' (Ruine)' : ''}`),
        el('div', { class: 'opt-desc' }, def.desc),
        el('div', { class: 'opt-stat' }, statLine(def))));
      if (b.ruined) {
        const cost = rebuildCost(b.type);
        body.push(el('button', { class: `btn option${state.gold >= cost ? '' : ' poor'}`, onclick: () => handlers.onRebuild(slot.id) },
          el('span', { class: 'opt-icon' }, '⚒'),
          el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Wiederaufbauen'),
            el('span', { class: 'opt-desc' }, 'Ruinen bringen nichts, bis sie wieder stehen.')),
          el('span', { class: 'opt-cost' }, `🪙 ${cost}`)));
      } else {
        body.push(el('p', { class: 'muted' }, 'Ausbaustufen folgen in einer späteren Version.'));
      }
    }
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden');
  }

  function closeSlot() { sheet.classList.add('hidden'); }

  // --- End screen ----------------------------------------------------------
  function showEnd(state) {
    const won = state.phase === 'won';
    const st = state.stats;
    const row = (k, v) => [el('span', {}, k), el('b', {}, fmt(v))];
    openModal(
      el('h2', {}, won ? '👑 Das Reich hält stand!' : '🔥 Die Burg ist gefallen'),
      el('p', {}, won
        ? `Du hast alle ${CONFIG.nights.victoryNight} Nächte überstanden.`
        : `Die Plünderer haben die Burg in Nacht ${state.night} eingenommen.`),
      el('div', { class: 'stats' },
        ...row('Besiegte Gegner', st.kills), ...row('Gebaute Gebäude', st.built),
        ...row('Zerstörte Gebäude', st.lost), ...row('Verdientes Gold', st.goldEarned)),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Neues Spiel starten'),
    );
  }

  // --- Error screen (STANDARDS §2) ----------------------------------------------
  function showError() {
    openModal(
      el('h2', {}, 'Etwas ist schiefgelaufen'),
      el('p', {}, 'Dein Spielstand ist gesichert. Das Spiel ist pausiert.'),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onErrorContinue(); } }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onErrorReload(); } }, 'Letzten Stand laden'),
    );
  }

  // --- Debug overlay --------------------------------------------------------------
  const debug = el('div', { class: 'debug hidden' });
  root.append(debug);

  let lastResources = '';

  let lastHud = '';

  return {
    showToast,
    openModal,
    closeModal,
    openSlot,
    closeSlot,
    showEnd,
    showError,
    isModalOpen: () => !modal.classList.contains('hidden'),
    setDebug(text) {
      debug.classList.toggle('hidden', text == null);
      if (text != null && debug.textContent !== text) debug.textContent = text;
    },
    /** Per-frame HUD update; touches the DOM only when something changed. */
    update(state, view) {
      const day = state.phase === 'day';
      const night = state.phase === 'night';
      const ab = state.abilities.fireRain;
      const left = night ? state.enemies.length + state.wave.queue.length - state.wave.next : 0;
      const key = `${state.phase}|${state.night}|${Math.ceil(ab.cd)}|${view.armed}|${left}|${view.hint}`;
      if (key === lastHud) return;
      lastHud = key;
      mainBtn.disabled = night;
      mainBtn.textContent = day ? `🌙 Nacht ${state.night} starten` : night ? `⚔ Noch ${left} Gegner` : 'Ergebnis zeigen';
      mainBtn.classList.toggle('ended', !day && !night);
      abilityBar.classList.toggle('hidden', !night);
      abilityBtn.classList.toggle('armed', !!view.armed);
      abilityBtn.disabled = ab.cd > 0;
      abilityBtn.querySelector('.ab-cd').textContent = ab.cd > 0 ? `${Math.ceil(ab.cd)} s` : (view.armed ? 'Ziel antippen' : 'Bereit');
      hint.textContent = view.hint || '';
      hint.classList.toggle('hidden', !view.hint);
    },
    setSpeed(speed) {
      for (const b of speedButtons) b.classList.toggle('active', Number(b.dataset.speed) === speed);
    },
    /** Replace the resource display, e.g. setResources([['🪙', 120], ['❤', 20]]). */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return; // called every frame – only touch the DOM on change
      lastResources = key;
      resPill.replaceChildren(...items.map(([icon, value]) =>
        el('span', { class: 'res' }, `${icon} `, el('b', {}, String(value)))));
    },
  };
}
