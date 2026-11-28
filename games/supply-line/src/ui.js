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

  // --- Build bar -----------------------------------------------------------
  const buildButtons = new Map();
  const buildBar = el('div', { class: 'build-bar' });
  for (const type of CONFIG.buildMenu) {
    const d = CONFIG.buildings[type];
    const cost = el('span', { class: 'cost' }, String(d.cost));
    const btn = el('button', { class: 'build-btn', onclick: () => handlers.onTool(type) },
      iconCanvas(type), el('span', { class: 'name' }, d.short), cost);
    btn._cost = cost;
    buildButtons.set(type, btn);
    buildBar.append(btn);
  }
  root.append(buildBar);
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
    const struct = JSON.stringify([model.id, model.type, model.name, model.lines.map((l) => l[0]), model.refund, model.tower]);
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
        parts.push(el('div', { class: 'ctl-label' }, 'Ziel'),
          el('div', { class: 'seg' }, ...CONFIG.targetModes.map((m) => el('button', {
            class: `seg-btn${model.tower.target === m ? ' active' : ''}`,
            onclick: () => handlers.onTarget(id, m),
          }, TARGET_LABELS[m] ?? m))),
          el('button', {
            class: `btn wide prio${model.tower.prio ? ' active' : ''}`,
            onclick: () => handlers.onPriority(id, !model.tower.prio),
          }, model.tower.prio ? '★ Nachschub: Vorrang' : '☆ Nachschub: normal'));
      }
      if (model.refund !== null) {
        parts.push(el('button', { class: 'btn wide danger', onclick: () => handlers.onDemolish(model.id) }, `Abreißen (+${model.refund} Gold)`));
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
    modal.replaceChildren(el('div', { class: 'panel' }, ...content));
    modal.classList.remove('hidden');
    handlers.onModal?.(true);
  }
  function closeModal() {
    modal.classList.add('hidden');
    modalLocked = false;
    handlers.onModal?.(false);
  }
  modal.addEventListener('pointerdown', (e) => { if (e.target === modal && !modalLocked) closeModal(); });

  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide', onclick: closeModal }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, 'Neues Spiel?'),
        el('p', {}, 'Der aktuelle Spielstand geht verloren.'),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Ja, neu starten'),
        el('button', { class: 'btn wide', onclick: openMenu }, 'Abbrechen'),
      ) }, 'Neues Spiel'),
      el('button', { class: 'btn wide', onclick: openHelp }, 'Kurzanleitung'),
      el('button', { class: 'btn wide', onclick: openExport }, 'Spielstand exportieren'),
      el('button', { class: 'btn wide', onclick: openImport }, 'Spielstand importieren'),
      el('p', { class: 'muted' }, `Version ${GAME.version} · Autosave aktiv`),
    );
  }

  function openHelp() {
    openModal(
      el('h2', {}, 'So funktioniert’s'),
      el('p', {}, 'Deine Armbrüste feuern nur, solange sie Bolzen haben.'),
      el('p', {}, '① Sägewerk auf Wald (dunkelgrün) → Holz.  ② Bolzenwerkstatt → 3 Bolzen pro Holz.  ③ Armbrust an den Pfad.'),
      el('p', {}, 'Alles muss im Netz stehen: im Radius des Hauptquartiers oder eines Depots. Depots erweitern das Netz.'),
      el('p', {}, 'Die farbigen Punkte sind Lieferungen. Jedes Depot schafft nur eine begrenzte Menge pro Sekunde – bei zu viel Verkehr entsteht ein Engpass.'),
      el('p', {}, 'Gebäude antippen zeigt Infos und den Abriss-Knopf (70 % zurück).'),
      el('button', { class: 'btn wide', onclick: openMenu }, 'Zurück'),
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

  function openEnd(won, lines) {
    openModal(
      el('h2', { class: won ? 'win' : 'lose' }, won ? 'Sieg!' : 'Niederlage'),
      el('p', {}, won ? 'Das Kohlental hält. Deine Nachschublinien haben gehalten.' : 'Die Automaten haben das Tal überrannt.'),
      ...lines.map(([k, v]) => el('div', { class: 'line' }, el('span', {}, k), el('b', {}, v))),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onNewGame(); } }, 'Neue Partie'),
    );
    modalLocked = true;
  }

  let lastResources = '';
  let lastWave = '';
  let lastTool = undefined;
  let lastGold = -1;

  return {
    showToast,
    openModal,
    closeModal,
    openEnd,
    setHint,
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
        el('span', { class: `res ${cls}` }, el('i', {}), label ? `${label} ` : '', el('b', {}, String(value)))));
    },
    setNetOverlay(on) { netBtn.classList.toggle('active', on); },
    setTool(tool, gold) {
      if (tool === lastTool && gold === lastGold) return;
      lastTool = tool;
      lastGold = gold;
      for (const [type, btn] of buildButtons) {
        btn.classList.toggle('active', type === tool);
        btn.classList.toggle('poor', CONFIG.buildings[type].cost > gold);
      }
      if (tool) {
        const d = CONFIG.buildings[tool];
        toolInfo.textContent = `${d.name}: ${d.hint} · grüne Felder antippen · nochmal auf das Symbol = fertig`;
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
