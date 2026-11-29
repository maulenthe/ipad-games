// DOM HUD + menus. Large touch targets, German texts.
import { GAME, CONFIG } from './config.js';
import { buildOptions, conquestInfo } from './sim/actions.js';
import { buildCostOf, rebuildCostOf, maxHpOf, buildingDef, upgradeOptions } from './sim/rules.js';

import { decreeReason } from './sim/council.js';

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
  const councilButton = el('button', {class: 'btn', onclick: openCouncil}, 'Kronrat');
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-title pill' }, GAME.title, el('span', { class: 'hud-ver' }, `v${GAME.version}`)),
    resources, councilButton,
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
    const wasClosed = modal.classList.contains('hidden');
    modal.replaceChildren(el('div', { class: 'panel' }, ...content));
    modal.classList.remove('hidden');
    if (wasClosed) handlers.onModal?.(true);
  }
  function closeModal() {
    modal.classList.add('hidden');
    handlers.onModal?.(false);
  }
  modal.addEventListener('pointerdown', (e) => { if (e.target === modal) closeModal(); });

  function openCouncil() {
    const state = handlers.getState();
    const council = state.council;
    const columns = Object.entries(CONFIG.council.branches).map(([branch, def]) => {
      const rank = council.ranks[branch];
      return el('section', {}, el('h3', {}, def.name), ...def.nodes.map((node, index) => {
        const active = index < rank;
        const reason = decreeReason(state, branch, node.id);
        const button = el('button', {class: 'btn decree', 'data-decree': node.id, onclick: () => {
          if (handlers.onDecree(branch, node.id)) openCouncil();
        }}, el('b', {}, node.name), el('span', {}, node.desc),
        el('small', {}, active ? '✓ Beschlossen' : (index >= CONFIG.council.openRanks && council.specialty && council.specialty !== branch)
          ? 'Andere Spezialisierung gewählt' : node.cost + (node.cost === 1 ? ' Kronpunkt' : ' Kronpunkte')));
        button.disabled = !!reason;
        return button;
      }));
    });
    openModal(el('div', {class: 'sheet-head'}, el('h2', {}, 'Kronrat · ' + council.points + ' KP'),
      el('button', {class: 'btn', 'aria-label': 'Schließen', onclick: closeModal}, '✕')),
      el('p', {}, council.specialty ? 'Deine Spezialisierung: ' + CONFIG.council.branches[council.specialty].name
        : 'Überstehe Nächte für Kronpunkte. Der dritte Beschluss eines Astes legt deine Spezialisierung fest.'),
      el('div', {class: 'council-grid'}, ...columns));
    modal.firstElementChild.classList.add('council-panel');
  }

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

  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => handlers.hasCheckpoint() ? confirmPoint(false, openMenu) : savePoint() }, 'Stand merken'),
      ...(handlers.hasCheckpoint() ? [restoreButton(openMenu)] : []),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Neues Spiel?'),
        el('p', {}, 'Der aktuelle Spielstand geht verloren.'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Ja, neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel'),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Tutorial neu starten?'), el('p', {}, 'Du beginnst ein neues Reich. Dein aktueller Spielstand geht verloren.'),
        el('button', {class: 'btn wide danger', onclick: () => { closeModal(); handlers.onGuideRestart(); }}, 'Neues Reich gründen'),
        el('button', {class: 'btn wide', onclick: openMenu}, 'Abbrechen')
      ) }, 'Tutorial neu starten'),
      el('button', {class: 'btn wide', onclick: () => { handlers.onTips(); openMenu(); }}, handlers.tipsEnabled() ? 'Tipps ausschalten' : 'Tipps einschalten'),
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
  const wardButton = el('button', {class: 'btn', onclick: handlers.onWard}, 'Burgsegen');
  const abilityBar = el('div', { class: 'ability-bar hidden' }, abilityBtn, wardButton);
  root.append(abilityBar);

  // --- Hint banner -------------------------------------------------------------
  const hint = el('div', { class: 'hint hidden' });
  root.append(hint);

  // --- Slot sheet (day) ------------------------------------------------------
  const sheet = el('div', { class: 'sheet hidden' });
  root.append(sheet);

  function statLine(state, type, level, path) {
    const def = buildingDef(type, level, path);
    const parts = [];
    if (def.income) parts.push(`+${def.income} Gold/Morgen`);
    if (type === 'barracks') parts.push(`bis ${CONFIG.troops.capPerBarracks} Truppen · +${CONFIG.troops.perMorning} pro Morgen`);
    if (type === 'barracks') {
      parts.push(`${def.troopHp ?? CONFIG.troops.hp} LP und ${def.troopDamage ?? CONFIG.troops.damage} Schaden je Trupp`);
      if (def.troopReach) parts.push(`Reichweite ${def.troopReach}`);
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
    if (def.wallCostFactor) parts.push(`−${Math.round((1 - def.wallCostFactor) * 100)} % Palisadenkosten`);
    if (def.wallHpFactor) parts.push(`+${Math.round((def.wallHpFactor - 1) * 100)} % Mauer-LP`);
    if (def.castleHpFactor) parts.push(`+${Math.round((def.castleHpFactor - 1) * 100)} % Burg-LP`);
    if (def.range) parts.push(`${def.damage} Schaden alle ${fmt(def.interval)} s · Reichweite ${fmt(def.range)}`);
    parts.push(`${fmt(maxHpOf(state, type, level, path))} LP`);
    return parts.join(' · ');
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
        const def = CONFIG.buildings[type];
        const cost = buildCostOf(state, type);
        const afford = state.gold >= cost;
        body.push(el('button', { class: `btn option${afford ? '' : ' poor'}`, 'data-build': type, onclick: () => handlers.onBuild(slot.id, type) },
          el('span', { class: 'opt-icon' }, def.icon),
          el('span', { class: 'opt-text' },
            el('span', { class: 'opt-name' }, def.name),
            el('span', { class: 'opt-desc' }, def.desc),
            el('span', { class: 'opt-stat' }, statLine(state, type))),
          el('span', { class: 'opt-cost' }, `🪙 ${fmt(cost)}`)));
      }
    } else {
      const def = buildingDef(b.type, b.level, b.path);
      body.push(el('div', { class: 'info' },
        el('div', { class: 'opt-name' }, `${def.icon} ${def.name} · Stufe ${b.level}${b.ruined ? ' (Ruine)' : ''}`),
        el('div', { class: 'opt-desc' }, def.desc),
        el('div', { class: 'opt-stat' }, statLine(state, b.type, b.level, b.path))));
      if (b.ruined) {
        const cost = rebuildCostOf(state, b.type, b.level, b.path);
        body.push(el('button', { class: `btn option${state.gold >= cost ? '' : ' poor'}`, onclick: () => handlers.onRebuild(slot.id) },
          el('span', { class: 'opt-icon' }, '⚒'),
          el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Wiederaufbauen'),
            el('span', { class: 'opt-desc' }, 'Ruinen bringen nichts, bis sie wieder stehen.')),
          el('span', { class: 'opt-cost' }, `🪙 ${cost}`)));
      } else {
        const options = upgradeOptions(state, b);
        if (b.level === 2 && !options.length) body.push(el('p', {class: 'muted'}, 'Stufe 3 braucht das Zeughaus im Kronrat.'));
        if (b.level === 1) body.push(el('p', { class: 'muted' }, 'Wähle einen Pfad für Stufe 2 und 3.'));
        for (const { path, level, def, cost } of options) {
          body.push(el('button', { class: `btn option${state.gold >= cost ? '' : ' poor'}`, onclick: () => handlers.onUpgrade(slot.id, path) },
            el('span', { class: 'opt-icon' }, def.icon),
            el('span', { class: 'opt-text' },
              el('span', { class: 'opt-name' }, `${def.name} auf Stufe ${level} ausbauen`),
              el('span', { class: 'opt-desc' }, def.desc),
              el('span', { class: 'opt-stat' }, statLine(state, b.type, level, path))),
            el('span', { class: 'opt-cost' }, `🪙 ${fmt(cost)}`)));
        }
      }
    }
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden');
  }

  function closeSlot() { sheet.classList.add('hidden'); }

  function openRegion(state, region) {
    const info = conquestInfo(state, region);
    const f = region.feature ? CONFIG.features[region.feature] : null;
    const close = el('button', { class: 'btn sheet-close', onclick: () => handlers.onCloseSlot() }, '✕');
    const gains = [`${info.slots - (f ? 1 : 0)} Bauplätze`];
    if (f) gains.push(`${f.icon} ${f.name}`);
    if (info.loot) gains.push(`${fmt(info.loot)} Gold Beute`);
    const front = info.newFronts > 0 ? `Die Front wird länger: +${info.newFronts} Angriffsrichtung${info.newFronts > 1 ? 'en' : ''}.`
      : info.newFronts < 0 ? 'Die Front wird kürzer.' : 'Die Zahl der Angriffsrichtungen bleibt gleich.';
    const afford = !info.reason;
    sheet.replaceChildren(
      el('div', { class: 'sheet-head' }, el('h3', {}, region.name), close),
      el('div', { class: 'info' },
        el('div', { class: 'opt-desc' }, `Bringt: ${gains.join(' · ')}`),
        el('div', { class: 'opt-desc' }, front),
        el('div', { class: 'opt-stat' }, 'Größeres Reich: In jeder Nacht kommen mehr Gegner.')),
      el('button', { class: `btn option${afford ? '' : ' poor'}`, onclick: () => handlers.onConquer(region.id) },
        el('span', { class: 'opt-icon' }, '⚑'),
        el('span', { class: 'opt-text' }, el('span', { class: 'opt-name' }, 'Region erobern'),
          el('span', { class: 'opt-desc' }, info.reason ?? 'Deine Truppen erobern die Region sofort.')),
        el('span', { class: 'opt-cost' }, `🪙 ${fmt(info.cost.gold)}`, el('br'), `🛡 ${info.cost.troops}`)),
    );
    sheet.classList.remove('hidden');
  }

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
        ...row('Zerstörte Gebäude', st.lost), ...row('Eroberte Regionen', st.conquered ?? 0),
        ...row('Verdientes Gold', st.goldEarned)),
      ...(handlers.hasCheckpoint() ? [restoreButton(() => showEnd(state))] : []),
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
    openRegion,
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
      const key = `${state.phase}|${state.night}|${Math.ceil(ab.cd)}|${view.armed}|${left}|${view.hint}|${state.council.points}|${state.council.specialty}`;
      if (key === lastHud) return;
      lastHud = key;
      councilButton.classList.toggle('hidden', !day || state.night === 1);
      councilButton.textContent = 'Kronrat · ' + state.council.points + ' KP';
      wardButton.classList.toggle('hidden', state.council.specialty !== 'magic');
      wardButton.disabled = ab.cd > 0;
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
