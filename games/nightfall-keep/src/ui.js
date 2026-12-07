// DOM HUD + menus. Large touch targets, German texts.
import { menuArt } from './menu-art.js';
import { citadelGuide } from './tutorial.js';
import { THEME } from './theme.js';
import { buildingSpriteName, drawBuildingSprite, loadSprite, spriteReady, terrainSpriteNames } from './sprites.js';
import { archerBow, synergyText } from './drawing.js';
import { GAME, CONFIG } from './config.js';
import { castleProjectLevel, lastNight } from './sim/campaign.js';
import { endlessPressure, waveTotal } from './sim/waves.js';
import { buildOptions, conquestBenefits, conquestInfo, conquestNight } from './sim/actions.js';
import { synergyBonus } from './sim/synergies.js';
import { siteNeed, siteRule, terrainOf } from './sim/terrain.js';
import { councilReason, hasDecree, trapCooldownFactor } from './sim/council.js';
import { councilForecast } from './sim/council-forecast.js';
import { buildCostOf, buildRequirement, rebuildCostOf, refitCostOf, maxHpOf, buildingDef, isFrontier, upgradeOptions } from './sim/rules.js';

const councilIcons = {
  tax: '🪙', trade: '↔', treasury: '♜', charter: '📜',
  armory: '⚔', guard: '🛡', volleys: '➶', drill: '⚑',
  blessing: '✚', spring: '◈', embers: '♨', reservoir: '✦',
};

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

function castleHistoryChart(history) {
  if (!history?.length) return null;
  const bars = history.map(({ night, hp, maxHp }) => {
    const damage = Math.ceil(maxHp - hp);
    return el('li', { 'aria-label': `Nacht ${night}, ${fmt(Math.ceil(hp))} von ${fmt(maxHp)} Burg-LP` },
      el('span', { class: damage ? 'history-damage' : 'history-intact', 'aria-hidden': 'true' }, damage ? '−' + fmt(damage) : '✓'),
      el('span', { class: 'history-track', 'aria-hidden': 'true' },
        el('span', { style: `height:${100 * hp / maxHp}%` })),
      el('span', { 'aria-hidden': 'true' }, fmt(night)));
  });
  return el('section', { class: 'report-history' },
    el('h3', {}, 'Burg-LP der letzten Nächte'),
    el('ol', { 'aria-label': 'Nächte und Burg-LP vor Reparatur' }, ...bars));
}

function terrainIcon(type, fallback) {
  const badge = el('span', { class: 'terrain-icon' }, fallback);
  const name = terrainSpriteNames[type];
  if (name) {
    const image = loadSprite(name);
    const paint = () => {
      if (image.complete && image.naturalWidth) badge.replaceChildren(el('img', { src: image.src, alt: '' }));
    };
    if (image.complete && image.naturalWidth) paint();
    else spriteReady(name).then(() => { if (badge.isConnected) paint(); });
  }
  return badge;
}

export function createUI(root, handlers) {
  // --- Top bar -------------------------------------------------------------
  const resPill = el('div', { class: 'pill' });
  const progress = el('progress', { class: 'campaign-progress', 'aria-label': 'Überstandene Nächte' });
  const resources = el('div', { class: 'hud-resources', id: 'hud-resources' }, resPill, progress);
  const objective = el('p', { class: 'campaign-objective hidden' });
  const hint = el('p', { class: 'hint hidden' });
  const strategy = el('div', { class: 'hud-strategy pill hidden' }, objective, hint);
  const speedButtons = [0, 1, 2, 3].map((s) =>
    el('button', { class: 'btn speed', 'data-speed': s, onclick: () => handlers.onSpeed(s) },
      s === 0 ? '❚❚' : `${s}×`));
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-title pill' }, GAME.title, el('span', { class: 'hud-ver' }, `v${GAME.version}`)),
    resources, strategy,
    el('div', { class: 'hud-right' }, ...speedButtons,
      el('button', { class: 'btn', onclick: () => openMenu() }, '☰')),
  );
  root.append(bar);
  let hudBottom = bar.getBoundingClientRect().bottom;
  new ResizeObserver(() => { hudBottom = bar.getBoundingClientRect().bottom; }).observe(bar);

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
  let modalLocked = false;
  function openModalPanel(panel) {
    modalLocked = false;
    const wasClosed = modal.classList.contains('hidden');
    modal.replaceChildren(panel);
    modal.classList.remove('hidden');
    if (wasClosed) handlers.onModal?.(true);
  }
  function openModal(...content) {
    openModalPanel(el('div', { class: 'panel' }, ...content));
  }
  function closeModal() {
    if (modal.classList.contains('hidden')) return;
    modalLocked = false;
    modal.classList.add('hidden');
    handlers.onModal?.(false);
  }
  modal.addEventListener('pointerdown', (e) => { if (e.target === modal && !modalLocked) closeModal(); });

  let chosenDifficulty;
  const menuButton = (label, onclick, accent = false) =>
    el('button', { class: accent ? 'btn wide accent' : 'btn wide', onclick }, label);

  function showMenuPanel(...content) {
    openModal(...content.filter(Boolean));
    modalLocked = true;
  }

  function openMenu() {
    const { started, canResume, difficulty, progress } = handlers.sessionInfo();
    chosenDifficulty ??= difficulty;
    showMenuPanel(
      el('div', { class: 'home-layout' },
        el('div', { class: 'home-intro' },
          el('h1', {}, GAME.title),
          menuArt(undefined, { showRealm: true }),
          el('p', {}, 'Baue dein Reich am Tag. Sieh nachts, ob deine Verteidigung hält.'),
          ...(started ? [el('p', { class: 'home-progress' }, progress)] : [])),
        el('div', { class: 'home-actions' },
          ...(canResume ? [menuButton('Weiterspielen', closeModal, true)] : []),
          menuButton('Kampagne', openCampaigns, !canResume),
          menuButton('Endlos', () => confirmNewGame(false, 'endless')),
          menuButton('Schwierigkeit wählen', openDifficulty),
          menuButton('Anleitung', openHelp),
          menuButton('Einstellungen', openSettings))),
    );
    modal.firstElementChild.classList.add('home-panel');
  }

  function openCampaigns() {
    const { records, citadelUnlocked } = handlers.sessionInfo();
    showMenuPanel(
      el('h2', {}, 'Kampagne'),
      el('div', { class: 'campaign-choices' }, ...['graupass', 'short', 'citadel'].map((id) => {
        const choice = CONFIG.campaigns[id];
        const stars = records[id + ':' + chosenDifficulty] ?? 0;
        const locked = id === 'citadel' && !citadelUnlocked;
        return el('section', {},
          menuArt(id === 'citadel' && !locked ? 'won' : undefined, { castleName: id === 'citadel' ? 'keep-castle-3' : undefined }),
          el('h3', {}, choice.name),
          el('p', {}, choice.objective),
          ...(choice.startingGoldBonus ? [el('p', { class: 'muted' }, '+' + choice.startingGoldBonus + ' Gold zum Start')] : []),
          ...(stars ? [el('p', { class: 'campaign-card-stars', 'aria-label': stars + ' von 3 Sternen' },
            '★'.repeat(stars) + '☆'.repeat(3 - stars))] : []),
          locked ? el('p', { class: 'campaign-locked' }, '🔒 Schließe zuerst das Kronland-Tutorial ab.')
            : menuButton(choice.name + ' spielen', () => confirmNewGame(false, id), true));
      })),
      menuButton('Zurück', openMenu),
    );
    modal.firstElementChild.classList.add('campaign-panel');
  }

  function confirmNewGame(restartGuide, campaign = 'short') {
    const { canResume } = handlers.sessionInfo();
    const difficulty = chosenDifficulty;
    function launch() {
      closeModal();
      if (restartGuide) handlers.onGuideRestart(difficulty);
      else handlers.onNewGame(difficulty, campaign);
    }
    if (!canResume) { launch(); return; }
    showMenuPanel(
      el('h2', {}, restartGuide ? 'Tutorial neu starten?' : CONFIG.campaigns[campaign].name + ' beginnen?'),
      el('p', {}, 'Der aktuelle Spielstand wird ersetzt.'),
      menuButton('Neu starten', launch, true),
      menuButton('Abbrechen', openMenu),
    );
  }

  function openDifficulty() {
    showMenuPanel(
      el('h2', {}, 'Schwierigkeit'),
      el('p', {}, 'Wähle die Schwierigkeit für dein nächstes Spiel.'),
      ...Object.entries(CONFIG.difficulty).map(([id, profile]) =>
        menuButton(profile.name + ' · ' + profile.desc, () => { chosenDifficulty = id; openMenu(); }, chosenDifficulty === id)),
      menuButton('Zurück', openMenu),
    );
  }

  function openSettings() {
    const { started } = handlers.sessionInfo();
    showMenuPanel(
      el('h2', {}, 'Einstellungen'),
      menuButton(handlers.tipsEnabled() ? 'Tipps ausschalten' : 'Tipps einschalten', () => {
        handlers.onTips();
        openSettings();
      }),
      menuButton('Tutorial neu starten', () => confirmNewGame(true)),
      started ? menuButton('Spielstand exportieren', openExport) : null,
      menuButton('Spielstand importieren', openImport),
      menuButton(handlers.debugEnabled() ? 'FPS-Anzeige ausschalten' : 'FPS-Anzeige einschalten', () => {
        handlers.onToggleDebug();
        openSettings();
      }),
      menuButton('Zurück', openMenu),
    );
  }

  function openHelp() {
    showMenuPanel(
      el('h2', {}, 'So spielst du'),
      el('p', {}, 'Baue tagsüber Häuser, Türme und Mauern. Die Pfeile zeigen die nächste Angriffsrichtung.'),
      el('p', {}, 'Tippe auf „Nacht starten“. Türme und Truppen kämpfen selbst. Du kannst zusehen oder die Nacht überspringen. Feuerfallen baust du am Tag.'),
      el('p', {}, 'Baue eine Kaserne und erobere Regionen. Beschließe im Kronrat, wie du dein Reich stärkst.'),
      menuButton('Gegner anzeigen', showEnemies),
      menuButton('Zurück', openMenu),
    );
  }

  function showEnemies() {
    const roster = Object.values(CONFIG.enemies).map((enemy) =>
      el('article', { class: 'enemy-note' }, el('strong', {}, enemy.name), el('p', {}, enemy.desc)));
    showMenuPanel(el('h2', {}, 'Gegner'), el('div', { class: 'enemy-list' }, ...roster), menuButton('Zurück', openHelp));
    modal.firstElementChild.classList.add('enemy-panel');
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

  // --- Bottom-right main action -------------------------------------------
  const mainBtn = el('button', { class: 'btn main-action', onclick: () => handlers.onMainAction() }, '');
  const councilBtn = el('button', { class: 'btn council-open hidden', onclick: handlers.onCouncil }, 'Kronrat');
  const constructionBtn = el('button', { class: 'btn construction-open hidden', onclick: handlers.onConstruction }, 'Bauen');
  const reportBtn = el('button', { class: 'btn report-open hidden', onclick: handlers.onNightReport }, 'Morgenbilanz');
  const attackEdges = el('ul', { class: 'attack-edges hidden', 'aria-label': 'Angriffswege außerhalb des Sichtfelds' });
  root.append(mainBtn, councilBtn, constructionBtn, reportBtn, attackEdges);

  const summary = el('div', { class: 'night-summary hidden' });
  const summaryProgress = el('progress', { max: CONFIG.nights.summarySeconds, 'aria-label': 'Verbleibende Zusammenfassung' });
  root.append(summary);

  function showNightSummary(report, phase) {
    const title = el('h2', {}, 'Nacht ' + report.night + ' im Überblick');
    const art = menuArt(phase === 'lost' ? 'lost' : undefined);
    summaryProgress.value = 0;
    summary.replaceChildren(el('section', { class: 'panel', 'aria-label': 'Nachtzusammenfassung' },
      title, art,
      el('p', { class: 'summary-outcome' }, phase === 'lost' ? 'Die Burg ist gefallen.' : 'Die Burg hält stand.'),
      el('div', { class: 'summary-numbers' },
        el('span', {}, '⚔ ', el('b', {}, fmt(report.kills)), ' Gegner besiegt'),
        el('span', {}, '🏰 ', el('b', {}, fmt(report.castleDamage)), ' Burg-LP verloren')),
      summaryProgress));
    summary.classList.remove('hidden');
  }

  function closeNightSummary() {
    summary.classList.add('hidden');
  }

  function reportIncome(report) {
    if (!report.income) return null;
    const names = { keep: 'Burg', houses: 'Häuser', workplaces: 'Weitere Gebäude', council: 'Kronrat' };
    const sources = Object.entries(report.incomeSources ?? {}).filter(([, amount]) => amount > 0);
    return el('section', { class: 'report-income', 'aria-label': 'Einkommen am Morgen' },
      el('strong', {}, '🪙 ' + fmt(report.income) + ' Gold erhalten'),
      ...(sources.length ? [
        el('div', { class: 'report-income-bar', 'aria-hidden': 'true' }, ...sources.map(([source, amount]) =>
          el('span', { class: 'income-' + source, style: 'flex-grow:' + amount }))),
        el('ul', { class: 'report-income-key' }, ...sources.map(([source, amount]) =>
          el('li', {}, el('span', { class: 'income-' + source, 'aria-hidden': 'true' }),
            names[source] + ' +' + fmt(amount)))),
      ] : []));
  }

  function reportRegions(state, regions) {
    if (!regions.length) return null;
    return el('section', { class: 'report-expansion' },
      el('h3', {}, 'Eroberung planen'),
      el('div', {}, ...regions.map(region => {
        const info = conquestInfo(state, region);
        const benefit = conquestBenefits(state, region);
        const feature = CONFIG.features[region.feature];
        const [before, after] = region.feature === 'forest' ? benefit.palisadeCost : benefit.palisadeHp;
        const details = region.feature === 'forest'
          ? 'Palisade ' + fmt(before) + ' → ' + fmt(after) + ' Gold'
          : 'Palisade ' + fmt(before) + ' → ' + fmt(after) + ' LP';
        return el('button', { class: 'btn', onclick: () => { closeModal(); handlers.onPreviewRegion(region.id); } },
          buildingIcon(benefit.building, CONFIG.buildings[benefit.building]),
          el('span', { class: 'report-region-copy' },
            el('b', {}, feature.icon + ' ' + region.name),
            el('span', {}, fmt(info.cost.gold) + ' Gold · ' + fmt(info.cost.troops) + ' Truppen'),
            el('small', {}, '🪙 +' + fmt(info.loot) + ' Gold Beute'),
            el('small', {}, details + ' mit ' + CONFIG.buildings[benefit.building].name)));
      })));
  }

  function reportDamage(report) {
    const buildings = report.damagedBuildings;
    if (!buildings?.length) {
      return el('p', {}, report.strongest ? 'Meiste Schäden aus ' + report.strongest + ' · ' + fmt(report.damage) + ' LP'
        : report.seconds === undefined ? 'Die frühere Bilanz enthält Einkommen und Ruinen.'
          : report.troopsLost ? 'Burg und Gebäude blieben unbeschädigt.' : 'Keine Verluste.');
    }
    const rows = buildings.map(({ type, name, direction, damage, ruined, multipleDirections }) => {
      const label = multipleDirections && direction ? `${name} · vor allem aus ${direction}`
        : direction ? `${direction} · ${name}` : name;
      return el('li', {}, el('span', {}, CONFIG.buildings[type].icon + ' ' + label),
        el('b', {}, ruined ? 'Zerstört' : '−' + fmt(Math.ceil(damage)) + ' LP'));
    });
    const extra = rows.slice(2);
    return el('section', { class: 'report-damage' },
      el('h3', {}, report.buildingHitsPartial ? 'Gebäudeschäden seit dem Laden' : 'Gebäudeschäden'),
      el('ul', {}, ...rows.slice(0, 2)),
      ...(extra.length ? [el('details', {},
        el('summary', {}, `+ ${fmt(extra.length)} weitere Gebäudeschäden`),
        el('ul', {}, ...extra))] : []));
  }

  function showNightReport(report, { advice = '', back = null, regions = [], state = null } = {}) {
    if (!report) return;
    const rows = [
      ['Besiegte Gegner', report.kills],
      ['Verlorene Gebäude', report.buildingsLost],
      ['Verlorene Truppen', report.troopsLost],
      ['Ruinen im Reich', report.ruins],
      ['Feuerfallen ausgelöst', report.trapTriggers],
      ['Treffer durch Feuerfallen', report.trapHits],
      ['Durch Feuerfallen besiegt', report.trapKills],
    ].filter(([, value]) => value > 0);
    const walls = (report.wallsHeld ?? 0) + (report.wallsLost ?? 0);
    const castleIntact = report.castleDamage === 0;
    const castleLoss = report.castleDamage ? ' · −' + fmt(report.castleDamage) + ' LP' : '';
    const castlePoints = fmt(Math.ceil(report.castleHp)) + ' / ' + fmt(report.castleMaxHp);
    const income = reportIncome(report);
    const expansion = reportRegions(state, regions);
    const history = castleHistoryChart(state?.castleHistory);
    const title = (report.castleHp === 0 ? 'Nachtbilanz · Nacht ' : 'Morgenbilanz · Nacht ') + report.night;
    const body = el('div', { class: 'report-body' },
      ...(income ? [income] : []),
      ...(report.castleMaxHp ? [el('div', { class: 'report-castle' },
        castleIntact ? el('b', { class: 'report-safe' }, '✓ Burg unversehrt · ' + castlePoints + ' LP')
          : el('b', {}, '🏰 ' + castlePoints + ' Burg-LP vor Reparatur' + castleLoss),
        el('meter', { min: 0, max: report.castleMaxHp, value: report.castleHp, 'aria-label': 'Burg-LP vor Reparatur' }))] : []),
      ...(history ? [history] : []),
      ...(walls ? [el('div', { class: 'report-castle' },
        el('b', {}, '🛡 ' + fmt(report.wallsHeld) + ' / ' + fmt(walls) + ' Straßensperren intakt'),
        el('meter', { class: 'report-walls', min: 0, max: walls, value: report.wallsHeld,
          'aria-label': 'Intakte Straßensperren am Ende der Nacht' }))] : []),
      ...(rows.length ? [el('dl', { class: 'night-report' },
        ...rows.flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, fmt(value))]))] : []),
      reportDamage(report),
      ...(report.trapsPrepared && !report.trapTriggers ? [el('p', { class: 'muted' }, 'Keine Feuerfalle ausgelöst.')] : []),
      ...(advice ? [el('p', { class: 'muted' }, advice)] : []),
      ...(expansion ? [expansion] : []));
    openModalPanel(el('div', {
      class: 'panel report-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'night-report-title',
    },
      el('header', { class: 'report-header' }, el('h2', { id: 'night-report-title' }, title)),
      body,
      el('footer', { class: 'report-actions' }, menuButton(back ? 'Zum Ergebnis' : 'Weiterbauen', back ?? closeModal, true))));
  }

  function showCouncil(state) {
    const branches = CONFIG.council.branches.map(({ name, nodes }) =>
      el('section', { class: 'council-branch' }, el('h3', {}, name),
        ...nodes.map((id) => {
          const { name: title, cost, desc, requires } = CONFIG.council.nodes[id];
          const bought = hasDecree(state, id);
          const locked = requires && !hasDecree(state, requires);
          const reason = councilReason(state, id);
          const price = cost + ' ' + (cost === 1 ? 'Kronpunkt' : 'Kronpunkte');
          const label = bought ? 'Beschlossen' : reason ? price : 'Beschließen · ' + price;
          const action = el('button', { class: 'btn wide', 'aria-label': title + ' · ' + label,
            onclick: () => handlers.onBuyDecree(id) }, label, ...(reason && !bought ? [el('small', {}, reason)] : []));
          action.disabled = Boolean(reason);
          const effects = councilForecast(state, id);
          return el('article', { class: 'council-node' + (bought ? ' bought' : locked ? ' locked' : '') },
            el('h4', {}, el('span', { class: 'council-icon', 'aria-hidden': 'true' }, councilIcons[id]), title,
              ...(locked ? [el('span', { class: 'council-lock', 'aria-hidden': 'true' }, '🔒')] : [])),
            el('dl', { class: 'council-effects' }, ...effects.map(({ label, before, after, unit }) =>
              el('div', {}, el('dt', {}, label), el('dd', {}, `${bought ? '' : fmt(before) + ' → '}${fmt(after)}${unit ? ' ' + unit : ''}`)))),
            ...(['blessing', 'guard', 'armory'].includes(id) ? [el('p', {}, desc)] : []),
            action);
        })));
    openModal(
      el('h2', {}, 'Kronrat'),
      el('div', { class: 'council-intro' }, el('b', {}, 'Kronpunkte verfügbar · ' + fmt(state.council.points)),
        el('p', {}, 'Mana lädt nachts. Der Burgsegen heilt damit automatisch.')),
      el('div', { class: 'council-tree' }, ...branches),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Schließen'),
    );
    modal.firstElementChild.classList.add('council-panel');
  }

  // --- Hint banner -------------------------------------------------------------

  // --- Slot sheet (day) ------------------------------------------------------
  const sheet = el('div', { class: 'sheet hidden' });
  root.append(sheet);

  function statLine(state, type, level, path, before = null) {
    const def = buildingDef(type, level, path);
    const parts = [];
    const compare = (from, to) => from == null || from === to ? fmt(to) : `${fmt(from)} → ${fmt(to)}`;
    const previous = before && buildingDef(type, before.level, before.path);
    if (def.income) parts.push(`+${compare(previous?.income, def.income)} Gold/Morgen`);
    if (type === 'barracks') {
      const { capPerBarracks, perMorning, hp, damage, reach } = CONFIG.troops;
      parts.push(`bis ${capPerBarracks} Truppen · +${perMorning} pro Morgen`);
      parts.push(`${compare(before && (previous.troopHp ?? hp), def.troopHp ?? hp)} Truppen-LP`);
      parts.push(`${compare(before && (previous.troopDamage ?? damage), def.troopDamage ?? damage)} Schaden je Trupp`);
      if (def.troopReach || previous?.troopReach) parts.push(`Reichweite ${compare(before && (previous.troopReach ?? reach), def.troopReach ?? reach)}`);
      if (def.antiHeavy) parts.push(`${fmt(def.antiHeavy)}× Schaden gegen Reiter und Bosse`);
    }
    if (def.food) parts.push(`Nahrung für ${def.food} zusätzliche Truppen`);
    if (def.heal) parts.push(`+${def.heal} Truppen-LP/s`);
    if (def.splash) parts.push(`Flächenradius ${def.splash}`);
    if (def.burn) parts.push(`Brand: ${def.burn} Schaden/s für ${def.burnTime} s`);
    if (def.slow) parts.push(`Frost: −${Math.round(def.slow * 100)} % Tempo für ${def.slowTime} s`);
    if (def.thorns) parts.push(`${def.thorns} Schaden je gegnerischem Angriff`);
    if (def.pierceTargets) parts.push(`Durchschlag: +${def.pierceTargets} Ziele bis ${def.pierce}`);
    if (def.upgradeFactor) parts.push(`−${Math.round((1 - def.upgradeFactor) * 100)} % Upgradekosten`);
    if (def.wallCostFactor) parts.push(`−${Math.round((1 - def.wallCostFactor) * 100)} % Baukosten für Straßensperren`);
    if (def.wallHpFactor) parts.push(`+${Math.round((def.wallHpFactor - 1) * 100)} % Mauer-LP`);
    if (def.castleHpFactor) parts.push(`+${Math.round((def.castleHpFactor - 1) * 100)} % Burg-LP`);
    if (def.range) parts.push(`${def.damage} Schaden alle ${fmt(def.interval)} s · Reichweite ${fmt(def.range)}`);
    if (def.blastRadius) parts.push(`${def.damage} Schaden im Kreis · Radius ${def.blastRadius} · ${def.charges} Ladungen · ${fmt(def.cooldown * trapCooldownFactor(state))} s Abklingzeit`);
    if (def.guardDamage) parts.push(`+${def.guardDamage} Schaden je Treffer für Truppen im markierten Umkreis`);
    parts.push(`${compare(before?.maxHp, maxHpOf(state, type, level, path))} LP`);
    return parts.join(' · ');
  }

  function buildSheet(title, ...body) {
    const close = el('button', { class: 'btn sheet-close', onclick: handlers.onCloseSlot, 'aria-label': 'Schließen' }, '✕');
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden');
  }

  function buildingIcon(type, def, path = null) {
    const badge = el('canvas', { class: 'building-icon', width: 96, height: 96, 'aria-hidden': 'true' });
    const context = badge.getContext('2d');
    function paint() {
      context.clearRect(0, 0, 96, 96);
      if (drawBuildingSprite(context, type, path, 48, 48, 94)) return;
      if (type === 'archer') archerBow(context, 48, 48, 52);
      else {
        context.fillStyle = THEME.ui.text;
        context.font = `700 52px ${THEME.font}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(def.icon, 48, 51);
      }
    }
    const names = new Set([buildingSpriteName(type, path), buildingSpriteName(type)]);
    for (const name of names) {
      if (name) spriteReady(name).then(() => { if (badge.isConnected) paint(); });
    }
    paint();
    return badge;
  }

  function buildingChips(state, type, def) {
    const hp = ['♥', fmt(maxHpOf(state, type)) + ' LP'];
    if (def.range) return [['⚔', fmt(def.damage) + ' Schaden'], ['◎', fmt(def.range) + ' Reichweite']];
    if (def.blastRadius) return [['⚔', fmt(def.damage) + ' Schaden'], ['◎', fmt(def.blastRadius) + ' Radius']];
    if (type === 'barracks') return [['🛡', 'Bis ' + fmt(CONFIG.troops.capPerBarracks) + ' Truppen'], ['↗', '+' + CONFIG.troops.perMorning + '/Morgen']];
    if (def.income) return [['🪙', '+' + fmt(def.income) + ' Gold/Morgen'], hp];
    if (def.food) return [['♧', '+' + fmt(def.food) + ' Truppenplatz'], hp];
    if (def.guardDamage) return [['⚔', '+' + fmt(def.guardDamage) + ' je Treffer'], hp];
    return [hp];
  }

  function buildingCard(state, type, choose) {
    const def = CONFIG.buildings[type];
    const cost = buildCostOf(state, type);
    const requirement = buildRequirement(state, type);
    const attrs = { class: 'btn option building-option' + (state.gold < cost || requirement ? ' poor' : ''),
      'data-build': type, onclick: choose };
    if (requirement) attrs.disabled = '';
    return el('button', attrs, buildingIcon(type, def),
      el('span', { class: 'opt-text' },
        el('span', { class: 'opt-name' }, def.name),
        requirement ? el('span', { class: 'opt-stat' }, requirement)
          : el('span', { class: 'building-chips' }, ...buildingChips(state, type, def).map(([icon, label]) =>
            el('span', {}, el('i', { 'aria-hidden': 'true' }, icon), label)))),
      el('span', { class: 'opt-cost' }, fmt(cost) + ' Gold'));
  }

  function openConstruction(state) {
    // Terrain maps: lumber camp and mason stand freely at the forest or the rocks.
    const options = Object.entries(CONFIG.buildings).filter(([type, def]) => def.slot !== 'feature' || (terrainOf(state) && siteNeed(type)));
    buildSheet('Gebäude wählen', ...options.map(([type]) =>
      buildingCard(state, type, () => handlers.onPickBuilding(type))));
  }

  function openPlacement(state, placement) {
    const { type, slotId, preview, wallLine, links = [] } = placement;
    const def = CONFIG.buildings[type];
    const base = buildCostOf(state,type);
    const cost = wallLine?.cost ?? (slotId === null ? base : Math.ceil(base * CONFIG.placement.moveFactor));
    const synergy = state.campaign === 'classic' ? null : CONFIG.synergies.bonuses[type];
    const terrain = terrainOf(state);
    const instruction = def.slot === 'wall' ? 'Ziehe eine Mauer über Straßen oder tippe auf eine Straße.'
      : terrain ? 'Tippe auf freien Boden im Dorf. Grün heißt frei, Rot heißt blockiert.' : 'Tippe auf einen freien Ort in deinem Reich.';
    const rule = terrain && def.slot !== 'wall' ? siteRule(type) : null;
    const need = terrain ? siteNeed(type) : null;
    const ground = placement.ground;
    const groundLine = rule ? el('p', { class: 'opt-stat' + (ground?.active ? ' ground-on' : ' muted') },
      (ground?.active ? '✓ ' + rule.label + ' hier: +' : rule.label + ': +') + rule.amount(terrain) + ' ' + rule.unit)
      : need ? el('p', { class: 'opt-stat' }, 'Braucht einen Platz ' + need.label + '.') : null;
    buildSheet(def.name + (slotId === null ? ' bauen' : ' versetzen'),
      el('p', {}, wallLine ? 'Prüfe den Mauerzug. Ziehe neu, um ihn zu ändern.'
        : preview ? 'Prüfe die Vorschau. Tippe auf einen anderen Ort, um sie zu ändern.' : instruction),
      ...(placement.blocked ? [el('p', { class: 'opt-blocked' }, '✕ ' + placement.blocked.reason)] : []),
      ...(groundLine ? [groundLine] : []),
      el('p', { class: 'opt-desc' }, def.desc),
      el('p', { class: 'opt-stat' }, statLine(state, type)),
      ...(synergy ? [el('p', { class: 'opt-stat' }, 'Neben ' + CONFIG.buildings[synergy.neighbor].name
        + ' · ' + synergyText(synergy))] : []),
      ...(links.length ? [el('ul', { class: 'placement-links' }, ...links.map(({ beneficiary, rule }) =>
        el('li', {}, CONFIG.buildings[beneficiary].name + ' · ' + synergyText(rule))))] : []),
      preview ? menuButton('Bestätigen · ' + cost + ' Gold', handlers.onConfirmPlacement, true) : el('p', {}, cost + ' Gold'));
  }

  function openSlot(state, slot) {
    const title = slot.kind === 'wall' ? 'Straßenplatz'
      : slot.kind === 'feature' ? CONFIG.features[slot.feature].name : 'Bauplatz';
    const close = el('button', { class: 'btn sheet-close', onclick: () => handlers.onCloseSlot() }, '✕');
    const body = [];
    const b = slot.building;
    if (!b && buildOptions(slot).length === 0) {
      body.push(el('p', { class: 'muted' }, 'Diesen Platz kannst du in einer späteren Version nutzen.'));
    }
    if (!b) {
      for (const type of buildOptions(slot)) {
        body.push(buildingCard(state, type, () => handlers.onBuild(slot.id, type)));
      }
    } else {
      const def = buildingDef(b.type, b.level, b.path);
      const rule = CONFIG.synergies.bonuses[b.type];
      const supported = rule && !b.ruined && synergyBonus(state, slot, rule.effect);
      body.push(el('div', { class: 'info' },
        el('div', { class: 'building-summary' },
          b.ruined ? null : buildingIcon(b.type, def, b.path),
          el('b', { class: 'opt-name' }, `${def.name} · Stufe ${b.level}${b.ruined ? ' (Ruine)' : ''}`)),
        el('div', { class: 'opt-desc' }, def.desc),
        el('div', { class: 'opt-stat' }, statLine(state, b.type, b.level, b.path)),
        ...(supported ? [el('div', { class: 'opt-desc' }, synergyText(rule) + ' durch ' + CONFIG.buildings[rule.neighbor].name)] : [])));
      if (b.ruined) {
        const cost = rebuildCostOf(state, b.type, b.level, b.path);
        body.push(el('button', { class: `btn option${state.gold >= cost ? '' : ' poor'}`, onclick: () => handlers.onRebuild(slot.id) },
          el('span', { class: 'opt-icon' }, '⚒'),
          el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Wiederaufbauen'),
            el('span', { class: 'opt-desc' }, 'Ruinen bringen nichts, bis sie wieder stehen.')),
          el('span', { class: 'opt-cost' }, `🪙 ${cost}`)));
      } else {
        const options = upgradeOptions(state, b);
        if (b.level === 1 && options.length) body.push(el('p', { class: 'muted' }, 'Wähle einen Pfad für Stufe 2 und 3.'));
        for (const { path, level, def, cost } of options) {
          body.push(el('button', { class: `btn option upgrade-option${state.gold >= cost ? '' : ' poor'}`, onclick: () => handlers.onUpgrade(slot.id, path) },
            buildingIcon(b.type, def, path),
            el('span', { class: 'opt-text' },
              el('span', { class: 'opt-name' }, `${def.name} auf Stufe ${level} ausbauen`),
              el('span', { class: 'opt-desc' }, def.desc),
              el('span', { class: 'opt-stat' }, statLine(state, b.type, level, path, b))),
            el('span', { class: 'opt-cost' }, `🪙 ${fmt(cost)}`)));
        }
      }
    }
    if (b && state.phase === 'day' && !handlers.guiding()) {
      if (!b.ruined && slot.kind !== 'feature') body.push(menuButton('Versetzen',
        () => handlers.onPickBuilding(b.type, slot.id)));
      if (!b.ruined && b.level > 1) {
        const alternate = Object.keys(CONFIG.upgrades[b.type]).find(path => path !== b.path);
        if (alternate) {
          const def = buildingDef(b.type, b.level, alternate);
          const cost = refitCostOf(b, alternate);
          body.push(el('button', { class: `btn option upgrade-option${state.gold >= cost ? '' : ' poor'}`,
            onclick: () => handlers.onRefit(slot.id, alternate) },
            buildingIcon(b.type, def, alternate),
            el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Umrüsten auf ' + def.name),
              el('span', { class: 'opt-stat' }, statLine(state, b.type, b.level, alternate, b))),
            el('span', { class: 'opt-cost' }, `🪙 ${fmt(cost)}`)));
        }
      }
      const refund = b.ruined ? 0 : Math.floor(CONFIG.buildings[b.type].cost * CONFIG.placement.refundFactor);
      body.push(menuButton('Abreißen', () => showMenuPanel(
        el('h2', {}, 'Gebäude abreißen?'),
        el('p', {}, 'Du erhältst ' + refund + ' Gold.' + (b.type === 'barracks' ? ' Die Truppen verlassen dein Reich.' : '')),
        menuButton('Abriss bestätigen', () => { closeModal(); handlers.onDemolish(slot.id); }, true),
        menuButton('Abbrechen', closeModal),
      )));
    }
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden');
  }

  function closeSlot() { sheet.classList.add('hidden'); }

  function openRegion(state, region, guideHandoff) {
    const info = conquestInfo(state, region);
    const benefit = conquestBenefits(state, region);
    const f = region.feature ? CONFIG.features[region.feature] : null;
    const close = el('button', { class: 'btn sheet-close', onclick: () => handlers.onCloseSlot() }, '✕');
    const gain = (icon, label) => el('li', {}, el('span', { 'aria-hidden': 'true' }, icon), el('strong', {}, label));
    const approaches = info.nextApproaches.length;
    const front = info.completesRealm ? approaches + ' Angriffswege am Rand'
      : approaches === 0 ? 'Ein Angriffsweg entfällt'
        : approaches === 1 ? '1 neuer Angriffsweg' : approaches + ' neue Angriffswege';
    const afford = !info.reason;
    const forecast = isFrontier(state, region) && !guideHandoff ? conquestNight(state, region.id).wave : null;
    const comparison = [];
    if (benefit) {
      for (const [label, [before, after], unit] of [
        ['Palisade bauen', benefit.palisadeCost, 'Gold'], ['Palisade', benefit.palisadeHp, 'LP'], ['Burg', benefit.castleHp, 'LP'],
      ]) {
        if (before !== after) comparison.push(el('li', {}, label, el('b', {}, `${fmt(before)} → ${fmt(after)} ${unit}`)));
      }
      if (benefit.income) comparison.push(el('li', {}, 'Ertrag am Morgen', el('b', {}, '+' + fmt(benefit.income) + ' Gold')));
    }
    sheet.replaceChildren(
      el('div', { class: 'sheet-head' }, el('h3', {}, region.name), close),
      el('ul', { class: 'region-gains', 'aria-label': 'Eroberungsvorschau' },
        gain('⌂', '+' + info.slots + ' markierte Bauplätze'),
        ...(f ? [gain(terrainIcon(region.feature, f.icon), f.name)] : []),
        ...(info.loot ? [gain('🪙', '+' + fmt(info.loot) + ' Gold Beute')] : []),
        gain('⚔', front)),
      ...(benefit?.unlocksGate ? [el('p', { class: 'region-unlock' }, '▣ Die Eroberung schaltet das Wachtor frei.')]: []),
      ...(benefit && comparison.length ? [el('section', { class: 'conquest-benefit' },
        el('h4', { class: 'building-summary' }, buildingIcon(benefit.building, CONFIG.buildings[benefit.building]),
          'Mit ' + CONFIG.buildings[benefit.building].name + ' · ' + fmt(benefit.cost) + ' Gold'),
        el('ul', {}, ...comparison))] : []),
      ...(info.completesRealm ? [el('p', { class: 'opt-desc' }, 'Gegner greifen über die Randregionen an.')]
        : approaches ? [el('p', { class: 'opt-desc' }, 'Neue Angriffswege: ' + info.nextApproaches.join(' und ')
          + '. Sie ersetzen den Weg über ' + region.name + '.')] : []),
      ...(guideHandoff ? [el('div', { class: 'guide-handoff' },
        el('p', {}, 'Wähle ein Gebäude und tippe auf den Bauort.'),
        el('button', { class: 'btn wide', onclick: handlers.onConstruction }, 'Baumenü öffnen'))] : []),
      el('button', { class: `btn option conquest-action${afford ? '' : ' poor'}`, onclick: () => handlers.onConquer(region.id) },
        el('span', { class: 'opt-icon' }, '⚑'),
        el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Region erobern'),
          ...(forecast ? [el('span', { class: 'conquest-threat' },
            el('span', {}, 'Nächste Nacht'),
            el('span', {}, 'Wege ' + state.wave.attacks.length + ' → ' + forecast.attacks.length),
            el('span', {}, 'Gegner ' + waveTotal(state.wave) + ' → ' + waveTotal(forecast)))] : []),
          ...(info.reason ? [el('span', { class: 'opt-desc' }, info.reason)] : [])),
        el('span', { class: 'opt-cost' }, `🪙 ${fmt(info.cost.gold)}`, el('br'), `🛡 ${info.cost.troops}`)),
    );
    sheet.classList.remove('hidden');
  }

  // --- End screen ----------------------------------------------------------
  function showEnd(state) {
    const won = state.phase === 'won';
    const endless = state.campaign === 'endless';
    const st = state.stats;
    const result = state.result;
    const art = menuArt(state.phase);
    art.classList.add('campaign-art');
    const row = (k, v) => [el('span', {}, k), el('b', {}, fmt(v))];
    openModal(
      el('h2', {}, won ? 'Das Reich hält stand!' : result?.objectiveMissed ? 'Der Burgbau blieb unvollendet' : 'Die Burg ist gefallen'),
      art,
      el('p', {}, result?.objectiveMissed
        ? 'Du hast zehn Nächte überstanden. Der Burgbau beim Steinmetz erreichte Stufe 3 nicht.'
        : won ? (state.campaign === 'citadel' ? 'Deine Burg hat Stufe 3 erreicht und zehn Nächte standgehalten.'
          : `Du hast alle ${lastNight(state)} Nächte überstanden.`)
        : `Die Gegner haben die Burg in Nacht ${state.night} eingenommen.`),
      ...(endless ? [el('p', { class: 'campaign-card-stars' }, 'Überstandene Nächte: ' + fmt(state.night - 1)),
        el('p', {}, 'Bestwert: ' + fmt(handlers.sessionInfo().records['endless:' + state.difficulty] ?? 0))] : []),
      won && result ? el('p', { class: 'campaign-stars', 'aria-label': result.stars + ' von 3 Sternen' },
        ...Array.from({ length: 3 }, (_, i) => el('span', { 'aria-hidden': 'true' }, i < result.stars ? '★' : '☆'))) : '',
      won && result ? el('p', {}, result.castle ? 'Die Burg hatte am Ende mindestens die Hälfte ihrer LP.' : 'Der Burg fehlte am Ende mehr als die Hälfte ihrer LP.') : '',
      won && result ? el('p', {}, result.buildings ? 'Kein Gebäude ging verloren.' : 'In der Kampagne gingen Gebäude verloren.') : '',
      !won && result?.direction ? el('p', {}, 'Letzter Angriff aus ' + result.direction + ' · ' + result.enemy + '.') : '',
      !won && result?.breach ? el('p', {}, (result.breachBuilding === 'gate' ? 'Das Wachtor in ' : 'Die Palisade in ')
        + result.breach + ' fiel in dieser Nacht.') : '',
      !won && result?.defence === 'overflown' ? el('p', {}, 'Der Gegner überflog die Straßensperren.') : '',
      !won && result?.defence === 'open' && !result.breach ? el('p', {}, 'Auf dieser Straße stand keine intakte Sperre.') : '',
      el('div', { class: 'stats' },
        ...row('Besiegte Gegner', st.kills), ...row('Gebaute Gebäude', st.built),
        ...row('Zerstörte Gebäude', st.lost), ...row('Eroberte Regionen', st.conquered ?? 0),
        ...row('Verdientes Gold', st.goldEarned)),
      ...(state.report ? [menuButton('Letzte Nacht im Detail', () => showNightReport(state.report, { state, back: () => showEnd(state) }))] : []),
      menuButton('Hauptmenü', openMenu, true),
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

  const label = el('strong');
  const instruction = el('p');
  const guideBox = el('aside', { class: 'guide hidden', 'aria-live': 'polite' }, label, instruction,
    el('button', {class: 'btn', onclick: handlers.onGuideSkip}, 'Tutorial überspringen'));
  const marker = el('div', {class: 'guide-ring hidden'});
  root.append(guideBox, marker);
  let focused;
  let lastResources = '';

  let lastHud = '';

  return {
    openMenu,
    hudBottom: () => hudBottom,
    guide(step, index, waiting, selector, point) {
      const visible = Boolean(step) && modal.classList.contains('hidden');
      guideBox.classList.toggle('hidden', !visible);
      const focus = visible && selector ? root.querySelector(selector) : null;
      if (focused !== focus) {
        focused?.classList.remove('guide-focus');
        focus?.classList.add('guide-focus');
        focused = focus;
      }
      marker.classList.toggle('hidden', !visible || !point || Boolean(focus));
      if (visible && point && !focus) marker.style.transform = 'translate(' + point.x + 'px,' + point.y + 'px)';
      if (!visible) return;
      const title = 'Erste Nacht · ' + (index + 1) + ' / ' + CONFIG.guide.length;
      const text = waiting ? 'Halte die Burg bis zum Morgen.' : step.text;
      if (label.textContent !== title) label.textContent = title;
      if (instruction.textContent !== text) instruction.textContent = text;
    },
    clearToast() { clearTimeout(toastTimer); toast.classList.remove('show'); },
    showToast,
    openModal,
    closeModal,
    openSlot,
    openConstruction,
    openPlacement,
    openRegion,
    closeSlot,
    showEnd,
    showNightSummary,
    closeNightSummary,
    setNightSummaryProgress(seconds) { summaryProgress.value = Math.min(CONFIG.nights.summarySeconds, seconds); },
    showNightReport,
    showCouncil,
    showError,
    isSheetOpen: () => !sheet.classList.contains('hidden'),
    sheetWidth: () => sheet.offsetWidth,
    setAttackEdges(edges) {
      attackEdges.classList.toggle('hidden', edges.length === 0);
      attackEdges.replaceChildren(...edges.map(({ arrow, name, count }) =>
        el('li', {}, el('span', { 'aria-hidden': 'true' }, arrow), `${name} · ${count} Gegner`)));
    },
    isModalOpen: () => !modal.classList.contains('hidden'),
    setDebug(text) {
      debug.classList.toggle('hidden', text == null);
      if (text != null && debug.textContent !== text) debug.textContent = text;
    },
    /** Per-frame HUD update; touches the DOM only when something changed. */
    update(state, view) {
      const day = state.phase === 'day';
      const night = state.phase === 'night';
      const total = lastNight(state);
      const citadel = state.campaign === 'citadel';
      const castleLevel = citadel ? castleProjectLevel(state) : 0;
      const task = citadel && castleLevel === 0 ? citadelGuide(state) : '';
      const left = night ? state.enemies.length + state.wave.queue.length - state.wave.next : 0;
      const key = `${state.campaign}|${total}|${castleLevel}|${task}|${view.guiding}|${view.inspectFirst}|${state.council.points}|${state.phase}|${state.night}|${left}|${view.approach}|${view.hint}`;
      if (key === lastHud) return;
      lastHud = key;
      progress.classList.toggle('hidden', total === null);
      if (total !== null) {
        progress.max = total;
        progress.value = state.phase === 'won' || state.result?.objectiveMissed ? total : state.night - 1;
      }
      objective.classList.toggle('hidden', !citadel && total !== null);
      strategy.classList.toggle('hidden', !citadel && total !== null && !view.hint);
      if (citadel) {
        const max = CONFIG.campaigns.citadel.targetLevel;
        const goal = castleLevel === 0 ? task
          : castleLevel < max ? 'Wähle Burgbau am Steinmetz.' : 'Halte bis nach Nacht 10.';
        objective.textContent = 'Burgbau ' + castleLevel + '/' + max + ' · ' + goal;
      } else if (total === null) {
        const survived = 'Endlos · Überstanden: ' + fmt(state.night - 1);
        const pressure = 100 * endlessPressure(state.night + 1);
        const firstRise = CONFIG.nights.endless.firstRampNight;
        const forecast = pressure ? `Nacht ${state.night + 1} · +${fmt(pressure)} % Gegner` : `Mehr Gegner ab Nacht ${firstRise}`;
        objective.replaceChildren(survived, ...(day || night
          ? [el('b', { class: 'endless-pressure' }, forecast)] : []));
      }
      councilBtn.classList.toggle('hidden', !day || view.guiding);
      constructionBtn.classList.toggle('hidden', !day || view.guiding);
      reportBtn.classList.toggle('hidden', !day || !state.report || view.guiding);
      councilBtn.textContent = '👑 Kronrat · ' + fmt(state.council.points);
      mainBtn.disabled = day && view.inspectFirst;
      if (night) {
        const remaining = left === 1 ? 'Noch 1 Gegner' : `Noch ${left} Gegner`;
        mainBtn.replaceChildren(el('span', {}, '⏩ Nacht überspringen'),
          el('small', {}, view.approach ? 'Zeitraffer · ' + remaining : remaining));
      } else {
        mainBtn.textContent = day ? view.inspectFirst ? 'Erst Region prüfen' : `🌙 Nacht ${state.night} starten` : 'Ergebnis zeigen';
      }
      mainBtn.classList.toggle('ended', !day && !night);
      mainBtn.classList.toggle('approach', Boolean(view.approach));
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
      resPill.replaceChildren(...items.map(([icon, value, health]) =>
        el('span', { class: health ? 'res castle-resource' : 'res' }, `${icon} `, el('b', {}, String(value)),
          ...(health ? [el('meter', { min: 0, max: health[1], value: health[0], 'aria-label': 'Burg-LP' })] : []))));
    },
  };
}
