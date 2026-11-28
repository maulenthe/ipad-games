// DOM HUD + menus + side panels. Large touch targets, German texts.
import { GAME } from './config.js';

export const el = (tag, attrs = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  n.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return n;
};

export function createUI(root, handlers) {
  // --- Top bar -------------------------------------------------------------
  const resources = el('div', { class: 'hud-resources', id: 'hud-resources' });
  const speedButtons = [0, 1, 2, 3].map((s) =>
    el('button', { class: 'btn speed', 'data-speed': s, onclick: () => handlers.onSpeed(s) },
      s === 0 ? '❚❚' : `${s}×`));
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-title' }, GAME.title, el('span', { class: 'hud-ver' }, ` v${GAME.version}`)),
    resources,
    el('div', { class: 'hud-right' }, ...speedButtons,
      el('button', { class: 'btn', onclick: () => openMenu() }, '☰')),
  );
  root.append(bar);

  // --- Bottom bar (fleet) + hint -------------------------------------------
  const fleet = el('div', { class: 'fleet-bar' });
  const hint = el('div', { class: 'hint hidden' });
  root.append(fleet, hint);

  // --- Side panel ------------------------------------------------------------
  const side = el('div', { class: 'side hidden' });
  root.append(side);
  let sideKey = '';

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast' });
  root.append(toast);
  let toastTimer = 0;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  // --- Modal ---------------------------------------------------------------
  const modal = el('div', { class: 'modal hidden' });
  root.append(modal);
  let modalLocked = false;
  function openModal(...content) {
    modal.replaceChildren(el('div', { class: 'panel' }, ...content));
    if (modal.classList.contains('hidden')) handlers.onModal?.(true);
    modal.classList.remove('hidden');
  }
  function closeModal() {
    if (modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    modalLocked = false;
    handlers.onModal?.(false);
  }
  modal.addEventListener('pointerdown', (e) => { if (e.target === modal && !modalLocked) closeModal(); });

  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: openHelp }, 'So wird gespielt'),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Neues Spiel?'),
        el('p', {}, 'Der aktuelle Spielstand geht verloren.'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Ja, neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel'),
      el('button', { class: 'btn wide', onclick: openExport }, 'Spielstand exportieren'),
      el('button', { class: 'btn wide', onclick: openImport }, 'Spielstand importieren'),
      el('p', { class: 'muted' }, `Version ${GAME.version} · Autosave aktiv`),
    );
  }

  function openHelp() {
    openModal(
      el('h2', {}, 'So wird gespielt'),
      el('p', {}, '✈ Ziehe mit dem Finger von einer Stadt zur anderen, um eine Route zu eröffnen.'),
      el('p', {}, '➕ Tippe auf eine Route und setze Flugzeuge ein. Sie pendeln von allein.'),
      el('p', {}, '○ Der Ring um eine Stadt zeigt, wie voll das Terminal ist. Rot = voll: Passagiere werden abgewiesen, die Reputation sinkt.'),
      el('p', {}, '▲ Die kleinen Symbole sind wartende Passagiere – Form und Farbe zeigen die Zielstadt (1 Symbol ≈ 10 Personen).'),
      el('p', {}, '★ Reputation 0 oder zwei Wochen im Minus = Game Over. Alle 3 Wochen kommt eine neue Stadt dazu.'),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Los geht’s'),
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

  let lastResources = '';
  let lastFleet = '';
  let lastHint = '';

  return {
    showToast,
    openModal,
    closeModal,
    openHelp,
    /** Modal that can't be dismissed by tapping the backdrop (e.g. game over). */
    openLockedModal(...content) { openModal(...content); modalLocked = true; },
    setSpeed(speed) {
      for (const b of speedButtons) b.classList.toggle('active', Number(b.dataset.speed) === speed);
    },
    /** Items: [icon, value, className?]. Only touches the DOM on change. */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return;
      lastResources = key;
      resources.replaceChildren(...items.map(([icon, value, cls]) =>
        el('span', { class: `res ${cls ?? ''}` }, el('span', { class: 'res-icon' }, icon), el('b', {}, String(value)))));
    },
    /** Rebuild the fleet bar when `key` changes. */
    setFleet(key, build) {
      if (key === lastFleet) return;
      lastFleet = key;
      fleet.replaceChildren(...build().filter(Boolean));
    },
    setHint(text) {
      if (text === lastHint) return;
      lastHint = text;
      hint.textContent = text ?? '';
      hint.classList.toggle('hidden', !text);
    },
    /** Show the side panel; content is rebuilt only when `key` changes. */
    showSide(key, build, where = 'right') {
      side.classList.remove('hidden');
      side.classList.toggle('left', where === 'left');
      if (key === sideKey) return;
      sideKey = key;
      side.replaceChildren(...build().filter(Boolean));
    },
    hideSide() {
      side.classList.add('hidden');
      sideKey = '';
    },
  };
}
