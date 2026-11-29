// DOM HUD + menus + side panels. Large touch targets, German texts.
import { canDevelop, pointsLeft } from './sim/development.js';
import { CONFIG, GAME } from './config.js';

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

// Line icons (24×24 viewBox, stroke = currentColor) – one consistent icon language for the HUD.
const ICONS = {
  cash: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5a4.5 4.5 0 1 0 0 7M7 10.5h6M7 13.5h6"/>',
  date: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  rep: '<path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/>',
  pax: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.6-4 3.4-6.3 7-6.3s6.4 2.3 7 6.3"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  plane: '<path d="M3 13.5l18-6-6 13-2.6-6.4z"/>',
};

export function icon(name, size = 20) {
  const span = document.createElement('span');
  span.className = 'ico';
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${ICONS[name] ?? ''}</svg>`;
  return span;
}

export function createUI(root, handlers) {
  // --- Top bar -------------------------------------------------------------
  const resources = el('div', { class: 'hud-pill', id: 'hud-resources' });
  const speedButtons = [0, 1, 2, 3].map((s) =>
    el('button', { class: 'btn speed', 'data-speed': s, onclick: () => handlers.onSpeed(s) },
      s === 0 ? '❚❚' : `${s}×`));
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-title' }, GAME.title, el('span', { class: 'hud-ver' }, ` v${GAME.version}`)),
    el('div', { class: 'hud-resources' }, resources),
    el('div', { class: 'hud-right' },
      el('button', { class: 'btn report-btn', id: 'report-btn', onclick: () => handlers.onReport?.() }, icon('chart'), el('span', { class: 'dot' })),
      el('button', { class: 'btn', onclick: openDevelopment }, 'Airline'),
      ...speedButtons,
      el('button', { class: 'btn', onclick: () => openMenu() }, '☰')),
  );
  root.append(bar);

  // --- Bottom bar (fleet) + hint -------------------------------------------
  const fleet = el('div', { class: 'fleet-bar card' });
  const hint = el('div', { class: 'hint hidden' });
  root.append(fleet, hint);

  // --- Side panel ------------------------------------------------------------
  const side = el('div', { class: 'side card hidden' });
  root.append(side);
  let sideKey = '';

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast' });
  const weekBand = el('div', { class: 'week-band' });
  const dev = el('div', { class: 'dev card hidden', style: 'position:absolute;right:14px;bottom:14px;padding:8px 12px;pointer-events:none' });
  root.append(toast, weekBand, dev);
  let bandTimer = 0;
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

  function savePoint() {
    if (handlers.onMark()) { closeModal(); showToast('Stand gemerkt.'); }
    else showToast('Speichern fehlgeschlagen. Prüfe den freien Gerätespeicher.');
  }

  function confirmPoint(restore, cancel) {
    openModal(
      el('h2', {}, restore ? 'Gemerkten Stand laden?' : 'Gemerkten Stand ersetzen?'),
      el('p', {}, restore ? 'Du kehrst zum gemerkten Zeitpunkt zurück.' : 'Der aktuelle Zeitpunkt ersetzt deinen gemerkten Stand.'),
      el('button', { class: 'btn wide accent', onclick: () => {
        if (!restore) { savePoint(); return; }
        if (handlers.onRestore()) { closeModal(); showToast('Gemerkten Stand geladen.'); }
        else showToast('Laden fehlgeschlagen. Dein aktueller Stand bleibt erhalten.');
      } }, restore ? 'Stand laden' : 'Stand ersetzen'),
      el('button', { class: 'btn wide', onclick: cancel }, 'Abbrechen'),
    );
  }

  function restoreButton(cancel) {
    return el('button', { class: 'btn wide', onclick: () => confirmPoint(true, cancel) }, 'Gemerkten Stand laden');
  }

  function openDevelopment() {
    const state = handlers.getState();
    const next = CONFIG.development.milestones.find(n => state.stats.delivered < n);
    const branches = ['Betrieb', 'Marketing', 'Flotte'].map(branch => el('section', {}, el('h3', {}, branch),
      ...Object.entries(CONFIG.development.nodes).filter(([, n]) => n.branch === branch).map(([id, n]) => {
        const reason = canDevelop(state, id);
        const owned = state.development.owned.includes(id);
        return el('button', { class: 'btn development-node', disabled: reason ? '' : null, 'data-node': id,
          onclick: () => { if (handlers.onDevelop(id)) openDevelopment(); } },
          el('b', {}, n.name), el('span', {}, n.text), el('small', {}, owned ? '✓ Entwickelt' : n.cost + ' EP' + (reason ? ' · ' + reason : '')));
      })));
    openModal(el('h2', {}, 'Airline-Entwicklung · ' + pointsLeft(state) + ' EP'),
      el('p', {}, (next ? 'Nächster Punkt bei ' + next.toLocaleString('de-DE') + ' beförderten Passagieren. ' : '') + 'Jedes Geschäftsjahr mit Gewinn bringt einen Punkt.'),
      el('div', {class: 'development-grid'}, ...branches),
      el('button', {class: 'btn wide', onclick: closeModal}, 'Zurück zur Karte'));
    modal.firstElementChild.classList.add('development-panel');
  }

  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => handlers.hasCheckpoint() ? confirmPoint(false, openMenu) : savePoint() }, 'Stand merken'),
      ...(handlers.hasCheckpoint() ? [restoreButton(openMenu)] : []),
      el('button', { class: 'btn wide', onclick: openHelp }, 'Anleitung zeigen'),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Neues Spiel?'),
        el('p', {}, 'Achtung: Der aktuelle Spielstand geht verloren.'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Ja, neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel'),
      el('button', { class: 'btn wide', onclick: openExport }, 'Spielstand exportieren'),
      el('button', { class: 'btn wide', onclick: openImport }, 'Spielstand importieren'),
      el('button', { class: 'btn wide ghost', onclick: () => { closeModal(); handlers.onToggleDev?.(); } }, 'Entwickler-Anzeige an/aus'),
      el('p', { class: 'muted' }, `Version ${GAME.version} · Autosave aktiv`),
    );
  }

  function openHelp() {
    const line = (icon, text) => el('div', { class: 'help-row' }, el('span', { class: 'help-icon' }, icon), el('span', {}, text));
    openModal(
      el('h2', {}, 'So spielst du'),
      line('1', 'Ziehe mit dem Finger von Stadt zu Stadt. So eröffnest du eine Route.'),
      line('2', 'Tippe auf eine Route. Wähle einen Flugzeugtyp mit passender Reichweite.'),
      line('✈', 'Tippe neben einem Flugzeug auf „Verschieben“. Wähle eine andere Route in Reichweite.'),
      line('3', 'Die Symbole an einer Stadt sind wartende Passagiere. Das Symbol zeigt ihre Zielstadt. 1 Symbol = 10 Passagiere.'),
      line('4', 'Der dunkle Ring zeigt, wie voll das Terminal ist. Ist es voll, schließt sich ein roter Ring. Danach sinkt die Reputation.'),
      line('★', 'Die Reputation folgt deiner Service-Quote: Wie viele Passagiere kommen an, wie viele geben auf?'),
      line('5', 'Bei Reputation 0 oder 2 Wochen mit negativem Kontostand ist das Spiel vorbei.'),
      line('6', 'Alle 3 Wochen erscheint eine neue Stadt.'),
      line('7', 'Passagiere steigen bis zu 1-mal um. Baue das Terminal aus. Ab 3 Routen kannst du einen Hub einrichten. Umsteiger am Hub bringen Bonus-Erlös.'),
      line('8', 'Wähle pro Route einen Ticketpreis. Das Diagramm-Symbol oben öffnet die Monatsbilanz.'),
      el('button', { class: 'btn wide accent', onclick: closeModal }, 'Spiel starten'),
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
    restoreButton,
    openModal,
    closeModal,
    openHelp,
    /** Modal that can't be dismissed by tapping the backdrop (e.g. game over). */
    openLockedModal(...content) { openModal(...content); modalLocked = true; },
    setSpeed(speed) {
      for (const b of speedButtons) b.classList.toggle('active', Number(b.dataset.speed) === speed);
    },
    /** Items: [iconName, value, className?]. Only touches the DOM on change. */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return;
      lastResources = key;
      resources.replaceChildren(...items.map(([ico, value, cls]) =>
        el('span', { class: `res ${cls ?? ''}` }, ico ? icon(ico) : null, el('b', {}, String(value)))));
    },
    /** Rebuild the fleet bar when `key` changes. */
    setFleet(key, build) {
      if (key === lastFleet) return;
      lastFleet = key;
      fleet.replaceChildren(...build().filter(Boolean));
    },
    setReportBadge(on) {
      bar.querySelector('#report-btn').classList.toggle('new', on);
    },
    showWeekBand(text) {
      weekBand.textContent = text;
      weekBand.classList.add('show');
      clearTimeout(bandTimer);
      bandTimer = setTimeout(() => weekBand.classList.remove('show'), 1600);
    },
    /** Developer overlay (FPS etc.); null hides it. */
    setDev(text) {
      dev.classList.toggle('hidden', text === null);
      if (text !== null && dev.textContent !== text) dev.textContent = text;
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
