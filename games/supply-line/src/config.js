// All tunable numbers live here. Game logic must not contain magic numbers.
// Units: distances in tiles, times in seconds, rates per second.
import { pickLang, langInputs } from './lang/pick.js';
import { overlay } from './lang/overlay.js';
import { EN } from './lang/en.js';
import { CHAPTER_1 } from './maps-chapter1.js';
import { CHAPTER_2 } from './maps-chapter2.js';
import { CHAPTER_2B } from './maps-chapter2b.js';
import { CHAPTER_3 } from './maps-chapter3.js';
import { longer } from './latewaves.js';
import { BUILDINGS } from './config/buildings.js';
import { ANIM } from './config/anim.js';

export const GAME = {
  slug: 'supply-line',
  title: 'Supply Line',
  version: '0.376.0',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
    buildSpeedMax: 1, // QA 2026-12-02: the build phase runs at most at this speed (2×/3× only in the wave)
    buildSpeedNote: 'Bauphase läuft mit 1×. Die Welle läuft wieder mit deinem Tempo.',
    // QA 2026-12-03 (Eisenkessel W8): back from the main menu or a reload during a wave, the match waits in pause.
    resumePausedPhases: ['wave'],
    pausedNote: 'Pausiert – tippe auf ▶, um weiterzuspielen',
    maxFx: 160, // cap for short-lived visual effects kept in state
  },
  // QA-Spaß 07.12. (Frostsee W8, 50 s ohne Turm in Reichweite): the tempo button offers „Rest 3×“ for the rest of a wave
  // once no tower reached any of the last ≤ maxEnemies enemies for holdSeconds. marginTiles: an enemy this close to a
  // reach counts as „almost there“ (no offer just before a shot). The wave end gives back the tempo from before.
  restTempo: { maxEnemies: 8, holdSeconds: 3, marginTiles: 1, checkSeconds: 0.25 },
  world: {
    tile: 48, // px per tile (world units for rendering)
  },
  // Leistung (CEO 06.12., Endlos W18): static building parts as cached bitmaps (src/stamp.js). stamps false = old
  // vector drawing; stampsPerFrame new bitmaps at most per frame (no spike after a zoom); stampMax bitmaps in the
  // cache; stampPad free device px around each bitmap; litTerrain = terrain and net light as one cached bitmap.
  perf: { stamps: true, stampsPerFrame: 12, stampMax: 300, stampPad: 2, litTerrain: true, groundCache: true },
  // ART P3 „Das Land lebt im Netzlicht“ (src/sceneryview.js, view only): groups of 2–3 scenery pieces on free ground
  // (no path within pathGap tiles, not within hqGap of the HQ), 1 group per tilesPerGroup free tiles, at most maxGroups,
  // groupGap tiles apart. Window and glow in tiles; windowStep = s between two windows switching on. kinds[0] has the window.
  scenery: { pathGap: 2, hqGap: 1, tilesPerGroup: 40, maxGroups: 8, groupGap: 5, window: 0.08, glow: 0.25, windowStep: 0.08,
    // ART P3.W (QA-Spaß 13.12.: „die Winterkarten sehen bei Tag gleich aus“): a winter map by day tells its rule –
    // Frostsee fishers at the lake, Gletscher stone men and marker poles, Nordlager tents
    // (Eisgang keeps the chapter look: its river and the breaking ice are its face).
    kinds: { I: ['house', 'fence', 'cart'], II: ['hut', 'wall', 'boat'], III: ['snowhut', 'woodpile', 'snowfence'],
      frostsee: ['snowhut', 'fishrack', 'sled'], gletscher: ['snowhut', 'cairn'], // its poles stand on the way over the ice (map `trail`)
      nordlager: ['tent', 'woodpile', 'snowfence'] } },
  // Render-only motion values (ART.md "Bewegung"), seconds / radians per second.
  anim: ANIM,
  camera: {
    minZoom: 0.45,
    maxZoom: 2.5,
    startZoom: 1,
    // New match: show the whole map first (exit gate visible), then glide to the start view (QA).
    intro: { holdSeconds: 1.4, glideSeconds: 1.6 },
    glideSeconds: 0.6, // tap on the alarm arrow: glide to the gate
    // QA 2026-12-01: start rows (map camera.rows) stay this many px above the wave button – room for the wave preview.
    previewReserve: 80,
    // Clean-Pass 2026-12-03 (CEO, Eisenkessel W9): start rows within this many tiles of the map top start at the map top.
    topSnap: 4,
    // … and a start view without named rows shows the map top down to this many rows below its focus (map camera.row).
    focusBelow: 3,
    // Art 2026-12-01: a new selection under the open building panel moves left of it (px gap to the panel).
    panelGap: 16,
    // Art 2026-12-01 („Netz-Ansicht“): the camera frames all buildings plus this many tiles in the free area
    // (between top bar, build bar, wave card and an open panel; freeMargin px gap to each).
    netPad: 1, freeMargin: 12,
    // U9 „Karte frei“ (POLISH 2): the start view moves up to clearReach tiles (in clearStep tiles) so no path tile
    // lies under the HUD; only if no move helps it zooms by clearZoomStep steps (out and in, down to clearMinZoom,
    // up to startZoom; out only on maps with named start rows).
    clearMinZoom: 0.55, clearZoomStep: 0.92, clearReach: 8, clearStep: 0.5,
    hqPad: 0.5, // U9: the start view shows the HQ with this many tiles around it, free of the HUD
    edgeTiles: 1.5, // Art B5.4: the start view shows at most this many tiles of table beside the board
    loadSettle: 0.1, // s after „Weiterspielen“ before the camera settles on the start view (the HUD is laid out)
  },
  // Alarm (QA, SL-025): red edge flash on lost lives, arrow to the exit gate while it is off screen.
  alarm: {
    nearTiles: 5, // enemies this close to the end of their route raise the alarm
    // QA 2026-11-30: the "−N ♥" label stays this long after the last lost life (the last
    // fadeSeconds it fades out, as .alarm.fade in style.css) and never after the wave end.
    showSeconds: 3, fadeSeconds: 0.8,
    inset: { top: 84, bottom: 176, side: 62 }, // px: the arrow stays inside the HUD and the build bar
    gateView: 0.3, // tap on the arrow: the gate sits this share of the screen away from the centre
    // POLISH 2 „Schilder“: lift = px the marker floats above a gate on screen (style.css .alarm:not(.off)); halfW, halfH:
    // half size of the marker with its text – over enemies or the HQ it is see-through (.alarm.thin).
    lift: 124, halfW: 48, halfH: 32,
  },
  // QA 2026-12-01 (Eisenkessel): sign at the screen edge while a gate is off screen (src/gatesign.js).
  // halfW/halfH: half size of the sign in px (style.css .gate-sign), gap: px to an open card or another sign,
  // inset: px the sign stays inside the alarm box at the sides.
  // seenMargin (QA 2026-12-01): px – a gate this far inside the screen and off every HUD element counts as seen (no sign).
  // Art 2026-12-03: the sign width comes from its text (signHalfW): size = padding, border, arrow, ♥, gaps (css px); halfW is the fallback.
  // entryWaves (POLISH 2): entrance signs show until this wave; later only on a route with a boss this wave.
  // POLISH 2 „Schilder“ (QA 04.–06.12.): a map label moves at most maxMove px (dx + dy) off a card or another label, else it is left out; an edge
  // sign over live enemies (foePad px around it) is see-through (style.css .gate-sign.thin).
  signFit: { gap: 6, maxMove: 140, foePad: 6 },
  // ART Z (Art 13.12.): text signs on the map (platesigns.js) – font and padding in screen px, chip Ø below chipZoom or past
  // budget text signs; place: gap tiles outside the thing, then `steps` steps of `step` tiles, turned by `turns` (radians).
  mapSigns: { font: 13, padX: 8, padY: 4, edge: 1.5, chip: 28, chipZoom: 0.7, budget: 3, gap: 0.25, step: 0.5, steps: 3, chipSteps: 5, turns: [0, 0.785, -0.785, 1.571, -1.571, 3.142], lineAlpha: 0.6, tapSeconds: 3,
    appear: 0.18, grow: 0.92, dim: 0.25, dimEase: 0.12 }, // ART Z5: fade and grow in (s, start scale); tips dim under a working finger
  // Kettenplan mit einem Tipp (Gesellschafter 07.12., sim/chainplan.js): at most maxSteps buildings per plan, at most
  // maxDepots depots to reach one field; the texts when the plan cannot be made.
  chainPlan: { maxSteps: 12, maxDepots: 10, tries: 12, noField: 'Kein freies Feld für diese Kette', tooFar: 'Das nächste Feld liegt zu weit weg – baue zuerst Depots dorthin' },
  // QA-Spaß 08.12. (Probe „Sturm auf ein Tor“): the red pill „36 ▶“ at a stormed gate in the build phase (render.js):
  // size in tiles (at least minPx screen px), inset in tiles from the gate into the map, pulse in rad/s.
  stormMark: { size: 0.5, minPx: 16, inset: 2.6, pulse: 3 },
  gateSign: { name: 'Tor', entryName: 'Anmarsch', entryWaves: 2, halfW: 62, halfH: 22, size: { pad: 8, border: 2, arrow: 20, heart: 12, gap: 8, boss: 16 }, gap: 8, inset: 12, seenMargin: 16, labelMargin: 10, labelPx: 11, passes: 4 }, // labelMargin: screen px between a pier name and the view edge (QA 2026-12-02); labelPx: pier name at least this many screen px (POLISH 5, like the gate signs); passes: how often a sign moves off cards
  // CEO 2026-12-01 ("Kartenstart wirkt leer und dunkel"): one sign with the good's icon on every free
  // resource field (src/sim/fields.js). px = chip diameter on screen at least, world = diameter in tiles at
  // least, maxPx = at most on screen. minTiles: smaller fields get no sign. lockedAlpha: extractor needs research.
  // With an extractor tool picked, matching signs pulse gold (pulse seconds) and the others fade to otherAlpha.
  // Research that opens a field: the toast names the goods (fieldsOpenedBy).
  // quietScale / quietAlpha (Art 2026-12-02): size and opacity of a sign whose good the player already extracts
  // (src/sim/fields.js fieldSignQuiet); the matching build tool shows it in full again.
  fieldSign: { px: 32, world: 0.66, maxPx: 44, minTiles: 2, lockedAlpha: 0.45, otherAlpha: 0.25, pulse: 1.2,
    quietScale: 0.75, quietAlpha: 0.6,
    // Feel: a sign whose field opens by research pops once (pop = extra scale) and sends `rings` gold rings
    // out to `reach` × its radius, during `unlockSeconds`.
    unlockSeconds: 1.6, pop: 0.35, rings: 2, reach: 2.6 },
  // Defeat on the map (SL-024 part 2, src/sim/breach.js): where the front broke and why.
  // step: path sample distance (tiles). gapMin: shortest uncovered stretch that counts as a gap (tiles).
  // emptyShare: this share of towers without ammo (or a supply rate in the last wave below supplyLow) blames the supply.
  // coverLowSeconds (QA 2026-12-01): a standard enemy (refEnemy) walks less than this in tower reach on its weakest
  // route – the build phase warns and the defeat blames the reach. Shared stretches count for every route.
  // plural: tower names in the defeat text (QA 2026-11-30: "Deine Armbrüste hatten keine Bolzen").
  // idleGold (QA 2026-12-02): from this much unspent gold the defeat reason names it.
  // netShare (QA 2026-12-02): below this share of the red stretch reachable from the network, the advice is a depot first.
  breach: { step: 0.5, gapMin: 3, emptyShare: 0.35, supplyLow: 0.7, coverLowSeconds: 8, refEnemy: 'runner', idleGold: 100, netShare: 0.5,
    broodShare: 0.5, broodTowers: ['mortar', 'crossbow'], // QA 09.12. (Polarnacht W25): a boss brood that cost this share of the lives is the cause
    armorShare: 0.4, // QA 08.12. (Vorposten W12): armour took this share of the tower damage → „Bolzen prallen ab“
    // QA 08.12. (Hafenfestung W18, Probe „Sturm auf ein Tor“): a group with a front and at least stormMin enemies is a
    // storm; it is the cause when its gate lost at least stormShare of the lives of the wave („✗ Sturm Nordtor · −15 ♥“).
    stormMin: 10, stormShare: 0.5,
    dryWaveShare: 0.2, // QA 2026-12-02: a tower counts as empty for the defeat from 20 % of the wave time without ammo
    airShare: 0.5, // QA-SOFORT 15.12. (Gletscher W20): flyers cost this share of the lost lives → „Flieger brechen durch“
    fullSaves: 0.5, // QA-SOFORT 14.12. (Eisgang W23): the preview blames the ammo when full ammo saves this share of the lost ♥
    plural: { crossbow: 'Armbrüste', mortar: 'Mörser', flamer: 'Flammenwerfer', tesla: 'Tesla-Spulen' },
    // QA 2026-12-02: the chain makes enough, the ammo came too slowly – one step, as in the wave preview.
    slowFix: 'Baue ein Depot nahe den leeren Türmen.' },
  // QA 2026-12-02: the reason plate at the gate after a defeat in screen px (font, height, side padding, gap to the
  // ring); ringTiles = outer radius of the pulsing gate ring in tiles; topRows: gate this close to the top → plate below.
  breachSign: { font: 15, h: 30, padX: 12, gap: 6, ringTiles: 1.4, topRows: 2 },
  // QA 2026-12-01: in the build phase the map shows the path stretches without a tower in reach (red dashes)
  // and the wave preview the time in reach ("In Reichweite 12 s je Gegner", warning colour below breach.coverLowSeconds).
  // refreshSeconds: recompute at most this often (buildings changed: at once). look: alpha, width and dash in tiles.
  cover: { refreshSeconds: 0.5, look: { alpha: 0.6, width: 0.13, dash: 0.32, gap: 0.24 } },
  // SL-025: the front breaks during a wave – enemies pass towers without ammo, no armed tower reaches them.
  // holdSeconds: shown only after it lasts this long (no flicker between two shots); keepSeconds: stays this long after.
  front: { minEnemies: 1, holdSeconds: 1, keepSeconds: 1.5, checkSeconds: 0.25,
    aheadStep: 0.5, // QA 07.12.: tiles between the route points that look for a second row (frontBreak held)
    // Look (Art 2026-12-03, Clean-Pass; ART N3 07.12.): the path inside the silent reach gets red edge lines (no
    // red area, so the red enemies stay clear on it). No reach ring and no tower ring: the tower's badge is its sign.
    look: { edgePx: 2, edgeAlpha: 0.6 }, // ART N3: red edge lines on both road edges (screen px), never a red area
    dative: { crossbow: 'Armbrüsten', mortar: 'Mörsern', flamer: 'Flammenwerfern', tesla: 'Tesla-Spulen' } },
  save: {
    autosaveSeconds: 15,
  },

  // --- Economy -------------------------------------------------------------
  economy: {
    startGold: 260,
    startLives: 20,
    refundRate: 0.7, // demolish returns 70 % of the build cost
  },

  // --- Difficulty (VISION §10, SL-013) -------------------------------------------
  // hp: enemy HP factor (shields scale with it), gold / lives: start values (missing = economy values).
  // The tutorial always runs on the default level. Every blurb names the real numbers (test).
  difficulty: {
    default: 'normal',
    // CEO 2026-12-03 (Erstspieler-Pass): until the first victory „Spielen“ starts on this level, unless the player
    // chose a level in the campaign (meta.diffChosen). After the first victory the end window offers Normal.
    first: 'easy',
    order: ['easy', 'normal', 'iron'],
    levels: {
      easy: { name: 'Leicht', hp: 0.75, gold: 320, lives: 30, blurb: 'Gegner haben 25 % weniger Lebenspunkte. Du startest mit 30 Leben und 320 Gold.' },
      normal: { name: 'Normal', hp: 1, blurb: 'So ist das Spiel gedacht. Du startest mit 20 Leben und 260 Gold.' },
      // SL-029: in the campaign Eisern keeps the enemies of Normal (campaignHp); only 10 lives make it hard.
      // Bot measure: +3 % HP already breaks 4 of 5 maps, so the lives are the lever. Endless keeps +15 %.
      iron: { name: 'Eisern', hp: 1.15, campaignHp: 1, lives: 10, blurb: 'Du startest mit 10 Leben und 260 Gold. Jeder Durchbruch tut weh. Im Endlos-Spiel haben Gegner 15 % mehr Lebenspunkte.',
        // QA 2026-12-01: the campaign panel has room for one line – no Endlos sentence there.
        campaignBlurb: 'Du startest mit 10 Leben und 260 Gold. Jeder Durchbruch tut weh.' },
    },
  },

  // --- Endless HQ expansion (SLC-016; campaign values stay unchanged) -------------
  endlessHQ: {
    reserveUnits: 2,
    stages: [
      { level: 4, afterWave: 5, cost: 320, radius: 7, throughput: 24, starts: 1 },
      { level: 5, afterWave: 15, cost: 600, radius: 8, throughput: 32, starts: 2 },
    ],
  },

  // --- Endless milestones (SLC-019, Endlos II): after every `every` endless waves the player takes 1 of `offer` bonuses.
  // Every bonus has its price. effects multiply like the run modifiers (sim/modifiers.js modMul; waveGold = gold at the
  // wave end); lifeEvery: +1 life after every n-th endless wave; bossFp: research points per boss; gold: once, at once.
  // art: icon of the card like the build bar (POLISH 4, QA 06.12.) – building:/enemy:/fx:/tech:<key>; icon: glyph for texts.
  milestones: {
    every: 10, offer: 3,
    chip: 'Meilenstein {n} wählen', // „in den Hintergrund“ (Gesellschafter 07.12.): the offer waits as this button
    title: 'Meilenstein: Endlos-Welle {n}', text: 'Wähle einen Vorteil. Jeder hat seinen Preis.', taken: 'Bisher gewählt: {list}',
    pool: {
      fieldHospital: { name: 'Feldlazarett', icon: '♥', art: 'fx:heart', plus: '+1 Leben je 5 Endlos-Wellen', minus: 'Gegner 5 % schneller',
        lifeEvery: 5, effects: { enemySpeed: 1.05 } },
      standardParts: { name: 'Normteile', icon: '◆', art: 'building:depot', plus: 'Depots 40 % billiger', minus: 'Bauphase 20 % kürzer',
        effects: { depotCost: 0.6, buildTime: 0.8 } },
      bounty: { name: 'Kopfgeld', icon: '⬢', art: 'enemy:colossus', plus: '+80 FP je besiegtem Boss', minus: 'Bosse 30 % mehr LP', bossFp: 80, effects: { bossHp: 1.3 } },
      piecework: { name: 'Raubbau', icon: '◒', art: 'building:mine', plus: 'Rohstoffe 25 % schneller', minus: 'Depots 40 % teurer', effects: { extraction: 1.25, depotCost: 1.4 } },
      warBonds: { name: 'Kriegsanleihe', icon: '●', art: 'fx:coin', plus: '+400 Gold sofort', minus: 'Gold am Wellenende 30 % weniger', gold: 400, effects: { waveGold: 0.7 } },
      longShift: { name: 'Lange Schicht', icon: '◷', art: 'tech:doubleShift', plus: 'Bauphase 50 % länger', minus: 'Gold am Wellenende 25 % weniger', effects: { buildTime: 1.5, waveGold: 0.75 } },
    },
  },

  // --- Points (SLC-003, sim/score.js) ------------------------------------------------
  // (cleared waves × perWave + lives at the end × perLife) × factor of the modifiers. Records keep the best points.
  score: { perWave: 100, perLife: 20 },

  // --- Optional run modifiers (SLC-001) -----------------------------------------
  modifiers: {
    fastEnemies: { name: 'Schnellere Gegner', detail: 'Gegner bewegen sich {n} % schneller.', icon: '»', score: 1.3, effects: { enemySpeed: 1.1 } },
    costlyDepots: { name: 'Teurere Depots', detail: 'Der Bau von Depots kostet {n} % mehr Gold.', icon: '◆', score: 1.2, effects: { depotCost: 1.3 } },
    scarceResources: { name: 'Knappe Rohstoffe', detail: 'Rohstoffbetriebe fördern {n} % langsamer.', icon: '◒', score: 1.4, effects: { extraction: 0.75 } },
    toughBosses: { name: 'Zähe Bosse', detail: 'Bosse haben {n} % mehr Lebenspunkte.', icon: '⬢', score: 1.2, effects: { bossHp: 2.5 } }, // Balance 14.12.: ×1.75 cost no map a heart
    noResearch: { name: 'Ohne Forschung', detail: 'Du kannst keine neue Forschung freischalten.', disabled: 'Forschung ist in dieser Partie deaktiviert', icon: '×', score: 1.5, effects: { research: 0 } },
    shortBuild: { name: 'Kurze Bauphase', detail: 'Die Bauzeit vor jeder Welle sinkt um {n} %.', icon: '◷', score: 1.2, effects: { buildTime: 0.6 } },
  },

  // --- Waves (VISION §3) -------------------------------------------------------
  waves: {
    firstBuildSeconds: 75, // time before wave 1 starts on its own
    buildSeconds: 30, // break between waves (wave starts automatically afterwards)
    bonusBase: 15, // gold at the end of every wave ...
    bonusPerWave: 5, // ... plus this times the wave number
    // "Call early": share of the wave's kill value + gold per remaining countdown second.
    earlyValueShare: 0.1,
    earlyPerSecond: 1,
    // Victory for now after this wave (rises to 40 as towers and enemies are added; 40 since chain D).
    victoryWave: 40,
    // Endless mode after the victory (VISION §3.5): wave victory+k repeats the groups of the waves
    // cycle[0]..cycle[1] (so every 10th wave has the Leviathan). Per extra wave k the HP of the last
    // wave grows by hpGrowth (compound) and each group gets countGrowth·k more enemies in the same time.
    endless: { cycle: [31, 40], hpGrowth: 0.05, countGrowth: 0.04 },
    // SLC-003 rule (QA 03.12.): endless wave k is at least as strong as the victory wave × (1 + growth)^(k − 1) and has
    // at least as many enemies (sim/endless.js endlessFloor) – the first endless wave is never a free wave.
    endlessFloor: { growth: 0.04 },
    // 40-wave skeleton. Each wave: HP multiplier + groups [type, count, interval s, delay s].
    list: [
      { hp: 1.0, groups: [['runner', 8, 1.6, 0]] }, // 1
      { hp: 1.1, groups: [['runner', 11, 1.3, 0]] }, // 2
      { hp: 1.25, groups: [['runner', 14, 1.1, 0]] }, // 3
      { hp: 1.4, groups: [['runner', 10, 1.0, 0], ['swarm', 8, 0.35, 12]] }, // 4
      { hp: 1.6, groups: [['runner', 12, 0.8, 0], ['runner', 8, 0.6, 14]] }, // 5
      { hp: 1.8, groups: [['runner', 22, 0.85, 0]] }, // 6
      { hp: 2.05, groups: [['runner', 12, 0.8, 0], ['swarm', 14, 0.3, 10]] }, // 7
      { hp: 2.5, groups: [['runner', 28, 0.75, 0]] }, // 8
      { hp: 2.95, groups: [['runner', 18, 0.6, 0], ['swarm', 16, 0.3, 12]] }, // 9
      { hp: 3.5, groups: [['runner', 36, 0.6, 0]] }, // 10
      { hp: 3.8, groups: [['swarm', 24, 0.25, 0], ['runner', 16, 0.7, 8], ['beetle', 3, 2.4, 6]] }, // 11
      { hp: 4.2, groups: [['runner', 30, 0.55, 0], ['swarm', 12, 0.3, 18], ['beetle', 4, 2.4, 6]] }, // 12
      { hp: 4.6, groups: [['runner', 20, 0.5, 0], ['swarm', 20, 0.25, 12], ['runner', 10, 0.5, 24], ['beetle', 4, 2.4, 6]] }, // 13
      { hp: 5.1, groups: [['runner', 40, 0.5, 0], ['beetle', 5, 2.4, 6], ['flyer', 6, 0.9, 4]] }, // 14
      { hp: 5.6, groups: [['swarm', 30, 0.22, 0], ['runner', 24, 0.5, 10], ['beetle', 5, 2.4, 6]] }, // 15
      { hp: 6.05, groups: [['runner', 31, 0.5, 0], ['swarm', 17, 0.25, 14], ['beetle', 6, 2.4, 6]] }, // 16
      { hp: 6.52, groups: [['swarm', 26, 0.22, 0], ['runner', 22, 0.45, 8], ['swarm', 14, 0.22, 22], ['beetle', 6, 2.4, 6], ['flyer', 8, 0.9, 4], ['shield', 5, 1.4, 10]] }, // 17
      { hp: 7.01, groups: [['runner', 42, 0.45, 0], ['beetle', 7, 2.4, 6], ['shield', 6, 1.4, 10]] }, // 18
      { hp: 7.52, groups: [['runner', 34, 0.5, 0], ['swarm', 20, 0.25, 14], ['beetle', 7, 2.4, 6]] }, // 19
      { hp: 8.05, groups: [['swarm', 29, 0.22, 0], ['runner', 25, 0.45, 8], ['swarm', 17, 0.22, 22], ['beetle', 8, 2.4, 6], ['flyer', 11, 0.9, 4], ['shield', 7, 1.4, 10], ['colossus', 1, 1, 28]] }, // 20
      { hp: 8.6, groups: [['runner', 48, 0.45, 0], ['beetle', 8, 2.4, 6], ['shield', 7, 1.4, 10]] }, // 21
      { hp: 9.17, groups: [['runner', 37, 0.5, 0], ['swarm', 23, 0.25, 14], ['beetle', 9, 2.4, 6], ['healer', 3, 2.2, 8]] }, // 22
      { hp: 9.76, groups: [['swarm', 32, 0.22, 0], ['runner', 28, 0.45, 8], ['swarm', 20, 0.22, 22], ['beetle', 10, 2.4, 6], ['flyer', 13, 0.9, 4], ['shield', 9, 1.4, 10]] }, // 23
      { hp: 10.37, groups: [['runner', 54, 0.45, 0], ['beetle', 10, 2.4, 6], ['shield', 9, 1.4, 10], ['healer', 4, 2.2, 8]] }, // 24
      { hp: 11.0, groups: [['runner', 40, 0.5, 0], ['swarm', 26, 0.25, 14], ['beetle', 11, 2.4, 6]] }, // 25
      { hp: 11.65, groups: [['swarm', 35, 0.22, 0], ['runner', 31, 0.45, 8], ['swarm', 23, 0.22, 22], ['beetle', 11, 2.4, 6], ['flyer', 16, 0.9, 4], ['shield', 10, 1.4, 10], ['healer', 5, 2.2, 8]] }, // 26
      { hp: 12.32, groups: [['runner', 60, 0.45, 0], ['beetle', 12, 2.4, 6], ['shield', 11, 1.4, 10]] }, // 27
      { hp: 13.01, groups: [['runner', 43, 0.5, 0], ['swarm', 29, 0.25, 14], ['beetle', 12, 2.4, 6], ['healer', 5, 2.2, 8]] }, // 28
      { hp: 13.72, groups: [['swarm', 38, 0.22, 0], ['runner', 34, 0.45, 8], ['swarm', 26, 0.22, 22], ['beetle', 13, 2.4, 6], ['flyer', 18, 0.9, 4], ['shield', 12, 1.4, 10]] }, // 29
      { hp: 14.45, groups: [['runner', 66, 0.45, 0], ['beetle', 13, 2.4, 6], ['shield', 13, 1.4, 10], ['healer', 6, 2.2, 8]] }, // 30
      { hp: 14.8, groups: [['runner', 46, 0.5, 0], ['swarm', 32, 0.25, 14], ['beetle', 14, 2.4, 6]] }, // 31
      { hp: 15.25, groups: [['swarm', 41, 0.22, 0], ['runner', 37, 0.45, 8], ['swarm', 29, 0.22, 22], ['beetle', 15, 2.4, 6], ['flyer', 20, 0.9, 4], ['shield', 14, 1.4, 10], ['healer', 7, 2.2, 8]] }, // 32
      { hp: 15.7, groups: [['runner', 72, 0.45, 0], ['beetle', 15, 2.4, 6], ['shield', 15, 1.4, 10]] }, // 33
      { hp: 16.15, groups: [['runner', 49, 0.5, 0], ['swarm', 35, 0.25, 14], ['beetle', 16, 2.4, 6], ['healer', 8, 2.2, 8]] }, // 34
      { hp: 16.6, groups: [['swarm', 44, 0.22, 0], ['runner', 40, 0.45, 8], ['swarm', 32, 0.22, 22], ['beetle', 16, 2.4, 6], ['flyer', 23, 0.9, 4], ['shield', 16, 1.4, 10]] }, // 35
      { hp: 17.05, groups: [['runner', 78, 0.45, 0], ['beetle', 17, 2.4, 6], ['shield', 16, 1.4, 10], ['healer', 9, 2.2, 8]] }, // 36
      { hp: 17.5, groups: [['runner', 52, 0.5, 0], ['swarm', 38, 0.25, 14], ['beetle', 17, 2.4, 6]] }, // 37
      { hp: 17.95, groups: [['swarm', 47, 0.22, 0], ['runner', 43, 0.45, 8], ['swarm', 35, 0.22, 22], ['beetle', 18, 2.4, 6], ['flyer', 25, 0.9, 4], ['shield', 18, 1.4, 10], ['healer', 9, 2.2, 8]] }, // 38
      { hp: 18.4, groups: [['runner', 84, 0.45, 0], ['beetle', 18, 2.4, 6], ['shield', 18, 1.4, 10]] }, // 39
      { hp: 18.85, groups: [['runner', 55, 0.5, 0], ['swarm', 41, 0.25, 14], ['beetle', 19, 2.4, 6], ['healer', 10, 2.2, 8], ['leviathan', 1, 1, 34]] }, // 40
    ],
  },

  // --- Enemies -------------------------------------------------------------
  enemies: {
    runner: { name: 'Läufer', hp: 22, speed: 1.35, gold: 4, leak: 1, radius: 0.28, plural: 'Läufer', hint: 'Der Standardgegner.' },
    swarm: { name: 'Schwarm', hp: 6, speed: 2.2, gold: 1, leak: 1, radius: 0.17, plural: 'Schwärme', hint: 'Schnell und zahlreich. Fällt mit 1 Bolzen, braucht aber viel Munition.' },
    // armor: subtracted from every hit (VISION §7), at least combat.minDamage gets through.
    flyer: { name: 'Flieger', hp: 16, speed: 1.6, gold: 4, leak: 1, radius: 0.27, air: true, dodge: true, plural: 'Flieger', hint: 'Fliegt und ist schneller als ein Läufer.' },
    // Kapitel III (map 11, probe chain F): slow armoured air ship – crossbows need „Durchschlag“, the flak breaks it.
    airship: { name: 'Luftschiff', hp: 70, speed: 0.7, gold: 9, leak: 2, radius: 0.46, armor: 3, air: true, plural: 'Luftschiffe',
      hint: 'Fliegt langsam, Panzerung 3, kostet 2 Leben. Nur Armbrust und Flak treffen es.' },
    shield: { name: 'Schildträger', hp: 24, speed: 1.1, gold: 6, leak: 1, radius: 0.3, shield: 30, plural: 'Schildträger', hint: 'Sein Schild schluckt die ersten 30 Schaden (wächst mit der Welle).' },
    // heal: share of max HP per second for every other enemy within healRange (not itself).
    healer: { name: 'Heiler', hp: 26, speed: 1.15, gold: 6, leak: 1, radius: 0.29, heal: 0.06, healRange: 1.6, plural: 'Heiler', hint: 'Heilt Gegner in seiner Nähe.' },
    // Bosses (VISION §7): huge, armoured, release a swarm when they fall.
    colossus: { name: 'Dampfkoloss', hp: 220, speed: 0.55, gold: 120, leak: 5, radius: 0.62, armor: 4, boss: true, spawnOnDeath: [['swarm', 12]], hint: 'Boss: riesig, Panzerung 4, kostet 5 Leben. Lässt beim Tod 12 Schwärme frei.' },
    leviathan: { name: 'Eiserner Leviathan', hp: 450, speed: 0.45, gold: 300, leak: 10, radius: 0.78, armor: 6, boss: true, spawnOnDeath: [['swarm', 24], ['beetle', 4]], hint: 'Endboss: Panzerung 6, kostet 10 Leben. Lässt beim Tod 24 Schwärme und 4 Panzerkäfer frei.' },
    beetle: { name: 'Panzerkäfer', hp: 30, speed: 0.95, gold: 7, leak: 2, radius: 0.33, armor: 4, plural: 'Panzerkäfer', hint: 'Panzerung: −4 Schaden pro Treffer. Kostet 2 Leben.' },
    // SL-052 net enemy (probe, map 9): stops at the first depot link within `reach` tiles of its path, works `work` s,
    // then the link carries nothing for `cut` s (sim/sabotage.js). scanStep: tiles between the points of the target
    // preview along its path. Only in the waves of a map that lists it.
    saboteur: { name: 'Saboteur', hp: 34, speed: 1.3, gold: 5, leak: 1, radius: 0.27, plural: 'Saboteure',
      saboteur: { reach: 1.0, work: 2.5, cut: 50, scanStep: 0.5 },
      hint: 'Hält an einer Depot-Verbindung nahe am Pfad und kappt sie für 50 s.' },
    // SL-052 net enemy (probe, map 9): stops at the first depot whose centre is within `reach` tiles of its path, drills
    // `work` s, then the depot passes nothing for `jam` s (sim/sapper.js). Slow and tough: towers get time to stop it.
    sapper: { name: 'Sappeur', hp: 70, speed: 0.85, gold: 3, leak: 1, radius: 0.34, armor: 1, plural: 'Sappeure',
      sapper: { reach: 2.2, work: 4, jam: 30, scanStep: 0.5 },
      hint: 'Bohrt sich zum ersten Depot nahe am Pfad. Das Depot gibt 30 s lang nichts weiter.' },
    // SL-052 net enemy (probe, map 8): carriers within `range` tiles move at `slow` × speed while it lives
    // (sim/jammer.js; slow 0 = they stand still – bot test 04.12.: 0.2 changed nothing, 0 cost 4 ♥). Weak; it does not
    // stop. pulse: seconds of one ring on the map (ART.md E1), maxRings: rings drawn at once.
    jammer: { name: 'Störsender', hp: 40, speed: 1.1, gold: 3, leak: 1, radius: 0.34, plural: 'Störsender',
      jammer: { range: 3, slow: 0, pulse: 1.4, maxRings: 4, scanStep: 0.5 }, // scanStep: path sampling of jamZone (tiles)
      hint: 'Funkloch: Träger im Umkreis von 3 Feldern stehen still, solange er lebt.' },
    // Probe „Feindlicher Tross“ (map 10, sim/convoy.js): a slow, armoured supply wagon. It costs no lives at the gate.
    // Through: the next wave has `shift` more HP; fallen: `shift` less, its load (loot) goes to the HQ. minMul: lowest
    // HP factor of a wave from wagons. fxTime: word and ring on the map (s).
    convoy: { name: 'Trosswagen', hp: 160, speed: 0.8, gold: 20, leak: 0, radius: 0.46, armor: 2, plural: 'Trosswagen',
      convoy: { shift: 0.1, loot: { good: 'bolts', n: 15 }, minMul: 0.7, fxTime: 1.6 },
      hint: 'Greift das Tor nicht an. Kommt er durch, hat die nächste Welle +10 % Lebenspunkte. Fällt er: Beute und −10 %.' },
  },
  // SL-053 Veteranen-Ränge (probe, map 8; sim/veterans.js, ART.md D4): kills for rank I, II, III; damage per rank
  // (+10 % each). Maps switch them on with `veterans: true`. fxTime: rank-up ring and word on the map (s).
  // names: rank numerals (also in English). How many chevrons show depends on CONFIG.lod (ART N1).
  veterans: { ranks: [12, 30, 60], damage: 0.1, fxTime: 0.8, names: ['I', 'II', 'III'] },
  // ART N detail levels (src/lod.js): screen px per tile ≥ near = Nah, ≥ far = Mittel, below = Fern.
  // barBelow: on Mittel the ammo gauge shows only under this fill; group: hungry towers this many tiles apart share
  // one triangle (Mittel/Fern); tri: triangle at most this many tiles on Mittel/Fern; dot: Ø of the Fern dot in
  // tiles, at least dotPx screen px; bondAlpha: Verbund brackets on Mittel (none on Fern).
  lod: { near: 38, far: 26, barBelow: 0.5, group: 3, tri: 0.45, dot: 0.26, dotPx: 6, bondAlpha: 0.35 },
  // SL-053 Verbund (probe, map 8; sim/bonds.js, ART.md D5): two touching towers of the same kind (also diagonal) bond.
  // per: fire rate per partner (+8 %), max: partners that count (and brackets per tower). Maps switch it on with `bonds: true`.
  // dimOver / dimAlpha: with more brackets on screen they fade (ART D5).
  // loadMax (QA-Spaß 04.12.): shared magazine – one carrier brings min(bond size, loadMax) units in one trip (one token).
  bonds: { per: 0.08, max: 4, loadMax: 3, dimOver: 12, dimAlpha: 0.35 },
  // SL-054 Lebendiges Netz (all maps since v0.134.0; sim/ways.js, src/wayview.js, ART.md C1/C2): a way grows with the goods per minute
  // on it (exponential average over `window` s): stages = lower bounds of path, cart road, rails. Never shrinks.
  // Measured 04.12. (LAB_K, Kohlental Normal): ART.md C1 start values 15/60 per min over 30 s made 80 % of the ways cart
  // roads by wave 1 (bursts when towers fill). 30/70 over 60 s: wave 5 = 10 paths, 3 roads, 2 rails; wave 14 = 21/14/10.
  // On every map since v0.134.0 (`ways: false` switches a map off). View: grow = seconds a new stage needs from source to target (at most growMax
  // at once), minZoom = below it every carrier is a basket, puff = seconds between two steam puffs of a locomotive.
  // factory (slice 2, ART.md C3, src/factoryglow.js): light alpha lightLow → lightHigh over one piece, light disc
  // lightSize × building, glow radius `glow` tiles at glowAlpha; one puff per piece (puffFrom → puffTo tiles, rises
  // puffRise and drifts puffDrift tiles in puffLife s, alpha puffAlpha → 0); above maxPuffs only every second piece.
  ways: {
    window: 60, stages: [0, 30, 70], grow: 1.2, growMax: 3, minZoom: 0.7, puff: 1.2, puffLife: 0.8, trainGap: 0.7,
    // ART AI „Ein Weg fährt Linie“ (src/waypath.js): bend radius in tiles (path and dam r, rails `rail`), tangent at most
    // `share` of the shorter piece, `arcSteps` pieces per bend, `step` tiles between checks for foreign buildings.
    knick: { r: 0.5, rail: 0.8, share: 0.4, arcSteps: 6, step: 0.1 },
    factory: { lightLow: 0.55, lightHigh: 0.9, lightSize: 0.07, glow: 0.6, glowAlpha: 0.12, puffFrom: 0.08, puffTo: 0.3, puffRise: 0.6, puffDrift: 0.15, puffLife: 1.6, puffAlpha: 0.35, maxPuffs: 24 },
  },
  // Netzlicht (ART.md A/B, layer 3): the land outside the network lies in dusk, every connected depot and HQ is a lamp.
  // px: mask pixels per tile; pad/edge: a light circle reaches netRadius + pad tiles with a soft edge of `edge` tiles;
  // grow: seconds a new circle needs; pathShare: share of the dusk on the gates (ART A2: the path itself gets no dusk and no glow); netViewShare:
  // dusk while the network view is open. On wherever the living ways are (all maps).
  // Biome landmark (ART B2, sim/landmark.js): peak = side of the mountain peak in tiles (not a build field);
  // pathGap: tiles kept free between a landmark and path, fields or water; hqGap: least distance of the peak to an HQ;
  // inset: the peak first tries corners this many tiles from the map edges (flush corner lay under the top bar).
  // Kapitel III map 12 „Eisgang“ (sim/thaw.js): the warning line names the links over the ice from `warn` build phases
  // before the thaw on.
  thaw: { warn: 2 },
  landmark: { peak: 3, loco: [3, 2], pathGap: 2, hqGap: 8, inset: 2 }, // inset: tiles from the map edge tried first (QA-Spaß 04.12.)
  netLight: { px: 12, pad: 0.5, edge: 0.75, grow: 0.6, pathShare: 0.5, netViewShare: 0.5, gateRadius: 1.2, glowCore: 1.6, glowMid: 0.6 },
  combat: {
    minDamage: 1, // armour never blocks a hit completely
    maxShells: 80, // cap for mortar shells in flight
    maxMines: 60, // cap for sticky mines on the path
    minesPerTower: 4, // a mortar keeps at most this many mines at once
    // „Säure frisst Panzer“ (Probe 06.12., CEO-Ja 07.12., Säule 3; every acid map since 08.12.): an etched enemy loses this much
    // armour against every hit (sim/corrosion.js etchPierce) – the acid sprayer opens beetles and bosses for the crossbows behind it.
    etchArmor: 3,
    // „Säure zersetzt“ (Probe 12.12. Salzküste, CEO-Ja 13.12., both acid maps, map flag `acidVuln`): an etched enemy takes this much more damage (+40 %).
    // Measured (tests/acid-vuln-try.mjs, Salzküste lateHp 0.85): 0.3 → acid bot 14 ♥, 0.4 and 0.5 → 20 ♥, 0 → L23.
    acidVuln: 0.4,
    // Probe „Sperrfeuer“ (09.12., Frostsee, map flag `dodge`): a flyer dodges every `every`-th bolt (it flies past). A flak
    // hit makes it tumble for `shaken` s – then every bolt hits. The flak opens the air for the crossbows.
    dodge: { every: 2, shaken: 3 },
    mineTrigger: 0.45, // tiles – an enemy this close sets a mine off
    mineLife: 30, // s – unused mines vanish after this time
    mineArm: 1, // s – a fresh mine waits this long, so it catches the next group
    mineShare: 0.6, // a mine deals this share of the shell damage
    burnTick: 0.5, // s – burning deals its damage in ticks (armour applies per tick)
    maxPuddles: 30, // cap for burning puddles on the path
    puddlesPerTower: 2,
    puddleLife: 3, // s
    puddleRadius: 0.7, // tiles
    puddleEvery: 1.5, // s – a flamer drops at most one puddle this often
    shieldScale: 0.5, // shields grow with the wave: shield × (1 + (hpMul − 1) × shieldScale)
    jumpRange: 1.8, // tiles – a chain lightning jumps this far to the next enemy
    jumpFalloff: 0.85, // damage factor per jump
    pulseRadius: 1.5, // tiles – "Überlast-Puls" around the primary target
    pulseShare: 0.5, // share of the bolt damage the pulse deals
    healTick: 1, // s – healers heal in pulses
    maxEnemies: 500, // hard cap (STANDARDS §3); spawns beyond it are skipped
    rescan: 0.1, // s – a tower without a target looks again after this time
  },
  // Upgrade paths (VISION §6, Bloons rule): one path up to tier 3, the other at most tier 2.
  upgrades: {
    maxTier: 3,
    otherMax: 2,
    tier3Tech: 'masterwork', // research needed for tier 3
    // SLC-017 Meisterstück (Endlos II, only in endless): a 4th tier on the path at tier 3 (the Bloons rule stays),
    // from endless wave `afterWave`. Much stronger, much hungrier: every × below, cost = tier 3 × costMul (round 5).
    // In endless tier 3 needs „Meisterstufe“ only where the match offers that research (campaign maps do not).
    // Damage 2.2 for ammo 2: a little more damage per round (a fed chain pays off), but a tower empties twice as fast
    // – measured 05.12. (tests/endless-margins.mjs): bots that never grow their chain gain nothing from it.
    master: { afterWave: 3, costMul: 1.5, mul: { damage: 2.2, burnDps: 2.2, acidDps: 2.2, ammoPerShot: 2 },
      name: 'Meisterstück', desc: 'Schaden ×2,2. Jeder Schuss braucht doppelte Munition.', effect: 'Schaden ×2,2, Munition ×2' },
    // SL-026 "Wirkung" (towerPower): extra targets per field of splash/cone, bonus for control effects.
    power: { line: 2, splash: 1, cone: 1, pulse: 1, mine: 0.5, puddle: 0.5, pierce: 0.05, shield: 0.15, slowSeconds: 2, stun: 1.5, burnSeconds: 4 },
  },

  // --- Goods ---------------------------------------------------------------
  goods: {
    wood: { name: 'Holz' },
    bolts: { name: 'Bolzen', one: 'Bolzen' },
    ore: { name: 'Erz' },
    coal: { name: 'Kohle' },
    iron: { name: 'Eisen' },
    grenades: { name: 'Granaten', one: 'Granate' },
    oil: { name: 'Öl' },
    fireoil: { name: 'Brandöl', one: 'Brandöl' },
    copper: { name: 'Kupfer' },
    coils: { name: 'Spulen', one: 'Spule' },
    salt: { name: 'Salz' },
    acid: { name: 'Säure' },
    gas: { name: 'Gas' }, // chain F (Kapitel III): gas wells by the ice
    powder: { name: 'Pulver', one: 'Pulver' }, // chain G (20.12.): wood + coal
    flak: { name: 'Schrapnell', one: 'Schrapnell' }, // short: the link advice „Baue ein Flakwerk für Schrapnell“ fits 32 characters
  },

  // --- Logistics (VISION §4) -----------------------------------------------
  logistics: {
    acidPulseSeconds: 0.5, // time between corrosion damage pulses
    slopeThroughput: 0.6, // throughput on links crossing a slope
    slopeFactor: 0.6, // carrier speed on mountain slopes
    carrierSpeed: 6, // tiles per second
    requestBelow: 0.5, // consumers start requesting when stock+incoming < 50 % of capacity
    pushToHqAt: 0.75, // producers send surplus to the HQ when their output is this full
    maxCarriers: 400, // safety cap
    dispatchEveryTicks: 2, // delivery requests are handled every 2nd simulation tick
    lowAmmoAt: 0.2, // towers below 20 % ammo show a warning
    loadSmoothing: 3, // s – depot load is a moving average over roughly this time
    storeWatchSeconds: 6, // QA 09.12.: a depot store is judged („fills in time?“) after this many seconds of build phase
    blockedHold: 2, // s – a depot stays marked as bottleneck this long after a refused delivery
    loadWarn: 0.5, // depot load colours: green below, yellow from here ...
    loadFull: 0.85, // ... red from here (or when deliveries were refused)
    // SL-050 (Gesellschafter 03.12.): a carrier avoids a busy depot over free depots, at most this many depots longer.
    detourMax: 2,
    // Load or unload at another depot in reach, too (not only the nearest). Off: measured 03.12., it makes every bot of
    // maps 1–5 clearly stronger (chain C no longer needed, long run 20 ♥) – the balance of maps 1–5 stays (CEO 21:30).
    detourHomes: false,
    trafficWindow: 12, // s – lock preview (QA 03.12.): route traffic is averaged over roughly this time ...
    trafficMin: 0.02, // ... and forgotten below this many tokens per second
    flowSeconds: 1.5, // network view: a link counts as „flowing“ this long after goods ran over it
    linkTapPx: 26, // network view: tap radius (screen px) of the lock chip in the middle of a link
    // QA 2026-12-03: a chip on a building tile slides along its line to the nearest free tile, in this many steps
    // to each side of the middle (sim/network.js linkSpot). A tap on a building always opens the building.
    linkSpotSteps: 12,
  },

  // SL-055 map 8 (finite fields, src/sim/reserves.js): waveSeconds – seconds per wave for „reicht noch ~N Wellen“
  // before wave 1 is over. look: field label (px on screen, world = share of a tile, maxPx), lowShare: bar turns amber
  // below this share of the start reserve (a worked-out field gets the grey veil THEME.reserveSpent).
  // endlessRegrow (Endlos II, 05.12.): after every endless wave each finite field gets this share of its start reserve
  // back (never above the start). Without it maps 8 and 14 run dry 3–5 waves after the victory (dead end in endless).
  reserves: { waveSeconds: 90, endlessRegrow: 0.12, look: { px: 12, world: 0.3, maxPx: 16, lowShare: 0.25 } },

  // --- Buildings -----------------------------------------------------------
  // depot: { radius, throughput }  -> part of the network
  // recipe: { in: {good: n}, out: {good: n}, time } -> production
  // tower: { ... } -> shoots, consumes ammo from its input store
  buildings: BUILDINGS,
  // Build bar: tabs (VISION §11) and their buildings in order.
  buildTabs: [
    { id: 'rohstoffe', name: 'Rohstoffe', items: ['sawmill', 'mine', 'colliery', 'pump', 'coppermine', 'saline', 'gaswell'] },
    { id: 'verarbeitung', name: 'Verarbeitung', items: ['boltshop', 'smelter', 'foundry', 'refinery', 'winder', 'acidworks', 'flakworks', 'powdermill'] },
    { id: 'tuerme', name: 'Türme', items: ['crossbow', 'mortar', 'flamer', 'tesla', 'signal', 'servicehall', 'acidSprayer', 'flak', 'cannon'] },
    { id: 'logistik', name: 'Netz', items: ['depot', 'lab'] },
  ],
  // Clean-Pass (QA 2026-12-03): up to flatMax buildings on offer stand in one row without tabs (src/buildbar.js).
  // POLISH 2 (QA 04.12., Bergpass 6 Gebäude): „Auswahl aufheben“ left of the bar never covers „Forschung“.
  // wide/slim: button widths (px), margin: gap to the bar, gap: free px to the left buttons. Too tight → slim (✕ only),
  // still too tight → lift (✕ above the left end of the bar).
  buildBar: { flatMax: 6, cancel: { wide: 96, slim: 56, margin: 8, gap: 6 } },
  // Delivery priority (lower = served first), VISION §4: towers > processors > lab.
  // SL-030 safe building: the ✓ button next to a pinned preview (screen px). bottom = space kept free for the build bar.
  buildConfirm: { w: 132, wWarn: 178, h: 56, gap: 12, margin: 12, top: 76, bottom: 190 },
  // SL-023 network planning: depot suggestions while placing, supply route of a selected tower.
  netplan: {
    suggestions: 3, // max. markers while you place a depot
    gapNamed: 2, // QA 15.12.: a depot at most this many tiles beyond a depot's reach names the gap in the message
    minScore: 8, // weaker spots get no marker
    // Score per tile that a new depot adds to the network.
    weight: { ground: 1, pathSpot: 2, resource: 2, newResource: 5, offline: 10 },
    pathNear: 2, // ground within this many tiles of the path counts as a tower spot
  },
  // Netz verständlich (Gesellschafter 03.12., src/netgap.js): gaps of the network on the map. maxGaps = ghosts shown
  // at once; reachExtra = tiles beyond depot reach in which ghost spots are searched. Map look: dash/gap of the line
  // and the label size in tiles, pulse period in s.
  // Luftweg-Abdeckung (QA-Spaß 05.12.): the air route is sampled every `step` tiles; a sample is covered when a flak
  // (tower.air) reaches it. The build preview names the covered air route in whole tiles.
  airCover: { step: 0.5 },
  // QA-SOFORT 17.12. (Kohlental W11): „Luftschutz n von ≈m“ tries at most this many extra guards (src/airneed.js)
  airNeed: { maxExtra: 6 },
  // chainMax: depots the thaw card (Eisgang) counts for the way back – more than the map shows at once.
  // Schwerer (Gesellschafter 20.12., „zu leicht“): enemy HP × per map on the levels in `levels`, set when a match starts
  // (action `pressure`, state.pressure; a running save keeps its own). Measured with tests/hard-try.mjs so that the main
  // bot of the map, which claims its wave orders and spends its spare gold, wins with at most a third of its lives;
  // tests/hard.test.js is the barrier. The lesson tests of the maps play without the factor (helpers.js playBot `hard`).
  // Two maps have no such factor (BALANCE.md 20.12.): Rostfluss falls in wave 10 from × 1.276 on and keeps 13 ♥ just
  // below it (× 1.2: 17 ♥); Ausgeschöpft runs out of wood with any factor above 1 (20 ♥ or defeat). Eisern keeps its
  // enemies: with 10 lives the bots would lose every map.
  pressure: { levels: ['normal'],
    maps: { kohlental: 1.18, messingkueste: 1.3, kupferschlucht: 1.092, rostfluss: 1.2, eisenkessel: 1.14, bergpass: 1.26, salzkueste: 1.15,
      vorposten: 1.025, hafenfestung: 1.1, frostsee: 1.2, eisgang: 1.14, gletscher: 1.096, ausgeschoepft: 1, nordlager: 1.08, polarnacht: 1.06 } },
  // Flugzeuge erklären (Gesellschafter 20.12., airlesson.js): the lesson opens when the first air wave of the match is
  // one of the next `ahead` waves (Kohlental: with the air route, after wave 9); finder: its frame on the map in tiles.
  airLesson: { ahead: 2, finder: 3 },
  // Wellen-Aufträge (Gesellschafter 20.12., sim/orders.js): one small order before every wave from `fromWave` on.
  // kinds: order of the offers. stock: the HQ holds `gain` units more of the main ammo at the end of the wave than
  // before it (at least `min`), offered while that fits into `room` of the HQ store – the chain must make more than
  // the towers fire. kills: `share` of the next wave's enemies (at least `min`) for the least used open tower type.
  // fed: from minTowers towers on; a tower that stands empty for drySeconds breaks it. reward: small against the
  // wave bonus (15 + 5 per wave) – gold in steps of 5, research points for the kinds in fpKinds (more industry).
  // 20.12. (tests/hard-try.mjs normal all 1): with 10 + 3 per wave a bot that claims its orders won 1–4 ♥ more on 9
  // maps – halved to 5 + 2 per wave (FP 5 + 1).
  orders: { fromWave: 2, kinds: ['clean', 'stock', 'kills', 'fed'],
    stock: { min: 30, gain: 20, room: 0.8 }, kills: { share: 0.2, min: 3 }, fed: { minTowers: 3, drySeconds: 2 },
    reward: { gold: { base: 5, perWave: 2 }, fp: { base: 5, perWave: 1 }, fpKinds: ['stock'] } },
  // Bedarf sichtbar (Gesellschafter 20.12.): the red sign over a building that lacks a good (sim/need.js, needview.js).
  // max: goods in the HUD row „Fehlt gerade“; checkSeconds: how often the list is read; holdSeconds: a need shows
  // after it held this long (no flicker between two deliveries); px: sign size on screen, never smaller; tap: hit
  // radius in screen px (44 px target); pulse: seconds per beat; lift: sign centre above the building top, in sign radii.
  need: { max: 3, checkSeconds: 0.25, holdSeconds: 0.75, px: 30, maxK: 2.2, tap: 22, pulse: 1.4, lift: 0.3, tipTop: 72 }, // tipTop: the tip never stands over the HUD bar
  netGap: { maxGaps: 3, chainMax: 8, reachExtra: 1, dash: 0.22, gap: 0.16, line: 0.07, label: 0.3, pulse: 1.4 },
  // Netz verständlich Teil 3: warn before a tower runs dry. A tower whose ammo falls (measured over `window` s, at least
  // `minSeconds` of data) and lasts at most `seconds` more gets „Munition reicht ~N s“; below `minLeft` s it says
  // nothing new (the empty warning follows). round: shown seconds are rounded to this step.
  ammoSoon: { seconds: 45, window: 20, minSeconds: 6, minLeft: 4, round: 5, holdSeconds: 2 }, // holdSeconds: QA 04.12. (ammosoon.js)
  priority: { towerHigh: -1, tower: 0, processorHigh: 0.5, support: 1, processor: 1, processorYield: 1.5, lab: 2, hq: 3 }, // support = Wartungshalle (iron); processorHigh = Werk-Vorrang (map flag `factoryPrio`); processorYield = ★ works in a yield round (map flag `prioYield`)
  // Tower targeting modes (VISION §6). First entry is the default. 'net' (05.12., counter to the saboteur): net enemies
  // first – the panel shows it only on maps whose waves have net enemies (or when the tower already uses it).
  targetModes: ['first', 'last', 'strong', 'near', 'net'],

  // --- Technology tree (VISION §8) ------------------------------------------
  // Nodes cost research points (FP) and require their predecessors.
  // soon: shown in the tree but not researchable yet (content arrives with a later version).
  tech: {
    branches: [
      { id: 'industrie', name: 'Industrie' },
      { id: 'logistik', name: 'Logistik' },
      { id: 'feuerkraft', name: 'Feuerkraft' },
    ],
    nodes: {
      doubleShift: { branch: 'industrie', name: 'Doppelschicht', cost: 120, requires: [], desc: 'Alle Fabriken arbeiten 25 % schneller.' },
      chainB: { branch: 'industrie', name: 'Kette B: Eisen & Granaten', cost: 100, requires: [], desc: 'Schaltet Erzmine, Zeche, Schmelze, Gießerei und Dampfmörser frei.' },
      chainC: { branch: 'industrie', name: 'Kette C: Brandöl', cost: 100, requires: ['chainB'], desc: 'Schaltet Ölpumpe, Raffinerie und Flammenwerfer frei.' },
      chainE: { branch: 'industrie', name: 'Kette E: Säure', cost: 40, requires: ['chainB'], desc: 'Schaltet Saline, Säurewerk und Säurewerfer frei.' },
      chainF: { branch: 'industrie', name: 'Kette F: Flak', cost: 40, requires: ['chainB'], desc: 'Schaltet Gasbohrung, Flakwerk und Flak frei.' },
      chainG: { branch: 'industrie', name: 'Kette G: Pulver', cost: 80, requires: ['chainB'], desc: 'Schaltet Pulvermühle und Kanone frei. Die Kanone schießt durch alle Gegner in einer Reihe.' },
      chainD: { branch: 'industrie', name: 'Kette D: Spulen', cost: 140, requires: ['chainC'], desc: 'Schaltet Kupfermine, Wickelei und Tesla-Spule frei.' },
      depot2: { branch: 'logistik', name: 'Depot II', cost: 60, requires: [], desc: 'Baue Depots und HQ auf Stufe II aus: größerer Netzradius, doppelter Durchsatz.' },
      storage: { branch: 'logistik', name: 'Lagerhaus', cost: 80, requires: ['depot2'], desc: 'Das HQ lagert 400 statt 200 je Gut.' },
      depot3: { branch: 'logistik', name: 'Depot III', cost: 150, requires: ['depot2'], desc: 'Baue Depots und HQ auf Stufe III aus: noch mehr Netzradius und Durchsatz.' },
      service: { branch: 'logistik', name: 'Wartung', cost: 60, requires: ['chainB'], desc: 'Schaltet die Wartungshalle frei. Sie macht Türme mit Eisen schneller oder sparsamer.' },
      ammoEff: { branch: 'feuerkraft', name: 'Sparmunition', cost: 90, requires: [], desc: 'Türme verbrauchen 20 % weniger Munition.' },
      reserve: { branch: 'feuerkraft', name: 'Notreserve', cost: 80, requires: ['ammoEff'], desc: 'Türme fassen 50 % mehr Munition.' },
      signal: { branch: 'feuerkraft', name: 'Signaltechnik', cost: 100, requires: [], desc: 'Schaltet den Signalturm frei: +15 % Reichweite für Türme im Umkreis.' },
      masterwork: { branch: 'feuerkraft', name: 'Meisterstufe', cost: 140, requires: ['ammoEff'], desc: 'Jeder Turm darf auf Stufe 3 ausgebaut werden – eine Ausbaulinie je Turm.' }, // POLISH (QA 09.12.): all six towers, not four lines
      // Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“): one switch per branch – research
      // one of two nodes, the other one closes (`pair`). `probe`: only on maps that list the node in campaign.tech
      // (never in free play or endless). `fx` effect keys (talents.js talentMul/talentAdd):
      // speed, carrierSpeed, carry, damage, range.
      // CEO 16.12. („Forschung: jeder Knoten hat einen Grund“, tests/tech-pick.mjs): no bot ever picked Forschungsflügel,
      // Hartkern, Feldwerkstatt, Akkord, Fernversorgung, Exerzierplatz or (after that) Notmunition on 15 maps – FP, gold and damage are not the limit,
      // ammo is. They are gone; their other sides are plain nodes now. One switch is left: Schnellträger or Lastkarren.
      assembly: { branch: 'industrie', name: 'Fließband', cost: 100, requires: [], probe: true, fx: { speed: 1.2 }, desc: 'Alle Fabriken arbeiten 20 % schneller.' },
      // SL 1.1 Punkt 5 (14.12., tests/tech-pick.mjs): with speed alone no bot ever picked it – depots dispatch the carriers,
      // so a faster carrier only arrives sooner. +30 % throughput (carriers back sooner): equal on most maps, Vorposten
      // 11 → 14 ♥, Lastkarren stays ahead on Frostsee and Ausgeschöpft.
      fastCarts: { branch: 'logistik', name: 'Schnellträger', cost: 100, requires: [], pair: 'bigCarts', probe: true, fx: { carrierSpeed: 1.3, throughput: 1.3 }, desc: 'Träger laufen 30 % schneller und sind früher zurück: HQ und Depots schlagen 30 % mehr um.' },
      bigCarts: { branch: 'logistik', name: 'Lastkarren', cost: 100, requires: [], pair: 'fastCarts', probe: true, fx: { carry: 2, carrierSpeed: 0.8 }, desc: 'Ein Träger bringt 2 Güter je Fahrt, läuft aber 20 % langsamer.' },
      farSight: { branch: 'feuerkraft', name: 'Weitblick', cost: 100, requires: [], probe: true, fx: { range: 0.5 }, desc: 'Alle Türme: Reichweite +0,5 Felder.' },
      // Weiche II (05.12.): `anyOf` – one of `requires` is enough (either side of the switch). Effect key: throughput
      // (depots and HQ).
      bigHall: { branch: 'logistik', name: 'Umschlaghalle', cost: 100, requires: ['fastCarts', 'bigCarts'], anyOf: true, probe: true, fx: { throughput: 1.4 }, desc: 'HQ und Depots: Durchsatz +40 %.' },
      // SLC-018 Wiederholbare Forschung (Endlos II): `repeat` nodes exist only in endless mode, one at the bottom of each
      // branch. Every level applies `fx` once more (factor per level, talents.js talentMul); the price of the next level
      // is cost × repeatGrowth^level (tech.js techCost). Levels live in state.techLevel.
      // Säule 7 (CEO 06.12., „+5 % je Stufe spürt man kaum“): 1.05 → 1.1 per level, repeatGrowth 1.35 → 1.6. Fewer, felt
      // steps; Endlos-Bot with Dauerforschung: Eisenkessel 35 → 45, Vorposten 44 → 46, Hafenfestung 42 → 48 waves.
      output: { branch: 'industrie', name: 'Förderung', cost: 120, requires: [], repeat: true, fx: { speed: 1.1 }, desc: 'Alle Betriebe arbeiten 10 % schneller. Jede Stufe wirkt erneut.' },
      haulage: { branch: 'logistik', name: 'Umschlag', cost: 120, requires: [], repeat: true, fx: { carrierSpeed: 1.1, throughput: 1.1 }, desc: 'Träger laufen 10 % schneller, HQ und Depots schlagen 10 % mehr um. Jede Stufe wirkt erneut.' },
      gunnery: { branch: 'feuerkraft', name: 'Turmschaden', cost: 120, requires: [], repeat: true, fx: { damage: 1.1 }, desc: 'Alle Türme machen 10 % mehr Schaden. Jede Stufe wirkt erneut.' },
    },
    effects: {
      doubleShiftSpeed: 1.25, // production speed factor
      ammoSaving: 0.2, // share of ammo saved per shot
      reserveFactor: 1.5, // tower ammo capacity factor
    },
    repeatGrowth: 1.6, // SLC-018: price factor per level of a repeatable node (Säule 7, 06.12.: 1.35 → 1.6)
  },

  // --- Guided first match (STANDARDS §7, ART.md "Tutorial") ------------------------------
  // Each step: text (≤ 2 sentences), then how it ends:
  //   next: button label – the player taps it;  build: type – a building of this type exists
  //   (count: at least this many);
  //   until: { wave: n } – wave n has started.
  // focus: what the spotlight shows – { tile: [col, row, w, h] } or { ui: 'wave' }. Build steps
  // spotlight the build button first, then `tile` (a suggested place) once the tool is picked.
  // focusIn: show the spotlight only in this phase (e.g. the wave button is locked during a wave).
  // waitText: the card text outside that phase (QA 2026-11-30: never ask for what cannot be done now).
  // waitFocus: the spotlight outside that phase ({ ui: 'speed:3' } = speed button 3×, gone once the game runs that fast);
  // waitFast: the card text outside that phase once the game runs at that speed.
  // hold: the build countdown stops during this step (only while the player can pay the building).
  // gate: a second frame marks the exit gate („♥ Tor“). view: 'route' – the camera shows the whole path
  // (entrance to gate) above the card; the next step glides back to the start view (Art 2026-12-01).
  tutorial: {
    // ART O2 (Art 07.12.): the finder waits this long after „Spielen“ – the HQ lamp switches on (netLight.grow) and
    // the first smoke rises, then the stellwerker points. Only right after a new match, never after a reload.
    lightOnSeconds: 1,
    routePad: 1, // tiles of margin around the path in the route view
    gateFrame: 1.4, // tiles – size of the gate frame (on screen at least gateMinPx)
    gateMinPx: 44,
    // The wave button stays dimmed before this step, so it does not lure the player before a crossbow has bolts.
    waveFrom: 'wave',
    // Erstspieler-Pass 2026-12-03: the guided first match (tutorial map, default difficulty, no map won yet) forgives.
    // hold: the build countdown waits for the player in every build phase. advice: the wave preview names the build
    // step, as on Leicht. Enemies, gold and lives stay those of Normal (src/campaign.js isGuided).
    // spendGold / spendFrom: in every build phase from wave `spendFrom` on, a tip names unused gold from `spendGold`
    // on („Du hast 400 Gold übrig“). Own play test: a newcomer who only followed the preview lost wave 8 with 821 gold.
    guided: { hold: true, advice: true, spendGold: 150, spendFrom: 2 },
    // QA 2026-12-02: text on the locked wave button and toast after a tap on it. The button names the step of the
    // card (QA 2026-12-02, v0.76.17: one first step): a step's `lock`, else „Tippe zuerst auf „<next>““ (lockText).
    // `sub` is the fallback; the toast adds `then` to the step.
    waveLock: { sub: 'Baue zuerst deine Armbrüste', toast: 'Baue zuerst deine Armbrüste. Dann rufst du Welle 1.', then: 'Dann rufst du Welle 1.' },
    steps: [
      // Erstspieler-Pass 2026-12-03 (Gesellschafter): simple words, one action at a time. The supply runs first, the
      // first wave is watched without a new task (`flow`), the praise comes as a title, the tempo comes last.
      // title: a brass headline on the card (praise). until.cleared: n – the step ends when wave n is over.
      { id: 'welcome', text: 'Gegner laufen über den Pfad zum Tor. Jeder Gegner, der das Tor erreicht, kostet Leben.', next: 'Los geht’s', focus: { tile: [0, 3, 10, 3] }, gate: true, view: 'route', hold: true },
      { id: 'sawmill', lock: 'Baue zuerst ein Sägewerk', text: 'Tippe auf „Sägewerk“, dann auf ein Waldfeld und auf ✓. Das Sägewerk macht Holz.', build: 'sawmill', tile: [11, 7, 2, 3], hold: true },
      { id: 'boltshop', lock: 'Baue zuerst eine Werkstatt', text: 'Tippe auf „Werkstatt“, dann auf das markierte Feld und auf ✓. Die Werkstatt macht aus Holz Bolzen.', build: 'boltshop', tile: [10, 9, 1, 1], hold: true },
      { id: 'crossbow', lock: 'Baue zuerst eine Armbrust', text: 'Tippe auf „Armbrust“, dann auf das Feld am Pfad und auf ✓. Die Armbrust schießt Bolzen auf Gegner.', build: 'crossbow', tile: [9, 5, 1, 1], hold: true },
      // QA 2026-11-30: one crossbow alone loses 4 lives in wave 1 – the second one (lower path, curve) comes before the wave.
      { id: 'tower2', lock: 'Baue zuerst die 2. Armbrust', text: 'Baue eine zweite Armbrust unten an der Kurve. Zwei Armbrüste halten Welle 1.', build: 'crossbow', count: 2, tile: [7, 11, 1, 1], hold: true },
      { id: 'wave', text: 'Jetzt kommen die Gegner. Tippe rechts unten auf „Welle 1 rufen“.', until: { wave: 1 }, focus: { ui: 'wave' }, hold: true },
      // The first fight: nothing to do but watch (no new task before the first success).
      // then (QA 2026-12-03: 60 s at 1× without a task): from `kills` defeated enemies on the card shows the tempo
      // button, until the game runs at least as fast as the focus says („speed:2“).
      // QA 03.12. (POLISH 1): the ⚠ of a low tower in wave 1 had no word – the card names it in one half sentence.
      { id: 'flow', text: 'Deine Armbrüste schießen von selbst. Die Punkte sind Träger mit Bolzen, ⚠ heißt: Bolzen werden knapp.', until: { cleared: 1 },
        then: { kills: 3, text: 'Tippe oben auf das Tempo. Dann läuft die Welle schneller.', focus: { ui: 'speed:2' } } },
      { id: 'depot', title: 'Welle 1 geschafft!', text: 'Baue ein Depot am Rand des Kreises. So wächst dein Netz, und du baust weiter weg.', build: 'depot', tile: [10, 11, 1, 1], hold: true },
      // QA 2026-12-03 (SOFORT): ring and text ask for the same thing – the third crossbow is a build step
      // (button → field → ✓). Only the last card points at „Welle 2 rufen“.
      { id: 'tower3', text: 'Für besiegte Gegner bekommst du Gold. Baue damit eine dritte Armbrust am Pfad.', build: 'crossbow', count: 3, tile: [7, 5, 1, 1], hold: true },
      // QA 2026-12-01: the last card closes by itself after `auto.seconds` or when the next wave starts (then the tips come).
      // QA 16.12. („Sichtbarer machen: Touch-Bedienung“): the first match never showed pan and zoom – the last card names
      // them, and the gesture hint shows the fingers while the card is open (`gestures`, main.js updatePanHint).
      { id: 'done', text: 'Zoome oder verschiebe die Karte mit den Fingern, wie gezeigt. Dann rufe Welle 2, ab jetzt spielst du allein.', gestures: true, next: 'Verstanden', focus: { ui: 'wave' }, hold: true, auto: { seconds: 10, waves: 1 } },
    ],
  },
  // Context tips (one-time, can be switched off in the menu): a tip counts as seen after it
  // was visible this long and its moment has passed – or at once when the player closes it.
  // Lesbarkeit (v0.45.4): a tip moves away from the path. edge = gap to the screen edge and the build bar (px),
  // checkSeconds = how often the slots are rated while a tip is open.
  // forestLook (POLISH 1, QA 04.12.): how forest looks in the sawmill tip, per map biome (winter: pines with snow).
  tips: { minSeconds: 6, edge: 14, checkSeconds: 0.25, forestLook: { default: 'die dunkelgrünen Felder', winter: 'die Felder mit verschneiten Kiefern' } },
  // window: QA 2026-12-01 – while a window is open the toast sits `top` px below the screen edge and needs `gap` px to the window.
  // Art 2026-12-01: the demolish button in the panel head stays armed this long after the first tap.
  // QA 2026-12-02: doneNote – strip of an upgrade path at its top tier (one line next to the tree).
  panel: {
    demolishArmSeconds: 3, doneNote: 'Höchste Stufe',
    allFrom: 3, // QA-Spaß 13.12.: „Präzision für alle n“ under the card from this many towers at the same stage
    allConfirm: 300, allConfirmMs: 3000, // QA-SOFORT 14.12.: from this price „für alle“ asks for a second tap within this time
    ammoTight: 0.5, // HUD-Entwurf (CEO 09.12.): the tower panel says „knapp“ below half the ammo store
    bossHitGain: 1.1, // QA 10.12.: the boss line counts a change (damage/min, hit, time in the fire) only above ±10 %
    // Clean-Pass 2026-12-03 (Art): depot and HQ panel – load as a bar with one word, upgrade card like a tower path.
    depot: {
      loadLabel: 'Auslastung', loadWords: { ok: 'frei', busy: 'knapp', full: 'voll' },
      fullTip: { depot: 'Baue dieses Depot aus oder ein Depot daneben.', hq: 'Baue das HQ aus oder ein Depot daneben.', outpost: 'Baue den Vorposten aus oder ein Depot daneben.' },
      pathName: 'Netz', radiusLabel: 'Netzradius', radiusUnit: 'Felder', throughputLabel: 'Durchsatz', throughputUnit: 'Güter/s',
      // Depot store (Gesellschafter 07.12.): numbers per ammo good, one sentence what the store does.
      storeLabel: 'Lager', storeUnit: 'je Munition', storeNone: 'Kein Turm an diesem Depot. Das Lager bleibt leer.',
      // POLISH (QA 09.12.): off, the button names the action, the text the state („Lager aus“ read as „Lager voll“)
      storeOn: 'Lager an', storeOff: 'Lager einschalten', storeOffTip: 'Das Lager ist aus. Alle Munition geht direkt an die Türme.',
      storeTip: 'Füllt sich in ruhiger Zeit. Versorgt die Türme an diesem Depot zuerst.',
      hqStoreTip: 'Überschuss aller Werke. Depots und Türme holen hier nach.', // HQ-Lager im gleichen Bild (Paket C)
      armsLabel: 'Schwere Türme', armsUnit: '% Schaden', // Probe „HQ mit Weiche“: the Zeughaus bonus
      reachLabel: 'Jedes Depot', // Leitstelle (CEO 12.12.): tiles every depot reaches further
    },
    // Clean-Pass 2026-12-03 (Art): factory panel – recipe as one picture row, amounts and time behind „Details“.
    // Probe „Werk mit Weiche“: pathName heads the upgrade card; full = measured output share from which the factory
    // counts as running full (Tempo pays), below it waits for input (Sparwerk pays).
    factory: { details: { closed: 'Details: Rezept und Takt ▾', open: 'Details schließen ▴' }, recipeLabel: 'Rezept',
      pathName: 'Werk', perMin: '/min', full: 0.85, measuring: 'Wird gemessen …', outFull: 'Hier: kaum mehr – der Ausgang ist voll' },
  },
  // UX U6 (03.12.): one toast at a time on one place – under the goal bar (or the boss bar), `below` px gap.
  // queue: max = info messages that wait at most (the oldest goes), rest = an info toast with at least this many
  // seconds left comes back after a reply toast.
  toast: { below: 10, window: { top: 6, gap: 4 }, queue: { max: 3, rest: 1.2 } },
  // QA: a dry-tower warning blames the network (not the makers) when this much ammo waits in the
  // HQ, or when a maker of that ammo stands with a full store.
  // QA 2026-12-01: a dry tower warns only when it really must fire without ammo: an enemy is in its range,
  // or it stands dry for minDry s of the wave. With ammo on the way it waits slowDry s (the carrier is late).
  // QA 2026-12-01: a missing link of the ammo chain („Holz fehlt“) – warning, tower panel, wave report, defeat.
  // neuter: building types with „ein/das“ (all others „eine/die“); plural: goods with „fehlen“.
  missingLink: { neuter: ['sawmill', 'flakworks'], plural: ['bolts', 'grenades', 'coils'],
    terrain: { forest: 'einem Waldfeld', ore: 'einem Erzfeld', coal: 'einem Kohlefeld', oil: 'einem Ölfeld', copper: 'einem Kupferfeld' },
    // QA 2026-12-04 (map 8): the end screen names the worked-out fields as a whole sentence.
    emptyFields: { forest: 'Die Wälder an deinem Netz sind leer.', ore: 'Die Erzfelder an deinem Netz sind leer.',
      coal: 'Die Kohlefelder an deinem Netz sind leer.', oil: 'Die Ölfelder an deinem Netz sind leer.',
      copper: 'Die Kupferfelder an deinem Netz sind leer.', other: 'Die Felder an deinem Netz sind leer.' } },

  // SL-041: nearShare – a dry tower within this share of its node's radius gets „Baue das HQ aus“, not a new depot.
  dryWarning: { hqStock: 10, minDry: 3, slowDry: 8, nearShare: 0.6,
    // Art 2026-11-30: one short line on the map – „Eine Armbrust ohne Bolzen“, „3 Armbrüste ohne Bolzen“.
    one: { crossbow: 'Eine Armbrust', mortar: 'Ein Mörser', flamer: 'Ein Flammenwerfer', tesla: 'Eine Tesla-Spule' } },

  // Wave preview (QA): the strength chip turns orange from this ratio to the wave before.
  // moreRatio (QA 2026-12-01): the enemy count line turns orange from this growth on (more enemies = more ammo).
  // coverGoodSeconds (QA 2026-12-01): guide value next to „In Reichweite“ – „20 s · gut ab 12 s“; below it orange
  // „knapp“ with advice, from it green (coverageHint level).
  // QA 2026-12-01: tabsGap = free space (px) between the wave preview and the build tabs.
  // coverEarly (own play test 2026-12-01): up to wave untilWave the guide value is `seconds`. Measured on Kohlental
  // (campaign, Normal, tutorial build): 2 crossbows with 9.6 s hold waves 1–3 without loss and lose 6 ♥ in wave 4
  // (swarm); 3 crossbows with 13.3 s hold waves 2–5. So „knapp“ before wave 2 was a false alarm, before wave 4 it is right.
  preview: { strongRatio: 1.3, moreRatio: 1.15, coverGoodSeconds: 12, coverEarly: { untilWave: 3, seconds: 8 }, tabsGap: 12,
    supplyLowShare: 10, // QA 2026-12-01: supply line red from this share (%) of fire time without ammo, orange below
    // QA 2026-12-02: „In Reichweite“ below the guide value names the idle gold from this many crossbows on.
    idleTowers: 2,
    // QA 2026-12-03 (Kupferschlucht W8): a forecast with lost lives names the lives left; red and bold from this few on.
    tightLives: 2,
    // Art 2026-12-03 (Rostfluss W12): a forecast with empty towers is amber below this share (%), red from it.
    forecastLowShare: 5,
    maxWidth: 336, // Art 2026-12-03: the preview covers little of the map (css px); HUD-Entwurf 09.12.: as wide as the tower panel
    dryMarkSeconds: 7, // Spielgefühl: a tap on the supply line marks the towers that stood empty this long (s)
    // UX-Pass U4 (CEO 2026-12-03): the preview names a build step only on these difficulties. On Normal and Eisern it
    // names the problem and the place (Tap = Zeigen) – the supply puzzle is the player's decision (Grundsatz 2).
    adviceOn: ['easy'],
    // Clean-Pass 2026-12-03 (QA): a new enemy type gets one line under its row (traits from its values + counter).
    // POLISH (QA 17.12., Nordlager W5): „kostet 2 ♥“ next to „✓ hält“ read as a forecast – the leak is what a breach at the gate costs.
    trait: { air: 'fliegt', fast: 'schnell', fastSpeed: 2, armor: 'Panzerung {n}', shield: 'Schild {n}', heal: 'heilt Nachbarn', cut: 'kappt eine Verbindung', jam: 'legt ein Depot lahm', slow: 'hält Träger an', convoy: 'kostet kein ♥ · Beute', leak: '{n} ♥ am Tor', plain: 'Standardgegner' },
    // Ernte 08.12. („Keine Welle ohne Wahl“, CEO: „Neu: 7 Panzerkäfer – Bolzen prallen ab“): the line of a new type or a
    // surge (sim/waves.js surgeTypes: ≥ ratio × and ≥ min more than in any earlier wave) starts with its danger in
    // words – the problem, not the answer (the answer is the player's choice).
    surge: { ratio: 1.6, min: 4 },
    // POLISH (QA 17.12., Rostfluss W1: „Läufer NEU · mehr als je zuvor“ – there is no „before“ in wave 1): a danger
    // that only a surge has.
    surgeDanger: { runner: 'mehr als je zuvor' },
    danger: { swarm: 'Einzelschüsse kommen nicht nach', beetle: 'Bolzen prallen ab',
      shield: 'der Schild schluckt die ersten Treffer' },
    // QA 07.12. (Frostsee W8: „Armbrüste treffen die Flieger doch“): an air type names the towers of this map that hit
    // it („nur Armbrüste und Flak treffen sie“) – the danger, not a build. Without a ground-only tower: the old line.
    dangerAir: { flyer: 'nur {list} treffen sie', airship: 'nur {list} treffen es' } },
  // --- End screen statistics (SL-011) -------------------------------------------
  // QA 2026-12-01: ammo balance in the build hint (sim/supply.js). Towers fire only part of a fight:
  // measured on Kohlental 15–45 % of a tower's wave time (bots, v0.50.5), so the hint counts a quarter.
  // fixRounds: the advice that closes a gap adds at most this many rounds of chain buildings (sim/supply.js fixFor);
  // plural: names for „+3 Sägewerke“ (QA 2026-12-02, Rostfluss W14).
  supply: { fightShare: 0.25, fixRounds: 6,
    plural: { sawmill: 'Sägewerke', boltshop: 'Werkstätten', mine: 'Minen', colliery: 'Zechen', smelter: 'Schmelzen',
      foundry: 'Gießereien', pump: 'Pumpen', refinery: 'Raffinerien', coppermine: 'Kupferminen', winder: 'Wickeleien' } },
  // QA 2026-12-02: supply forecast of the wave preview (sim/forecast.js). The next wave runs on a copy of the
  // state in slices: at most frameMs of real time per frame (sliceTicks per check), a new run when buildings,
  // upgrades or research change (checked every checkSeconds) and every refreshSeconds for the growing stocks.
  // maxTicks caps one run (10 min of wave time); a job plays the wave twice (real supply, then full supply for the demand).
  // POLISH 1.1 (CEO 03.12., Kohlental W10): the wave preview spends the idle gold of a copy on upgrades
  // (sim/trial.js goldPlanState) and shows the forecast with it. At most maxUps upgrades per plan.
  // modes: the plans the preview tries (sim/trial.js), the better forecast wins. minSaved: the plan shows only when
  // it saves at least this share of the lost lives (or turns a lost match into a held one).
  // idleShare: the defeat window repeats the plan when at least this share of its gold was still unspent.
  // QA-SOFORT 17.12. (Kohlental W8): a number is the plan 'grow' – at most that many new crossbows with the bolt factories
  // they need, the rest as upgrades. Smallest first: of two plans that hold, the preview keeps the first.
  // POLISH 1.5 (CEO 03.12.): the one-time gesture hint from map 2 on (panhint.js). delay: seconds of calm before it shows.
  // gap: px between the hint and the top of the build bar's tab row (CEO 07.12.: it covered the tabs).
  panHint: { seconds: 8, delay: 1.5, gap: 16 },
  goldPlan: { maxUps: 30, modes: ['focus', 'spread', 1, 3, 8], minSaved: 0.5, idleShare: 0.5 },
  // SL-Lead 12.12. (QA-Spaß Nordlager): Ausblick aufs Finale (sim/finale.js) – probe on `maps`. From `ahead` waves before
  // the last one the preview plays every wave up to the end on copies: without more builds, with full ammo, and with
  // today's gold on each of `paths`. maxTicks caps one march (40 min of match time); goldStep: gold bucket of the key.
  // Spaß-Tor 13.12. „bleibt“ → Balance 13.12.: the maps whose finale breaks after a calm middle (Salzküste W23 beetles,
  // Ausgeschöpft W21 dry forest). Hafenfestung breaks mid-map, where the next-wave forecast warns.
  // Spaß-Tor „Feuer am Osttor“ = bleibt (CEO 14.12.) → QA idea: Polarnacht from W20. Measured (BRIDGE_P, no builds from
  // W19): the bolts break the line in W22–W23 (full ammo holds), every forest in the network is taken – not the brood.
  // QA-SOFORT 14.12. (Eisgang W23–W26: „wofür ist das Gold?“): Eisgang from W22 – the late waves ask for the saved gold.
  // QA-SOFORT 15.12. (Vorposten: „Bolzen fehlen“ came one build phase before the end): Vorposten from W17 – LINK_V
  // saved from W17 loses W22; the supply way alone loses, upgrades hold (tests/vor-finale-try.mjs).
  finale: { maps: ['nordlager', 'salzkueste', 'ausgeschoepft', 'polarnacht', 'eisgang', 'vorposten'], ahead: 5, paths: [0, 1], maxTicks: 48000, goldStep: 50 },
  // Ernte 07.12. (CEO: „Die Vorschau nimmt die Entscheidung ab“): a build in the build phase that changes the forecast
  // of the same wave pops „+5 ♥“ at the building (forecastjump.js). seconds: life of the pop, popIn: grow time,
  // lift/rise: tiles above the building centre at the start / risen by the end, fontPx/subPx/outlinePx: screen px,
  // badgeSeconds: the badge in the preview head („Prognose: … +5 ♥“).
  forecastJump: { seconds: 2.4, popIn: 0.18, lift: 0.7, rise: 0.6, fontPx: 24, subPx: 14, outlinePx: 4, badgeSeconds: 5, minMade: 1, minDry: 2, infoScale: 0.8, stageLift: 0.7 }, // minMade/infoScale: grey answer without ♥ change (QA-Spaß 07.12.); minDry: % of the dry share below = noise (QA 09.12.); stageLift: tiles higher after a tower upgrade (over „Stufe II“, POLISH 5)
  forecast: { fromWave: 0, sliceTicks: 20, frameMs: 4, checkSeconds: 0.25, refreshSeconds: 3, maxTicks: 12000,
    // QA 07.12. (Frostsee W8): a tower empty for at least this share of the forecast wave counts as „leer“ – the
    // preview names the cause at its maker („Flak leer – Flakwerk bekommt zu wenig Eisen“), a build pop says so.
    emptyShare: 0.8,
    // QA-SOFORT 14.12. (Hafenfestung W14, Frostsee W12: a fast tap called a lost wave before the button named the
    // price): the call button takes a tap only once the forecast is there, at most callWaitMs after the wave; at
    // „✗ Niederlage“ the first tap arms it and a second tap within callArmMs calls the wave (wavebar.js callTap).
    // callLeads (QA-SOFORT 14.12., Frostsee W12: a close wave swings 0 to −12 ♥ within 3 s of carrier timing): the
    // call-now copies call at these seconds of build phase from the forecast's moment; the button shows the range.
    // steadyRounds (QA-SOFORT 16.12., Kohlental W8: „✓ hält“ and −2 ♥ took turns without a tap): forecast and call-now
    // price show the range of this many rounds (one per refreshSeconds) of the same build – a new extreme widens it, an
    // old one drops out after that many rounds (sim/forecast.js steadyJoin). steadyLives: a range that only got this much
    // narrower (♥ at both ends together) keeps the shown one.
    steadyRounds: 6, steadyLives: 3,
    callWaitMs: 4000, callArmMs: 3000, callLeads: [0, 1, 2],
    callSettleMs: 1000, callArmShare: 0.5 }, // QA-SOFORT 14.12. (Kohlental W10): no call 1 s after a tap in the wait; ≥ half the ♥ asks twice
  // CEO 2026-12-02: a build advice of the wave preview is tried on a copy first (sim/trial.js). openWeight: a path
  // point no tower reaches counts this many times when the trial picks the tile of the new tower.
  trial: { openWeight: 3 },
  // CEO 06.12. (Frostsee W8): the ★ question of the preview looks up to `ahead` waves forward (sim/steertrial.js).
  steerTrial: { ahead: 2, drySeconds: 20, toastMs: 3200 }, // drySeconds: a tower counts as empty in the ★ trial from this long (QA 06.12.)
  stats: {
    // Build categories -> spending bucket (everything else counts as "Netz und Labor").
    buckets: { rohstoffe: 'industry', verarbeitung: 'industry', tuerme: 'towers', logistik: 'network' },
    bucketNames: { industry: 'Industrie', towers: 'Türme', network: 'Netz und Labor' },
    // QA-Spaß 13.12. (Vorposten, „Zeig, was der Brand tut“): after a held wave the flamer with the most enemies burning at
    // once (at least fireMin) shows „🔥 9 Gegner zugleich · 1.240 Schaden“ from `at` s for `seconds` s (fades `fade` s).
    // QA-Spaß 13.12. (6/10): the label shows only when the flamer led the best other tower per gold by `lead` (×) or more.
    // QA-Spaß 13.12. (6/10): stood those towers `dry` (share of the wave) or more without ammo, it names that cause instead.
    fireMin: 3, fireTag: { at: 1.2, seconds: 9, fade: 0.6, lead: 1.1, dry: 0.2 },
    readyWarn: 0.85, // below this share of wave time with ammo, the tip (and the wave report) blames the supply
    cleanStreak: 2, // Spielgefühl: from this many waves in a row without a lost life the report shows „✓ N ohne Verlust“
    // QA 2026-11-30: gold that buys this many crossbows while lives are missing counts as "nicht genutzt"
    // (wave report, end screen, HUD gold in orange).
    idleTowers: 3,
    // QA 2026-12-03 (Rostfluss W12): the advice never names more crossbows than this; more gold goes into upgrades.
    idleMaxTowers: 6,
    // QA 2026-12-03: FP for at least one node lay unused at the defeat – the advice names the research first.
    idleResearch: '{fp} FP lagen ungenutzt: Öffne „Forschung“ und erforsche z. B. „{node}“.',
    drySeconds: 3, // Engpass: the wave report shows the tower that stood empty longest, from this many seconds on
    retryTipSeconds: 9, // QA 2026-11-30: "Nochmal" after a defeat shows the reason of the lost match this long
    towerShareLow: 0.35, // below this share of gold for towers, the tip asks for more towers
    fewResearch: 4, // fewer researched nodes than this: the tip points to the lab
    // QA 2026-12-02: end screen without a tower in any wave – the tile shows „–“ in grey, never „100 %“.
    noTowerText: 'kein Turm gebaut',
    noGoodsText: 'Nichts hergestellt.',
    chartLabelGap: 8, // px between two axis labels of the lives chart; a closer label is left out
    goodsMax: 8, // POLISH 4 (QA 04.12.): the end screen lists up to this many made goods (was 4: salt and acid were missing)
    noKillsText: 'Deine Türme haben keinen Gegner besiegt.',
    noTowerKillsText: 'Du hast keinen Turm gebaut.',
    // Tip texts (STANDARDS §10: ≤ 2 sentences, active, Du-Form). {n} = a percentage.
    tips: {
      ammo: 'Deine Türme hatten {n} % der Wellenzeit keine Munition. Baue mehr Depots und Fabriken, bevor du neue Türme baust.',
      fewTowers: 'Nur {n} % deines Golds gingen in Türme. Baue mehr Türme, sobald deine Fabriken genug liefern.',
      research: 'Du hast wenig erforscht. Baue früh ein Labor, dann bekommst du neue Ketten und stärkere Türme.',
      upgrade: 'Dein Nachschub hat gehalten. Baue deine besten Türme in einer Ausbaulinie bis zur höchsten Stufe aus.',
      flawless: 'Kein Gegner ist durchgekommen. Perfekte Verteidigung.',
      endless: 'Du hast nach dem Sieg {n} Endlos-Wellen gehalten. Dein Rekord zählt die erreichte Welle.',
      // After a defeat: the enemy type that cost the most lives (SL-018). {of} = start lives.
      leak: 'Du hast {n} von {of} Leben durch {name} verloren. {counter}',
    },
    // QA 2026-12-01: counter advice at the tower limit of the challenge (towerRoom 0): only upgrades.
    capped: 'Die Grenze der Herausforderung ist erreicht, baue deine Türme aus.',
    cappedShort: 'baue deine Türme aus',
    // Counter advice per enemy type for the defeat tip: one sentence each (the leak tip has 2 sentences).
    // QA 2026-12-01: the tip names only towers this map has. The first option whose `needs` towers
    // are all buildable wins; `research` is used when the only missing tower needs research this map offers.
    counters: {
      runner: [{ text: 'Baue mehr Türme direkt am Pfad und baue sie aus.', short: 'baue mehr Türme am Pfad' }],
      swarm: [
        { needs: ['flamer'], text: 'Baue Flammenwerfer oder Armbrüste mit „Kadenz“ gegen Schwärme.', short: 'baue Flammenwerfer oder „Kadenz“',
          research: 'Baue Armbrüste mit „Kadenz“ oder erforsche „Kette C“ für Flammenwerfer.', researchShort: 'baue „Kadenz“ oder erforsche „Kette C“' },
        { text: 'Baue Armbrüste mit „Kadenz“ gegen Schwärme.', short: 'baue Armbrüste mit „Kadenz“' },
      ],
      flyer: [
        { needs: ['flak'], text: 'Baue Flak, denn ihre Granaten treffen alle Flieger im Umkreis.', short: 'baue Flak' },
        { needs: ['tesla', 'mortar', 'flamer'], text: 'Baue Armbrüste oder Tesla-Spulen, denn Mörser und Flammenwerfer treffen keine Flieger.', short: 'nur Armbrust und Tesla treffen' },
        { needs: ['tesla', 'mortar'], text: 'Baue Armbrüste oder Tesla-Spulen, denn Mörser treffen keine Flieger.', short: 'nur Armbrust und Tesla treffen' },
        { needs: ['tesla'], text: 'Baue Armbrüste oder Tesla-Spulen gegen Flieger.', short: 'baue Armbrüste oder Tesla-Spulen',
          research: 'Baue mehr Armbrüste oder erforsche „Kette D“ für Tesla-Spulen gegen Flieger.', researchShort: 'baue Armbrüste oder erforsche „Kette D“' },
        { needs: ['mortar'], text: 'Baue mehr Armbrüste am Pfad, denn Mörser treffen keine Flieger.', short: 'nur Armbrüste treffen' },
        // Kohlental (QA-Spaß 16.12.): an air route without flak – the crossbows belong at the line, not at the path.
        { needs: ['crossbow'], airway: true, text: 'Baue Armbrüste an die rote Strichlinie, denn Flieger fliegen nicht über den Pfad.', short: 'Armbrüste an die rote Linie' },
        { text: 'Baue mehr Armbrüste am Pfad und baue sie aus.', short: 'baue mehr Armbrüste' },
      ],
      shield: [
        { needs: ['tesla'], text: 'Baue Tesla-Spulen, denn ihr Blitz macht doppelten Schaden am Schild.', short: 'baue Tesla-Spulen',
          research: 'Erforsche „Kette D“ und baue Tesla-Spulen, denn ihr Blitz bricht Schilde.', researchShort: 'erforsche „Kette D“ für Tesla' },
        { text: 'Baue mehr Armbrüste am Pfad und baue sie aus.', short: 'baue mehr Armbrüste' },
      ],
      healer: [{ text: 'Stelle Türme auf „Stärkster“ oder baue Scharfschützen, dann fällt der Heiler zuerst.', short: 'Ziel „Stärkster“ oder Scharfschütze',
        capped: 'Stelle Türme auf „Stärkster“, dann fällt der Heiler zuerst.', cappedShort: 'Ziel „Stärkster“' }], // campaign: no tier 3 (no sniper)
      beetle: [
        { needs: ['mortar'], text: 'Baue Dampfmörser oder Armbrüste mit „Durchschlag“, denn sie schaden trotz Panzerung stark.', short: 'baue Mörser oder Armbrust „Durchschlag“',
          research: 'Baue Armbrüste mit „Durchschlag“ oder erforsche „Kette B“ für Dampfmörser.', researchShort: 'baue „Durchschlag“ oder erforsche „Kette B“' },
        { text: 'Baue Armbrüste mit „Durchschlag“, denn sie schaden trotz Panzerung stark.', short: 'baue Armbrüste mit „Durchschlag“' },
      ],
      colossus: [
        { needs: ['mortar'], text: 'Baue Armbrüste mit „Durchschlag“ oder Mörser mit „Großkaliber“ und halte die Munition voll.', short: 'baue „Durchschlag“ oder „Großkaliber“' },
        { text: 'Baue Armbrüste mit „Durchschlag“ und halte die Munition voll.', short: 'baue Armbrüste mit „Durchschlag“' },
      ],
      saboteur: [{ text: 'Baue einen Turm dort, wo eine Depot-Verbindung den Pfad kreuzt, und stelle sein Ziel auf „Netz“.', short: 'Turm an die Kreuzung, Ziel „Netz“' }],
      sapper: [{ text: 'Baue Depots mindestens 3 Felder vom Pfad entfernt oder stelle einen Turm daneben.', short: 'Depots weg vom Pfad' }],
      jammer: [{ text: 'Führe die violetten Wege abseits vom Pfad und fülle die Magazine vor der Welle.', short: 'Wege weg vom Pfad' }],
      airship: [
        { needs: ['flak'], text: 'Baue Flak, denn sie durchschlägt die Panzerung der Luftschiffe.', short: 'baue Flak' },
        { text: 'Baue Armbrüste mit „Durchschlag“ gegen Luftschiffe.', short: 'baue Armbrüste mit „Durchschlag“' },
      ],
      convoy: [{ text: 'Stelle Türme am Pfadende auf „Stärkster“, dann fällt der Trosswagen.', short: 'Ziel „Stärkster“ am Pfadende' }],
      leviathan: [
        { needs: ['mortar', 'tesla'], text: 'Baue Mörser mit „Großkaliber“ und Tesla-Spulen und halte alle Munition voll.', short: 'baue „Großkaliber“ und Tesla-Spulen' },
        { needs: ['mortar'], text: 'Baue Mörser mit „Großkaliber“ und halte alle Munition voll.', short: 'baue Mörser mit „Großkaliber“' },
        { needs: ['tesla'], text: 'Baue Tesla-Spulen und Armbrüste mit „Durchschlag“ und halte alle Munition voll.', short: 'baue Tesla und Armbrust „Durchschlag“' },
        { text: 'Baue Armbrüste mit „Durchschlag“ und halte alle Munition voll.', short: 'baue Armbrüste mit „Durchschlag“' },
      ],
    },
    chart: { width: 420, height: 100 }, // css px of the wave history chart (QA: left column, no overlap with the buttons)
  },

  // --- Campaign and main menu (VISION §0.1, §0.2, SL-020) ----------------------------
  // order: maps in campaign order; map n is free once map n-1 is won on any difficulty.
  // Stars (FEEDBACK Gesellschafter 2026-11-30): ★ victory, ★ few lives lost (share of the start
  // lives left ≥ stars.lives), ★ map challenge kept (campaign.challenge of the map, src/sim/challenge.js).
  // SLC-022 Feldzug-Karte – Probe Kapitel I (CEO 05.12.): the campaign as a net. Every won map is a node and supplies
  // one thing; before a start the player takes ONE delivery from a won neighbour as a start bonus (src/sim/front.js).
  // links: the lines between maps (both ways). supply: what a map delivers (a kit, see below); more stars = a better
  // delivery. Balance: noticeable, never needed (the bots win without it).
  campaignNet: {
    // Lieferungen Kapitel II/III (CEO 05.12., 20:45): the roads of Scheibe 2 are links now – every map delivers.
    links: [['kohlental', 'messingkueste'], ['messingkueste', 'kupferschlucht'], ['messingkueste', 'rostfluss'],
      ['kupferschlucht', 'rostfluss'], ['kupferschlucht', 'eisenkessel'], ['rostfluss', 'eisenkessel'],
      ['eisenkessel', 'bergpass'], ['bergpass', 'salzkueste'], ['salzkueste', 'ausgeschoepft'], ['ausgeschoepft', 'vorposten'],
      ['salzkueste', 'vorposten'], ['ausgeschoepft', 'hafenfestung'], ['vorposten', 'hafenfestung'], ['hafenfestung', 'frostsee'],
      ['frostsee', 'eisgang'], ['eisgang', 'gletscher'], ['frostsee', 'gletscher'], ['gletscher', 'nordlager'],
      ['eisgang', 'nordlager'], ['nordlager', 'polarnacht']],
    // Scheibe 3 (QA-Spaß 05.12.: „+45 Gold ändert meine Eröffnung kaum“): every delivery is a kit that changes the
    // opening. kits = buildings that cost nothing on their first builds (towers arrive loaded) or 'switch' = the first
    // Weiche costs no FP; from 1 star. plus = more of it from 2 stars, × plusFactor[stars] (kit: more kits; good: into
    // the HQ; fp: research points). look = colour of the line on the net (good → its chain, 'gold', 'fp').
    // plan = one line what the kit does to the opening (shown in the choice).
    supply: {
      kohlental: { name: 'Armbrust-Trupp', kits: { crossbow: 1 }, plus: { kit: 'crossbow', n: 1 }, look: 'bolts',
        plan: 'Die erste Abwehr steht geladen. Dein Gold geht in die Kette.' },
      messingkueste: { name: 'Depot-Kolonne', kits: { depot: 2 }, plus: { kit: 'depot', n: 1 }, look: 'gold',
        plan: 'Du erreichst ferne Felder und die zweite Front sofort.' },
      kupferschlucht: { name: 'Forschungsakte', kits: { switch: 1 }, plus: { fp: true, n: 50 }, look: 'fp',
        plan: 'Eine Weiche wirkt ab Welle 1, auch ohne Labor.' },
      rostfluss: { name: 'Holzkette', kits: { sawmill: 1, boltshop: 1 }, plus: { good: 'wood', n: 30 }, look: 'wood',
        plan: 'Sägewerk und Werkstatt kosten nichts. Mehr Gold für Türme.' },
      eisenkessel: { name: 'Schmelz-Bausatz', kits: { smelter: 1, colliery: 1 }, plus: { good: 'iron', n: 20 }, look: 'iron',
        plan: 'Die Eisen-Kette für Mörser steht früher.' },
      // Kapitel II und III (CEO 05.12.): one kit per map that fits its lesson. What the target map cannot build or use
      // comes as gold (front.js fitTo).
      bergpass: { name: 'Pass-Trupp', kits: { depot: 1, mine: 1 }, plus: { kit: 'depot', n: 1 }, look: 'iron',
        plan: 'Depot und Erzmine kosten nichts. Du erreichst das Erz hinter Steigung oder Engpass früher.' },
      salzkueste: { name: 'Küstenbatterie', kits: { mortar: 1 }, plus: { good: 'grenades', n: 20 }, look: 'iron',
        plan: 'Ein Mörser steht geladen ab Welle 1. Die Eisen-Kette baust du danach.' },
      ausgeschoepft: { name: 'Grubentrupp', kits: { mine: 2 }, plus: { good: 'ore', n: 30 }, look: 'iron',
        plan: 'Zwei Minen kosten nichts. Du erschließt das ferne Erz früher.' },
      vorposten: { name: 'Feldlager', kits: { depot: 1, crossbow: 1 }, plus: { kit: 'crossbow', n: 1 }, look: 'bolts',
        plan: 'Depot und Armbrust kosten nichts. Eine zweite Front hält ab Welle 1.' },
      hafenfestung: { name: 'Ingenieur-Stab', kits: { lab: 1 }, plus: { fp: true, n: 40 }, look: 'fp',
        plan: 'Ein Labor kostet nichts. Du forschst ab Welle 1.' },
      frostsee: { name: 'Flak-Batterie', kits: { flak: 1 }, plus: { good: 'flak', n: 12 }, look: 'flak',
        plan: 'Deine erste Flak kommt gratis und geladen. Dein Gold geht früher in die Gas-Kette.' },
      eisgang: { name: 'Bohrtrupp', kits: { gaswell: 1, flakworks: 1 }, plus: { good: 'iron', n: 20 }, look: 'flak',
        plan: 'Gasbohrung und Flakwerk kosten nichts, sobald die Gas-Kette kommt. Mehr Gold für die Flak.' },
      gletscher: { name: 'Erzschlitten', kits: { mine: 1, smelter: 1 }, plus: { good: 'iron', n: 20 }, look: 'iron',
        plan: 'Mine und Schmelze kosten nichts. Du holst das Erz früher über das Eis.' },
      nordlager: { name: 'Granat-Werk', kits: { mine: 1, foundry: 1 }, plus: { good: 'grenades', n: 20 }, look: 'iron',
        plan: 'Mine und Gießerei kosten nichts. Deine Mörser haben früher Granaten.' },
      polarnacht: { name: 'Winterkorps', kits: { crossbow: 1, mortar: 1 }, plus: { good: 'grenades', n: 20 }, look: 'iron',
        plan: 'Armbrust und Mörser stehen geladen. Beide Fronten halten ab Welle 1.' },
    },
    plusFactor: [0, 0, 1, 2],
    // Scheibe 2 (Netz-Bild): roads = lines without a delivery (view only; empty since the deliveries of chapters II and
    // III rolled out); pos = centre of every map inside its chapter field (0..1 across, 0..1 down).
    roads: [],
    // three columns per field (0.17 / 0.5 / 0.83 = 103 px apart at 1180 × 820), so the names never touch.
    pos: {
      kohlental: [0.17, 0.85], messingkueste: [0.17, 0.2], kupferschlucht: [0.5, 0.02], rostfluss: [0.5, 0.78], eisenkessel: [0.83, 0.4],
      bergpass: [0.17, 0.45], salzkueste: [0.5, 0.95], ausgeschoepft: [0.5, 0.12], vorposten: [0.83, 0.7], hafenfestung: [0.83, 0.03],
      frostsee: [0.17, 0.15], eisgang: [0.17, 0.88], gletscher: [0.5, 0.45], nordlager: [0.83, 0.92], polarnacht: [0.83, 0.25],
    },
    // ART H2.1: the net fills the full-screen stage (1180 × 820: 1180 × 590 px); min = the smallest height in px.
    view: { min: 250 },
  },
  campaign: {
    order: ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel', 'bergpass', 'salzkueste', 'ausgeschoepft', 'vorposten', 'hafenfestung', 'frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'],
    // warnShare: the lives star glows orange while fewer than this share of the start lives remain above its limit.
    stars: { lives: 0.75, warnShare: 0.15 },
    // Gesellschafter 07.12. („länger und tiefer“): chapter II has 21–24 waves, chapter III 25. `waves`: one entry per
    // late wave before the finale – null or extra groups [type, count, interval, delay] on top of the next skeleton wave
    // (latewaves.js). hp: HP factor of the last late wave (the factor falls evenly from 1). fields: finite fields hold
    // (wave ratio × fields) as much. A map may set its own `campaign.late` and `campaign.lateHp`.
    // Bots (07.12.): chapter II main bots keep 15–18 ♥ in 31–44 min; crossbows alone lose Salzküste (W18) and
    // Vorposten (W18). Chapter III main bots keep 15–20 ♥ in 34–45 min; Frostsee without flak loses in the finale.
    late: {
      c2: { hp: 0.7, fields: 0.85, waves: [null, null, null, null, null, null, null] },
      c3: { hp: 1, fields: 1.3, waves: [null, [['flyer', 24, 0.3, 6]], null, [['airship', 6, 2.5, 8]], null, [['flyer', 32, 0.3, 6]], null, [['airship', 8, 2.2, 8]], [['flyer', 24, 0.3, 4]], null] },
    },
    // QA 2026-12-03: endless mode shows the record as its goal in the top bar (endlessGoal in campaign.js).
    endlessGoal: { base: 'Rekord: Welle {n}', beaten: 'Neuer Rekord: Welle {n}',
      toast: 'Endlos: Die Wellen wachsen weiter. Schlage deinen Rekord: Welle {n}.' },
    // QA 2026-12-01: map picture as a plan (whole map, path light, gates red, HQ gold, water blue).
    // h: picture height in px (campaign list); gate (radius), hqMin, pathMin: minimum mark sizes in px.
    pic: { h: 90, gate: 4.5, gateTiles: 1.1, hqMin: 9, pathMin: 2.5 },
    // H1 (Art 04.12., ART.md „Kapitel in der Kampagne“): one head per chapter over its map cards. first = first map of
    // the chapter (it runs until the next chapter's first map; null = no maps yet, „Kommt bald“), image = title picture
    // in assets/ (loads when the head comes into view), biome = ground colour while the picture is missing.
    // net = the same picture small (768 × 512 WebP, ≈ 20 kB) for the field of the campaign net (SLC-022 Scheibe 2).
    // menu = the same picture 1536 × 1024 (WebP 75 %, ≤ 150 kB) as the stage of the main menu (ART H2.5).
    chapters: [
      { id: 'c1', numeral: 'I', name: 'Kohlerevier', first: 'kohlental', image: 'assets/chapter-1-kohlerevier.png', net: 'assets/chapter-1-kohlerevier-net.webp', menu: 'assets/chapter-1-kohlerevier-menu.webp', won: 'assets/chapter-1-won.webp', biome: 'coal' },
      { id: 'c2', numeral: 'II', name: 'Küste und Gebirge', first: 'bergpass', image: 'assets/chapter-2-kueste-gebirge-v2.png', net: 'assets/chapter-2-kueste-gebirge-net.webp', menu: 'assets/chapter-2-kueste-gebirge-menu.webp', won: 'assets/chapter-2-won.webp', biome: 'coast' },
      { id: 'c3', numeral: 'III', name: 'Winterfront', first: 'frostsee', image: 'assets/chapter-3-winterfront.png', net: 'assets/chapter-3-winterfront-net.webp', menu: 'assets/chapter-3-winterfront-menu.webp', won: 'assets/chapter-3-won.webp', biome: 'winter' },
    ],
  },
  // Main menu background: the camera drifts slowly over the map of the save (render only).
  // QA 2026-12-03 (Clean-Pass Einstellungen): switches show their state, save code under its own line,
  // the developer overlay only with ?dev in the address.
  // CEO 2026-12-03 (App Store): German and English. released: the device language picks the language (German device →
  // German, any other → English) and the settings show the switch. Released in v0.93.0 after the English sweep.
  i18n: {
    released: true,
    label: 'Sprache',
    names: { de: 'Deutsch', en: 'English' }, // each language in its own words, never translated
  },
  feedback: {
    url: 'https://github.com/maulenthe/ipad-games/issues/new',
    label: 'feedback',
    maxUrlLength: 8000,
    textLimit: 700,
    fieldLimit: 500,
    fields: { version: 'Version', map: 'Karte', difficulty: 'Schwierigkeit', wave: 'Welle', lives: 'Leben', gold: 'Gold',
      talents: 'Talente', modifiers: 'Erschwernisse', screen: 'Bildschirm', seed: 'Seed' },
  },

  settings: {
    title: 'Einstellungen',
    on: 'An',
    off: 'Aus',
    toggles: { tips: 'Tipps', dev: 'Entwickler-Anzeige' },
    tutorial: 'Tutorial neu starten',
    back: 'Zurück',
    devParam: 'dev',
    netPeek: 3, // QA-Spaß 04.12. (Saboteur): seconds the network view stays on after „Zeigen ›“ at a link
    probeParam: 'probe', // Spaß-Tor: ?probe=<map id> starts a probe map directly, also before the campaign opens it
  },
  // Art 2026-12-03 (Clean-Pass Marke): one sign for app icon, splash, boot screen and main menu.
  // Source: assets/app-icon-b-v2.png (1024 px, App Store icon); icon-512/180 and splash/*.png are made from it.
  brand: {
    mark: 'icon-512.png',
    source: 'assets/app-icon-b-v2.png',
    radius: 0.22, // corner radius as share of the size (splash, boot screen, main menu)
  },
  menu: {
    zoom: 1.05,
    drift: { tilesX: 7, tilesY: 3.5, speed: 0.045 }, // amplitude in tiles, radians per second
    // Art 2026-12-01: without a running match the menu shows this fixed network (src/sim/showcase.js):
    // goods flow from the sawmills over the workshop to the crossbows, enemies of waves[0..1] walk the path.
    // focus: tile at the left third of the screen (right of the buttons); drift: small, the scene stays in view.
    showcase: {
      mapId: 'kohlental',
      seed: 7,
      gold: 9999,
      lives: 999,
      waves: [2, 4], // repeat these waves, no growth
      warmSeconds: 24,
      ammoMargin: 0.1, // store floor = lowAmmoAt + this (no warning in the menu)
      builds: [
        ['sawmill', 11, 7], ['sawmill', 12, 8], ['boltshop', 10, 9], ['depot', 12, 6], ['depot', 11, 10],
        ['crossbow', 7, 5], ['crossbow', 10, 5], ['crossbow', 14, 5], ['crossbow', 9, 11], ['crossbow', 13, 11],
      ],
      // Art 2026-12-03 (SL-043): the title stands on a calm surface. The focus (HQ) sits at focusAt of the screen width
      // (x ≈ 820 px at 1180), enemies appear from column enterCol on (x ≥ 480 px), the entrance arrow stays under the shade.
      focus: { col: 8, row: 8 },
      focusAt: 0.695,
      enterCol: 3,
      zoom: 1.05,
      drift: { tilesX: 0.6, tilesY: 0.6, speed: 0.06 },
      maxStepsPerFrame: 8, // the menu steps the showcase with the real frame time (max this many ticks)
    },
    contPlanH: 44, // ART H2.5: height in px of the map plan in „Weiterspielen“ (≈ 72 × 44)
    // Clean-Pass 2026-12-03: every menu button is name + one line. The difficulty stands only at its switch.
    buttons: {
      cont: 'Weiterspielen',
      play: 'Spielen', // Erstspieler-Pass 2026-12-03: the one button of a newcomer (first match with the tutorial)
      again: 'Nochmal spielen', // the map of the last match, not won yet (QA 2026-12-03)
      next: 'Nächste Karte',
      last: 'Letzte Partie', // POLISH 4: a small text line under the main button (titleLastLine)
      campaign: 'Kampagne',
    },
    playLine: '{map} · {diff} · mit Tutorial',
    starsLine: '{got} von {max} Sternen',
  },

  // --- Maps (VISION §10) ---------------------------------------------------------
  // path: main route (waypoints in tile coordinates through tile centres, ends off-map).
  // branches: further routes; each ends on a waypoint of the main path (the junction).
  // where: places for the context tips. camera: start view (tile). The tutorial runs on tutorialMap.
  // Optik-Probe „helle Platte“ (CEO 08.12.): maps drawn with the day palette (THEME.biomes.day). Empty list = all at night.
  // Probe „Wintertag“ (ART W1, 12.12.): Frostsee by day (THEME.biomes.winterDay); Polarnacht stays night.
  // ART Y (Optik-Wahl „Tag“, CEO 13.12.): step 1 – all of chapter I by day; step 2 – the mountain maps (mountainDay);
  // step 3 – the coast maps (coastDay); step 4 – the rest of chapter III (winterDay). Only Polarnacht stays night.
  dayPlate: ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel',
    'bergpass', 'salzkueste', 'ausgeschoepft', 'vorposten', 'hafenfestung', 'frostsee', 'eisgang', 'gletscher', 'nordlager'],
  // Depot mit Weiche (Paket E, 08.12.; bleibt, CEO 09.12.): maps where a depot upgrade is a choice
  // (buildings.depot.branches). Rollout v0.283.0: every map whose bots hold with the ways; the rest follows after a new
  // bot measurement (BACKLOG). 'all' = every map. Without the ways (09.12., measured): Salzküste (Umschlag II carries a
  // crossbow-only defence – the acid lesson falls), Nordlager (Umschlag drains the forests, the finale tips 20 → 0 ♥),
  // Polarnacht (probe „Meisterstufe im Finale“ runs there; bridge bot 9 → 7 ♥).
  depotBranches: ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel', 'bergpass', 'ausgeschoepft', 'vorposten', 'eisgang', 'gletscher', 'frostsee', 'hafenfestung'],
  // HQ mit Weiche (Paket E Scheibe 2; Probe Rostfluss 09.12., bleibt, CEO 12.12.): maps where the HQ upgrade is a choice
  // (buildings.hq.branches). Rollout 12.12. (tests/hq-rollout-try.mjs, tests/hq-weiche-preload.mjs): every map whose
  // lessons hold with both ways. Without the ways: Kohlental and Messingküste (the first maps stay simple; Messingküste
  // also carries the endless HQ IV/V test), Bergpass (the slope bot wins), Ausgeschöpft (the wandering bot falls W21),
  // Vorposten (saboteurs no longer cost lives), Hafenfestung (with the Zeughaus a blind bot holds the storm as well as
  // a reading one), Frostsee (the flak lesson shrinks below 8 ♥), Polarnacht (probe „Meisterstufe im Finale“),
  // Salzküste (HQ II without research: crossbows alone 8 → 12 ♥), Eisgang (bridge bot with the flak kit and the
  // Leitstelle falls W23 – the steep late waves punish the spare gold in the HQ).
  // Re-measured 14.12. on the longer maps (v0.344.1, BALANCE.md): still no further map – Bergpass (valley bot wins with
  // the Leitstelle), Hafenfestung (first storm costs a blind net only 2 ♥, Tross match falls W12), Eisgang (with the
  // Frostsee kit and the Leitstelle the bridge bot loses), Salzküste (crossbows alone win 8 ♥), Ausgeschöpft (L21).
  // Polarnacht re-measured 15.12. (tests/polar-ways-try.mjs): the gold in the HQ replaces tier 3 and the fire at the east
  // gate – the finale lessons break (polarnacht.test.js, brood.test.js, finale.test.js). It stays without ways.
  hqBranches: ['kupferschlucht', 'rostfluss', 'eisenkessel', 'gletscher', 'nordlager'],
  // Probe „Werk mit Weiche“ (Paket E Scheibe 3, SL 1.1 Punkt 4, 09.12.): maps where a processing factory (a recipe with
  // inputs) can be upgraded, one way for good. Tempo = faster (more output, needs more raw goods); Sparwerk = every
  // `free`-th cycle takes no input (same pace, less raw goods per piece). Which pays depends on the bottleneck: a
  // factory that waits for input gains from Sparwerk, one that runs all the time from Tempo, unless its fields
  // run dry. Probe on Ausgeschöpft (map 8, its fields run dry, the network wanders); Nordlager measured first and not
  // taken: its finale breaks with full towers (no free tower spot), not for lack of supply (tests/factory-way-try.mjs).
  factoryBranches: ['ausgeschoepft'],
  factoryWays: [
    { name: 'Tempo', icon: '»', desc: 'Schneller. Braucht mehr Rohstoff.', tiers: [{ speed: 1.5, cost: 70 }, { speed: 2, cost: 160 }] },
    { name: 'Sparwerk', icon: '◆', desc: 'Gleich schnell. Braucht weniger Rohstoff.', tiers: [{ free: 3, cost: 70 }, { free: 2, cost: 160 }] },
  ],
  // QA-Spaß 09.12. (Weiche 7/10: „nach der Wahl suche ich die neuen Turmplätze selbst“): the tower spots a land stage of
  // a way opened stay marked, with the chip „N neue Turmplätze ›“, until a building stands there – at most this many waves.
  landSpotWaves: 3,
  landSpotMax: 64, // at most this many kept spots in the save (sim/actions.js upgradeDepot)
  defaultMap: 'kohlental',
  tutorialMap: 'kohlental',
  maps: {
    ...CHAPTER_1,
    ...CHAPTER_2,
    ...CHAPTER_2B,
    ...CHAPTER_3,
  },
};

// Late waves (Gesellschafter 07.12., „länger und tiefer“): every map of chapter II and III gets the late waves of its
// chapter (or its own `campaign.late`) before the finale. Their HP is the skeleton HP times a factor that falls from 1
// to `lateHp` (hpRamp), so the pressure rises evenly. Finite fields (maps 8 and 14) grow with the match length.
// Chapter I (Kurs 2, 14.12.): only a map with its own `campaign.late` gets late waves – Kohlental stays short.
for (const [maps, late] of [[CHAPTER_1, null], [{ ...CHAPTER_2, ...CHAPTER_2B }, CONFIG.campaign.late.c2], [CHAPTER_3, CONFIG.campaign.late.c3]]) {
  for (const id in maps) {
    const c = CONFIG.maps[id].campaign;
    if (!late && !c.late) continue;
    const n = c.waves.length;
    c.waves = longer(c.waves, c.late ?? late.waves);
    c.hpRamp ??= [n - 1, c.waves.length, c.lateHp ?? late?.hp ?? 1];
    const per = CONFIG.maps[id].deplete;
    for (const kind in per) per[kind] = Math.round((per[kind] * c.waves.length * (late?.fields ?? 1)) / n);
  }
}

// CEO 2026-12-03 (App Store): the language of this page view. English puts its texts over CONFIG once, here,
// before any other module reads a text (src/lang/en.js, test lang.test.js).
export const LANG = pickLang({ ...langInputs(GAME.slug), released: CONFIG.i18n.released });
if (LANG === 'en') overlay(CONFIG, EN.config);

// SLC-017: every tower path gets its Meisterstück as tier 4 (after the language overlay, so it carries its texts).
// towers.js topTier opens it only in endless.
for (const d of Object.values(CONFIG.buildings)) {
  for (const p of d.paths ?? []) {
    const M = CONFIG.upgrades.master;
    if (p.tiers.length !== CONFIG.upgrades.maxTier) continue;
    p.tiers.push({ name: M.name, cost: Math.round((p.tiers[p.tiers.length - 1].cost * M.costMul) / 5) * 5, desc: M.desc, effect: M.effect,
      mul: { ...M.mul }, master: true });
  }
}
