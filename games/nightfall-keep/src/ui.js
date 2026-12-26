// DOM HUD + menus. Large touch targets, German texts.
import { menuArt, mapThumb } from './menu-art.js';
import { THEME } from './theme.js';
import { buildingSpriteName, drawBuildingSprite, keepSpriteName, spriteReady, drawSprite, loadSprite, towerSpriteName } from './sprites.js';
import { archerBow, synergyText } from './drawing.js';
import { GAME, CONFIG } from './config.js';
import { icon } from './icons.js';
import { defeatAdvice, lastNight, nightLabel } from './sim/campaign.js';
import { slotLinks, synergyBonus } from './sim/synergies.js';
import { siteRule, terrainOf } from './sim/terrain.js';
import { castleArrowDamage, castleRange, councilFocus } from './sim/council.js';
import { closedReason, keepStage, nextStage, unlockStage, upgradeClosed } from './sim/keep.js';
import { byThreat, countLabel } from './sim/morning-choice.js';
import { bossNight } from './sim/waves.js';
import { freeSquads } from './sim/troops.js';
import { walkersAround } from './sim/detour.js';
import { buildCostOf, rebuildCostOf, maxHpOf, buildingDef, upgradeOptions } from './sim/rules.js';
import { councilPanel } from './ui-council.js';
import { isRingWall } from './sim/wall-line.js';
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

const spriteUrl = (name) => new URL('../assets/' + name + '.png', import.meta.url).href;

export function createUI(root, handlers) {
  // --- Top bar: gold, night, keep – nothing else -----------------------------
  const goldText = el('b', {}); const nightText = el('b', {}); const keepText = el('b', {});
  const keepMeter = el('i', { class: 'keep-meter' });
  const nightBtn = el('button', { class: 'res', onclick: () => handlers.onNightReport(), 'aria-label': 'Letzte Morgenbilanz' }, icon('moon'), nightText);
  const resPill = el('div', { class: 'pill resources', id: 'hud-resources' },
    el('span', { class: 'res', 'aria-label': 'Gold' }, icon('coin'), goldText), nightBtn,
    el('button', { class: 'res keep-res', onclick: () => handlers.onShowKeep(), 'aria-label': 'Bergfried' }, icon('keep'), keepText, el('span', { class: 'keep-track' }, keepMeter)));
  const speedButtons = [0, 1, 2, 3].map((s) =>
    el('button', { class: 'btn speed', 'data-speed': s, onclick: () => handlers.onSpeed(s) },
      s === 0 ? '❚❚' : `${s}×`));
  const speeds = el('div', { class: 'speeds hidden' }, ...speedButtons);
  const choice = el('section', { class: 'choice hidden', 'aria-live': 'polite' });
  const bar = el('div', { class: 'hud-bar' }, resPill, choice,
    el('div', { class: 'hud-right' }, speeds, el('button', { class: 'btn menu-open', 'aria-label': 'Menü', onclick: () => openMenu() }, icon('menu'))));
  root.append(bar);
  let hudBottom = bar.getBoundingClientRect().bottom;
  const measureHud = () => { hudBottom = bar.getBoundingClientRect().bottom; };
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
          ...(started ? [el('p', { class: 'home-progress' }, progress)] : []),
          el('p', { class: 'hud-ver' }, 'Version ' + GAME.version)),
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
      el('p', {}, 'Rot zeigt am Morgen, woher der Feind heute Nacht kommt. Ziehe dort eine Mauer und stelle Türme dahinter.'),
      el('p', {}, 'Der Bergfried wächst in fünf Stufen. Jede Stufe öffnet etwas Neues und bringt mehr Gold am Morgen. Das Gold reicht selten für beides.'),
      el('p', {}, 'Nachts kämpfen Türme von selbst. Tippe auf eine Mauer: Der nächste freie Trupp läuft hin.'),
      el('p', {}, 'Jede dritte Nacht ist ein besonderer Angriff. In Nacht zwölf kommt der Endgegner. Nur Türme auf Stufe 3 durchdringen seine Rüstung.'),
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

  // --- Bottom: at most five build buttons, the night button, the council ------------
  const mainBtn = el('button', { class: 'btn main-action', onclick: () => handlers.onMainAction() }, '');
  const councilBtn = el('button', { class: 'btn council-open hidden', onclick: handlers.onCouncil }, icon('crown'), el('span'));
  const buildBar = el('div', { class: 'build-bar hidden', role: 'toolbar', 'aria-label': 'Bauen' });
  const squadHint = el('p', { class: 'squad-hint pill hidden' }, icon('shield'), el('span'));
  const attackEdges = el('ul', { class: 'attack-edges hidden', 'aria-label': 'Angriffsseiten außerhalb des Sichtfelds' });
  root.append(mainBtn, councilBtn, buildBar, squadHint, attackEdges);

  let barKey = '';
  function setBuildBar(state, picked) {
    const items = CONFIG.buildBar.map((type) => {
      const closed = closedReason(state, type);
      const full = type === 'barracks' && state.slots.filter(s => s.building?.type === 'barracks').length >= CONFIG.troops.maxSquads;
      return { type, closed, full, cost: buildCostOf(state, type), poor: state.gold < buildCostOf(state, type) };
    });
    const key = JSON.stringify(items) + picked + keepStage(state);
    const pictures = { archer: towerSpriteName(keepStage(state)), palisade: keepStage(state) >= 2 ? 'wall-segment' : null };
    if (key === barKey) return;
    barKey = key;
    buildBar.replaceChildren(...items.map(({ type, closed, full, cost, poor }) => {
      const def = CONFIG.buildings[type];
      return el('button', { class: 'btn build' + (closed ? ' closed' : poor || full ? ' poor' : '') + (picked === type ? ' picked' : ''), 'data-build': type,
        onclick: () => (closed || full ? showToast(closed ?? 'Mehr als ' + CONFIG.troops.maxSquads + ' Trupps führst du nicht.') : handlers.onPickBuilding(type)) },
      buildingIcon(type, def, null, pictures[type]), el('span', { class: 'build-name' }, type === 'palisade' ? 'Mauer' : def.name),
      el('span', { class: 'build-cost' }, ...(closed ? [icon('lock'), 'ab Stufe ' + (unlockStage(type) + 1)] : full ? ['5 / 5'] : [(type === 'palisade' ? 'ab ' : '') + fmt(cost)])));
    }));
  }

  // --- The morning's question: secure tonight's side, or grow the keep? -------------------
  const list = (words) => words.length > 1 ? words.slice(0, -1).join(', ') + ' und ' + words.at(-1) : words[0];
  let choiceKey = '';
  /** `c` = morningChoice(state) or null (hidden). */
  function setChoice(state, c) {
    const key = c ? JSON.stringify([c, state.gold, state.night]) : '';
    if (key === choiceKey) return;
    choiceKey = key;
    choice.classList.toggle('hidden', !c);
    if (!c) return;
    const { wave } = state;
    const totals = {};
    for (const { counts } of c.sides) for (const type in counts) totals[type] = (totals[type] ?? 0) + counts[type];
    const kinds = byThreat(totals);
    const from = 'aus ' + list(c.sides.map(s => s.name));
    const special = wave.boss ? CONFIG.enemies[wave.boss].name : wave.special ? CONFIG.enemies[wave.special].night : null;
    const headline = (special ?? 'Heute Nacht') + ' ' + from + ': ' + list(kinds.map(([type, n]) => (CONFIG.enemies[type].boss ? 'Endgegner' : countLabel(type, n))));
    const { secure, grow, both, weak } = c;
    const boss = bossNight(state.campaign, state.night);
    const question = !grow ? secure ? 'Dein Bergfried ist fertig. Jede Münze geht jetzt in die Verteidigung.' : 'Alles ist gesichert.'
      : !secure ? 'Diese Seite hält. Heute ist Zeit für den Ausbau.'
        : both ? 'Heute reicht das Gold für beides.'
          : `Sichern oder ausbauen? Dein Gold reicht nur für eines.`;
    const need = [weak.wall ? 'Mauer' : '', weak.towers ? weak.towers + (weak.towers === 1 ? ' Turm' : ' Türme') : ''].filter(Boolean).join(' + ');
    const level = weak.protection >= CONFIG.threat.safe ? 'good' : weak.protection >= 0.4 ? 'fair' : 'bad';
    const meter = el('i', { class: 'guard-meter ' + level, 'aria-label': 'Schutz ' + Math.round(100 * weak.protection) + ' %' }, el('i', { style: `transform:scaleX(${Math.max(0.04, weak.protection).toFixed(2)})` }));
    choice.replaceChildren(
      el('div', { class: 'choice-text' }, el('strong', {}, headline), el('span', {}, question + (boss - state.night <= 2 && boss > state.night ? ' Endgegner in ' + (boss - state.night) + (boss - state.night === 1 ? ' Nacht.' : ' Nächten.') : ''))),
      el('button', { class: 'btn choice-secure' + (secure ? '' : ' done'), onclick: () => handlers.onSecure(weak.pathId) },
        icon(secure ? 'shield' : 'check'), el('span', { class: 'choice-label' }, el('b', {}, weak.name + (secure ? ' sichern' : ' hält')), meter,
          el('small', {}, secure ? need + ' · ' + fmt(weak.cost) + ' Gold' : 'Schutz reicht'))),
      ...(grow ? [el('button', { class: 'btn choice-grow' + (state.gold < grow.cost ? ' poor' : ''), onclick: () => handlers.onShowKeep() },
        el('img', { alt: '', src: spriteUrl(keepSpriteName(grow.stage)) }), el('span', { class: 'choice-label' }, el('b', {}, grow.name),
          el('small', {}, 'Neu: ' + grow.unlock.name), el('small', {}, fmt(grow.cost) + ' Gold')))] : []));
  }

  function showNightReport(report, opts) {
    if (report) openModalPanel(nightReportPanel({ el, fmt, menuButton, closeModal, onShowSlot: handlers.onShowSlot, onShowTrail: handlers.onShowTrail }, report, opts));
  }

  function showCouncil(state, selected = councilFocus(state)) {
    const again = !modal.classList.contains('hidden') && modal.querySelector('.council-panel');
    const panel = councilPanel({ el, fmt }, { state, selected, onClose: closeModal,
      onSelect: id => showCouncil(state, id), onBuy: handlers.onBuyDecree });
    if (again) panel.style.animation = 'none'; // a tap in the tree only swaps the card, the panel does not pop in again
    openModalPanel(panel);
  }

  // --- Slot sheet (day) ------------------------------------------------------
  const sheet = el('div', { class: 'sheet hidden' });
  root.append(sheet);

  // ✓ and ✕ beside a drawn wall: the wall is only built by ✓.
  const wallNo = el('button', { class: 'btn', onclick: () => handlers.onCancelWall(), 'aria-label': 'Verwerfen' }, '✕');
  const wallYes = el('button', { class: 'btn accent', onclick: () => handlers.onConfirmPlacement(), 'aria-label': 'Bauen' });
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

  /** At most two numbers per building: what it does, then what it withstands. */
  function chips(state, type, level = 1, path = null) {
    const def = buildingDef(type, level, path);
    const out = [];
    if (def.income) out.push(['Gold am Morgen', '+' + fmt(def.income)]);
    if (def.range) out.push(['Schaden', fmt(def.damage)], ['Reichweite', fmt(def.range)]);
    if (type === 'barracks') out.push(['Soldaten', fmt(def.troopCap ?? CONFIG.troops.capPerBarracks)], ['Schaden', fmt(def.troopDamage ?? CONFIG.troops.damage)]);
    if (!def.range) out.push(['LP', fmt(maxHpOf(state, type, level, path))]);
    return el('dl', { class: 'chips' }, ...out.slice(0, 2).flatMap(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, value))));
  }

  function buildSheet(title, ...body) {
    const close = el('button', { class: 'btn sheet-close', onclick: handlers.onCloseSlot, 'aria-label': 'Schließen' }, icon('close'));
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden', 'tool', 'keep-sheet');
  }

  /** `own` = a picture of its own (the tower and wall of the keep's stage) instead of the type's. */
  function buildingIcon(type, def, path = null, own = null) {
    const badge = el('canvas', { class: 'building-icon', width: 96, height: 96, 'aria-hidden': 'true' });
    const context = badge.getContext('2d');
    function paint() {
      context.clearRect(0, 0, 96, 96);
      if (own && drawSprite(context, loadSprite(own), 48, 48, 94)) return;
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
    const names = new Set([own, buildingSpriteName(type, path), buildingSpriteName(type)]);
    for (const name of names) {
      if (name) spriteReady(name).then(() => { if (badge.isConnected) paint(); });
    }
    paint();
    return badge;
  }

  /** One line per road: can enemies walk around this wall, and who would? */
  function detourLines(state, detours) {
    return (detours ?? []).map(({ pathId, detour }) => {
      const road = detours.length > 1 ? state.paths[pathId].name + ': ' : '';
      if (!detour) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + road + 'Kein Weg herum. Gegner müssen die Mauer brechen.');
      const names = walkersAround(state, pathId, detour).map(type => CONFIG.enemies[type].name);
      if (!names.length) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + road + 'Lang genug: Kein Gegner geht herum.');
      return el('p', { class: 'opt-blocked' }, road + names.join(', ') + ' gehen herum. Ziehe die Mauer bis an Wald, Felsen oder Bach.');
    });
  }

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

  /** While the player places something: one low bar with a name, one sentence and what this spot gives. ✓ and ✕ stand at the spot. */
  function openPlacement(state, placement) {
    const { type, slotId, preview, wallLine, links = [], ground, blocked } = placement;
    const def = CONFIG.buildings[type];
    const base = buildCostOf(state, type);
    const cost = placement.wallCost ?? wallLine?.cost ?? (slotId === null ? base : Math.ceil(base * CONFIG.placement.moveFactor));
    const wall = def.slot === 'wall';
    const lines = [];
    if (blocked) lines.push(el('p', { class: 'opt-blocked' }, blocked.reason));
    else if (!preview) {
      const rule = siteRule(type);
      lines.push(el('p', {}, wall ? 'Ziehe mit dem Finger quer über die rote Straße. Halte kurz an für eine Ecke. Lange drücken reißt eine Mauer ab.'
        : rule ? `Tippe auf eine freie Stelle. Auf einem Hügel schießt er ${fmt(rule.amount(terrainOf(state)))} weiter.` : def.desc + ' Tippe auf eine freie Stelle.'));
    } else {
      const keep = wallLine && placement.fortress;
      if (keep?.choices?.length > 1) lines.push(...ringOptions(state, keep));
      if (keep?.gates) lines.push(el('p', { class: 'opt-stat ground-on' }, `Schließt den Ring: Wachen schießen von ${keep.gates} Toren.`));
      lines.push(...closeLines(state, placement.closes, Boolean(wallLine?.ring)), ...detourLines(state, placement.detours));
      if (ground?.active) lines.push(el('p', { class: 'opt-stat ground-on' }, `${ground.label}: +${fmt(ground.amount)} ${ground.unit}`));
      for (const { beneficiary, rule } of links) lines.push(el('p', { class: 'opt-stat ground-on' }, CONFIG.buildings[beneficiary].name + ': ' + synergyText(rule)));
      if (!lines.length) lines.push(el('p', {}, wall ? 'Der Haken baut die Mauer. Ziehe neu, um sie zu ändern.' : 'Der Haken baut. Tippe woanders hin, um es zu verschieben.'));
    }
    const ruler = placement.fortress === undefined && wall && !preview && handlers.canCloseRing() ? [el('button', { class: 'btn ring-plan', onclick: () => handlers.onShowFortress() }, 'Ring zeigen')] : [];
    buildSheet((wallLine?.ring ? 'Ringmauer' : wall ? 'Mauer' : def.name) + (slotId === null ? '' : ' versetzen') + ' · ' + (wall && !preview ? 'ab ' : '') + cost + ' Gold', ...lines.slice(0, 3), ...ruler);
    sheet.classList.add('tool');
  }

  /** NK-157: the two rings side by side – price, buildings inside, gates; the chosen one is outlined and drawn on the map. */
  function ringOptions(state, keep) {
    const text = { near: ['Enger Ring', 'Billig. Häuser draußen bleiben ungeschützt.'],
      far: ['Weiter Ring', 'Teurer. Schützt mehr Häuser und Höfe.'] };
    return [el('p', { class: 'opt-stat effect-lead' }, 'Wähle deinen Ring:'),
      el('div', { class: 'ring-choice' }, ...keep.choices.map((ring, i) => el('button', {
        class: 'btn option ring-option' + (i === keep.pick ? ' chosen' : '') + (state.gold < ring.cost ? ' poor' : ''),
        'aria-pressed': String(i === keep.pick), onclick: () => handlers.onShowFortress(i) },
        el('span', { class: 'opt-text' },
          el('span', { class: 'opt-name' }, text[ring.kind][0]),
          el('span', { class: 'opt-stat' }, `${ring.inside} von ${ring.total} Gebäuden drinnen`),
          el('span', { class: 'opt-stat' }, text[ring.kind][1])),
        el('span', { class: 'opt-cost' }, `${ring.cost} Gold`))))];
  }

  /** Tap on a building: what it does, the next upgrades as one or two cards, and the small tools below. */
  function openSlot(state, slot) {
    const b = slot.building;
    if (!b) return;
    const ring = isRingWall(slot);
    const def = buildingDef(b.type, b.level, b.path);
    const { settler } = CONFIG.buildings[b.type];
    const body = [];
    const rule = CONFIG.synergies.bonuses[b.type];
    const bonus = rule && !b.ruined && synergyBonus(state, slot, rule.effect);
    const helps = settler || b.type === 'barracks' ? slotLinks(state, slot).filter(l => l.beneficiary !== b.type) : [];
    body.push(el('p', {}, ring ? 'Schließt Wege um deine Mauern. Gegner greifen sie nicht an.' : def.desc), ...(b.ruined || settler ? [] : [chips(state, b.type, b.level, b.path)]),
      ...(bonus ? [el('p', { class: 'opt-stat ground-on' }, synergyText({ ...rule, amount: bonus }) + ' durch die Lage')] : []),
      ...(helps.length ? [el('p', { class: 'opt-stat ground-on' }, CONFIG.buildings[helps[0].beneficiary].name + ' daneben: ' + synergyText(helps[0].rule))] : []));
    if (b.ruined && !settler) {
      const cost = rebuildCostOf(state, b.type, b.level, b.path);
      body.push(menuButton('Wiederaufbauen · ' + fmt(cost) + ' Gold', () => handlers.onRebuild(slot.id), true));
    } else if (!settler) {
      body.push(...upgradeOptions(state, b).map((o) => upgradeCard(state, slot, o)));
    }
    if (state.phase === 'day' && !handlers.guiding() && !b.ruined) {
      const tools = [];
      if (slot.kind === 'wall' && !ring && freeSquads(state).length) tools.push(el('button', { class: 'btn', onclick: () => handlers.onSendSquad(slot.id) }, 'Trupp schicken'));
      if (!ring && !slot.wallLine) tools.push(el('button', { class: 'btn', onclick: () => handlers.onPickBuilding(b.type, slot.id) }, 'Versetzen'));
      if (!settler) tools.push(el('button', { class: 'btn', onclick: () => confirmDemolish(slot, b) }, 'Abreißen'));
      body.push(el('div', { class: 'sheet-tools' }, ...tools));
    }
    buildSheet((ring ? 'Ringmauer' : def.name) + (b.ruined ? ' · Ruine' : settler || slot.kind === 'wall' ? '' : ' · Stufe ' + b.level), ...body);
  }

  function confirmDemolish(slot, b) {
    const refund = b.ruined ? 0 : Math.floor(CONFIG.buildings[b.type].cost * CONFIG.placement.refundFactor);
    showMenuPanel(
      el('h2', {}, 'Abreißen?'),
      el('p', {}, 'Du erhältst ' + refund + ' Gold.' + (b.type === 'barracks' ? ' Der Trupp verlässt dein Dorf.' : '')),
      menuButton('Abreißen', () => { closeModal(); handlers.onDemolish(slot.id); }, true),
      menuButton('Behalten', closeModal));
  }

  /** What an upgrade changes most, as one line "Schaden 12 → 16". */
  function upgradeGain(state, type, from, to) {
    const a = buildingDef(type, from.level, from.path); const z = buildingDef(type, to.level, to.path);
    const troops = CONFIG.troops;
    const pairs = [['Gold am Morgen', a.income, z.income], ['Schaden', a.damage, z.damage], ['Soldaten', a.troopCap ?? troops.capPerBarracks, z.troopCap ?? troops.capPerBarracks],
      ['LP', maxHpOf(state, type, from.level, from.path), maxHpOf(state, type, to.level, to.path)]];
    const [label, before, after] = pairs.find(([, x, y]) => y !== undefined && x !== y) ?? pairs.at(-1);
    return label + ' ' + fmt(before) + ' → ' + fmt(after);
  }

  function upgradeCard(state, slot, option) {
    const b = slot.building;
    const closed = upgradeClosed(state, option.level);
    const { cost } = option;
    return el('button', { class: 'btn option' + (closed ? ' closed' : state.gold < cost ? ' poor' : ''),
      onclick: () => (closed ? showToast(closed + '.') : handlers.onUpgrade(slot.id, option.path)) },
    buildingIcon(b.type, option.def, option.path),
    el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, option.def.name), el('span', { class: 'opt-stat' }, upgradeGain(state, b.type, b, option)),
      ...(b.level === 1 ? [el('span', { class: 'opt-stat' }, option.def.desc)] : [])),
    el('span', { class: 'opt-cost' }, ...(closed ? [icon('lock'), ' ' + closed.replace('Erst ', '')] : [fmt(cost) + ' Gold'])));
  }

  /** Tap on the keep: the five stages as pictures, what the next one opens, and the one button that builds it. */
  function openKeep(state) {
    const stage = keepStage(state);
    const { stages, unlocks } = CONFIG.castle;
    const next = nextStage(state);
    const ladder = el('ol', { class: 'keep-stages', 'aria-label': 'Die fünf Stufen des Bergfrieds' }, ...stages.map((s, i) =>
      el('li', { class: i === stage ? 'now' : i < stage ? 'done' : i === stage + 1 ? 'next' : '' },
        el('img', { alt: '', src: spriteUrl(keepSpriteName(i)) }), el('b', {}, s.name),
        el('small', {}, s.unlock ? unlocks[s.unlock].name : 'Haus, Turm, Mauer'))));
    buildSheet('Bergfried · ' + stages[stage].name, ladder,
      ...(next ? [
        el('div', { class: 'keep-next' }, buildingIcon(next.unlock.building, CONFIG.buildings[next.unlock.building]),
          el('p', {}, el('b', {}, 'Neu: ' + next.unlock.name), el('span', {}, next.unlock.desc))),
        el('dl', { class: 'chips' }, el('div', {}, el('dt', {}, 'Gold am Morgen'), el('dd', {}, '+' + fmt(next.income))), el('div', {}, el('dt', {}, 'Burg-LP'), el('dd', {}, '+' + fmt(next.hp)))),
        ...(state.phase === 'day' ? [menuButton(next.name + ' bauen · ' + fmt(next.cost) + ' Gold', handlers.onKeepUpgrade, true)] : []),
      ] : [el('p', {}, 'Der Bergfried ist voll ausgebaut.'),
        el('dl', { class: 'chips' }, el('div', {}, el('dt', {}, 'Schaden je Pfeil'), el('dd', {}, fmt(castleArrowDamage(state)))), el('div', {}, el('dt', {}, 'Reichweite'), el('dd', {}, fmt(castleRange(state)))))]));
    sheet.querySelector('.btn.accent')?.classList.toggle('poor', Boolean(next) && state.gold < next.cost);
    sheet.classList.add('keep-sheet');
  }

  function closeSlot() { sheet.classList.add('hidden'); }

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
        ? `Du hast ${lastNight(state)} Nächte überstanden. Der Bergfried wurde nicht zur Burg.`
        : won ? (state.campaign === 'citadel' ? `Dein Bergfried wurde zur Burg und hielt ${lastNight(state)} Nächte.`
          : `Du hast alle ${lastNight(state)} Nächte überstanden.`)
        : `Die Gegner haben die Burg in Nacht ${state.night} eingenommen.`),
      ...(endless ? [el('p', { class: 'campaign-card-stars' }, 'Überstandene Nächte: ' + fmt(state.night - 1)),
        el('p', {}, 'Bestwert: ' + fmt(handlers.sessionInfo().records['endless:' + state.difficulty] ?? 0))] : []),
      won && result ? el('p', { class: 'campaign-stars', 'aria-label': result.stars + ' von 3 Sternen' },
        ...Array.from({ length: 3 }, (_, i) => el('span', { 'aria-hidden': 'true' }, i < result.stars ? '★' : '☆'))) : '',
      won && result ? el('p', {}, result.castle ? 'Die Burg hatte am Ende mindestens die Hälfte ihrer LP.' : 'Der Burg fehlte am Ende mehr als die Hälfte ihrer LP.') : '',
      won && result ? el('p', {}, result.buildings ? 'Kein Gebäude ging verloren.' : 'In der Kampagne gingen Gebäude verloren.') : '',
      !won && result?.direction ? el('p', {}, 'Letzter Angriff aus ' + result.direction + (result.side ? ' (' + result.side + ')' : '') + ' · ' + result.enemy + '.') : '',
      !won && result?.breach ? el('p', {}, 'Die Mauer am ' + result.breach + ' fiel in dieser Nacht.') : '',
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
  let lastHud = '';

  return {
    openMenu,
    hudBottom: () => hudBottom,
    /** Screen rects of the boxes over the map – map signs move below them. */
    coverRects: () => [choice, sheet].filter(e => !e.classList.contains('hidden')).map(e => e.getBoundingClientRect()).filter(r => r.width > 0),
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
    openPlacement,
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
    setAttackEdges(edges) {
      attackEdges.classList.toggle('hidden', edges.length === 0);
      attackEdges.replaceChildren(...edges.map(({ arrow, name, count, left, top, alignX, alignY }) =>
        el('li', { style: `left:${left}px;top:${top}px;transform:translate(${-alignX * 100}%,${-alignY * 100}%)` },
          el('span', { 'aria-hidden': 'true' }, arrow), `${name} · ${count} Gegner`)));
    },
    setChoice,
    isModalOpen: () => !modal.classList.contains('hidden'),
    setDebug(text) {
      debug.classList.toggle('hidden', text == null);
      if (text != null && debug.textContent !== text) debug.textContent = text;
    },
    /** Per-frame HUD update; touches the DOM only when something changed. */
    update(state, view) {
      const day = state.phase === 'day';
      const night = state.phase === 'night';
      const left = night ? state.enemies.length + state.wave.queue.length - state.wave.next : 0;
      const hp = Math.max(0, Math.ceil(state.castle.hp));
      const free = night ? freeSquads(state).length : 0;
      const squads = night && state.troops.length > 0;
      const placing = Boolean(view.placing);
      buildBar.classList.toggle('hidden', !day || placing);
      if (day && !placing) setBuildBar(state, view.guideBuilding);
      const key = [state.gold, state.phase, state.night, hp, state.castle.maxHp, state.council.points, left, view.approach, view.guideEvent, placing, free, squads, view.bare, Boolean(state.report)].join('|');
      if (key === lastHud) return;
      lastHud = key;
      goldText.textContent = fmt(state.gold);
      nightText.textContent = nightLabel(state);
      nightBtn.disabled = !day || !state.report;
      keepText.textContent = fmt(hp);
      keepMeter.style.transform = `scaleX(${(hp / state.castle.maxHp).toFixed(3)})`;
      keepMeter.classList.toggle('low', hp < state.castle.maxHp * 0.35);
      speeds.classList.toggle('hidden', !night);
      const councilFirst = view.guideEvent === 'buyDecree';
      const points = state.council.points;
      councilBtn.classList.toggle('hidden', !day || placing || (view.guideEvent && !councilFirst));
      // Unspent crown points make the council button stand out, so the council is easy to find.
      councilBtn.classList.toggle('has-points', points > 0);
      councilBtn.lastChild.textContent = points > 0 ? 'Kronrat · ' + fmt(points) : 'Kronrat';
      squadHint.classList.toggle('hidden', !squads);
      squadHint.lastChild.textContent = free ? (free === 1 ? '1 Trupp frei' : free + ' Trupps frei') + ' · Tippe auf eine Mauer' : 'Alle Trupps sind im Kampf';
      mainBtn.classList.toggle('hidden', day && placing);
      mainBtn.disabled = day && councilFirst;
      if (night) {
        mainBtn.replaceChildren(el('span', {}, 'Nacht überspringen'),
          el('small', {}, left === 1 ? 'Noch 1 Gegner' : `Noch ${left} Gegner`));
      } else {
        // A side that no tower reaches shows on the start button itself.
        const label = day ? councilFirst ? 'Erst Kronrat öffnen' : `Nacht ${state.night} beginnen` : 'Ergebnis zeigen';
        mainBtn.replaceChildren(el('span', {}, label), ...(day && !councilFirst && view.bare ? [el('small', { class: 'danger' }, view.bare)] : []));
      }
      mainBtn.classList.toggle('ended', !day && !night);
      mainBtn.classList.toggle('approach', Boolean(view.approach));
    },
    setSpeed(speed) {
      for (const b of speedButtons) b.classList.toggle('active', Number(b.dataset.speed) === speed);
    },
  };
}
