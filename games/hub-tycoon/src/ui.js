// DOM HUD + menus + side panels. Large touch targets, German texts.
import { menuArt } from './menu-art.js';
import { CONFIG, GAME } from './config.js';
import { int, money } from './sim/format.js';
import { CITY } from './sim/geo.js';
import { profileForecast } from './sim/route-forecast.js';
import { destinationColor } from './shapes.js';
import { arrivalCoveredByNotice } from './sim/city-rhythm.js';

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
};

export function icon(name, size = 20) {
  const span = document.createElement('span');
  span.className = 'ico';
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${ICONS[name] ?? ''}</svg>`;
  return span;
}

function cityDot(cityId) {
  return el('span', { class: 'city-dot', 'aria-hidden': 'true', style: `background:${destinationColor(cityId)}` });
}

function cityNoticeButton(city, onSelect) {
  const days = int(city.days);
  const label = CITY[city.id].name + (city.open ? ' verbinden' : ' öffnet');
  const countdown = city.open ? `${days} ${days === '1' ? 'Tag' : 'Tage'}` : `in ${days} ${days === '1' ? 'Tag' : 'Tagen'}`;
  return el('button', { class: 'btn city-notice', onclick: () => onSelect(city), 'aria-label': `${label}, ${countdown}` },
    cityDot(city.id), el('span', { class: 'city-notice-label' }, label),
    el('b', { class: 'city-countdown' + (city.open ? ' due' : '') }, icon('clock', 14), countdown));
}

export function valueChart(history, compact = false) {
  const samples = compact ? history.slice(-8) : history;
  const values = samples.map(({ value }) => value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = Math.max(1, high - low);
  return el('div', { class: compact ? 'value-chart compact' : 'value-chart',
    'aria-hidden': compact ? 'true' : undefined, role: compact ? undefined : 'img',
    'aria-label': compact ? undefined : 'Unternehmenswert je Woche. Von ' + money(values[0]) + ' auf ' + money(values.at(-1)) },
  ...samples.map(({ week, value }) => el('i', { style: 'height:' + (high === low ? 50 : 15 + 85 * (value - low) / range) + '%',
    title: compact ? undefined : 'Woche ' + week + ' · ' + money(value) })));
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
    el('div', { class: 'hud-title' }, GAME.title, el('span', { class: 'hud-ver' }, ` v${GAME.version}`)),
    el('div', { class: 'hud-resources' }, resources),
    el('div', { class: 'hud-right' },
      el('button', { class: 'btn report-btn', id: 'report-btn', 'aria-label': 'Monatsbilanz', onclick: () => handlers.onReport?.() }, icon('chart'), el('span', { class: 'dot' })),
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
  root.append(fleet, hint);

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
  let sideKey = '';

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast', role: 'status' });
  const weekBand = el('div', { class: 'week-band' });
  const dev = el('div', { class: 'dev card hidden', style: 'position:absolute;right:14px;bottom:14px;padding:8px 12px;pointer-events:none' });
  root.append(toast, weekBand, dev);
  let bandTimer = 0;
  let toastTimer = 0;
  let toastCityId;
  function showToast(text, { cityId } = {}) {
    toastCityId = cityId;
    toast.classList.toggle('city-toast', Boolean(cityId));
    toast.replaceChildren(...(cityId ? [cityDot(cityId)] : []), text);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      toastCityId = undefined;
    }, 2400);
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
          el('p', {}, 'Starte zwischen Berlin und Paris. Im freien Spiel baust du dein Netz über Europa.'),
          ...(started ? [el('p', { class: 'home-progress' }, progress)] : [])),
        el('div', { class: 'home-actions' },
          ...(canResume ? [menuButton('Weiterspielen', closeModal, true)] : []),
          menuButton('Kampagne', openScenarios, !canResume),
          menuButton('Freies Spiel', () => confirmNewGame('free')),
          menuButton('Anleitung', openHelp),
          menuButton('Einstellungen', openSettings))),
    );
    modal.firstElementChild.classList.add('home-panel');
  }

  function chooseProfile(mode) {
    const profiles = ['lowCost', 'premium'].map(id => ({ id, ...profileForecast(mode, id) }));
    const signed = change => `${change > 0 ? '+' : change < 0 ? '−' : ''}${int(Math.abs(change))} %`;
    const result = value => el('dd', { class: value < 0 ? 'quote-loss' : 'quote-gain' }, money(value));
    const cards = profiles.map(({ id, price, demand, seats, profit, secondPlane, outlook }) => {
      const profile = CONFIG.profiles[id];
      const change = Math.round(outlook.demandChange);
      const potential = Math.round(outlook.potentialChange);
      const effect = change === 0 ? 'Nachfrage im Startnetz unverändert' : `Nachfrage durch Ruf ${signed(change)}`;
      return el('section', {},
        el('h3', {}, profile.name),
        el('p', { class: 'profile-advantage' }, icon(id === 'lowCost' ? 'pax' : 'cash', 18),
          id === 'lowCost' ? 'Mehr Buchungen' : 'Mehr Erlös je Ticket'),
        el('dl', {},
          el('dt', {}, 'Ticketpreis'), el('dd', {}, int(price) + ' €'),
          el('dt', {}, 'Direktnachfrage / Wo.'), el('dd', {}, int(demand)),
          el('dt', {}, 'Sitze mit 1 Flugzeug / Wo.'), el('dd', {}, int(seats)),
          el('dt', {}, 'Ergebnis mit 1 Flugzeug / Wo.'), result(profit),
          ...(secondPlane ? [el('dt', {}, 'Mit 2 Flugzeugen / Wo.'), result(secondPlane.profit)] : [])),
        el('div', { class: 'profile-outlook' },
          el('b', {}, `Nach ${CONFIG.profilePreviewWeeks} Wochen mit 1 Flugzeug`),
          el('div', {}, 'Ruf ', el('strong', {}, `${int(outlook.startReputation)} → ${int(outlook.reputation)}`)),
          el('progress', { max: CONFIG.reputation.max, value: outlook.reputation, 'aria-label': `Ruf nach ${CONFIG.profilePreviewWeeks} Wochen` }),
          el('span', {}, effect),
          change !== potential ? el('small', {}, `${signed(potential)} ohne Startlimit`) : null),
        menuButton(profile.name + ' starten', () => {
          closeModal();
          handlers.onNewGame(mode, id);
        }, true));
    });
    const { a, b, type, secondPlane } = profiles[0];
    showMenuPanel(el('h2', {}, 'Airline-Profil wählen'),
      el('p', { class: 'muted' }, `${CITY[a].name} – ${CITY[b].name} mit ${CONFIG.planes[type].name}. Schätzung zum Standardpreis ohne Verwaltungskosten.`),
      secondPlane ? el('p', { class: 'muted profile-cost' }, `Zweites Flugzeug kostet ${money(secondPlane.cost)}.`) : null,
      el('div', { class: 'profile-cards' }, ...cards), menuButton('Abbrechen', openMenu));
    modal.firstElementChild.classList.add('decision-panel');
  }

  function confirmNewGame(mode) {
    const { canResume } = handlers.sessionInfo();
    if (!canResume) { chooseProfile(mode); return; }
    showMenuPanel(
      el('h2', {}, mode === 'free' ? 'Freies Spiel beginnen?' : 'Kapitel beginnen?'),
      el('p', {}, 'Der aktuelle Spielstand wird ersetzt.'),
      menuButton('Profil wählen', () => chooseProfile(mode), true),
      menuButton('Abbrechen', openMenu),
    );
  }

  function openScenarios() {
    const { unlockedScenario } = handlers.sessionInfo();
    const choices = Object.entries(CONFIG.scenarios).map(([mode, { name, days, secondsPerDay, passengers, passengerLabel = 'Passagiere', valueTarget, intro, chapter }], index) =>
      el('section', { class: index <= unlockedScenario ? 'chapter-ready' : 'chapter-locked' },
        el('div', { class: 'chapter-label' }, icon(index <= unlockedScenario ? 'plane' : 'lock', 16),
          'Kapitel ' + (index + 1) + ' · ' + chapter.title),
        el('h3', {}, name),
        el('p', {}, intro),
        el('p', { class: 'chapter-tools' }, chapter.tools),
        el('p', { class: 'muted' }, 'Ca. ' + Math.round(days * (secondsPerDay ?? CONFIG.time.secondsPerDay) / CONFIG.scenarioOpening.secondsPerMinute) + ' Min. bei 1×'),
        el('ul', { class: 'scenario-targets' }, ...passengers.map((count, index) =>
          el('li', {}, (index + 1) + ' ' + (index ? 'Sterne' : 'Stern') + ' · ' + int(count) + ' ' + passengerLabel,
            index === passengers.length - 1 && valueTarget ? el('small', {}, ' + ' + money(valueTarget) + ' Unternehmenswert') : null))),
        index <= unlockedScenario
          ? menuButton(name + ' spielen', () => confirmNewGame(mode), true)
          : el('p', { class: 'muted scenario-lock' }, 'Erreiche im vorigen Kapitel einen Stern.')));
    showMenuPanel(el('h2', {}, 'Kampagne'), el('div', { class: 'scenario-select' }, ...choices), menuButton('Zurück', openMenu));
    modal.firstElementChild.classList.add('scenario-panel');
  }

  function openSettings() {
    const { started } = handlers.sessionInfo();
    showMenuPanel(
      el('h2', {}, 'Einstellungen'),
      started ? menuButton('Tutorial neu starten', () => { closeModal(); handlers.onTutorialRestart(); }) : null,
      started ? menuButton('Spielstand exportieren', openExport) : null,
      menuButton('Spielstand importieren', openImport),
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

  let lastResources = '';
  let lastFleet = '';
  let lastHint = '';

  return {
    openMenu,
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
      if (!visible) return;
      const heading = `Erste Route · ${index + 1} / ${total}`;
      if (guideTitle.textContent !== heading) guideTitle.textContent = heading;
      if (guideText.textContent !== text) guideText.textContent = text;
      guideNext.hidden = !canContinue;
    },
    /** Items: [iconName, value, className?]. Only touches the DOM on change. */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return;
      lastResources = key;
      resources.replaceChildren(...items.map(([ico, value, cls, detail]) => {
        const content = [ico ? icon(ico) : null, el('b', {}, String(value))];
        const className = `res ${cls ?? ''}`;
        if (ico === 'chart') {
          return el('button', { class: className + ' resource-button', 'aria-label': 'Unternehmenswert ' + value,
            onclick: handlers.onCompany },
          ...content, valueChart(detail, true));
        }
        if (ico === 'cash') {
          const weeks = detail;
          const atRisk = weeks !== null;
          const warning = !atRisk ? '' : ' · Pleite droht in ' + weeks + (weeks === 1 ? ' Woche' : ' Wochen');
          return el('button', { class: className + ' resource-button finance-button' + (atRisk ? ' at-risk' : ''),
            'aria-label': 'Finanzen · Kasse ' + value + warning, onclick: handlers.onFinance }, ...content,
          atRisk ? el('span', { class: 'finance-count', 'aria-hidden': 'true' }, `Pleite in ${weeks} Wo.`) : null,
          atRisk ? el('span', { class: 'finance-chevron', 'aria-hidden': 'true' }, '›') : null);
        }
        if (ico === 'rep') {
          return el('button', { class: className + ' resource-button',
            'aria-label': 'Reputation ' + value, onclick: handlers.onReputation }, ...content);
        }
        return el('span', { class: className }, ...content);
      }));
    },
    setScenario(progress, minute, city, rival) {
      if (arrivalCoveredByNotice(city, toastCityId)) {
        toast.classList.remove('show');
        toast.replaceChildren();
        clearTimeout(toastTimer);
        toastCityId = undefined;
      }
      const key = JSON.stringify([progress, minute, city, rival]);
      if (objectiveKey === key) return;
      objectiveKey = key;
      objective.classList.toggle('hidden', !progress && !city && !rival);
      objective.classList.toggle('with-rival', Boolean(rival));
      objective.classList.toggle('with-city', Boolean(city));
      objective.classList.toggle('with-goals', Boolean(progress));
      objective.classList.toggle('with-value', Boolean(progress?.valueTarget));
      objective.classList.toggle('with-atlantic', Boolean(progress?.passengerLabel));
      const opening = Boolean(progress) && Number.isInteger(minute);
      objective.classList.toggle('opening', opening);
      const notice = city ? cityNoticeButton(city, handlers.onCityNotice) : null;
      const arrival = rival ? el('button', { class: 'btn rival-notice', onclick: () => handlers.onRivalNotice(rival) },
        icon('plane', 17), el('span', { class: 'rival-notice-route' }, el('strong', {}, CONFIG.competition.name + ' plant'),
          `${CITY[rival.a].name}–${CITY[rival.b].name}`),
        el('b', { class: 'rival-countdown' }, rival.weeks === 1 ? 'In 1 Woche' : `In ${int(rival.weeks)} Wochen`)) : null;
      if (!progress) {
        objective.replaceChildren(...[notice, arrival].filter(Boolean));
        return;
      }
      const { name, delivered, remaining, stars, targets, passengerLabel = 'Passagiere', advice } = progress;
      const { value, valueTarget } = progress;
      const target = targets[stars] ?? targets.at(-1);
      const details = [
        el('div', { class: 'objective-heading' }, el('strong', {}, name),
          el('span', {}, remaining === 1 ? '1 Tag übrig' : int(remaining) + ' Tage übrig')),
        el('div', { class: 'objective-summary' },
          el('span', {}, int(delivered) + ' / ' + int(target) + ' ' + passengerLabel),
          el('span', { class: 'objective-stars', 'aria-label': stars + ' von ' + targets.length + ' Sternen' },
            ...targets.map((_, i) => el('span', { class: i < stars ? 'earned' : '', 'aria-hidden': 'true' }, icon('star', 16))))),
        el('progress', { max: target, value: delivered, 'aria-label': 'Fortschritt zum Sternziel' }),
        valueTarget ? el('p', { class: 'value-objective' }, '3. Stern · ' + money(value) + ' / ' + money(valueTarget)) : null,
        advice ? el('p', { class: 'value-objective' }, advice) : null,
        opening ? el('div', { class: 'opening-meter' },
          el('span', {}, 'Ruhiger Start · ' + (minute + 1) + ' / ' + CONFIG.scenarioOpening.minutes + ' Min.'),
          el('span', { class: 'opening-ticks', 'aria-hidden': 'true' },
            ...Array.from({ length: CONFIG.scenarioOpening.minutes }, (_, index) =>
              el('i', { class: index <= minute ? 'current' : '' })))) : null,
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
