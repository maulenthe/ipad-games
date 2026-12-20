// DOM HUD + menus. Large touch targets, German texts.
import { menuArt, mapThumb } from './menu-art.js';
import { THEME } from './theme.js';
import { buildingSpriteName, drawBuildingSprite, enemySpriteName, spriteReady } from './sprites.js';
import { archerBow, synergyText } from './drawing.js';
import { GAME, CONFIG } from './config.js';
import { buildingNight, castleProjectLevel, defeatAdvice, lastNight } from './sim/campaign.js';
import { goalRows } from './hud-goals.js';
import { missingPartner, slotLinks, synergyBonus } from './sim/synergies.js';
import { buildRadius, siteExists, siteNeed, siteRule, terrainOf } from './sim/terrain.js';
import { castleArrowDamage, castleRange, councilFocus, trapCooldownFactor } from './sim/council.js';
import { keepForecast, keepStep } from './sim/keep.js';
import { walkersAround } from './sim/detour.js';
import { buildCostOf, rebuildCostOf, maxHpOf, buildingDef } from './sim/rules.js';
import { upgradeTreeView } from './ui-upgrades.js';
import { councilPanel } from './ui-council.js';
import { isRingWall, lineMates, lineReason } from './sim/wall-line.js';
import { nightReportPanel } from './ui-report.js';
import { guideLift } from './tutorial.js';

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
  const progress = el('progress', { class: 'campaign-progress', 'aria-label': 'Überstandene Nächte' });
  const resources = el('div', { class: 'hud-resources', id: 'hud-resources' }, resPill, progress);
  const objective = el('div', { class: 'goal-rows hidden' });
  const hint = el('p', { class: 'hint hidden' });
  const warning = el('button', { class: 'road-warning hidden', onclick: () => handlers.onShowRoad() });
  const strategy = el('div', { class: 'hud-strategy pill hidden' }, objective, hint, warning);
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
  // The scout card sits below the gold and keep display, so it never hides them.
  const measureHud = () => {
    hudBottom = bar.getBoundingClientRect().bottom;
    root.style.setProperty('--hud-res-bottom', resources.getBoundingClientRect().bottom + 'px');
  };
  measureHud();
  new ResizeObserver(measureHud).observe(bar);

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast' });
  root.append(toast);
  let toastTimer = 0;
  function showToast(text, ms = 1800) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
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
    const { started, canResume, difficulty, progress, notice } = handlers.sessionInfo();
    chosenDifficulty ??= difficulty;
    showMenuPanel(
      el('div', { class: 'home-layout' },
        el('div', { class: 'home-intro' },
          el('h1', {}, GAME.title),
          menuArt(undefined, { showRealm: true }),
          el('p', {}, 'Baue dein Dorf am Tag zur Festung aus. Sieh nachts, ob es hält.'),
          ...(notice ? [el('p', { class: 'home-notice' }, notice)] : []),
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
    const { records, unlocked } = handlers.sessionInfo();
    const order = CONFIG.campaignOrder;
    showMenuPanel(
      el('h2', {}, 'Kampagne'),
      el('p', { class: 'muted' }, 'Ein Weg in ' + order.length + ' Karten. ' + order.slice(0, 2).map(id => CONFIG.campaigns[id].name).join(' und ')
        + ' sind offen. Gewinnst du eine Karte, öffnet sich die nächste.'),
      el('div', { class: 'campaign-choices' }, ...order.map((id, i) => {
        const choice = CONFIG.campaigns[id];
        const stars = records[id + ':' + chosenDifficulty] ?? 0;
        const locked = !unlocked(id);
        return el('section', { class: locked ? 'locked' : '' },
          mapThumb(id, locked),
          el('h3', {}, (i + 1) + '. ' + choice.name),
          el('p', { class: 'campaign-goal' }, choice.objective),
          el('p', { class: 'campaign-meta' }, choice.terrain.roads.length + ' Straßen'
            + (choice.startingGoldBonus ? ' · +' + choice.startingGoldBonus + ' Gold' : '')
            + (stars ? ' · ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) : '')),
          el('p', { class: 'campaign-story' }, choice.story),
          locked ? el('p', { class: 'campaign-locked' }, '🔒 ' + (i === 2 ? 'Beende das Tutorial oder gewinne Graupass.'
            : 'Gewinne zuerst ' + CONFIG.campaigns[order[i - 1]].name + '.'))
            : menuButton(choice.name + ' spielen', () => confirmNewGame(false, id), !stars));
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
      el('p', {}, `Greift der Feind über eine Straße zum ersten Mal an, kommt nur die Vorhut (${Math.round(CONFIG.nights.newRoadShare * 100)} %, kein Endgegner). Sie kommt später als die anderen Gegner. Die Vorhut plündert: Ihre Plünderer laufen zu Häusern, Höfen und Minen nahe der Straße, nehmen je einen Sack Gold und fliehen. Das Gold fehlt am Morgen. Fällt ein Plünderer mit Sack, kommt sein Gold zurück. Eine Mauer vor den Häusern oder ein Turm daneben schützt sie. Hat die Burg nur noch die Hälfte ihrer LP, zieht die Vorhut ab.`),
      el('p', {}, 'Tippe auf „Nacht starten“. Türme und Truppen kämpfen selbst. Du kannst zusehen oder die Nacht überspringen. Feuerfallen baust du am Tag.'),
      el('p', {}, 'Jede Nacht bringt einen Kronpunkt. Tippe auf „👑 Kronrat“ unten rechts und beschließe, wie du dein Dorf stärkst.'),
      menuButton('Gegner anzeigen', showEnemies),
      menuButton('Zurück', openMenu),
    );
  }

  function showEnemies() {
    const roster = Object.values(CONFIG.enemies).map((enemy) =>
      el('article', { class: 'enemy-note' }, el('strong', {}, enemy.name), el('p', {}, enemy.desc),
        ...(enemy.answer ? [el('p', { class: 'enemy-answer' }, 'Antwort: ' + CONFIG.buildings[enemy.answer.building].name + ' – ' + enemy.answer.why + '.')] : [])));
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

  // --- Scout card: a new enemy kind tonight, and the building that answers it ----------------
  const scout = el('aside', { class: 'scout hidden', 'aria-live': 'polite' });
  root.append(scout);
  let scoutKey = '';
  /** entry = { type, count, answer, ready } or null (hide). */
  function setScout(state, entry) {
    const key = entry ? entry.type + entry.count + entry.ready + state.gold : '';
    if (key === scoutKey) return;
    scoutKey = key;
    scout.classList.remove('lesson', 'folded');
    scout.classList.toggle('hidden', !entry);
    if (!entry) return;
    const enemy = CONFIG.enemies[entry.type];
    const { building, why } = entry.answer;
    const def = CONFIG.buildings[building];
    const cost = buildCostOf(state, building);
    const portrait = el('img', { class: 'scout-enemy', alt: '', src: new URL('../assets/' + enemySpriteName(entry.type) + '.png', import.meta.url).href });
    portrait.addEventListener('error', () => portrait.remove());
    scout.replaceChildren(
      el('button', { class: 'btn scout-close', 'aria-label': 'Schließen', onclick: () => handlers.onCloseScout() }, '✕'),
      el('div', { class: 'scout-head' }, portrait,
        el('div', {}, el('h3', {}, 'Neu heute Nacht: ' + entry.count + ' ' + (entry.count === 1 ? enemy.name : enemy.plural)),
          el('p', {}, enemy.desc))),
      el('div', { class: 'scout-answer' }, buildingIcon(building, def),
        el('p', {}, el('b', {}, def.name), ' ' + why + '.')),
      ...(entry.answer.also ? [el('p', { class: 'scout-also' }, entry.answer.also)] : []),
      entry.ready
        ? el('p', { class: 'scout-ready' }, '✓ ' + def.name + ' steht schon in deinem Dorf.')
        : el('button', { class: 'btn wide' + (state.gold < cost ? ' poor' : ''), onclick: () => handlers.onPickBuilding(building) },
          def.name + ' bauen · ' + fmt(cost) + ' Gold'));
  }

  /** Kronland: the lesson of the day with its new buildings (same card as the scout). */
  // After the first building from the card stands, it folds to one line and frees the road signs.
  let lessonOpenFor = 0;
  function setLesson(state, lesson, bare = []) {
    // A new road's card folds once that road has a wall and something that damages; a Kronland card once one of
    // its buildings stands. A wall without a tower turns the card's button into "tower beside the wall".
    const road = lesson.pathId != null ? state.paths[lesson.pathId] : null;
    const needsTower = Boolean(road?.walls.length) && bare.some(({ pathId }) => pathId === road.id);
    const done = road ? road.walls.length > 0 && !needsTower
      : state.slots.some(({ building }) => building && lesson.buildings.includes(building.type));
    const folded = lessonOpenFor !== lesson.night && done;
    const key = 'L' + lesson.night + state.gold + folded + needsTower;
    if (key === scoutKey) return;
    scoutKey = key;
    scout.classList.remove('hidden');
    scout.classList.add('lesson');
    scout.classList.toggle('folded', folded);
    if (folded) {
      scout.replaceChildren(el('button', { class: 'btn wide lesson-unfold',
        onclick: () => { lessonOpenFor = lesson.night; setLesson(state, lesson); } },
      (lesson.title ?? 'Neu: ' + lesson.buildings.length + ' Gebäude') + ' ›'));
      return;
    }
    scout.replaceChildren(
      el('button', { class: 'btn scout-close', 'aria-label': 'Schließen', onclick: () => handlers.onCloseScout() }, '✕'),
      el('h3', {}, lesson.title ?? 'Neu zum Bauen vor Nacht ' + lesson.night),
      el('p', {}, lesson.text),
      ...lesson.buildings.map((type) => {
        const def = CONFIG.buildings[type];
        const cost = buildCostOf(state, type);
        // The palisade button shows a ready wall line across tonight's road instead of an empty build sheet.
        if (type === 'palisade' && needsTower) {
          const tower = CONFIG.buildings.archer;
          const price = buildCostOf(state, 'archer');
          return el('button', { class: 'btn wide lesson-build' + (state.gold < price ? ' poor' : ''), onclick: () => handlers.onSuggestTower(lesson.pathId) },
            buildingIcon('archer', tower), 'Bogenturm an die Mauer · ' + fmt(price) + ' Gold');
        }
        if (type === 'palisade') {
          return el('button', { class: 'btn wide lesson-build', onclick: () => handlers.onSuggestWall(lesson.pathId) },
            buildingIcon(type, def), 'Mauerzug an der Straße zeigen');
        }
        return el('button', { class: 'btn wide lesson-build' + (state.gold < cost ? ' poor' : ''), onclick: () => handlers.onPickBuilding(type) },
          buildingIcon(type, def), def.name + ' bauen · ' + fmt(cost) + ' Gold');
      }));
  }

  function showNightReport(report, opts) {
    if (report) openModalPanel(nightReportPanel({ el, fmt, menuButton, closeModal, onShowSlot: handlers.onShowSlot, onSecureRoad: handlers.onSecureRoad, onShowTrail: handlers.onShowTrail }, report, opts));
  }

  function showCouncil(state, selected = councilFocus(state)) {
    const again = !modal.classList.contains('hidden') && modal.querySelector('.council-panel');
    const panel = councilPanel({ el, fmt }, { state, selected, onClose: closeModal,
      onSelect: id => showCouncil(state, id), onBuy: handlers.onBuyDecree });
    if (again) panel.style.animation = 'none'; // a tap in the tree only swaps the card, the panel does not pop in again
    openModalPanel(panel);
  }

  // --- Hint banner -------------------------------------------------------------

  // --- Slot sheet (day) ------------------------------------------------------
  const sheet = el('div', { class: 'sheet hidden' });
  root.append(sheet);

  // ✓ and ✕ beside a drawn wall: the wall is only built by ✓.
  const wallNo = el('button', { class: 'btn', onclick: () => handlers.onCancelWall(), 'aria-label': 'Mauer verwerfen' }, '✕');
  const wallYes = el('button', { class: 'btn accent', onclick: () => handlers.onConfirmPlacement(), 'aria-label': 'Mauer bauen' });
  const wallConfirm = el('div', { class: 'wall-confirm hidden' }, wallNo, wallYes);
  root.append(wallConfirm);
  let wallKey = '';
  /** `at`: screen point of the drawn wall's end, or null. The buttons stand below it (above near the bottom), inside the screen and beside the sheet. */
  function setWallConfirm(at, cost, cam) {
    const { below, pad } = CONFIG.placement.wallLine.confirm;
    let key = '';
    if (at) {
      const w = wallConfirm.offsetWidth || 190; const h = wallConfirm.offsetHeight || 56;
      const right = (sheet.classList.contains('hidden') || sheet.classList.contains('tool') ? cam.viewW : sheet.offsetLeft) - pad - w;
      const x = Math.round(Math.max(pad, Math.min(right, at.x - w / 2)));
      // Never on the low bar that says what the wall does: above the wall's end when there is no room below.
      const floor = (sheet.classList.contains('tool') && !sheet.classList.contains('hidden') ? sheet.offsetTop : cam.viewH) - pad;
      const y = Math.round(at.y + below + h > floor ? Math.min(floor - h, at.y - below - h) : Math.max(hudBottom + pad, at.y + below));
      key = x + '|' + y + '|' + cost;
      if (key !== wallKey) {
        wallYes.textContent = '✓ ' + cost + ' Gold';
        wallConfirm.style.transform = `translate(${x}px,${y}px)`;
      }
    }
    if (key === wallKey) return;
    wallConfirm.classList.toggle('hidden', !at);
    wallKey = key;
  }

  function statLine(state, type, level, path) {
    const def = buildingDef(type, level, path);
    const parts = [];
    if (def.income) parts.push(`+${fmt(def.income)} Gold/Morgen`);
    if (def.castleHpFactor) parts.push(`Burg: +${fmt(CONFIG.castle.stageIncome[path === 'keep' ? level : 1])} Gold/Morgen`);
    if (type === 'barracks') {
      const { capPerBarracks, perMorning, hp, damage } = CONFIG.troops;
      parts.push(`bis ${fmt(def.troopCap ?? capPerBarracks)} Truppen · +${perMorning} pro Morgen`);
      parts.push(`${fmt(def.troopHp ?? hp)} Truppen-LP`);
      parts.push(`${fmt(def.troopDamage ?? damage)} Schaden je Trupp`);
      if (def.troopReach) parts.push(`Reichweite ${fmt(def.troopReach)}`);
      if (def.antiHeavy) parts.push(`${fmt(def.antiHeavy)}× Schaden gegen Reiter und Bosse`);
    }
    if (def.food) parts.push(`Nahrung für ${def.food} zusätzliche ${def.food === 1 ? 'Truppe' : 'Truppen'}`);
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
    parts.push(`${fmt(maxHpOf(state, type, level, path))} LP`);
    return parts.join(' · ');
  }

  function buildSheet(title, ...body) {
    const close = el('button', { class: 'btn sheet-close', onclick: handlers.onCloseSlot, 'aria-label': 'Schließen' }, '✕');
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden', 'tool');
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
    if (type === CONFIG.weakPoint.seer) return [['⚔', fmt(def.damage) + ' Schaden'], ['✦', 'zeigt schwächste Stelle']];
    if (def.range) return [['⚔', fmt(def.damage) + ' Schaden'], ['◎', fmt(def.range) + ' Reichweite']];
    if (def.blastRadius) return [['⚔', fmt(def.damage) + ' Schaden'], ['◎', fmt(def.blastRadius) + ' Radius']];
    if (type === 'barracks') return [['🛡', fmt(CONFIG.troops.onBuild) + ' Truppen · je ' + fmt(CONFIG.troops.hp) + ' LP'], ['⚔', fmt(CONFIG.troops.damage) + ' Schaden je Trupp']];
    if (def.income) return [['🪙', '+' + fmt(def.income) + ' Gold/Morgen'], hp];
    if (def.food) return [['♧', '+' + fmt(def.food) + ' Truppenplatz'], hp];
    if (def.guardDamage) return [['⚔', '+' + fmt(def.guardDamage) + ' je Treffer'], hp];
    if (def.castleHpFactor && !castleProjectLevel(state)) return [['🪙', '+' + fmt(CONFIG.castle.stageIncome[1]) + ' Gold am Morgen'], hp];
    return [hp];
  }

  /** Der Ort zählt, already in the build menu: what the ground gives (hill, meadow) or where it must stand. */
  function groundChip(state, type) {
    const rule = siteRule(type);
    if (rule) return [[rule.ground === 'hill' ? '▲' : '❀', rule.label + ': +' + rule.amount(terrainOf(state)) + ' ' + rule.unit]];
    const need = siteNeed(type);
    return need ? [['⌖', 'nur ' + need.label]] : [];
  }

  function buildingCard(state, type, choose) {
    const def = CONFIG.buildings[type];
    const cost = buildCostOf(state, type);
    const attrs = { class: 'btn option building-option' + (state.gold < cost ? ' poor' : ''), 'data-build': type, onclick: choose };
    return el('button', attrs, buildingIcon(type, def),
      el('span', { class: 'opt-text' },
        el('span', { class: 'opt-name' }, def.name),
        el('span', { class: 'building-chips' }, ...[...buildingChips(state, type, def), ...groundChip(state, type)].map(([icon, label]) =>
            el('span', {}, el('i', { 'aria-hidden': 'true' }, icon), label)))),
      el('span', { class: 'opt-cost' }, fmt(cost) + ' Gold'));
  }

  function openConstruction(state) {
    // Lumber camp, mason and mine appear only on maps with their ground in reach.
    // On Kronland the buildings of later lessons stand at the end, closed, with the night they open.
    const options = Object.keys(CONFIG.buildings).filter((type) => siteExists(terrainOf(state), type))
      .map((type) => [type, buildingNight(state, type)]).sort((a, b) => (a[1] > state.night) - (b[1] > state.night));
    buildSheet('Gebäude wählen', ...options.map(([type, night]) => night > state.night
      ? el('div', { class: 'btn option building-option closed', 'aria-disabled': 'true' }, buildingIcon(type, CONFIG.buildings[type]),
        el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, CONFIG.buildings[type].name),
          el('span', { class: 'building-chips' }, el('span', {}, '🔒 Neu vor Nacht ' + night))))
      : buildingCard(state, type, () => handlers.onPickBuilding(type))));
  }

  /** One line per road: can enemies walk around this wall, and who would? */
  function detourLines(state, detours) {
    return (detours ?? []).map(({ pathId, detour }) => {
      const road = detours.length > 1 ? state.paths[pathId].name + ': ' : '';
      if (!detour) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + road + 'Kein Weg herum. Gegner müssen die Mauer brechen.');
      const names = walkersAround(state, pathId, detour).map(type => CONFIG.enemies[type].name);
      if (!names.length) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + road + 'Kein Gegner geht herum: Der Umweg ist zu lang (+' + detour.extra + ').');
      return el('p', { class: 'opt-blocked' }, '↷ ' + road + names.join(', ') + ' gehen herum (+' + detour.extra
        + '). Ziehe die Mauer bis an Wald, Felsen oder Bach, stelle Gebäude an ihre Enden oder schließe den Ring mit einer Mauer ohne Straße.');
    });
  }

  /** "einen Hof", "ein Haus", "eine Kaserne" (accusative, for the partners of a pair bonus). */
  const withArticle = (type) => ({ farm: 'einen ', house: 'ein ' }[type] ?? 'eine ') + CONFIG.buildings[type].name;

  /** A building in the way around a wall: who no longer walks around (green), or how much longer the way gets. */
  function closeLines(state, closes, ring = false) {
    return (closes ?? []).map(({ pathId, before, detour }) => {
      const road = state.paths[pathId].name;
      const left = walkersAround(state, pathId, detour);
      const stopped = walkersAround(state, pathId, before).filter(type => !left.includes(type)).map(type => CONFIG.enemies[type].plural);
      if (detour?.extra === before.extra) {
        // The same length: either the very same way, or now on the other side of the wall.
        // A ring wall that misses the way says where the way still runs; for a building nothing changes.
        if (detour.pts.every((p, i) => p.x === before.pts[i]?.x && p.y === before.pts[i]?.y)) {
          return ring ? el('p', { class: 'opt-stat effect-warn' }, '⚠ ' + road + ': Der Weg führt weiter am anderen Ende herum (+' + detour.extra + '). Ziehe die Ringmauer an die markierte Lücke.') : null;
        }
        return el('p', { class: 'opt-stat effect-warn' }, '⚠ ' + road + ': Der Weg führt jetzt am anderen Ende herum (+' + detour.extra + '). Schließe auch das andere Ende.');
      }
      if (!detour) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + road + ': Kein Weg mehr um die Mauer. Gegner müssen sie brechen.');
      const longer = road + ': Weg um die Mauer +' + before.extra + ' → +' + detour.extra + '.';
      return stopped.length ? el('p', { class: 'opt-stat ground-on' }, '✓ ' + longer + ' ' + stopped.join(', ') + ' brechen jetzt die Mauer.')
        : el('p', { class: 'opt-stat muted' }, longer);
    }).filter(Boolean);
  }

  /** Neighbour bonuses before the build: grey while they do not apply here, green with ✓ once the preview has them. */
  function neighbourLines(state, type, synergy, links) {
    const own = links.some(({ beneficiary }) => beneficiary === type);
    const missing = missingPartner(state, type);
    const helped = links.filter(({ beneficiary }) => beneficiary !== type);
    const helps = Object.entries(CONFIG.synergies.bonuses).filter(([, rule]) => rule.neighbor === type)
      .map(([other]) => CONFIG.buildings[other].name);
    return [
      ...(synergy ? [el('p', { class: 'opt-stat' + (own ? ' ground-on' : ' muted') }, (own ? '✓ Neben ' : 'Neben ')
        + CONFIG.buildings[synergy.neighbor].name + ': ' + synergyText(synergy)
        + (missing ? '. Noch kein Partner. ' + (state.night < buildingNight(state, missing)
          ? CONFIG.buildings[missing].name + ' öffnet sich vor Nacht ' + buildingNight(state, missing) + '.'
          : 'Baue zuerst ' + withArticle(missing) + '.') : ''))] : []),
      ...(helped.length ? [el('ul', { class: 'placement-links' }, ...helped.map(({ beneficiary, rule }) =>
        el('li', {}, '✓ ' + CONFIG.buildings[beneficiary].name + ' · ' + synergyText(rule))))]
        : helps.length ? [el('p', { class: 'opt-stat muted' }, 'Stärkt in der Nähe: ' + helps.join(', '))] : []),
    ];
  }

  function openPlacement(state, placement) {
    const { type, slotId, preview, wallLine, links = [] } = placement;
    const def = CONFIG.buildings[type];
    const base = buildCostOf(state,type);
    const cost = placement.wallCost ?? wallLine?.cost ?? (slotId === null ? base : Math.ceil(base * CONFIG.placement.moveFactor));
    // The wall tool before the first wall: a small card, so the map stays free for the finger.
    // The wall tool: a low bar at the bottom, so the map stays free for the finger.
    if (def.slot === 'wall' && !preview && !placement.blocked) {
      buildSheet('Mauer ziehen · ab ' + cost + ' Gold',
        el('p', {}, 'Ziehe mit dem Finger. Halte kurz an für eine Ecke. Tippe auf eine Straße für eine einzelne ' + def.name + '. Lange drücken reißt eine Mauer ab.'));
      sheet.classList.add('tool');
      return;
    }
    const synergy = CONFIG.synergies.bonuses[type];
    const terrain = terrainOf(state);
    const instruction = def.slot === 'wall' ? 'Ziehe eine Mauer über Straßen oder tippe auf eine Straße. Ohne Straße schließt sie den Ring.'
      : 'Tippe auf freien Boden im Dorf. Grün heißt frei, Rot heißt blockiert.';
    const rule = def.slot !== 'wall' ? siteRule(type) : null;
    const need = siteNeed(type);
    const ground = placement.ground;
    const groundLine = rule ? el('p', { class: 'opt-stat' + (ground?.active ? ' ground-on' : ' muted') },
      (ground?.active ? '✓ ' + rule.label + ' hier: +' : rule.label + ': +') + rule.amount(terrain) + ' ' + rule.unit)
      : need ? el('p', { class: 'opt-stat' }, 'Braucht einen Platz ' + need.label + '.') : null;
    // A wall line without a road is a ring wall: its effect on the ways around comes first and large (QA 09.12.).
    const ring = Boolean(wallLine?.ring);
    const closes = preview ? closeLines(state, placement.closes, ring) : [];
    if (ring) closes.forEach(line => line.classList.add('effect-lead'));
    // NK 3.0 point 4: what this wall does for the fortress comes first.
    const keep = wallLine && placement.fortress;
    const bow = CONFIG.walls.fortress;
    const fort = !keep ? [] : keep.gates
      ? [el('p', { class: 'opt-stat effect-lead ground-on' }, `🏰 Schließt die Festung: Wachen schießen von ${keep.gates} Toren (${bow.damage[0]}–${bow.damage.at(-1)} Schaden je Pfeil).`)]
      : keep.left ? [el('p', { class: 'opt-stat effect-lead' }, `🧱 Festung: noch ${keep.left} Mauern · zusammen ${keep.cost} Gold.`)] : [];
    if (keep?.choices?.length > 1) fort.unshift(...ringOptions(state, keep));
    // A wall drawn with the finger: what it does, in the low bar. ✓ and ✕ stand at the wall.
    if (placement.wallLines) {
      const lines = [...fort, ...closes, ...detourLines(state, placement.detours)];
      buildSheet('Mauer prüfen · ' + cost + ' Gold', ...(lines.length ? lines : [el('p', {}, '✓ baut die Mauer. Ziehe neu, um sie zu ändern.')]));
      sheet.classList.add('tool');
      return;
    }
    buildSheet(ring ? 'Ringmauer bauen' : def.name + (slotId === null ? ' bauen' : ' versetzen'),
      ...fort,
      ...(ring ? closes.length ? closes : fort.length ? [] : [el('p', { class: 'opt-stat effect-lead' },
        'Noch kein Weg herum zu schließen. Die Ringmauer wirkt, wenn Gegner um eine Mauer gehen, und sie schließt die Festung.')] : []),
      el('p', {}, wallLine ? 'Prüfe den Mauerzug. ✓ baut ihn. Ziehe neu, um ihn zu ändern.'
        : preview ? 'Prüfe die Vorschau. Ziehe oder tippe, um sie zu ändern.' : instruction),
      ...(placement.blocked ? [el('p', { class: 'opt-blocked' }, '✕ ' + placement.blocked.reason)] : []),
      ...(preview ? detourLines(state, placement.detours) : []),
      ...(ring ? [] : closes),
      ...(groundLine ? [groundLine] : []),
      ...(placement.dots?.length && !links.length ? [el('p', { class: 'opt-stat ground-on' }, '● Grüne Punkte: Hier wirkt ein Paar-Bonus.')] : []),
      el('p', { class: 'opt-desc' }, ring ? 'Eine Mauer ohne Straße. Sie schließt die Wege um deine Mauern und den Ring der Festung. Gegner greifen sie nicht an.' : def.desc),
      el('p', { class: 'opt-stat' }, statLine(state, type)),
      ...(ring ? [] : neighbourLines(state, type, synergy, links)),
      preview ? menuButton('Bestätigen · ' + cost + ' Gold', handlers.onConfirmPlacement, true) : el('p', {}, cost + ' Gold'));
  }

  /** NK-157: the two rings side by side – price, buildings inside, gates; the chosen one is outlined and drawn on the map. */
  function ringOptions(state, keep) {
    const text = { near: ['Enger Ring', 'Billig. Häuser draußen bleiben ungeschützt.'],
      far: ['Weiter Ring', 'Teurer. Schützt mehr Häuser und Höfe.'] };
    return [el('p', { class: 'opt-stat effect-lead' }, '🏰 Wähle deinen Ring:'),
      el('div', { class: 'ring-choice' }, ...keep.choices.map((ring, i) => el('button', {
        class: 'btn option ring-option' + (i === keep.pick ? ' chosen' : '') + (state.gold < ring.cost ? ' poor' : ''),
        'aria-pressed': String(i === keep.pick), onclick: () => handlers.onShowFortress(i) },
        el('span', { class: 'opt-text' },
          el('span', { class: 'opt-name' }, text[ring.kind][0]),
          el('span', { class: 'opt-stat' }, `🏠 ${ring.inside}/${ring.total} drinnen · 🏹 ${ring.gates} Tore`),
          el('span', { class: 'opt-stat' }, text[ring.kind][1])),
        el('span', { class: 'opt-cost' }, `🪙 ${ring.cost}`))))];
  }

  /** "✓ Stärkt 2× Hof: +1 Nahrung" for each building type this one gives a neighbour bonus. */
  function helpedLines(state, slot) {
    if (slot.building.ruined) return [];
    const helped = new Map();
    for (const { beneficiary, rule } of slotLinks(state, slot)) {
      if (beneficiary !== slot.building.type) helped.set(beneficiary, { rule, n: (helped.get(beneficiary)?.n ?? 0) + 1 });
    }
    return [...helped].map(([type, { rule, n }]) => el('div', { class: 'opt-stat ground-on' },
      '✓ Stärkt ' + (n > 1 ? n + '× ' : '') + CONFIG.buildings[type].name + ': ' + synergyText(rule)));
  }

  function openSlot(state, slot) {
    const ring = isRingWall(slot);
    const title = ring ? 'Ringmauer' : slot.kind === 'wall' ? 'Straßensperre' : 'Gebäude';
    const close = el('button', { class: 'btn sheet-close', onclick: () => handlers.onCloseSlot() }, '✕');
    const body = [];
    const b = slot.building;
    if (b) {
      const def = buildingDef(b.type, b.level, b.path);
      const rule = CONFIG.synergies.bonuses[b.type];
      const supported = rule && !b.ruined && synergyBonus(state, slot, rule.effect);
      body.push(el('div', { class: 'info' },
        el('div', { class: 'building-summary' },
          ...(b.ruined ? [] : [buildingIcon(b.type, def, b.path)]),
          el('b', { class: 'opt-name' }, `${def.name} · Stufe ${b.level}${b.ruined ? ' (Ruine)' : ''}`)),
        el('div', { class: 'opt-desc' }, def.desc),
        el('div', { class: 'opt-stat' }, statLine(state, b.type, b.level, b.path)),
        ...(supported ? [el('div', { class: 'opt-stat ground-on' }, '✓ ' + synergyText(rule) + ' durch ' + CONFIG.buildings[rule.neighbor].name)] : []),
        ...helpedLines(state, slot),
        ...(ring ? [el('div', { class: 'opt-stat ground-on' }, '✓ Schließt Wege um deine Mauern. Gegner greifen die Ringmauer nicht an.')] : []),
        ...(slot.kind === 'wall' && !b.ruined && CONFIG.buildings[b.type].blocksRoad !== false
          ? detourLines(state, state.paths.flatMap(p => p.walls.filter(w => w.slot === slot.id).map(w => ({ pathId: p.id, detour: w.detour }))))
          : [])));
      if (b.ruined) {
        const cost = rebuildCostOf(state, b.type, b.level, b.path);
        body.push(el('button', { class: `btn option${state.gold >= cost ? '' : ' poor'}`, onclick: () => handlers.onRebuild(slot.id) },
          el('span', { class: 'opt-icon' }, '⚒'),
          el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Wiederaufbauen'),
            el('span', { class: 'opt-desc' }, 'Ruinen bringen nichts, bis sie wieder stehen.')),
          el('span', { class: 'opt-cost' }, `🪙 ${cost}`)));
      } else {
        const parts = lineMates(state, slot).length;
        if (parts > 1) body.push(el('p', { class: 'muted' }, `Der ganze Mauerzug wächst mit: ${parts} Abschnitte.`));
        body.push(upgradeTreeView({ el, fmt, icon: buildingIcon, baseName: CONFIG.buildings[b.type].name }, {
          state, building: b, parts, blocked: lineReason(state, slot),
          onUpgrade: (path) => handlers.onUpgrade(slot.id, path), onRefit: (path) => handlers.onRefit(slot.id, path),
        }));
      }
    }
    if (b?.type === 'barracks' && !b.ruined && state.phase === 'day' && !handlers.guiding()) {
      body.push(el('p', { class: 'opt-desc' }, slot.rally ? '⚑ Sammelpunkt gesetzt. Die Truppen halten ihn in der Nacht.'
        : 'Ohne Sammelpunkt gehen die Truppen zur nächsten angegriffenen Straße.'));
      body.push(menuButton(slot.rally ? '⚑ Sammelpunkt versetzen' : '⚑ Sammelpunkt setzen', () => handlers.onPickRally(slot.id), !slot.rally));
      if (slot.rally) body.push(menuButton('Sammelpunkt löschen', () => handlers.onClearRally(slot.id)));
    }
    if (b && state.phase === 'day' && !handlers.guiding()) {
      if (!b.ruined && !ring) body.push(menuButton('Versetzen',
        () => handlers.onPickBuilding(b.type, slot.id)));
      const refund = b.ruined ? 0 : Math.floor(CONFIG.buildings[b.type].cost * CONFIG.placement.refundFactor);
      body.push(menuButton('Abreißen', () => showMenuPanel(
        el('h2', {}, 'Gebäude abreißen?'),
        el('p', {}, 'Du erhältst ' + refund + ' Gold.' + (b.type === 'barracks' ? ' Die Truppen verlassen dein Dorf.' : '')),
        menuButton('Abriss bestätigen', () => { closeModal(); handlers.onDemolish(slot.id); }, true),
        menuButton('Abbrechen', closeModal),
      )));
    }
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden', 'tool');
  }

  /** Tap on the keep: its stage, its numbers and how it grows. */
  function openKeep(state) {
    const stage = castleProjectLevel(state);
    const { names } = THEME.keep;
    const forecast = keepForecast(state);
    const next = keepStep(state);
    // NK-126: the next stage with its before → after, and one button that builds it.
    const button = (label, cost, onclick) => el('button', { class: 'btn wide accent' + (state.gold < cost ? ' poor' : ''), onclick }, `${label} · ${fmt(cost)} Gold`);
    const ruin = state.slots[next.slot]?.building;
    const action = {
      build: () => button('Steinmetz an die Felsen', next.cost, () => handlers.onPickBuilding('mason')),
      rebuild: () => button('Steinmetz wieder aufbauen', rebuildCostOf(state, 'mason', ruin.level, ruin.path), () => handlers.onRebuild(next.slot)),
      upgrade: () => button('Ausbauen zur ' + names[stage + 1], next.cost, () => handlers.onKeepUpgrade(next.slot)),
      blocked: () => el('p', { class: 'opt-blocked' }, '✕ Dein Steinmetz baut Mauerwerk. Baue einen zweiten Steinmetz für den Burgbau.'),
      done: () => el('p', { class: 'opt-stat ground-on' }, '✓ Der Bergfried ist voll ausgebaut.'),
    }[next.kind]();
    const stepNote = next.kind === 'build' ? 'Der Steinmetz liefert den Stein. Er braucht Felsen in der Nähe.' : null;
    buildSheet('Bergfried · ' + names[stage],
      el('ol', { class: 'keep-stages', 'aria-label': 'Ausbaustufen des Bergfrieds' }, ...names.map((name, i) =>
        el('li', { class: i === stage ? 'now' : i < stage ? 'done' : '' }, name))),
      ...(forecast ? [
        el('p', { class: 'opt-stat effect-lead' }, 'Mit der ' + names[stage + 1] + ':'),
        el('dl', { class: 'council-effects keep-forecast' }, ...forecast.map(({ label, from, to }) =>
          el('div', {}, el('dt', {}, label), el('dd', {}, fmt(from) + ' → ' + fmt(to))))),
      ] : [el('p', { class: 'opt-stat' }, fmt(Math.ceil(state.castle.hp)) + ' / ' + fmt(state.castle.maxHp) + ' LP · Burgpfeile: '
        + fmt(castleArrowDamage(state)) + ' Schaden · Reichweite ' + fmt(castleRange(state)))]),
      ...(stepNote ? [el('p', { class: 'opt-desc' }, stepNote)] : []),
      el('p', { class: 'opt-desc' }, 'Fällt der Bergfried, ist die Partie verloren. Jede Stufe bringt mehr Gold am Morgen, stärkere Burgpfeile und Platz für einen zweiten Mauerring.'),
      action);
  }

  function closeSlot() { sheet.classList.add('hidden'); }

  function openRally(rally) {
    const { engageRadius, rallyRange } = CONFIG.troops;
    buildSheet('Sammelpunkt setzen',
      el('p', {}, rally.preview ? 'Prüfe die Vorschau. Ziehe oder tippe, um sie zu ändern.'
        : 'Tippe auf den Ort, den die Truppen dieser Kaserne in der Nacht halten. Zum Beispiel hinter einer Mauer an der Straße.'),
      ...(rally.blocked ? [el('p', { class: 'opt-blocked' }, '✕ ' + rally.blocked)] : []),
      el('p', { class: 'opt-stat' }, 'Die Truppen greifen Gegner im Umkreis von ' + fmt(engageRadius) + ' an. Verwundete ruhen in der Kaserne und kommen zurück.'),
      el('p', { class: 'opt-stat muted' }, 'Höchstens ' + fmt(rallyRange) + ' von der Kaserne entfernt. Der Sammelpunkt kostet nichts.'),
      ...(rally.preview ? [menuButton('Bestätigen', handlers.onConfirmRally, true)] : []));
  }

  // --- End screen ----------------------------------------------------------
  function showEnd(state) {
    const won = state.phase === 'won';
    const endless = state.campaign === 'endless';
    const st = state.stats;
    const result = state.result;
    const art = menuArt(state.phase);
    art.classList.add('campaign-art');
    const index = CONFIG.campaignOrder.indexOf(state.campaign);
    const nextId = won && index >= 0 ? CONFIG.campaignOrder[index + 1] : undefined;
    const next = nextId && CONFIG.campaigns[nextId];
    const row = (k, v) => [el('span', {}, k), el('b', {}, fmt(v))];
    openModal(
      el('h2', {}, won ? 'Die Festung hält stand!' : result?.objectiveMissed ? 'Der Burgbau blieb unvollendet' : 'Die Burg ist gefallen'),
      art,
      el('p', {}, result?.objectiveMissed
        ? `Du hast ${lastNight(state)} Nächte überstanden. Der Burgbau beim Steinmetz erreichte Stufe 3 nicht.`
        : won ? (state.campaign === 'citadel' ? `Deine Burg hat Stufe 3 erreicht und ${lastNight(state)} Nächte standgehalten.`
          : `Du hast alle ${lastNight(state)} Nächte überstanden.`)
        : `Die Gegner haben die Burg in Nacht ${state.night} eingenommen.`),
      ...(endless ? [el('p', { class: 'campaign-card-stars' }, 'Überstandene Nächte: ' + fmt(state.night - 1)),
        el('p', {}, 'Bestwert: ' + fmt(handlers.sessionInfo().records['endless:' + state.difficulty] ?? 0))] : []),
      won && result ? el('p', { class: 'campaign-stars', 'aria-label': result.stars + ' von 3 Sternen' },
        ...Array.from({ length: 3 }, (_, i) => el('span', { 'aria-hidden': 'true' }, i < result.stars ? '★' : '☆'))) : '',
      won && result ? el('p', {}, result.castle ? 'Die Burg hatte am Ende mindestens die Hälfte ihrer LP.' : 'Der Burg fehlte am Ende mehr als die Hälfte ihrer LP.') : '',
      won && result ? el('p', {}, result.buildings ? 'Kein Gebäude ging verloren.' : 'In der Kampagne gingen Gebäude verloren.') : '',
      !won && result?.direction ? el('p', {}, 'Letzter Angriff aus ' + result.direction + (result.side ? ' (' + result.side + ')' : '') + ' · ' + result.enemy + '.') : '',
      !won && result?.breach ? el('p', {}, (result.breachBuilding === 'gate' ? 'Das Wachtor am ' : 'Die Palisade am ')
        + result.breach + ' fiel in dieser Nacht.') : '',
      !won && result?.defence === 'overflown' ? el('p', {}, 'Der Gegner überflog die Straßensperren.') : '',
      !won && result?.defence === 'open' && !result.breach ? el('p', {}, 'Auf dieser Straße stand keine intakte Sperre.') : '',
      ...(won ? [] : defeatAdvice(state).map(line => el('p', { class: 'opt-desc' }, line))),
      el('div', { class: 'stats' },
        ...row('Besiegte Gegner', st.kills), ...row('Gebaute Gebäude', st.built),
        ...row('Zerstörte Gebäude', st.lost),
        ...row('Verdientes Gold', st.goldEarned)),
      ...(won ? [] : [menuButton('Nochmal · ' + CONFIG.campaigns[state.campaign].name,
        () => { closeModal(); handlers.onNewGame(state.difficulty, state.campaign); }, true)]),
      ...(won && !next && CONFIG.campaigns[state.campaign].epilogue
        ? [el('p', { class: 'campaign-goal' }, CONFIG.campaigns[state.campaign].epilogue)] : []),
      ...(next ? [el('p', { class: 'campaign-goal' }, 'Neu offen: ' + next.name + ' – ' + next.story),
        menuButton('Weiter · ' + next.name, () => { closeModal(); handlers.onNewGame(state.difficulty, nextId); }, true)] : []),
      ...(state.report ? [menuButton('Letzte Nacht im Detail', () => showNightReport(state.report, { state, back: () => showEnd(state) }))] : []),
      menuButton('Hauptmenü', openMenu, won && !next),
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
  let guideKey = '';
  let lastResources = '';

  let lastHud = '';
  let lastGoals = '';

  /** NK-151: one row of the goal box. The keep row is a button by day: it opens the keep window with the next step. */
  function goalRow(row, day) {
    const head = [el('span', { class: 'goal-icon', 'aria-hidden': 'true' }, row.icon), el('span', { class: 'goal-label' }, row.label)];
    if (row.kind === 'fortress' && day) {
      return el('button', { class: 'goal-row goal-fortress' + (row.open ? ' open' : ''), onclick: () => handlers.onShowFortress() }, ...head,
        el('span', { class: 'goal-values' }, ...row.values.map(v => el('b', {}, v))), el('span', { class: 'goal-step' }, '›'));
    }
    if (row.kind !== 'keep') {
      return el('div', { class: 'goal-row' + (row.alert ? ' alert' : '') }, ...head,
        el('span', { class: 'goal-values' }, ...row.values.map(v => el('b', {}, v))));
    }
    const pips = el('span', { class: 'goal-pips', 'aria-label': `Stufe ${row.level} von ${row.max}` },
      ...Array.from({ length: row.max }, (_, i) => el('i', { class: i < row.level ? 'on' : '' })));
    const body = [...head, pips,
      el('span', { class: 'goal-step' }, row.step + (day ? ' ›' : '')),
      ...(row.gains.length ? [el('span', { class: 'goal-values' }, ...row.gains.map(v => el('b', {}, v)))] : [])];
    return day ? el('button', { class: 'goal-row goal-keep', onclick: () => handlers.onShowKeep() }, ...body)
      : el('div', { class: 'goal-row goal-keep' }, ...body);
  }

  return {
    openMenu,
    hudBottom: () => hudBottom,
    /** QA 15.12.: screen rects of the boxes over the map (goal box, scout card) – map signs move below them. */
    coverRects: () => [strategy, scout].filter(e => !e.classList.contains('hidden')).map(e => e.getBoundingClientRect()).filter(r => r.width > 0),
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
      // QA 16.12.: lift the card above the named button or the marked site (measured only when either changes).
      const spot = !focus && point ? Math.round(point.x / 8) + ',' + Math.round(point.y / 8) : '';
      const key = (focus ? selector + focus.classList.contains('hidden') : spot) + '|' + text + '|' + innerWidth + 'x' + innerHeight;
      if (key === guideKey) return;
      guideKey = key;
      const r = focus?.getBoundingClientRect();
      const ring = THEME.guide.ring;
      const target = r ? r : spot ? { left: point.x - ring, right: point.x + ring, top: point.y - ring, bottom: point.y + ring } : null;
      guideBox.style.transform = '';
      const lift = guideLift(guideBox.getBoundingClientRect(), target, THEME.guide.gap);
      guideBox.style.transform = lift ? 'translateY(' + -lift + 'px)' : '';
    },
    clearToast() { clearTimeout(toastTimer); toast.classList.remove('show'); },
    showToast,
    openModal,
    closeModal,
    openSlot,
    openConstruction,
    openPlacement,
    openRally,
    openKeep,
    closeSlot,
    showEnd,
    showNightReport,
    showCouncil,
    showError,
    isSheetOpen: () => !sheet.classList.contains('hidden'),
    /** While the finger draws a wall the sheet moves out of the way. */
    setDrawing(on) { sheet.classList.toggle('away', on); },
    setWallConfirm,
    isToolBar: () => sheet.classList.contains('tool'),
    /** Screen y where the low bar begins (the map is free above it). */
    toolBarTop: () => sheet.offsetTop,
    sheetWidth: () => sheet.offsetWidth,
    setAttackEdges(edges) {
      attackEdges.classList.toggle('hidden', edges.length === 0);
      attackEdges.replaceChildren(...edges.map(({ arrow, name, count, left, top, alignX, alignY }) =>
        el('li', { style: `left:${left}px;top:${top}px;transform:translate(${-alignX * 100}%,${-alignY * 100}%)` },
          el('span', { 'aria-hidden': 'true' }, arrow), `${name} · ${count} Gegner`)));
    },
    setScout,
    setLesson,
    /** Screen rectangle of the open (not folded) lesson card, or null. */
    lessonRect: () => (scout.classList.contains('lesson') && !scout.classList.contains('hidden') && !scout.classList.contains('folded') ? scout.getBoundingClientRect() : null),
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
      const rows = goalRows(state, view.guiding);
      const left = night ? state.enemies.length + state.wave.queue.length - state.wave.next : 0;
      const goals = JSON.stringify(rows);
      const key = `${goals}|${view.guiding}|${view.guideEvent}|${state.council.points}|${state.phase}|${state.night}|${left}|${view.approach}|${view.hint}|${view.bare.map(({ pathId }) => pathId)}`;
      if (key === lastHud) return;
      lastHud = key;
      progress.classList.toggle('hidden', total === null);
      if (total !== null) {
        progress.max = total;
        progress.value = state.phase === 'won' || state.result?.objectiveMissed ? total : state.night - 1;
      }
      objective.classList.toggle('hidden', !rows.length);
      strategy.classList.toggle('hidden', !rows.length && !view.hint && !view.bare.length);
      if (goals + day !== lastGoals) {
        lastGoals = goals + day;
        objective.replaceChildren(...rows.map(row => goalRow(row, day)));
      }
      const councilFirst = view.guideEvent === 'buyDecree';
      councilBtn.classList.toggle('hidden', !day || (view.guiding && !councilFirst));
      constructionBtn.classList.toggle('hidden', !day || (view.guiding && !view.guideBuilding));
      reportBtn.classList.toggle('hidden', !day || !state.report || view.guiding);
      // Unspent crown points make the council button stand out, so the council is easy to find.
      councilBtn.classList.toggle('has-points', state.council.points > 0);
      councilBtn.textContent = state.council.points > 0 ? '👑 Kronrat · ' + fmt(state.council.points) + (state.council.points === 1 ? ' Punkt frei' : ' Punkte frei') : '👑 Kronrat';
      mainBtn.disabled = day && councilFirst;
      if (night) {
        const remaining = left === 1 ? 'Noch 1 Gegner' : `Noch ${left} Gegner`;
        mainBtn.replaceChildren(el('span', {}, '⏩ Nacht überspringen'),
          el('small', {}, view.approach ? 'Zeitraffer · ' + remaining : remaining));
      } else {
        // An attacked road that nothing damages shows on the start button itself, in red.
        const open = day && !councilFirst ? view.bare : [];
        const label = day ? councilFirst ? 'Erst Kronrat öffnen' : `🌙 Nacht ${state.night} starten` : 'Ergebnis zeigen';
        if (open.length) {
          mainBtn.replaceChildren(el('span', {}, label), el('small', { class: 'danger' }, open.length === 1
            ? `⚠ ${open[0].name}: 0 Türme · ${open[0].enemies} Gegner`
            : `⚠ ${open.length} Straßen: 0 Türme · ${open.reduce((n, r) => n + r.enemies, 0)} Gegner`));
        } else mainBtn.textContent = label;
      }
      mainBtn.classList.toggle('ended', !day && !night);
      mainBtn.classList.toggle('approach', Boolean(view.approach));
      hint.textContent = view.hint || '';
      hint.classList.toggle('hidden', !view.hint);
      // Before the night: name every attacked road that nothing defends. Tap shows it.
      const bare = day ? view.bare : [];
      warning.classList.toggle('hidden', !bare.length);
      if (bare.length) {
        warning.textContent = bare.length === 1
          ? `⚠ ${bare[0].name}${bare[0].walled ? ': kein Turm' : ' ohne Schutz'} ›`
          : `⚠ ${bare.length} Straßen ohne Turm ›`;
      }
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
