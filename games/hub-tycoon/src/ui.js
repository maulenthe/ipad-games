// DOM HUD + menus + side panels. Large touch targets, German texts.
import { menuArt } from './menu-art.js';
import { CONFIG, GAME } from './config.js';
import { int, money, days, span } from './sim/format.js';
import { CITY } from './sim/geo.js';
import { symbolIcon } from './shapes.js';
import { arrivalCoveredByNotice } from './sim/city-rhythm.js';
import { careerStations } from './sim/scenarios.js';
import { THEME } from './theme.js';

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
  rep: '<circle cx="12" cy="12" r="9"/><path d="M8 14a4 4 0 0 0 8 0m-7-5h.01m6 0h.01"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  lock: '<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  pax: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.6-4 3.4-6.3 7-6.3s6.4 2.3 7 6.3"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  development: '<path d="M6 18v-5m6 5V9m6 9V5M5 9l5-4 4 1 5-4"/>',
  plane: '<path d="M3 13.5l18-6-6 13-2.6-6.4z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  zoomIn: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M7.5 10.5h6M10.5 7.5v6"/>',
  zoomOut: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M7.5 10.5h6"/>',
  // One sign per chapter of the career: first route, network, alpine hub, ocean.
  scenario: '<circle cx="5" cy="16" r="2.5"/><circle cx="19" cy="8" r="2.5"/><path d="M7 14.5Q11 7 16.6 7.6"/>',
  network: '<circle cx="5" cy="17" r="2.3"/><circle cx="19" cy="17" r="2.3"/><circle cx="12" cy="6" r="2.3"/><path d="M7.2 17h9.6M6.2 15l4.6-7M17.8 15l-4.6-7"/>',
  alpine: '<path d="M2.5 19l6-10 3.5 5.5 2.5-3.5 7 8z"/><path d="M8.5 9l1.6 2.6M14.5 11l1.4 2"/>',
  transatlantic: '<path d="M2.5 17c2-1.6 3.6-1.6 5.6 0s3.6 1.6 5.6 0 3.6-1.6 5.6 0M4 11Q12 1 20 11"/><circle cx="4" cy="11" r="1.4"/><circle cx="20" cy="11" r="1.4"/>',
};

export function icon(name, size = 20) {
  const span = document.createElement('span');
  span.className = 'ico';
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${ICONS[name] ?? ''}</svg>`;
  return span;
}

function cityDot(cityId) {
  const icon = symbolIcon(cityId, 14);
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function cityNoticeButton(city, onSelect) {
  const label = CITY[city.id].name + (city.open ? ' verbinden' : ' öffnet');
  // An open city shows its shrinking welcome bonus; an announced city shows the days until it opens.
  const pill = city.open ? (city.bonus > 0 ? `+${money(city.bonus)} · noch ${span(city.left)}` : null) : 'in ' + span(city.days, true);
  return el('button', { class: 'btn city-notice', onclick: () => onSelect(city), 'aria-label': pill ? `${label}, ${pill}` : label },
    cityDot(city.id), el('span', { class: 'city-notice-label' }, label),
    pill ? el('b', { class: 'city-countdown' }, city.open ? null : icon('clock', 14), pill) : null);
}

export function valueChart(history, compact = false) {
  const samples = compact ? history.slice(-8) : history;
  const values = samples.map(({ value }) => value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = Math.max(1, high - low);
  return el('div', { class: compact ? 'value-chart compact' : 'value-chart',
    'aria-hidden': compact ? 'true' : undefined, role: compact ? undefined : 'img',
    'aria-label': compact ? undefined : 'Unternehmenswert je Tag. Von ' + money(values[0]) + ' auf ' + money(values.at(-1)) },
  ...samples.map(({ week, value }) => el('i', { style: 'height:' + (high === low ? 50 : 15 + 85 * (value - low) / range) + '%',
    title: compact ? undefined : 'Tag ' + week + ' · ' + money(value) })));
}

export function createUI(root, handlers) {
  // --- Top bar -------------------------------------------------------------
  const resources = el('div', { class: 'hud-pill', id: 'hud-resources' });
  const rates = CONFIG.sim.speeds.slice(1);
  let runningSpeed = rates[0];
  let paused = false;
  const pauseButton = el('button', { class: 'btn speed', 'data-speed': 0,
    onclick: () => handlers.onSpeed(paused ? runningSpeed : 0) }, '❚❚');
  const speedButton = el('button', { class: 'btn speed', 'data-speed-cycle': '',
    title: 'Tempo wechseln',
    onclick: () => handlers.onSpeed(paused ? runningSpeed : rates[(rates.indexOf(runningSpeed) + 1) % rates.length]) },
  runningSpeed + '×');
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-resources' }, resources),
    el('div', { class: 'hud-right' },
      el('button', { class: 'btn report-btn', id: 'report-btn', 'aria-label': 'Wochenbilanz', onclick: () => handlers.onReport?.() }, icon('chart'), el('span', { class: 'dot' })),
      el('button', { class: 'btn report-btn', id: 'development-btn', 'aria-label': 'Airline-Entwicklung',
        title: 'Airline-Entwicklung', onclick: handlers.onDevelopment }, icon('development'), el('span', { class: 'dot' })),
      pauseButton, speedButton,
      el('button', { class: 'btn', 'aria-label': 'Hauptmenü', onclick: () => openMenu() }, '☰')),
  );
  const objective = el('div', { class: 'scenario-objective hidden' });
  root.append(bar, objective);
  let objectiveKey = '';

  // --- Bottom bar (fleet) + hint -------------------------------------------
  const fleet = el('div', { class: 'fleet-bar card' });
  const hint = el('div', { class: 'hint hidden' });
  // Transatlantik lens: one tap between Europe's feeders and the whole ocean.
  const lens = el('button', { class: 'btn lens-button', hidden: '', onclick: () => handlers.onLens?.() });
  root.append(fleet, hint, lens);
  let lensKey = '';

  // --- Side panel ------------------------------------------------------------
  const side = el('div', { class: 'side card hidden' });
  root.append(side);

  const guideTitle = el('strong');
  const guideText = el('p');
  const guideNext = el('button', { class: 'btn accent', onclick: handlers.onTutorialContinue }, 'Weiter');
  const guide = el('aside', { class: 'guide card', hidden: '', 'aria-live': 'polite' },
    guideTitle, guideText, el('div', {}, guideNext,
      el('button', { class: 'btn ghost', onclick: handlers.onTutorialSkip }, 'Tutorial überspringen')));
  const markers = [0, 1].map(() => el('div', { class: 'guide-marker', hidden: '', 'aria-hidden': 'true' }));
  root.append(...markers, guide);
  let guideFocus = null;
  let guideHeight = 0;
  let sideKey = '';

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast', role: 'status' });
  const weekBand = el('div', { class: 'week-band' });
  const dev = el('div', { class: 'dev card hidden', style: 'position:absolute;right:14px;bottom:14px;padding:8px 12px;pointer-events:none' });
  root.append(toast, weekBand, dev);
  let bandTimer = 0;
  let toastTimer = 0;
  let toastCityId;
  function showToast(text, { cityId, praise = false, action } = {}) {
    toastCityId = praise ? undefined : cityId;
    toast.classList.toggle('city-toast', Boolean(cityId) && !praise);
    toast.classList.toggle('praise', praise);
    toast.classList.toggle('with-action', Boolean(action));
    const link = action && el('button', { class: 'toast-action', onclick: () => { toast.classList.remove('show'); action.onTap(); } }, action.label);
    toast.replaceChildren(...(cityId ? [cityDot(cityId)] : []), text, ...(link ? [link] : []));
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      toastCityId = undefined;
    }, praise ? CONFIG.ui.praiseToastMs : action ? CONFIG.ui.actionToastMs : CONFIG.ui.toastMs);
  }

  // --- Modal ---------------------------------------------------------------
  const modal = el('div', { class: 'modal hidden' });
  root.append(modal);
  let modalLocked = false;
  function openModal(...content) {
    modalLocked = false;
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

  const menuButton = (label, onclick, accent = false) =>
    el('button', { class: accent ? 'btn wide accent' : 'btn wide', onclick }, label);

  function showMenuPanel(...content) {
    openModal(...content.filter(Boolean));
    modalLocked = true;
  }

  function openMenu() {
    const { started, canResume, progress } = handlers.sessionInfo();
    showMenuPanel(
      el('div', { class: 'home-layout' },
        el('div', { class: 'home-intro' },
          el('h1', {}, GAME.title),
          menuArt(),
          el('p', {}, 'Ziehe Routen, schicke Flugzeuge los und bringe Europa zum Abheben.'),
          ...(started ? [el('p', { class: 'home-progress' }, progress)] : [])),
        el('div', { class: 'home-actions' },
          ...(canResume ? [menuButton('Weiterspielen', closeModal, true)] : []),
          menuButton('Neues Spiel', () => confirmNewGame('free'), !canResume),
          menuButton('Karriere', openScenarios),
          menuButton('Anleitung', openHelp),
          menuButton('Einstellungen', openSettings))),
    );
    modal.firstElementChild.classList.add('home-panel');
  }

  function confirmNewGame(mode) {
    const start = () => { closeModal(); handlers.onNewGame(mode, 'classic'); };
    if (!handlers.sessionInfo().canResume) { start(); return; }
    showMenuPanel(
      el('h2', {}, mode === 'free' ? 'Neues Spiel beginnen?' : 'Kapitel beginnen?'),
      el('p', {}, 'Der aktuelle Spielstand wird ersetzt.'),
      menuButton('Neu beginnen', start, true),
      menuButton('Abbrechen', openMenu),
    );
  }

  const starRow = (earned, total = 3, size = 18) => el('span', { class: 'objective-stars', role: 'img', 'aria-label': earned + ' von ' + total + ' Sternen' },
    ...Array.from({ length: total }, (_, i) => el('span', { class: i < earned ? 'earned' : '', 'aria-hidden': 'true' }, icon('star', size))));

  /** The career: the chapters as stations on one flight line (Gesellschafter 20.12.). A tap on a station shows its start. */
  function openScenarios() {
    const { unlockedScenario, stars } = handlers.sessionInfo();
    const stations = careerStations(unlockedScenario, stars);
    const line = el('div', { class: 'career-line', 'aria-hidden': 'true' });
    line.innerHTML = '<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 14 Q 25 -2 50 10 T 100 6"/></svg>';
    showMenuPanel(
      el('h2', {}, 'Karriere'),
      el('div', { class: 'career' }, line, ...stations.map((station) => el('button', {
        class: 'career-station' + (station.open ? '' : ' locked') + (station.stars ? ' done' : ''),
        style: `--station:${THEME.routes[station.index % THEME.routes.length]}`,
        disabled: station.open ? null : '', onclick: () => openChapter(station),
        'aria-label': `${station.name}. ${station.open ? station.goal : 'Noch gesperrt.'}`,
      },
      el('span', { class: 'career-sign' }, icon(station.open ? station.mode : 'lock', 34)),
      el('b', {}, station.name),
      station.open ? starRow(station.stars) : null,
      station.open ? el('small', {}, station.goal)
        : station.index === unlockedScenario + 1 ? el('small', {}, 'Ein Stern im Level davor öffnet es.') : null))),
      menuButton('Zurück', openMenu));
    modal.firstElementChild.classList.add('scenario-panel');
  }

  /** The start of a chapter: one picture, one sentence, the three star goals. */
  function openChapter(station) {
    const { canResume } = handlers.sessionInfo();
    showMenuPanel(
      el('div', { class: 'chapter-start', style: `--station:${THEME.routes[station.index % THEME.routes.length]}` },
        el('span', { class: 'career-sign large' }, icon(station.mode, 72)),
        el('h2', {}, station.name),
        el('p', { class: 'chapter-goal' }, station.goal),
        el('div', { class: 'chapter-stars' }, ...station.targets.map((target, i) => el('span', { class: i < station.stars ? 'earned' : '' },
          starRow(i + 1, i + 1, 15), el('b', {}, int(target)),
          i === station.targets.length - 1 && station.valueTarget ? el('small', {}, '+ ' + money(station.valueTarget) + ' Wert') : null))),
        canResume ? el('small', { class: 'muted' }, 'Der laufende Spielstand wird ersetzt.') : null),
      menuButton(`Starten · etwa ${station.minutes} Minuten`, () => { closeModal(); handlers.onNewGame(station.mode, 'classic'); }, true),
      menuButton('Zurück', openScenarios));
    modal.firstElementChild.classList.add('chapter-panel');
  }

  function openSettings() {
    const { started } = handlers.sessionInfo();
    showMenuPanel(
      el('h2', {}, 'Einstellungen'),
      started ? menuButton('Tutorial neu starten', () => { closeModal(); handlers.onTutorialRestart(); }) : null,
      started ? menuButton('Spielstand exportieren', openExport) : null,
      menuButton('Spielstand importieren', openImport),
      el('p', { class: 'muted' }, GAME.title + ' v' + GAME.version),
      menuButton(handlers.debugEnabled() ? 'FPS-Anzeige ausschalten' : 'FPS-Anzeige einschalten', () => {
        handlers.onToggleDev();
        openSettings();
      }),
      menuButton('Zurück', openMenu),
    );
  }

  function openHelp() {
    const line = (icon, text) => el('div', { class: 'help-row' }, el('span', { class: 'help-icon' }, icon), el('span', {}, text));
    showMenuPanel(
      el('h2', {}, 'So spielst du'),
      line('1', 'Ziehe mit dem Finger von Stadt zu Stadt. So eröffnest du eine Route. Ein freies Flugzeug startet sofort.'),
      line('2', 'Tippe auf eine Route. Setze dort weitere Flugzeuge ein oder verschiebe sie.'),
      line('3', `Die Punkte an einer Stadt sind Wartende: ein Punkt = ${CONFIG.ui.queuePassengersPerSymbol}. Die Farbe ist die Farbe der Route, mit der sie fliegen.`),
      line('4', 'Ein roter Rahmen bedeutet: Das Terminal ist voll. Setze mehr Flugzeuge ein oder baue das Terminal aus.'),
      line('★', 'Meilensteine bringen Geld und neue Werkzeuge: Ausbau, größere Flugzeuge und Hubs.'),
      line('€', 'Jede Route zeigt ihre Rechnung: Fluggäste × Ticket, minus Flugkosten und Fixkosten. Ändere den Ticketpreis jederzeit.'),
      line('5', 'Eine neue Stadt kommt, sobald jede Stadt ihren ersten Flug hat. Je früher dieser Flug startet, desto größer der Bonus.'),
      line('6', 'Bei Reputation 0 oder ' + CONFIG.economy.bankruptWeeks + ' Tagen mit negativer Kasse ist das Spiel vorbei.'),
      menuButton('Zurück', openMenu),
    );
  }

  function openExport() {
    const code = handlers.getExportCode();
    const ta = el('textarea', { readonly: '' });
    ta.value = code;
    showMenuPanel(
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
    showMenuPanel(
      el('h2', {}, 'Spielstand importieren'),
      ta,
      el('button', { class: 'btn wide', onclick: () => {
        const err = handlers.onImport(ta.value);
        if (err) showToast(err); else { closeModal(); showToast('Spielstand geladen'); }
      } }, 'Laden'),
      el('button', { class: 'btn wide', onclick: openMenu }, 'Zurück'),
    );
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastResources = '';
  let lastFleet = '';
  let lastHint = '';

  return {
    openMenu,
    openScenarios,
    showToast,
    openModal,
    openDecisionModal(...content) {
      openModal(...content);
      modal.firstElementChild.classList.add('decision-panel');
    },
    closeModal,
    openHelp,
    /** Modal that can't be dismissed by tapping the backdrop (e.g. game over). */
    openLockedModal(...content) { openModal(...content); modalLocked = true; },
    setSpeed(speed, locked = false) {
      paused = speed === 0;
      if (!paused) runningSpeed = speed;
      pauseButton.classList.toggle('active', paused);
      pauseButton.textContent = paused ? '▶' : '❚❚';
      pauseButton.setAttribute('aria-label', paused ? 'Fortsetzen' : 'Pausieren');
      pauseButton.disabled = locked;
      speedButton.textContent = runningSpeed + '×';
      speedButton.setAttribute('aria-label', 'Tempo ' + runningSpeed + '×. Tippe zum Wechseln.');
      speedButton.disabled = locked;
    },
    showTutorial(text, index, selector, points, canContinue, total) {
      const visible = Boolean(text) && modal.classList.contains('hidden');
      const focus = visible && selector ? root.querySelector(selector) : null;
      if (focus !== guideFocus) {
        guideFocus?.classList.remove('guide-focus');
        focus?.classList.add('guide-focus');
        guideFocus = focus;
        if (focus && side.contains(focus)) focus.scrollIntoView({ block: 'nearest' });
      }
      guide.hidden = !visible;
      for (const [i, marker] of markers.entries()) {
        const point = visible && points?.[i];
        marker.hidden = !point;
        if (point) marker.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%)`;
      }
      if (!visible) return false;
      const heading = `Erste Route · ${index + 1} / ${total}`;
      if (guideTitle.textContent !== heading) guideTitle.textContent = heading;
      if (guideText.textContent !== text) guideText.textContent = text;
      guideNext.hidden = !canContinue;
      // The open side panel ends above the card (QA 16.12.): measure only when the card changes.
      const height = guide.offsetHeight;
      if (height !== guideHeight) { guideHeight = height; root.style.setProperty('--guide-h', height + 'px'); }
      return true;
    },
    /** Items: [iconName, value, className?]. Only touches the DOM on change. */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return;
      lastResources = key;
      resources.replaceChildren(...items.map(([ico, value, cls, detail]) => {
        // Company value and cash can show the same amount: a small word tells them apart.
        const label = { cash: 'Kasse', profit: 'pro Tag', rep: 'Ruf' }[ico];
        const content = [ico && ico !== 'profit' ? icon(ico) : null, ico === 'profit' ? null : label ? el('small', { class: 'res-label' }, label) : null,
          el('b', {}, String(value)), ico === 'profit' ? el('small', { class: 'res-label' }, label) : null];
        const className = `res ${cls ?? ''}`;
        if (ico === 'chart') {
          return el('button', { class: className + ' resource-button', 'aria-label': 'Unternehmenswert ' + value,
            onclick: handlers.onCompany },
          ...content, valueChart(detail, true));
        }
        if (ico === 'cash') {
          const weeks = detail;
          const atRisk = weeks !== null;
          const warning = !atRisk ? '' : ' · Pleite droht in ' + days(weeks, true);
          return el('button', { class: className + ' resource-button finance-button' + (atRisk ? ' at-risk' : ''),
            'aria-label': 'Finanzen · Kasse ' + value + warning, onclick: handlers.onFinance }, ...content,
          atRisk ? el('span', { class: 'finance-count', 'aria-hidden': 'true' }, `Pleite in ${weeks} Tg.`) : null,
          atRisk ? el('span', { class: 'finance-chevron', 'aria-hidden': 'true' }, '›') : null);
        }
        if (ico === 'profit') {
          return el('button', { class: className + ' resource-button', 'aria-label': 'Gewinn gestern ' + value + '. Bilanz öffnen',
            onclick: () => handlers.onReport?.() }, ...content);
        }
        if (ico === 'rep') {
          return el('button', { class: className + ' resource-button',
            'aria-label': 'Reputation ' + value, onclick: handlers.onReputation }, ...content);
        }
        return el('span', { class: className }, ...content);
      }));
    },
    /** Lens: null hides it, else { europe: true when a tap zooms to Europe, transfers: travellers who changed planes yesterday }. */
    setLens(info) {
      const key = JSON.stringify(info);
      if (key === lensKey) return;
      lensKey = key;
      lens.hidden = !info;
      if (!info) return;
      lens.setAttribute('aria-label', info.europe ? 'Europa groß zeigen' : 'Ganzen Atlantik zeigen');
      lens.replaceChildren(icon(info.europe ? 'zoomIn' : 'zoomOut', 24), el('span', { class: 'lens-text' },
        el('b', {}, info.europe ? 'Europa' : 'Atlantik'),
        info.transfers > 0 ? el('small', {}, int(info.transfers) + ' Umsteiger am Tag') : null));
    },
    setScenario(progress, city, rival) {
      if (arrivalCoveredByNotice(city, toastCityId)) {
        toast.classList.remove('show');
        toast.replaceChildren();
        clearTimeout(toastTimer);
        toastCityId = undefined;
      }
      const key = JSON.stringify([progress, city, rival]);
      if (objectiveKey === key) return;
      objectiveKey = key;
      objective.classList.toggle('hidden', !progress && !city && !rival);
      objective.classList.toggle('with-rival', Boolean(rival));
      objective.classList.toggle('with-city', Boolean(city));
      objective.classList.toggle('with-goals', Boolean(progress));
      objective.classList.toggle('with-value', Boolean(progress?.valueTarget));
      objective.classList.toggle('with-atlantic', Boolean(progress?.passengerLabel));
      const notice = city ? cityNoticeButton(city, handlers.onCityNotice) : null;
      const arrival = rival ? el('button', { class: 'btn rival-notice', onclick: () => handlers.onRivalNotice(rival) },
        icon('plane', 17), el('span', { class: 'rival-notice-route' }, el('strong', {}, CONFIG.competition.name + ' plant'),
          `${CITY[rival.a].name}–${CITY[rival.b].name}`),
        el('b', { class: 'rival-countdown' }, 'In ' + days(rival.weeks, true))) : null;
      if (!progress) {
        objective.replaceChildren(...[notice, arrival].filter(Boolean));
        return;
      }
      const { name, delivered, remaining, stars, targets, passengerLabel = 'Passagiere', advice } = progress;
      const { value, valueTarget } = progress;
      const target = targets[stars] ?? targets.at(-1);
      const details = [
        el('div', { class: 'objective-heading' }, el('strong', {}, name),
          el('span', {}, span(remaining) + ' übrig')),
        el('div', { class: 'objective-summary' },
          el('span', {}, int(delivered) + ' / ' + int(target) + ' ' + passengerLabel),
          el('span', { class: 'objective-stars', 'aria-label': stars + ' von ' + targets.length + ' Sternen' },
            ...targets.map((_, i) => el('span', { class: i < stars ? 'earned' : '', 'aria-hidden': 'true' }, icon('star', 16))))),
        el('progress', { max: target, value: delivered, 'aria-label': 'Fortschritt zum Sternziel' }),
        valueTarget ? el('p', { class: 'value-objective' }, '3. Stern · ' + money(value) + ' / ' + money(valueTarget)) : null,
        advice ? el('p', { class: 'value-objective' }, advice) : null,
      ];
      objective.replaceChildren(...[...details, notice, arrival].filter(Boolean));
    },
    /** Rebuild the fleet bar when `key` changes. */
    setFleet(key, build) {
      if (key === lastFleet) return;
      lastFleet = key;
      fleet.replaceChildren(...build().filter(Boolean));
    },
    setDevelopmentBadge(on, available) {
      const button = bar.querySelector('#development-btn');
      button.classList.toggle('new', on);
      button.hidden = !available;
    },
    setReportBadge(on, available = true) {
      const button = bar.querySelector('#report-btn');
      button.classList.toggle('new', on);
      button.hidden = !available;
    },
    /** A coin flies from a screen point to the cash display, then the amount pulses once. */
    flyCoin(x, y) {
      const cash = resources.querySelector('.finance-button');
      if (!cash || reducedMotion.matches) return;
      const goal = cash.getBoundingClientRect();
      const coin = el('div', { class: 'coin', 'aria-hidden': 'true', style: `transform:translate(${x}px,${y}px)` });
      root.append(coin);
      requestAnimationFrame(() => {
        coin.style.transform = `translate(${goal.left + 16}px,${goal.top + goal.height / 2}px) scale(0.6)`;
        coin.style.opacity = '0.3';
      });
      setTimeout(() => {
        coin.remove();
        resources.querySelector('.finance-button b')?.animate?.(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], CONFIG.ui.cashBumpMs);
      }, CONFIG.ui.coinFlightMs);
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
