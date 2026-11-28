// DOM HUD + menus. Large touch targets, German texts.
import { GAME } from './config.js';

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
        el('p', {}, 'Der aktuelle Spielstand geht verloren (dauerhafte Freischaltungen bleiben).'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Ja, neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel'),
      el('button', { class: 'btn wide', onclick: openExport }, 'Spielstand exportieren'),
      el('button', { class: 'btn wide', onclick: openImport }, 'Spielstand importieren'),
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

  let lastResources = '';

  return {
    showToast,
    openModal,
    closeModal,
    setSpeed(speed) {
      for (const b of speedButtons) b.classList.toggle('active', Number(b.dataset.speed) === speed);
    },
    /** Replace the resource display, e.g. setResources([['🪙', 120], ['❤', 20]]). */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return; // called every frame – only touch the DOM on change
      lastResources = key;
      resources.replaceChildren(...items.map(([icon, value]) =>
        el('span', { class: 'res' }, `${icon} `, el('b', {}, String(value)))));
    },
  };
}
