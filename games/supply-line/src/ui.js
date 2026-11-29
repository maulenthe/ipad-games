// DOM HUD + menus. Large touch targets, German texts.
import { GAME, CONFIG } from './config.js';
import { drawBuildingShape, drawEnemyShape } from './render.js';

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

function iconCanvas(type, size = 40) {
  const c = el('canvas', { class: 'icon', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawBuildingShape(ctx, type, 0, 0, size);
  return c;
}

function enemyIcon(type, size = 26) {
  const c = el('canvas', { class: 'icon', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawEnemyShape(ctx, type, size / 2, size / 2, size * 0.36);
  return c;
}

const NUM = new Intl.NumberFormat('de-DE');
/** German number format: 1.250 – large values compact (12,4 Tsd.). */
export function fmt(n) {
  if (typeof n !== 'number') return String(n);
  if (Math.abs(n) >= 100000) return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n / 1000)} Tsd.`;
  return NUM.format(Math.round(n));
}

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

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

  // --- Hint banner ---------------------------------------------------------
  const hint = el('div', { class: 'hint hidden' });
  root.append(hint);
  let lastHint = null;
  function setHint(text) {
    if (text === lastHint) return;
    lastHint = text;
    hint.textContent = text ?? '';
    hint.classList.toggle('hidden', !text);
  }

  // --- Boss bar (replaces the hint while a boss is alive) ----------------------------
  const bossName = el('b', {});
  const bossFill = el('i', {});
  const bossBar = el('div', { class: 'boss hidden' }, bossName, el('span', { class: 'boss-track' }, bossFill));
  root.append(bossBar);
  let lastBoss = '';
  function setBoss(name, frac) {
    const key = name ? `${name}|${Math.round(frac * 200)}` : '';
    if (key === lastBoss) return;
    lastBoss = key;
    bossBar.classList.toggle('hidden', !name);
    if (!name) return;
    bossName.textContent = name;
    bossFill.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  }

  // --- Developer overlay (STANDARDS §3): FPS, frame time, entities ---------------------
  const dev = el('div', { class: 'dev hidden' });
  root.append(dev);
  function setDev(text) {
    dev.classList.toggle('hidden', !text);
    if (text && dev.textContent !== text) dev.textContent = text;
  }

  // --- Wave banner (ART.md: 1,5 s, dezent) ------------------------------------
  const bannerTitle = el('b', {});
  const bannerSub = el('span', {});
  const banner = el('div', { class: 'banner' }, bannerTitle, bannerSub);
  root.append(banner);
  let bannerTimer = 0;
  function showBanner(title, sub, ms) {
    bannerTitle.textContent = title;
    bannerSub.textContent = sub ?? '';
    banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.remove('show'), ms);
  }

  // --- Build bar with tabs (VISION §11) -----------------------------------------
  const buildButtons = new Map();
  const buildBar = el('div', { class: 'build-bar' });
  const tabsRow = el('div', { class: 'build-tabs' });
  const tabButtons = new Map();
  let activeTab = CONFIG.buildTabs[0].id;
  const seenUnlocked = new Set(); // buildings the player has seen unlocked (for the "new" dot)
  let lastUnlocked = new Set();
  for (const tab of CONFIG.buildTabs) {
    const dot = el('i', { class: 'dot' });
    const tb = el('button', { class: 'tab', onclick: () => selectTab(tab.id) }, tab.name, dot);
    tabButtons.set(tab.id, tb);
    tabsRow.append(tb);
    for (const type of tab.items) {
      const d = CONFIG.buildings[type];
      const cost = el('span', { class: 'cost' }, String(d.cost));
      const lock = el('span', { class: 'lock' }, '⚗ Forschung');
      const btn = el('button', { class: 'build-btn', 'data-tab': tab.id, onclick: () => handlers.onTool(type) },
        iconCanvas(type), el('span', { class: 'name' }, d.short), cost, lock);
      btn._cost = cost;
      buildButtons.set(type, btn);
      buildBar.append(btn);
    }
  }
  function selectTab(id) {
    activeTab = id;
    for (const [tid, tb] of tabButtons) tb.classList.toggle('active', tid === id);
    for (const [type, btn] of buildButtons) {
      const show = btn.dataset.tab === id;
      btn.classList.toggle('hidden', !show);
      if (show && lastUnlocked.has(type)) seenUnlocked.add(type);
    }
    updateTabDots();
  }
  function updateTabDots() {
    for (const tab of CONFIG.buildTabs) {
      const fresh = tab.id !== activeTab && tab.items.some((t) => CONFIG.buildings[t].tech && lastUnlocked.has(t) && !seenUnlocked.has(t));
      tabButtons.get(tab.id).classList.toggle('fresh', fresh);
    }
  }
  root.append(tabsRow, buildBar);
  selectTab(activeTab);
  const toolInfo = el('div', { class: 'tool-info hidden' });
  root.append(toolInfo);

  // --- Wave button ---------------------------------------------------------
  const waveTitle = el('b', {});
  const waveSub = el('span', {});
  const waveBtn = el('button', { class: 'wave-btn', onclick: () => handlers.onStartWave() }, waveTitle, waveSub);
  root.append(waveBtn);
  const preview = el('div', { class: 'preview hidden' });
  root.append(preview);
  let lastPreview = '';

  // --- Info panel ----------------------------------------------------------
  // Rebuilt only when its structure changes; values are patched in place so that
  // buttons survive the per-frame updates (taps would get lost otherwise).
  const info = el('div', { class: 'info hidden' });
  root.append(info);
  let infoStruct = '';
  let infoRefs = null;
  const TARGET_LABELS = { first: 'Erster', last: 'Letzter', strong: 'Stärkster', near: 'Nächster' };
  function setInfo(model) {
    if (!model) {
      if (infoStruct) { info.classList.add('hidden'); infoStruct = ''; infoRefs = null; }
      return;
    }
    const struct = JSON.stringify([model.id, model.type, model.name, model.lines.map((l) => l[0]), model.refund, model.tower, model.upgrade, model.paths]);
    if (struct !== infoStruct) {
      infoStruct = struct;
      const status = el('div', { class: 'status' });
      const values = model.lines.map(() => el('b', {}));
      const parts = [
        el('div', { class: 'info-head' }, iconCanvas(model.type, 34), el('b', {}, model.name),
          el('button', { class: 'btn close', onclick: () => handlers.onDeselect() }, '✕')),
        status,
        ...model.lines.map(([k], i) => el('div', { class: 'line' }, el('span', {}, k), values[i])),
      ];
      if (model.tower) {
        const id = model.id;
        parts.push(el('div', { class: 'ctl-row' }, el('span', { class: 'ctl-label' }, 'Ziel'),
          el('button', {
            class: `btn prio${model.tower.prio ? ' active' : ''}`,
            onclick: () => handlers.onPriority(id, !model.tower.prio),
          }, model.tower.prio ? '★ Vorrang aufheben' : '☆ Vorrang geben')),
          el('div', { class: 'seg' }, ...CONFIG.targetModes.map((m) => el('button', {
            class: `seg-btn${model.tower.target === m ? ' active' : ''}`,
            onclick: () => handlers.onTarget(id, m),
          }, TARGET_LABELS[m] ?? m))));
      }
      if (model.paths) {
        const id = model.id;
        parts.push(el('div', { class: 'ctl-label' }, 'Ausbau'));
        const row = el('div', { class: 'paths' });
        parts.push(row);
        model.paths.forEach((p, i) => {
          const pips = el('span', { class: `pips p${i}` }, ...[0, 1, 2].map((k) => el('i', { class: k < p.level ? 'on' : k >= p.cap ? 'off' : '' })));
          const box = el('div', { class: 'path' }, el('div', { class: 'path-head' }, el('b', {}, p.name), pips));
          if (p.next) {
            box.append(el('button', {
              class: `btn wide upgrade${p.state === 'ok' ? '' : ' locked'}`,
              onclick: () => handlers.onTowerUpgrade(id, i),
            }, el('span', {}, p.next.name), el('span', { class: 'cost' }, `${fmt(p.next.cost)} Gold`)));
            box.append(el('div', { class: 'muted small' }, p.note || p.next.desc));
          } else {
            box.append(el('div', { class: 'muted small' }, p.note));
          }
          row.append(box);
        });
      }
      if (model.upgrade) {
        const id = model.id;
        parts.push(el('button', {
          class: `btn wide upgrade${model.upgrade.enabled ? '' : ' locked'}`,
          onclick: () => handlers.onUpgrade(id),
        }, model.upgrade.label));
        if (model.upgrade.note) parts.push(el('div', { class: 'muted small' }, model.upgrade.note));
      }
      if (model.refund !== null) {
        // Destructive: first tap arms, second tap within 3 s demolishes (STANDARDS §4).
        const id = model.id;
        const label = `Abreißen (+${fmt(model.refund)} Gold)`;
        let armed = 0;
        const btn = el('button', { class: 'btn wide danger', onclick: () => {
          if (armed) { clearTimeout(armed); armed = 0; handlers.onDemolish(id); return; }
          btn.textContent = 'Tippe nochmal, um abzureißen';
          btn.classList.add('armed');
          armed = setTimeout(() => { armed = 0; btn.textContent = label; btn.classList.remove('armed'); }, 3000);
        } }, label);
        parts.push(btn);
      }
      info.replaceChildren(...parts);
      infoRefs = { status, values };
      info.classList.remove('hidden');
    }
    if (infoRefs.status.textContent !== model.status) infoRefs.status.textContent = model.status;
    infoRefs.status.className = `status ${model.statusClass}`;
    model.lines.forEach(([, v], i) => { if (infoRefs.values[i].textContent !== v) infoRefs.values[i].textContent = v; });
  }

  // --- Network overlay toggle ------------------------------------------------
  const netBtn = el('button', { class: 'net-btn', onclick: () => handlers.onToggleNet() }, iconCanvas('depot', 34), el('span', {}, 'Netz'));
  root.append(netBtn);
  const techFp = el('b', {}, '0');
  const techBtn = el('button', { class: 'net-btn tech-btn', onclick: () => openTech() }, el('span', { class: 'flask' }, '⚗'), el('span', {}, 'Forschung'), techFp);
  root.append(techBtn);

  // --- Toast ---------------------------------------------------------------
  const toast = el('div', { class: 'toast' });
  root.append(toast);
  let toastTimer = 0;
  function showToast(text, ms = 2000) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
  }

  // --- Modal ---------------------------------------------------------------
  const modal = el('div', { class: 'modal hidden' });
  root.append(modal);
  let modalLocked = false;
  function openModal(...content) {
    const wasClosed = modal.classList.contains('hidden');
    modal.replaceChildren(el('div', { class: 'panel' }, ...content));
    modal.classList.remove('hidden');
    if (wasClosed) handlers.onModal?.(true);
  }
  function closeModal() {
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

  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => handlers.hasCheckpoint() ? confirmPoint(false, openMenu) : savePoint() }, 'Stand merken'),
      ...(handlers.hasCheckpoint() ? [restoreButton(openMenu)] : []),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Neues Spiel?'),
        el('p', {}, 'Achtung: Dein aktueller Spielstand geht verloren.'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel starten'),
      el('button', { class: 'btn wide', onclick: () => openReport(handlers.getReports().length - 1, openMenu) }, 'Wellenbericht öffnen'),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Tutorial neu starten?'), el('p', {}, 'Dein aktueller Spielstand geht verloren.'),
        el('button', {class: 'btn wide danger', onclick: () => { closeModal(); handlers.onRestart(); }}, 'Tutorial mit neuer Partie starten'),
        el('button', {class: 'btn wide', onclick: openMenu}, 'Abbrechen')
      ) }, 'Tutorial neu starten'),
      el('button', {class: 'btn wide', onclick: () => { handlers.toggleTips(); openMenu(); }}, handlers.tipsEnabled() ? 'Tipps ausschalten' : 'Tipps einschalten'),
      el('button', { class: 'btn wide', onclick: openHelp }, 'Anleitung zeigen'),
      el('button', { class: 'btn wide', onclick: openExport }, 'Spielstand exportieren'),
      el('button', { class: 'btn wide', onclick: openImport }, 'Spielstand importieren'),
      el('button', { class: 'btn wide', onclick: () => { handlers.onToggleDev(); closeModal(); } }, 'Entwickler-Anzeige ein/aus'),
      el('p', { class: 'muted' }, `Version ${GAME.version} · Autosave aktiv`),
    );
  }

  function openHelp() {
    openModal(
      el('h2', {}, 'So spielst du'),
      el('p', {}, 'Halte die Gegner auf, bevor sie das Ende des Pfads erreichen. Armbrüste schießen nur mit Bolzen.'),
      el('ol', { class: 'steps' },
        el('li', {}, 'Baue ein Sägewerk auf Wald. Es macht Holz.'),
        el('li', {}, 'Baue eine Bolzenwerkstatt. Sie macht aus 1 Holz 3 Bolzen.'),
        el('li', {}, 'Baue Armbrüste am Pfad.'),
        el('li', {}, 'Baue alles im Netz. Das Netz ist der Netzradius von HQ und Depots.'),
        el('li', {}, 'Jeder farbige Punkt ist eine Lieferung. Zu viele Lieferungen erzeugen einen Engpass.'),
        el('li', {}, 'Tippe auf ein Gebäude für Infos. Abriss gibt 70 % zurück.'),
        el('li', {}, 'Baue Türme aus. Jeder Turm hat 2 Ausbaulinien mit je 3 Stufen. Nur eine Ausbaulinie darf auf Stufe 3.'),
        el('li', {}, 'Baue ein Labor für Forschung. Kette B bringt den Dampfmörser, Kette C den Flammenwerfer, Kette D die Tesla-Spule.'),
      ),
      el('button', { class: 'btn wide', onclick: openMenu }, 'Zurück'),
    );
  }

  function openTech() {
    const m = handlers.getTechModel();
    const STATE_LABEL = { done: '✓ erforscht', ok: 'erforschen', poor: 'zu wenig FP', locked: 'gesperrt', soon: 'bald' };
    openModal(
      el('div', { class: 'tech-head' }, el('h2', {}, 'Forschung'), el('span', { class: 'fp' }, `${m.fp} FP`)),
      el('p', { class: 'muted' }, 'Labore machen aus Bolzen Forschungspunkte (FP). Jeder Bolzen für die Forschung fehlt deinen Türmen. Wähle gut.'),
      el('div', { class: 'tech-grid' }, ...m.branches.map((br) => el('div', { class: 'tech-col' },
        el('h3', {}, br.name),
        ...br.nodes.map((n) => el('button', {
          class: `tech-node ${n.state}`,
          onclick: () => {
            const err = handlers.onResearch(n.id);
            if (err) showToast(err); else openTech();
          },
        },
        el('b', {}, n.name),
        el('span', { class: 'desc' }, n.desc),
        el('span', { class: 'foot' }, el('span', {}, n.state === 'done' ? '' : `${n.cost} FP`),
          el('span', { class: 'tag' }, n.state === 'locked' ? n.reason : STATE_LABEL[n.state])),
        )),
      ))),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Zurück zum Spiel'),
    );
    modal.firstChild.classList.add('wide');
  }

  function openExport() {
    const code = handlers.getExportCode();
    const ta = el('textarea', { readonly: '' });
    ta.value = code;
    openModal(
      el('h2', {}, 'Spielstand exportieren'),
      el('p', {}, 'Bewahre diesen Code sicher auf, zum Beispiel in Notizen.'),
      ta,
      el('button', { class: 'btn wide', onclick: async () => {
        try { await navigator.clipboard.writeText(code); showToast('Kopiert'); }
        catch { ta.select(); showToast('Kopiere den Code bitte von Hand'); }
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

  function openError(onContinue, onReload) {
    openModal(
      el('h2', {}, 'Etwas ist schiefgelaufen'),
      el('p', {}, 'Dein Spielstand ist gesichert. Spiele weiter oder lade den letzten Stand.'),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); onContinue(); } }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); onReload(); } }, 'Letzten Stand laden'),
    );
    modalLocked = true;
  }

  function openReport(index, back) {
    const reports = handlers.getReports();
    const report = reports[index];
    const close = el('button', {class: 'btn', onclick: back, 'aria-label': 'Zurück'}, '✕');
    const header = el('div', {class: 'report-head'}, el('h2', {}, 'Wellenbericht'), close);
    if (!report) {
      openModal(header, el('p', {}, 'Ab der nächsten Welle zeichnet dein Netz die Lieferungen auf.'));
      return;
    }
    const earlier = el('button', {class:'btn', onclick: () => openReport(index - 1, back)}, '‹ Zurück');
    const later = el('button', {class:'btn', onclick: () => openReport(index + 1, back)}, 'Weiter ›');
    earlier.disabled = index === 0;
    later.disabled = index === reports.length - 1;
    const depots = Object.values(report.depots);
    const seconds = CONFIG.logistics.reportWindowSeconds;
    const rows = depots.map(d => el('div', {class:'report-row'},
      el('b', {}, (d.type === 'hq' ? 'HQ' : 'Depot') + ' · Feld ' + (d.col + 1) + ' / ' + (d.row + 1)),
      el('span', {}, d.windows.map(([a,b]) => formatTime(a * seconds) + '–' + formatTime((b + 1) * seconds - 1)).join(' · '))));
    openModal(header, el('div', {class:'report-nav'}, earlier, el('strong', {}, 'Welle ' + report.wave), later),
      el('p', {}, report.arrivals.toLocaleString('de-DE') + ' angekommene Lieferungen · ' + report.lostLives + ' verlorene Leben'),
      el('h3', {}, 'Blockierte Lieferungen'),
      el('p', {class:'muted'}, depots.length ? 'Zeit ab Wellenstart in Abschnitten von ' + seconds + ' Sekunden.' : 'Kein Depot hat eine Lieferung blockiert.'),
      ...rows, ...(report.partial ? [el('p', {class:'muted'}, 'Diese Aufzeichnung beginnt mit dem Laden deines älteren Spielstands.')] : []));
  }

  function openEnd(won, lines) {
    openModal(
      el('h2', { class: won ? 'win' : 'lose' }, won ? 'Sieg!' : 'Niederlage'),
      el('p', {}, won ? 'Du hast beide Bosse im Kohlental aufgehalten.' : 'Die Automaten haben das Tal überrannt.'),
      el('button', {class: 'btn wide', onclick: () => openReport(handlers.getReports().length - 1, () => openEnd(won, lines))}, 'Wellenbericht öffnen'),
      ...lines.map(([k, v]) => el('div', { class: 'line' }, el('span', {}, k), el('b', {}, v))),
      ...(handlers.hasCheckpoint() ? [restoreButton(() => openEnd(won, lines))] : []),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Neue Partie'),
    );
    modalLocked = true;
  }

  const guideTitle = el('b');
  const guideText = el('p');
  const waitBtn = el('button', {class: 'btn', onclick: handlers.onSkip}, 'Munition sammeln');
  const card = el('aside', {class: 'guide hidden', 'aria-live': 'polite'}, guideTitle, guideText, waitBtn,
    el('button', {class: 'btn', onclick: handlers.onSkip}, 'Überspringen'));
  const ring = el('div', {class: 'guide-ring hidden'});
  root.append(card, ring);
  let focus = null;
  let lastResources = '';
  let lastWave = '';
  let lastTool = undefined;
  let lastGold = -1;
  let lastUnlockedKey = '';

  return {
    setGuide(guide, index, point, phase) {
      const visible = !!guide && modal.classList.contains('hidden');
      card.classList.toggle('hidden', !visible);
      ring.classList.toggle('hidden', !visible || !point);
      let next = null;
      if (visible) {
        const waiting = guide.choice && phase === 'wave';
        const text = waiting ? 'Verfolge die Lieferungen. Nach Welle 1 entscheidest du zwischen Rufbonus und Munitionsvorrat.' : guide.text;
        const title = 'Erste Partie · ' + (index + 1) + ' / ' + CONFIG.tutorial.length;
        if (guideTitle.textContent !== title) guideTitle.textContent = title;
        if (guideText.textContent !== text) guideText.textContent = text;
        waitBtn.classList.toggle('hidden', !guide.choice || waiting);
        if (point) ring.style.transform = 'translate(' + point.x + 'px,' + point.y + 'px)';
        else if (guide.building) {
          const button = buildButtons.get(guide.building);
          next = button.classList.contains('hidden') ? tabButtons.get(button.dataset.tab) : button;
        } else if (!waiting) next = waveBtn;
      }
      if (next !== focus) {
        focus?.classList.remove('guide-focus');
        next?.classList.add('guide-focus');
        focus = next;
      }
    },
    resetMessages() {
      clearTimeout(toastTimer);
      clearTimeout(bannerTimer);
      toast.classList.remove('show');
      banner.classList.remove('show');
      selectTab(CONFIG.buildTabs[0].id);
    },
    showToast,
    openModal,
    closeModal,
    openEnd,
    openError,
    showBanner,
    setHint,
    setBoss,
    setDev,
    setInfo,
    isModalOpen: () => !modal.classList.contains('hidden'),
    toastVisible: () => toast.classList.contains('show'),
    setSpeed(speed) {
      for (const b of speedButtons) b.classList.toggle('active', Number(b.dataset.speed) === speed);
    },
    /** Replace the resource display: [[iconClass, label, value], ...]. */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return; // called every frame – only touch the DOM on change
      lastResources = key;
      resources.replaceChildren(...items.map(([cls, label, value]) =>
        el('span', { class: `res ${cls}` }, el('i', {}), label ? `${label} ` : '', el('b', {}, fmt(value)))));
    },
    setNetOverlay(on) { netBtn.classList.toggle('active', on); },
    setFp(fp, canResearch) {
      const t = `${fp} FP`;
      if (techFp.textContent !== t) techFp.textContent = t;
      techBtn.classList.toggle('ready', canResearch);
    },
    /** unlocked: Set of building types the player may build. */
    setTool(tool, gold, unlocked) {
      const ukey = [...unlocked].join();
      if (tool === lastTool && gold === lastGold && ukey === lastUnlockedKey) return;
      lastTool = tool;
      lastGold = gold;
      if (ukey !== lastUnlockedKey) {
        // First call (new game or loaded save): everything open so far counts as seen.
        if (!lastUnlockedKey) for (const t of unlocked) seenUnlocked.add(t);
        lastUnlockedKey = ukey;
        lastUnlocked = new Set(unlocked);
        for (const [type, btn] of buildButtons) btn.classList.toggle('locked', !unlocked.has(type));
        selectTab(activeTab);
      }
      for (const [type, btn] of buildButtons) {
        btn.classList.toggle('active', type === tool);
        btn.classList.toggle('poor', CONFIG.buildings[type].cost > gold);
      }
      if (tool) {
        const tab = CONFIG.buildTabs.find((t) => t.items.includes(tool));
        if (tab && tab.id !== activeTab) selectTab(tab.id);
      }
      if (tool) {
        const d = CONFIG.buildings[tool];
        toolInfo.textContent = `${d.name}: ${d.hint}. Tippe auf ein grünes Feld. Zum Beenden tippe erneut auf das Symbol.`;
        toolInfo.classList.remove('hidden');
      } else toolInfo.classList.add('hidden');
    },
    /** items: [{ type, count }] or null to hide. */
    setPreview(label, items) {
      const key = JSON.stringify([label, items]);
      if (key === lastPreview) return;
      lastPreview = key;
      if (!items || !items.length) { preview.classList.add('hidden'); return; }
      preview.replaceChildren(el('span', { class: 'preview-label' }, label),
        ...items.map(({ type, count }) => el('span', { class: 'chip' }, enemyIcon(type),
          el('span', {}, CONFIG.enemies[type].name), el('b', {}, `×${count}`))));
      preview.classList.remove('hidden');
    },
    setWave(title, sub, enabled, urgent) {
      const key = `${title}|${sub}|${enabled}|${urgent}`;
      if (key === lastWave) return;
      lastWave = key;
      waveTitle.textContent = title;
      waveSub.textContent = sub;
      waveBtn.disabled = !enabled;
      waveBtn.classList.toggle('urgent', !!urgent);
    },
  };
}
