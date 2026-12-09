// All tunable numbers live here. Game logic must not contain magic numbers.
// Units: distances in tiles, times in seconds, rates per second.
import { pickLang, langInputs } from './lang/pick.js';
import { overlay } from './lang/overlay.js';
import { EN } from './lang/en.js';
import { SWITCHES } from './switches.js';
import { CHAPTER_2 } from './maps-chapter2.js';
import { CHAPTER_2B } from './maps-chapter2b.js';
import { CHAPTER_3 } from './maps-chapter3.js';
import { longer } from './latewaves.js';

export const GAME = {
  slug: 'supply-line',
  title: 'Supply Line',
  version: '0.293.1',
};

export const CONFIG = {
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
    buildSpeedMax: 1, // QA 2026-12-02: the build phase runs at most at this speed (2×/3× only in the wave)
    buildSpeedNote: 'Bauphase läuft mit 1×. Die Welle läuft wieder mit {n}×.',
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
  perf: { stamps: true, stampsPerFrame: 12, stampMax: 300, stampPad: 2, litTerrain: true },
  // ART P3 „Das Land lebt im Netzlicht“ (src/sceneryview.js, view only): groups of 2–3 scenery pieces on free ground
  // (no path within pathGap tiles, not within hqGap of the HQ), 1 group per tilesPerGroup free tiles, at most maxGroups,
  // groupGap tiles apart. Window and glow in tiles; windowStep = s between two windows switching on. kinds[0] has the window.
  scenery: { pathGap: 2, hqGap: 1, tilesPerGroup: 40, maxGroups: 8, groupGap: 5, window: 0.08, glow: 0.25, windowStep: 0.08,
    kinds: { I: ['house', 'fence', 'cart'], II: ['hut', 'wall', 'boat'], III: ['snowhut', 'woodpile', 'snowfence'] } },
  // Render-only motion values (ART.md "Bewegung"), seconds / radians per second.
  anim: {
    // ART B2 biome features, live part: surf lines wander `surfShift` tiles onto the beach and back in `surfPeriod` s;
    // one wave per 4 × 4 water tiles shows for `waveLife` s, never more than `waveMax` at once; the lighthouse beam
    // turns once in `beamPeriod` s.
    biome: { surfPeriod: 4, surfShift: 0.08, waveLife: 3, waveMax: 12, beamPeriod: 10 },
    // short highlight when the slope lesson opens: the glacier band at `alpha`; hachures light up (`hachureA`) in a band
    // `band` deep (share of the slope) that runs down the slope (ART U2)
    slopeFlash: { seconds: 1.6, alpha: 0.35, hachureA: 0.9, band: 0.3 },
    // ART M1 (Art 07.12.): the runner (and the body of the shield bearer) as a wind-up automaton. rim = width of the
    // red ring (× r), face = dark disc, eye = brass eye, key = the brass key on top (turns `keyTurns` per second,
    // its phase per enemy). minKeyPx: below this drawing radius the key is left out (icons in lists, where the body is a dot).
    windup: { rim: 0.2, face: 0.8, eye: 0.3, eyeDy: -0.12, keyR: 0.3, keyDy: -1.1, keyW: 0.1, keyTurns: 0.45, minKeyPx: 7 },
    bootFadeMs: 400, // boot screen fade-out (index.html, 300 ms transition + margin)
    // ART P1 „Aufsetzen“ (Art 08.12., src/buildfx.js; tiles and real seconds, also at 3×): brass corners pull in to the
    // footprint, the piece comes down over its shadow (ease-out-back, `back` 1.05 ≈ 4 % overshoot), a dust ring when it
    // lands, a light dot runs the new link from the home depot, then one role detail (factory smoke, tower swing).
    // Only the last `dustLast` builds within `dustGap` s get a dust ring; under minZoom only the drop and the link.
    build: { total: 1.2, minZoom: 0.6,
      corners: { pull: 0.12, hold: 0.5, fade: 0.15, out: 0.3, leg: 0.25, px: 2 },
      drop: { from: 0.05, to: 0.4, fade: 0.08, dy: 0.35, scale: 1.1, back: 1.05 },
      dust: { at: 0.4, life: 0.45, puffs: 8, r: 0.1, fly: 0.45, alpha: 0.3, dustLast: 3, dustGap: 0.3 },
      link: { at: 0.45, speed: 8, max: 0.4, dot: 0.12, px: 2, fade: 0.3 },
      detail: { at: 0.85, path: 6 } }, // path: tiles a new tower looks for the nearest path tile to swing to
    // ART R1 „Die Welle ist gehalten“ (Art 08.12., src/heldfx.js; real s after the last enemy is gone, also at 3×):
    // light dots (Ø 2 × r tiles, at least minPx screen px; the link lights behind them `px` wide) from the HQ over every link at `speed` tiles/s, all arrived `run` s after `at`; each
    // reached piece rings once (`life` s, ring r + `pad` tiles, `px` screen px). Flag from `low` to full height at
    // `at` in `rise` s, waves `flutter`× faster until `total`; sinks in `sink` s when a wave starts. Coins: k =
    // min(max, ⌈gold / per⌉) from the HQ to the gold counter, start at `at`, `fly` s each, `gap` s apart, `arc` px over
    // the straight line, `px` wide; the counter counts in `count` s, „+N“ stays `plus` s. Report and chip after `total`.
    held: { total: 1.6, minZoom: 0.6, count: 0.6, plus: 1.2,
      dots: { at: 0.2, speed: 10, run: 1.0, r: 0.06, minPx: 3, px: 2, lineA: 0.7, fade: 0.3 }, // line behind the dot (P1.4)
      piece: { life: 0.25, pad: 0.1, px: 1.5, alpha: 0.7, alphaDay: 0.5 },
      flag: { at: 0.6, rise: 0.4, low: 2 / 3, sink: 0.4, flutter: 2 },
      quiet: { fade: 0.3, back: 0.3 }, // R1.1: path chevrons go quiet in `fade` s, come back in `back` s at the wave start
      coins: { at: 0.8, max: 6, per: 10, fly: 0.5, gap: 0.06, arc: 60, px: 10 },
      // ART R2 „Das Land atmet auf“: every `every` held waves without a lost life one scenery group is lived in (in
      // endless every `endless`); its window burns @ windowA (fades in `fade` s at the coins), a bed of 3 lines
      // `bed` tiles wide, `bedH` high, `bedW` thick in front of the house.
      // QA-Spaß 09.12.: a new home shows the sign „Neu bewohnt“ for `sign` s (fades out in the last `signFade` s; it outlasts the chip's start at held.total).
      home: { every: 3, endless: 5, windowA: 0.6, fade: 0.3, bed: 0.4, bedH: 0.12, bedW: 0.04, sign: 3, signFade: 0.3 } },
    depotFlare: 2, // ART I3: a carrier leaves or passes a depot – its lamp glow stays brighter this long (s)
    upgradeSeconds: 1.1, // SL-026: "Stufe II" rises after a tower upgrade (flash, sparks, lamp: fx.upgrade)
    endlessToastSeconds: 4.5, // QA 2026-12-03: the endless toast with the record to beat (no other toast meanwhile)
    bossCardSeconds: 4, // SL-025: boss card on entrance (the announcement stays 1.5× as long)
    // ART E3 Boss-Auftritt: bar in the HUD with at most `barMax` bosses; a fallen boss row fades in `fadeSeconds`
    // (style.css .boss-row.down), the boss card shrinks into the bar in `shrinkSeconds` (.bosscard.to-bar),
    // tap on the bar: camera glides to the boss in `glideSeconds`.
    // E3.2: dust ring (diameter in tiles) at the gate when a boss enters before `maxPos` tiles of its path, path colour
    // lightened by `lighten`; red edge vignette (style.css .boss-vig, 1.2 s) at most once per wave; edge pointer
    // `inset` px inside the free area. Gate signs of a boss route pulse 2× (style.css .gate-sign.boss-in, 600 ms).
    // E3.3: prints every `printStep` tiles (ellipse `print` tiles), fade in `printLife` s, at most `printMax` per boss;
    // steam puff every `every` s (size = radius in tiles), at most `steamMax` per boss; under `minZoom` neither.
    // E3.4: scorch mark `size` tiles for `life` s (one of the 8 scorch marks of ART F).
    boss: { barMax: 3, fadeSeconds: 0.4, shrinkSeconds: 0.3, glideSeconds: 0.4, runStep: 0.5, runEvery: 0.25, // route samples and check interval of bossRun (boss.js)
      dust: { ring: [0.6, 2.2], life: 0.6, alpha: 0.5, width: 4, lighten: 0.2, maxPos: 1.5 },
      pointer: { inset: 26 },
      printStep: 0.5, print: [0.14, 0.08], printLife: 4, printAlpha: 0.18, printMax: 24, minZoom: 0.6, steamMax: 2,
      // size: sprite radius in tiles – the soft sprite shows a core of ≈ 0.25 tiles (ART E3.3)
      steam: { colossus: { every: 0.8, life: 0.9, size: 0.42, alpha: 0.30, sides: false },
        leviathan: { every: 0.6, life: 1.1, size: 0.42, alpha: 0.35, sides: true } },
      scorch: { size: 1.2, life: 6 } },
    turnSpeed: 9, // max tower turn speed
    // Art 2026-11-30: tower ammo gauge in screen px at any zoom (bar with dark outline, warning sign).
    // Art 2026-12-03 (Clean-Pass): an empty tower has one red sign only – the red badge, no pulsing ring.
    // Art 2026-12-01: the warning sign is a badge outside the top right corner (centre on the corner),
    // `warn` screen px wide, at most `badgeMax` of the tower size on screen, never under `badgeMin` px.
    ammoGauge: { barW: 32, barH: 5, warn: 18, badgeMax: 0.6, badgeMin: 16 },
    // Spielgefühl 2026-11-30: end screen stars appear one after another (seconds), a new star pops.
    starReveal: { lead: 0.25, step: 0.45 },
    // ART H3.2 end window (s): window 0–0.25, stage picture 0.25–0.6, star i snaps in at star0 + i × starGap (pop long,
    // 6 sparks for sparkLife), the report fades in for `report`; every move is over by `limit`. Chapter won: the picture
    // settles from 1.06 to 1 in `chapterZoom`. Values of style.css .end-stage (keep in step).
    // ART H4: tutorial finder glides `glide` s to the next target, breathes 1.00 ↔ `breathe` in `breatheS` s; a done
    // step snaps its lamp (`snap` s) and throws `sparks` sparks `sparkPx` far for `sparkLife` s.
    // blink: s per phase of the last blink (on, off, on; ART H4.3), blinkHold: s the lit row stays before the card closes;
    // learnPad: px the stage-card finder stands off its build button (ART H4.4).
    tutorial: { glide: 0.45, breathe: 1.04, breatheS: 1.6, snap: 0.25, sparks: 6, sparkPx: 26, sparkLife: 0.4, armMin: 16, armMax: 28, armShare: 0.3,
      blink: 0.15, blinkHold: 0.3, learnPad: 4 },
    end: { stage: [0.25, 0.6], star0: 0.4, starGap: 0.35, pop: 0.3, sparks: 6, sparkLife: 0.25, report: 0.2, limit: 2.0, chapterZoom: 1.6 },
    // ART J1 „Die lange Schicht“ (endless): the light changes every `every` endless waves (= every milestone); the
    // factors glide in `glide` s (ease-in-out) once the milestone window closes, the chip under the wave bar stays `chip` s.
    shift: { every: 10, glide: 6, chip: 2.5 },
    // SL-028: status chip on a building (one icon: missing input, full store, offline, paused).
    // At least `px` screen px wide at any zoom, at most `maxK` times its base size; soft pulse, no blinking.
    statusMark: { px: 22, maxK: 2.2, pulse: 1.4, edgePx: 4, maxShare: 0.8 }, // Art 2026-12-02: edgePx over the building edge (halo included), maxShare of the building width
    // Spielgefühl 2026-12-01: a tower that stood without ammo (or offline) for at least `minDry` seconds
    // and can fire again shows a green ring and „bereit“ for `seconds`.
    refill: { minDry: 2, seconds: 0.9 },
    hitFlash: 0.08,
    hitFlashBoss: 0.12, // ART T: a Durchschlag on a boss flashes a little longer
    deathTime: 0.3,
    carrierTail: 0.35, // tiles
    carrierToken: 0.44, // tiles – diameter of the carrier token with the goods icon
    // Art 2026-12-02: carrier tokens closer than `tokenMerge` × token size draw as one token with a count –
    // tokens never lie on top of each other.
    tokenMerge: 0.8,
    // Art 2026-12-02: tower shapes on the map (share of the tile). Crossbow: the stock runs from the centre
    // to at most 0.3 (by Präzision tier). Mortar seen from above: a copper ring with a dark hole, the muzzle
    // at most `off` towards the target, the hole grows with Sprengkraft.
    // ART D2 (Art 04.12.): stock by stage of path A – I long barrel, II as I (copper wedge), III marksman. The bolt
    // tip stops at 0.50 tiles (D2 limit: no weapon reaches further), so III is 0.42 instead of 0.48.
    crossbowStock: [0.3, 0.38, 0.38, 0.42],
    // ART D2: flamer Inferno tanks glow 0.5 ↔ 0.8 in 1.2 s; tesla Gewitterturm spark arc every 2.5 s for 0.15 s, Überlast pulse.
    // POLISH 5 (ART F2): the pilot flame grows to radius jetR tiles for `jet` s after a shot (the cone lives 0.35 s)
    flamer: { glowLow: 0.5, glowHigh: 0.8, glowPeriod: 1.2, jet: 0.35, jetR: 0.05 },
    tesla: { arcEvery: 2.5, arcTime: 0.15, pulse: 0.3 },
    acid: { glowLow: 0.15, glowHigh: 0.35, glowPeriod: 1.6, bubbles: 0.7 }, // ART D3 tower E glow, acid works bubbles per s
    // magazine/drum behind the string, path B II fan, path A bow; POLISH 5 (ART F2): after a shot the arms snap
    // snapDx tiles forward for `snap` s and the string runs straight
    crossbow: { drumX: 0.2, fan: 14 * Math.PI / 180, bowWide: 0.055, snap: 0.06, snapDx: 0.04 },
    // POLISH (QA-Spaß 07.12., Frostsee): the shot moves (crossbow snap, flamer jet, flak recoil) are made for the Normal
    // start zoom `refZoom`. Below it they grow by refZoom / zoom (at most `maxGain`) in size and length, so they stay
    // visible at zoom 1 and in the overview.
    kick: { refZoom: 1.5, maxGain: 2.5 },
    mortarTop: { off: 0.12, hole: [0.14, 0.15, 0.16, 0.17], ring: 0.07, twinHole: 0.09, twinGap: 0.13 },
    bannerSeconds: 1.5,
    blastTime: 0.25, // mortar impact ring: 0 → splash radius (ART F3)
    shellArc: 0.6, // tiles – peak height of a mortar shell (ART F2)
    // ART F „Kämpfe mit Uhrwerk-Gefühl“ (src/fxview.js; sizes in tiles, times in s). F5: at most maxParts effect
    // parts in the picture (gears always stay); under minZoom no sparks, no tails, death with the gear only.
    // puffStops: soft edge of every smoke puff (F1) – [position of the radius, opacity].
    fx: {
      maxParts: 40, minZoom: 0.7, puffPx: 64, puffStops: [[0, 1], [0.3, 0.85], [0.6, 0.4], [1, 0]],
      spark: { n: 3, len: 0.1, fly: 0.25, life: 0.2 },
      // ART T „Panzer spricht“ (tiles, s): share r of a hit the armour eats → Abprall (r ≥ bounce), Kratzer, Durchschlag
      // (r < scratch). Abprall: a ricochet streak at ±`angle` rad off the impact direction plus a ping ring, no body
      // flash. Durchschlag: `n` orange sparks fly on through the enemy and one armour plate falls. Säure kippt den Grad:
      // 2 acid bubbles. T3: one bounce picture per enemy every `gap` s, at most `maxRico` streaks and `maxPlates`
      // plates, under `minZoom` only the ring. T2: a tower with ≥ `markShare` bounces of ≥ `markMin` hits in the last
      // `markWindow` s carries the bounce mark (fades in/out in `markFade` s, `mark` tiles, at `markAt` of the socket).
      grade: { bounce: 0.5, scratch: 0.2, gap: 0.12, maxRico: 12, maxPlates: 8, minZoom: 0.6,
        rico: { len: 0.35, angle: 0.61, fly: 0.3, life: 0.16, alpha: 0.8, width: 1.5 },
        ping: { r: [0.06, 0.15], life: 0.18, alpha: 0.6, width: 1 },
        pierce: { n: 4, len: 0.14, fly: 0.45, life: 0.22, spread: 0.5 },
        plate: { size: 0.08, fall: 0.2, turn: 1.571, life: 0.4 },
        bubble: { n: 2, r: [0.03, 0.07], life: 0.3, alpha: 0.9, width: 1.5 },
        markShare: 0.6, markMin: 5, markWindow: 4, markFade: 0.3, mark: 0.16, markAt: 0.42, markAlpha: 0.85, markWidth: 2 },
      death: { shards: 6, shard: 0.08, fly: 0.3, life: 0.3, gear: 0.14, roll: 0.4, gearLife: 0.6, bossGears: 3,
        bossRing: [0.5, 2.0], bossRingLife: 0.5, zapLen: 0.3, zapLife: 0.12,
        // POLISH 5 (ART F3): the boss eye goes out last – it glows `eyeHold` s (after shards and gears) and fades in eyeFade s
        eyeHold: 0.5, eyeFade: 0.15 },
      // POLISH 5 (ART F2): an acid jet leaves a puddle on the ground `at` × range ahead of the sprayer, `size` tiles wide,
      // for `life` s (fill alpha, rim alpha). A new jet within `merge` tiles of a puddle renews it; at most `max` puddles.
      acidPool: { at: 0.6, size: 0.8, life: 3, alpha: 0.15, rimAlpha: 0.3, merge: 0.6, max: 6 },
      blast: { splinters: 6, splinter: 0.06, fly: 0.35, life: 0.3, scorch: 0.5, scorchLife: 4, scorchAlpha: 0.15, ringAlpha: 0.5 },
      // ART P2 Abriss: the piece lifts `rise` tiles and fades in `life` s, then the dust ring of P1.3; its link goes out
      // from the piece back to the depot.
      demolish: { life: 0.3, rise: 0.25 },
      // ART P2 Ausbau: a brass socket ring appears `fall` tiles above the tower and drops onto it in `drop` s (ease-in);
      // on landing a flash, 6 sparks and a brass ring pulse (`pulse` radius in tiles); the weapon spins once in `spin` s
      // (build phase only). Lamp of stage III and the „Stufe II“ label as before.
      upgrade: { fall: 0.3, drop: 0.22, flash: 0.15, sparks: 6, spark: 0.2, sparkLife: 0.25, lamp: [0.5, 1.0], lampAlpha: [0.3, 0.1], lampLife: 0.4,
        pulse: { r: [0.6, 1.0], alpha: 0.4, life: 0.35 }, spin: 0.4 },
      ammoFlash: 0.12, // a delivery lights the tip of the ammo bar
      bolt: { len: 0.24, tail: 0.3, tailAlpha: 0.35, flight: 0.7 }, // flight: share of the shot time the bolt flies
      mortar: { ring: [0.2, 0.45], ringLife: 0.3, ringAlpha: 0.35, shell: 0.12, shadow: 0.1, shadowAlpha: 0.3, apexGrow: 0.2 },
      flame: { parts: 6, from: 0.08, to: 0.22, alpha: 0.7 },
      acid: { parts: 8, from: 0.05, to: 0.09, alpha: 0.6 },
      tesla: { segs: 5, jitter: 0.08, width: 2, glow: 5, glowAlpha: 0.2, orb: 0.1, orbTime: 0.08, hop: 0.04 },
      status: { flame: 0.1, flicker: 6, bubble: 0.025, rise: 0.8, stunR: 0.25, stunTurn: 0.6, max: 2,
        etch: { parts: 3, gap: 0.42, ring: 1.3, width: 0.045, turn: 0.6, // „Säure frisst Panzer“: broken acid ring
          tag: { font: 0.24, minPx: 11, dx: 1.05, dy: 1.3, pad: 0.35 } } }, // QA 06.12.: „−3“ tag (font × tile, min screen px, offset × radius)
      // ART B3.5 Luftkampf (tiles, s): the flak shell flies `flight` of the shot time with a tracer; the burst shows a
      // ring of the blast radius, a dark puff (at most maxPuffs, none from `crowd` flyers on) and 4 sparks.
      // Shot flyers fall onto their shadow (shrink to 0.6) before they die; the air ship turns 90° and sinks.
      air: { flight: 0.4, tracer: 0.3, tracerAlpha: 0.4, shell: 0.08, muzzle: 0.06, muzzleR: 0.06, recoil: 0.05,
        ringLife: 0.3, ringAlpha: 0.5, ringW: 1.5, puff: [0.25, 0.6], puffAlpha: 0.55, puffLife: 0.5, maxPuffs: 6,
        crowd: 30, sparks: 4, fall: 0.3, shrink: 0.6, shipFall: 0.6, shipGears: 2, shipRing: [0.5, 1.5], shipRingLife: 0.5,
        shipShadow: [0.4, 0.5], shipBar: 0.8, rock: 3, rockHz: 0.5, rest: -2.356,
        // POLISH 5 (QA Frostsee W8: flyers lay as a block on the runners): every air enemy is drawn `lift` tiles above
        // its place on the map, its shadow stays on the ground (view only: shots, bursts and falls follow, fxview airLift).
        lift: 0.45,
        // Probe „Sperrfeuer“ (Eisgang): a dodged bolt flies `past` × the way and `side` tiles beside the flyer; a tumbling
        // flyer (flak hit) rocks `wob` tiles and tilts ±`tilt` rad at `wobHz`, and trails 3 rising smoke puffs `gap` × radius apart (`puff` × radius, `puffAlpha`).
        miss: { past: 1.5, side: 0.35 }, tumble: { wob: 0.08, wobHz: 3, tilt: 0.6, puff: 0.7, puffAlpha: 0.7, gap: 0.9 } },
    },
    hqPulse: { period: 3.2, alpha: 0.35 }, // SL-020: ring from the HQ out to its network radius
  },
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
    toughBosses: { name: 'Zähe Bosse', detail: 'Bosse haben {n} % mehr Lebenspunkte.', icon: '⬢', score: 1.2, effects: { bossHp: 1.75 } },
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
    power: { splash: 1, cone: 1, pulse: 1, mine: 0.5, puddle: 0.5, pierce: 0.05, shield: 0.15, slowSeconds: 2, stun: 1.5, burnSeconds: 4 },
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
  buildings: {
    hq: {
      name: 'Hauptquartier', size: 2, cost: 0, fixed: true,
      depot: { radius: 4, throughput: 6 },
      // Stage II / III (VISION §4), unlocked by research, paid in gold.
      upgrades: [
        { radius: 5, throughput: 10, cost: 80, tech: 'depot2' },
        { radius: 6, throughput: 16, cost: 140, tech: 'depot3' },
      ],
      // Probe „HQ mit Weiche“ (Paket E Scheibe 2, SL 1.1 Punkt 4; only the maps in CONFIG.hqBranches): from stage II the
      // player picks one way for the HQ, three tiers each (the last one is a late sink for spare gold).
      // Leitstelle = a wider, faster network (more land without depots). Zeughaus = the network stays at radius 4; every
      // online tower except the types in `skip` deals `arms` more damage (share, after armour like the veteran rank).
      // Crossbows are skipped: the Zeughaus pays for a second chain, it must not carry a crossbow-only defence (Rostfluss
      // west bank, measured 09.12.).
      branches: [
        { name: 'Leitstelle', icon: '⇄', desc: 'Weiter und schneller. Mehr Land ohne Depot.', tiers: [
          { radius: 5, throughput: 10, cost: 80, tech: 'depot2' },
          { radius: 6, throughput: 16, cost: 140, tech: 'depot2' },
          { radius: 7, throughput: 22, cost: 320, tech: 'depot2' },
        ] },
        { name: 'Zeughaus', icon: '✦', desc: 'Alle Türme außer der Armbrust treffen härter. Das Netz bleibt klein.', skip: ['crossbow'], tiers: [
          { radius: 4, throughput: 8, arms: 0.15, cost: 80, tech: 'depot2' },
          { radius: 4, throughput: 10, arms: 0.3, cost: 140, tech: 'depot2' },
          { radius: 4, throughput: 12, arms: 0.45, cost: 320, tech: 'depot2' },
        ] },
      ],
      storageCap: 200,
      storageCapTech: 400, // with research "Lagerhaus"
      startStock: { bolts: 30 },
      // SL-056 map 9 „Vorposten“: a second, small HQ (b.outpost) – own store, small radius, stages like a depot.
      outpost: { name: 'Vorposten', plate: 'V', radius: 3, throughput: 4, storageCap: 80, startStock: { bolts: 20 } },
    },
    depot: {
      name: 'Depot', short: 'Depot', size: 1, cost: 40, category: 'logistik',
      // store (Gesellschafter 07.12., „Depots speichern“): units of each ammo good the depot keeps for its towers
      depot: { radius: 3, throughput: 4, store: 12 },
      upgrades: [
        { radius: 4, throughput: 8, store: 24, cost: 50, tech: 'depot2' },
        { radius: 5, throughput: 14, store: 40, cost: 90, tech: 'depot3' },
      ],
      // Probe „Depot mit Weiche“ (Paket E, SL 1.1 Punkt 4; only the maps in CONFIG.depotBranches): from stage II the
      // player picks one way for this depot. Umschlag = wider and faster in the wave, small store. Arsenal = big store
      // for its towers (fills in quiet time), the network stays small. Both tiers need „Depot II“ only.
      branches: [
        { name: 'Umschlag', icon: '⇄', desc: 'Weiter und schneller. Das Lager bleibt klein.', tiers: [
          { radius: 4, throughput: 10, store: 12, cost: 50, tech: 'depot2' },
          { radius: 5, throughput: 16, store: 12, cost: 90, tech: 'depot2' },
        ] },
        { name: 'Arsenal', icon: '▦', desc: 'Großes Lager für die Türme hier. Das Netz bleibt klein.', tiers: [
          { radius: 3, throughput: 5, store: 48, cost: 50, tech: 'depot2' },
          { radius: 3, throughput: 6, store: 64, cost: 90, tech: 'depot2' }, // CEO 09.12.: 96 filled too slowly for an early call
        ] },
      ],
      hint: 'Erweitert das Netz um 3 Felder',
    },
    sawmill: {
      name: 'Sägewerk', short: 'Sägewerk', size: 1, cost: 30, category: 'rohstoffe',
      terrain: 'forest',
      recipe: { in: {}, out: { wood: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Wald. 1 Holz pro 3 s',
    },
    boltshop: {
      name: 'Bolzenwerkstatt', short: 'Werkstatt', size: 1, cost: 45, category: 'verarbeitung',
      recipe: { in: { wood: 1 }, out: { bolts: 3 }, time: 2 },
      inCap: { wood: 4 },
      outCap: 12,
      hint: '1 Holz → 3 Bolzen',
    },
    crossbow: {
      name: 'Armbrust', short: 'Armbrust', size: 1, cost: 50, category: 'tuerme',
      tower: { range: 3.2, interval: 0.55, damage: 7, ammo: 'bolts', ammoPerShot: 1 },
      inCap: { bolts: 20 },
      hint: '1 Bolzen pro Schuss',
      // Upgrade paths (VISION §6). Each tier changes stats: add (+), mul (×), set (=).
      paths: [
        { name: 'Präzision', tiers: [
          { name: 'Langer Lauf', cost: 25, desc: 'Reichweite +0,8 Felder. Schaden +35 %.', add: { range: 0.8 }, mul: { damage: 1.35, ammoPerShot: 1.35 } },
          { name: 'Durchschlag', cost: 60, desc: 'Ignoriert 4 Panzerung. Schaden +2, dann +25 %.', add: { pierce: 4, damage: 2 }, mul: { damage: 1.25, ammoPerShot: 1.25 } },
          { name: 'Scharfschütze', cost: 260, desc: 'Reichweite 7,5 Felder, 30 Schaden. Langsamer, 2 Bolzen pro Schuss.', set: { range: 7.5, damage: 30, interval: 1.3, ammoPerShot: 2 } },
        ] },
        { name: 'Kadenz', tiers: [
          { name: 'Doppelmagazin', cost: 20, desc: 'Schießt 67 % schneller.', mul: { interval: 0.6 } },
          { name: 'Dreifachlauf', cost: 25, desc: 'Schießt noch einmal 54 % schneller.', mul: { interval: 0.65 } },
          { name: 'Bolzenhagel', cost: 240, desc: 'Trifft 3 Gegner pro Schuss. 1 Bolzen je Treffer.', set: { multi: 3 } },
        ] },
      ],
    },
    // --- Chain B (VISION §5), unlocked by research "chainB" ---
    mine: {
      name: 'Erzmine', short: 'Mine', size: 1, cost: 40, category: 'rohstoffe', tech: 'chainB',
      terrain: 'ore',
      recipe: { in: {}, out: { ore: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Erzader. 1 Erz pro 3 s',
    },
    colliery: {
      name: 'Zeche', short: 'Zeche', size: 1, cost: 40, category: 'rohstoffe', tech: 'chainB',
      terrain: 'coal',
      recipe: { in: {}, out: { coal: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Kohleflöz. 1 Kohle pro 3 s',
    },
    smelter: {
      name: 'Schmelze', short: 'Schmelze', size: 1, cost: 55, category: 'verarbeitung', tech: 'chainB',
      recipe: { in: { ore: 1, coal: 1 }, out: { iron: 1 }, time: 3 },
      inCap: { ore: 4, coal: 4 },
      outCap: 6,
      hint: '1 Erz + 1 Kohle → 1 Eisen',
    },
    foundry: {
      name: 'Gießerei', short: 'Gießerei', size: 1, cost: 55, category: 'verarbeitung', tech: 'chainB',
      recipe: { in: { iron: 1 }, out: { grenades: 2 }, time: 3 },
      inCap: { iron: 4 },
      outCap: 8,
      hint: '1 Eisen → 2 Granaten',
    },
    mortar: {
      name: 'Dampfmörser', short: 'Mörser', size: 1, cost: 90, category: 'tuerme', tech: 'chainB',
      // Area damage after a short flight; cannot hit enemies closer than minRange.
      tower: {
        range: 5, minRange: 1.6, interval: 2, damage: 30, splash: 1.2, flight: 0.8,
        ammo: 'grenades', ammoPerShot: 1, ground: true,
      },
      inCap: { grenades: 8 },
      hint: '1 Granate pro Schuss. Flächenschaden, nicht im Nahbereich',
      paths: [
        { name: 'Sprengkraft', tiers: [
          { name: 'Große Ladung', cost: 40, desc: 'Trefferfläche +0,4 Felder. Schaden +40 %.', add: { splash: 0.4 }, mul: { damage: 1.4, ammoPerShot: 1.4 } },
          { name: 'Splitter', cost: 80, desc: 'Schaden +12, dann +30 %. Ignoriert 2 Panzerung.', add: { damage: 12, pierce: 2 }, mul: { damage: 1.3, ammoPerShot: 1.3 } },
          { name: 'Großkaliber', cost: 320, desc: 'Schaden ×3 gegen alles. Langsamer, 2 Granaten pro Schuss.', mul: { damage: 3 }, set: { interval: 2.5, ammoPerShot: 2 } },
        ] },
        { name: 'Taktik', tiers: [
          { name: 'Rauch', cost: 25, desc: 'Getroffene Gegner laufen 2 s lang 40 % langsamer.', set: { slow: 0.6, slowTime: 2 } },
          { name: 'Haftminen', cost: 30, desc: 'Jede Granate lässt eine Mine auf dem Pfad liegen. Sie zündet beim nächsten Gegner.', effect: 'Minen auf dem Pfad', set: { mine: 1 } },
          { name: 'Sperrfeuer', cost: 280, desc: 'Schießt doppelt so schnell.', mul: { interval: 0.5 } },
        ] },
      ],
    },
    // --- Chain C (VISION §5), unlocked by research "chainC" ---
    pump: {
      name: 'Ölpumpe', short: 'Pumpe', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainC',
      terrain: 'oil',
      recipe: { in: {}, out: { oil: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Ölquelle. 1 Öl pro 3 s',
    },
    refinery: {
      name: 'Raffinerie', short: 'Raffinerie', size: 1, cost: 60, category: 'verarbeitung', tech: 'chainC',
      recipe: { in: { oil: 1 }, out: { fireoil: 4 }, time: 4 },
      inCap: { oil: 4 },
      outCap: 12,
      hint: '1 Öl → 4 Brandöl',
    },
    flamer: {
      name: 'Flammenwerfer', short: 'Flamme', size: 1, cost: 75, category: 'tuerme', tech: 'chainC',
      // Cone of fire: hits every ground enemy in the cone and sets it on fire (damage over time).
      tower: {
        range: 2.3, interval: 0.3, damage: 2, cone: 1.05, burnDps: 8, burnTime: 2,
        ammo: 'fireoil', ammoPerShot: 0.25, ground: true,
      },
      inCap: { fireoil: 12 },
      hint: '1 Brandöl pro 4 Stöße. Kurze Reichweite, setzt Gegner in Brand',
      paths: [
        { name: 'Glut', tiers: [
          { name: 'Langes Brennen', cost: 45, desc: 'Gegner brennen 4 s statt 2 s. Schaden und Brand +25 %.', add: { burnTime: 2 }, mul: { damage: 1.25, burnDps: 1.25, ammoPerShot: 1.25 } },
          { name: 'Brandpfütze', cost: 90, desc: 'Hinterlässt brennende Pfützen auf dem Pfad. Schaden und Brand +45 %.', set: { puddle: 1 }, mul: { damage: 1.45, burnDps: 1.45, ammoPerShot: 1.45 } },
          { name: 'Inferno', cost: 280, desc: 'Brand macht dreifachen Schaden.', mul: { burnDps: 3 } },
        ] },
        { name: 'Druck', tiers: [
          { name: 'Hochdruck', cost: 25, desc: 'Reichweite +0,8 Felder.', add: { range: 0.8 } },
          { name: 'Panzerbrecher', cost: 50, desc: 'Ignoriert Panzerung, auch beim Brennen.', add: { pierce: 10 } },
          { name: 'Feuerwalze', cost: 260, desc: 'Doppelt so breiter Kegel, Schaden +4, Reichweite +0,5.', mul: { cone: 2 }, add: { damage: 4, range: 0.5 } },
        ] },
      ],
    },
    // Chain E: salt becomes acid ammunition (Salzküste, Hafenfestung). Paket B 08.12. (Mauritz: „Turm nicht stark für Aufwand“):
    // the acid works needs no coal any more (2 buildings + sprayer), the sprayer costs 80 (was 95) and acid eats armour on
    // both maps. More acid damage (acidDps 7–9) was measured too: the beetle waves of Salzküste then ask nothing (choice-waves).
    saline: { name: 'Saline', short: 'Saline', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainE', maps: ['salzkueste', 'hafenfestung'], coastal: true,
      recipe: { in: {}, out: { salt: 1 }, time: 3 }, outCap: 6, hint: 'Am Wasser. 1 Salz pro 3 s' },
    acidworks: { name: 'Säurewerk', short: 'Säurewerk', size: 1, cost: 70, category: 'verarbeitung', tech: 'chainE', maps: ['salzkueste', 'hafenfestung'],
      recipe: { in: { salt: 1 }, out: { acid: 4 }, time: 4 }, inCap: { salt: 4 }, outCap: 12, hint: '1 Salz → 4 Säure' },
    acidSprayer: { name: 'Säurewerfer', short: 'Säure', size: 1, cost: 80, category: 'tuerme', tech: 'chainE', maps: ['salzkueste', 'hafenfestung'],
      tower: { range: 2.5, interval: 0.4, damage: 1, cone: 1.15, acidDps: 6, acidTime: 3, ammo: 'acid', ammoPerShot: 0.25, ground: true },
      inCap: { acid: 12 }, hint: '1 Säure pro 4 Stöße. Flächenschaden über Zeit; frisst Panzer',
      paths: [
        { name: 'Ätzung', tiers: [
          { name: 'Länger ätzen', cost: 45, desc: 'Säure wirkt 2 s länger.', add: { acidTime: 2 } },
          { name: 'Starke Säure', cost: 90, desc: 'Ätzschaden +50 %.', mul: { acidDps: 1.5 } },
          { name: 'Konzentrat', cost: 260, desc: 'Ätzschaden verdoppelt.', mul: { acidDps: 2 } },
        ] },
        { name: 'Düse', tiers: [
          { name: 'Weiter Sprühstrahl', cost: 35, desc: 'Reichweite +0,6 Felder.', add: { range: 0.6 } },
          { name: 'Breiter Sprühstrahl', cost: 70, desc: 'Kegel 50 % breiter.', effect: 'Breiterer Kegel', mul: { cone: 1.5 } },
          { name: 'Küstennebel', cost: 260, desc: 'Reichweite +0,5 und Kegel 50 % breiter.', add: { range: 0.5 }, mul: { cone: 1.5 } },
        ] },
      ] },
    // Chain F (Kapitel III, probe on map 11 „Frostsee“): gas from under the ice + iron become shrapnel (flak shells).
    // The flak hits only flyers – a strong answer to the air waves, useless on the ground (a real choice).
    gaswell: { name: 'Gasbohrung', short: 'Gasbohrung', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainF', maps: ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'], coastal: true,
      coastalText: 'Nur am Eis baubar',
      recipe: { in: {}, out: { gas: 1 }, time: 3 }, outCap: 6, hint: 'Am Eis. 1 Gas pro 3 s' },
    flakworks: { name: 'Flakwerk', short: 'Flakwerk', size: 1, cost: 70, category: 'verarbeitung', tech: 'chainF', maps: ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'],
      recipe: { in: { gas: 1, iron: 1 }, out: { flak: 4 }, time: 4 }, inCap: { gas: 4, iron: 4 }, outCap: 12, hint: '1 Gas + 1 Eisen → 4 Schrapnell' },
    flak: { name: 'Flak', short: 'Flak', size: 1, cost: 90, category: 'tuerme', tech: 'chainF', maps: ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'],
      // burst: radius of the air burst around the target (tiles), hits every flyer inside. air: hits only flyers.
      tower: { range: 4.5, interval: 1, damage: 16, burst: 1.1, pierce: 2, ammo: 'flak', ammoPerShot: 1, air: true },
      inCap: { flak: 8 }, hint: '1 Schrapnell pro Schuss. Trifft nur Flieger, die aber alle im Umkreis',
      paths: [
        { name: 'Zünder', tiers: [
          { name: 'Zeitzünder', cost: 40, desc: 'Sprengradius +0,4 Felder. Schaden +25 %.', add: { burst: 0.4 }, mul: { damage: 1.25 } },
          { name: 'Splitterhülle', cost: 80, desc: 'Schaden +40 %. Ignoriert 2 weitere Panzerung.', add: { pierce: 2 }, mul: { damage: 1.4 } },
          { name: 'Großflak', cost: 280, desc: 'Schaden ×2,2, Sprengradius +0,4. Langsamer.', add: { burst: 0.4 }, mul: { damage: 2.2 }, set: { interval: 1.4 } },
        ] },
        { name: 'Lafette', tiers: [
          { name: 'Drehlafette', cost: 30, desc: 'Schießt 43 % schneller.', mul: { interval: 0.7 } },
          { name: 'Lange Rohre', cost: 60, desc: 'Reichweite +1,2 Felder.', add: { range: 1.2 } },
          { name: 'Zwillingsrohr', cost: 260, desc: 'Schießt doppelt so schnell.', mul: { interval: 0.5 } },
        ] },
      ] },
    // --- Chain D (VISION §5), unlocked by research "chainD" ---
    coppermine: {
      name: 'Kupfermine', short: 'Kupfermine', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainD',
      terrain: 'copper',
      recipe: { in: {}, out: { copper: 1 }, time: 3 },
      outCap: 6,
      hint: 'Nur auf Kupferader. 1 Kupfer pro 3 s',
    },
    winder: {
      name: 'Wickelei', short: 'Wickelei', size: 1, cost: 60, category: 'verarbeitung', tech: 'chainD',
      recipe: { in: { copper: 1, coal: 1 }, out: { coils: 1 }, time: 3 },
      inCap: { copper: 4, coal: 4 },
      outCap: 6,
      hint: '1 Kupfer + 1 Kohle → 1 Spule',
    },
    tesla: {
      name: 'Tesla-Spule', short: 'Tesla', size: 1, cost: 100, category: 'tuerme', tech: 'chainD',
      // Chain lightning: hits the target, then jumps to `chain` more enemies (air too).
      tower: {
        range: 3.2, interval: 1, damage: 14, chain: 2, shieldMul: 2,
        ammo: 'coils', ammoPerShot: 1 / 6,
      },
      inCap: { coils: 6 },
      hint: '1 Spule pro 6 Entladungen. Kettenblitz, doppelter Schaden an Schilden',
      paths: [
        { name: 'Kette', tiers: [
          { name: 'Weiter Sprung', cost: 40, desc: 'Der Blitz springt 2 Gegner weiter.', add: { chain: 2 } },
          { name: 'Kettenreaktion', cost: 80, desc: 'Der Blitz springt noch 2 Gegner weiter. Schaden +30 %.', add: { chain: 2 }, mul: { damage: 1.3, ammoPerShot: 1.3 } },
          { name: 'Gewitterturm', cost: 300, desc: 'Schaden ×2, Reichweite +1, noch 4 Sprünge mehr.', mul: { damage: 2 }, add: { range: 1, chain: 4 } },
        ] },
        { name: 'Überladung', tiers: [
          { name: 'Betäubung', cost: 35, desc: 'Getroffene Gegner bleiben 0,4 s stehen.', set: { stun: 0.4 } },
          { name: 'Schildbrecher', cost: 40, desc: 'Vierfacher Schaden an Schilden. Ignoriert 4 Panzerung.', set: { shieldMul: 4 }, add: { pierce: 4 } },
          { name: 'Überlast-Puls', cost: 300, desc: 'Jede Entladung trifft auch alle Gegner um das Ziel (1,5 Felder).', effect: 'Trifft alle um das Ziel', set: { pulse: 1 } },
        ] },
      ],
    },
    signal: {
      name: 'Signalturm', short: 'Signal', size: 1, cost: 80, category: 'tuerme', tech: 'signal',
      support: { radius: 3, rangeBonus: 0.15 }, // towers within radius get +15 % range
      hint: 'Türme im Umkreis von 3 Feldern: +15 % Reichweite. Braucht keine Munition',
    },
    // SL-014 (VISION §6): maintains the towers in its radius with iron. A tower is served only by
    // the nearest hall in reach. 1 iron lasts ironSeconds of wave time (only while it serves a tower).
    // Modes: interval / rate (fires faster) and ammo per shot × ammo.
    // SL-036 (Balance 2026-12-02): cost 90 → 60 and research 110 → 60 FP – before, the hall came too late
    // to pay off in the campaign (Eisenkessel BOTH_E + 2 halls Sparbetrieb: 90/110 N W12, 60/60 S 15 ♥, no halls S 13 ♥).
    servicehall: {
      name: 'Wartungshalle', short: 'Wartung', size: 1, cost: 60, category: 'tuerme', tech: 'service',
      support: { radius: 3 },
      service: {
        ironSeconds: 30,
        modes: {
          // rapid: more shots, each needs less ammo (ammo per minute stays the same: 1.25 × 0.8 = 1).
          rapid: { name: 'Schnellfeuer', rate: 1.25, ammo: 0.8, desc: '+25 % Feuerrate. Die Türme brauchen dafür nicht mehr Munition pro Minute.' },
          save: { name: 'Sparbetrieb', ammo: 0.7, desc: '−30 % Munition pro Schuss. Die Feuerrate bleibt gleich.' },
        },
        order: ['rapid', 'save'], // first = mode of a new hall
      },
      inCap: { iron: 4 },
      hint: 'Wirkt auf Türme im Umkreis von 3 Feldern. Braucht 1 Eisen pro 30 s Welle',
    },
    lab: {
      name: 'Labor', short: 'Labor', size: 1, cost: 60, category: 'logistik',
      // Consumes one unit per cycle; better goods give more research points (VISION §8).
      // Order = preference: the lab uses the best good it has in stock.
      lab: { time: 3, fp: { coils: 4, iron: 3, fireoil: 2, bolts: 1 } },
      inCap: { bolts: 10, iron: 4, fireoil: 6, coils: 3 },
      hint: '1 Bolzen → 1 FP, Brandöl → 2, Eisen → 3, Spule → 4, je 3 s',
    },
  },
  // Build bar: tabs (VISION §11) and their buildings in order.
  buildTabs: [
    { id: 'rohstoffe', name: 'Rohstoffe', items: ['sawmill', 'mine', 'colliery', 'pump', 'coppermine', 'saline', 'gaswell'] },
    { id: 'verarbeitung', name: 'Verarbeitung', items: ['boltshop', 'smelter', 'foundry', 'refinery', 'winder', 'acidworks', 'flakworks'] },
    { id: 'tuerme', name: 'Türme', items: ['crossbow', 'mortar', 'flamer', 'tesla', 'signal', 'servicehall', 'acidSprayer', 'flak'] },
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
  // chainMax: depots the thaw card (Eisgang) counts for the way back – more than the map shows at once.
  netGap: { maxGaps: 3, chainMax: 8, reachExtra: 1, dash: 0.22, gap: 0.16, line: 0.07, label: 0.3, pulse: 1.4 },
  // Netz verständlich Teil 3: warn before a tower runs dry. A tower whose ammo falls (measured over `window` s, at least
  // `minSeconds` of data) and lasts at most `seconds` more gets „Munition reicht ~N s“; below `minLeft` s it says
  // nothing new (the empty warning follows). round: shown seconds are rounded to this step.
  ammoSoon: { seconds: 45, window: 20, minSeconds: 6, minLeft: 4, round: 5, holdSeconds: 2 }, // holdSeconds: QA 04.12. (ammosoon.js)
  priority: { towerHigh: -1, tower: 0, processorHigh: 0.5, support: 1, processor: 1, lab: 2, hq: 3 }, // support = Wartungshalle (iron); processorHigh = Werk-Vorrang (map flag `factoryPrio`)
  // Tower targeting modes (VISION §6). First entry is the default. 'net' (05.12., counter to the saboteur): net enemies
  // first – the panel shows it only on maps whose waves have net enemies (or when the tower already uses it).
  targetModes: ['first', 'last', 'strong', 'near', 'net'],

  // --- Technology tree (VISION §8) ------------------------------------------
  // Nodes cost research points (FP) and require their predecessors.
  // soon: shown in the tree but not researchable yet (content arrives with a later version).
  tech: {
    // Probe „Forschung mit Weiche“: FP for the 1st, 2nd and 3rd switch of a match (nodes with `pair`), see tech.js techCost.
    // Weiche II (05.12.): a second switch per branch after either side of the first one; prices go on rising.
    // CEO 05.12. (ranks + Verbund, „ein Labor = 2 Weichen“): third price 340 → 400, the rest + 60.
    switchCosts: [100, 220, 400, 520, 640, 760],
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
      chainD: { branch: 'industrie', name: 'Kette D: Spulen', cost: 140, requires: ['chainC'], desc: 'Schaltet Kupfermine, Wickelei und Tesla-Spule frei.' },
      depot2: { branch: 'logistik', name: 'Depot II', cost: 60, requires: [], desc: 'Baue Depots und HQ auf Stufe II aus: größerer Netzradius, doppelter Durchsatz.' },
      storage: { branch: 'logistik', name: 'Lagerhaus', cost: 80, requires: ['depot2'], desc: 'Das HQ lagert 400 statt 200 je Gut.' },
      depot3: { branch: 'logistik', name: 'Depot III', cost: 150, requires: ['depot2'], desc: 'Baue Depots und HQ auf Stufe III aus: noch mehr Netzradius und Durchsatz.' },
      service: { branch: 'logistik', name: 'Wartung', cost: 60, requires: ['chainB'], desc: 'Schaltet die Wartungshalle frei. Sie macht Türme mit Eisen schneller oder sparsamer.' },
      ammoEff: { branch: 'feuerkraft', name: 'Sparmunition', cost: 90, requires: [], desc: 'Türme verbrauchen 20 % weniger Munition.' },
      reserve: { branch: 'feuerkraft', name: 'Notreserve', cost: 80, requires: ['ammoEff'], desc: 'Türme fassen 50 % mehr Munition.' },
      signal: { branch: 'feuerkraft', name: 'Signaltechnik', cost: 100, requires: [], desc: 'Schaltet den Signalturm frei: +15 % Reichweite für Türme im Umkreis.' },
      masterwork: { branch: 'feuerkraft', name: 'Meisterstufe', cost: 140, requires: ['ammoEff'], desc: 'Türme dürfen auf Stufe 3 ausgebaut werden (Scharfschütze, Bolzenhagel, Großkaliber, Sperrfeuer).' },
      // Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“): one switch per branch – research
      // one of two nodes, the other one closes (`pair`). `probe`: only on maps that list the node in campaign.tech
      // (never in free play or endless). `fx` effect keys (talents.js talentMul/talentAdd):
      // speed, fp, carrierSpeed, carry, damage, range; `ammo` = factor on the ammo per shot (tech.js ammoUse).
      assembly: { branch: 'industrie', name: 'Fließband', cost: 100, requires: [], pair: 'labWing', probe: true, fx: { speed: 1.2 }, desc: 'Alle Fabriken arbeiten 20 % schneller.' },
      labWing: { branch: 'industrie', name: 'Forschungsflügel', cost: 100, requires: [], pair: 'assembly', probe: true, fx: { fp: 1.5 }, desc: 'Labore machen 50 % mehr FP aus jedem Gut.' },
      fastCarts: { branch: 'logistik', name: 'Schnellträger', cost: 100, requires: [], pair: 'bigCarts', probe: true, fx: { carrierSpeed: 1.3 }, desc: 'Träger laufen 30 % schneller.' },
      bigCarts: { branch: 'logistik', name: 'Lastkarren', cost: 100, requires: [], pair: 'fastCarts', probe: true, fx: { carry: 2, carrierSpeed: 0.8 }, desc: 'Ein Träger bringt 2 Güter je Fahrt, läuft aber 20 % langsamer.' },
      hardCore: { branch: 'feuerkraft', name: 'Hartkern', cost: 100, requires: [], pair: 'farSight', probe: true, fx: { damage: 1.2, ammo: 1.2 }, desc: 'Türme machen 20 % mehr Schaden und verbrauchen 20 % mehr Munition.' },
      farSight: { branch: 'feuerkraft', name: 'Weitblick', cost: 100, requires: [], pair: 'hardCore', probe: true, fx: { range: 0.5 }, desc: 'Alle Türme: Reichweite +0,5 Felder.' },
      // Weiche II (05.12., „mehr spürbare Knoten je Ast“): `anyOf` – one of `requires` is enough (either side of the
      // first switch). New effect keys: upgradeMul (tower upgrades), throughput (depots and HQ), radius (+ tiles, the
      // research action bumps netRev), shots (spare shots per wave for an empty tower, waves.js).
      workshop: { branch: 'industrie', name: 'Feldwerkstatt', cost: 100, requires: ['assembly', 'labWing'], anyOf: true, pair: 'piecework', probe: true, fx: { upgradeMul: 0.75 }, desc: 'Turm-Ausbau kostet 25 % weniger Gold.' },
      piecework: { branch: 'industrie', name: 'Akkord', cost: 100, requires: ['assembly', 'labWing'], anyOf: true, pair: 'workshop', probe: true, fx: { speed: 1.3 }, desc: 'Alle Fabriken arbeiten 30 % schneller. Labore nicht.' },
      bigHall: { branch: 'logistik', name: 'Umschlaghalle', cost: 100, requires: ['fastCarts', 'bigCarts'], anyOf: true, pair: 'farReach', probe: true, fx: { throughput: 1.4 }, desc: 'HQ und Depots: Durchsatz +40 %.' },
      farReach: { branch: 'logistik', name: 'Fernversorgung', cost: 100, requires: ['fastCarts', 'bigCarts'], anyOf: true, pair: 'bigHall', probe: true, fx: { radius: 0.5 }, desc: 'HQ und Depots: Netzradius +0,5 Felder.' },
      spareAmmo: { branch: 'feuerkraft', name: 'Notmunition', cost: 100, requires: ['hardCore', 'farSight'], anyOf: true, pair: 'drillYard', probe: true, fx: { shots: 6 }, desc: 'Ein leerer Turm schießt je Welle noch 6 Schuss ohne Nachschub.' },
      drillYard: { branch: 'feuerkraft', name: 'Exerzierplatz', cost: 100, requires: ['hardCore', 'farSight'], anyOf: true, pair: 'spareAmmo', probe: true, fx: { damage: 1.15 }, desc: 'Alle Türme machen 15 % mehr Schaden.' },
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
      { id: 'done', text: 'Rufe Welle 2, wenn du bereit bist. Ab jetzt spielst du allein, Tipps kommen von selbst.', next: 'Verstanden', focus: { ui: 'wave' }, hold: true, auto: { seconds: 10, waves: 1 } },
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
    ammoTight: 0.5, // HUD-Entwurf (CEO 09.12.): the tower panel says „knapp“ below half the ammo store
    bossHitGain: 1.1, // QA-Spaß 09.12.: the tier-3 card calls a boss hit „bleibt gleich“ up to +10 %
    // Clean-Pass 2026-12-03 (Art): depot and HQ panel – load as a bar with one word, upgrade card like a tower path.
    depot: {
      loadLabel: 'Auslastung', loadWords: { ok: 'frei', busy: 'knapp', full: 'voll' },
      fullTip: { depot: 'Baue dieses Depot aus oder ein Depot daneben.', hq: 'Baue das HQ aus oder ein Depot daneben.', outpost: 'Baue den Vorposten aus oder ein Depot daneben.' },
      pathName: 'Netz', radiusLabel: 'Netzradius', radiusUnit: 'Felder', throughputLabel: 'Durchsatz', throughputUnit: 'Güter/s',
      // Depot store (Gesellschafter 07.12.): numbers per ammo good, one sentence what the store does.
      storeLabel: 'Lager', storeUnit: 'je Munition', storeNone: 'Kein Turm an diesem Depot. Das Lager bleibt leer.',
      storeOn: 'Lager an', storeOff: 'Lager aus', storeOffTip: 'Das Lager nimmt nichts mehr an. Der Rest geht an die Türme.',
      storeTip: 'Füllt sich in ruhiger Zeit. Versorgt die Türme an diesem Depot zuerst.',
      armsLabel: 'Schwere Türme', armsUnit: '% Schaden', // Probe „HQ mit Weiche“: the Zeughaus bonus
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
    trait: { air: 'fliegt', fast: 'schnell', fastSpeed: 2, armor: 'Panzerung {n}', shield: 'Schild {n}', heal: 'heilt Nachbarn', cut: 'kappt eine Verbindung', jam: 'legt ein Depot lahm', slow: 'hält Träger an', convoy: 'kostet kein ♥ · Beute', leak: 'kostet {n} ♥', plain: 'Standardgegner' },
    // Ernte 08.12. („Keine Welle ohne Wahl“, CEO: „Neu: 7 Panzerkäfer – Bolzen prallen ab“): the line of a new type or a
    // surge (sim/waves.js surgeTypes: ≥ ratio × and ≥ min more than in any earlier wave) starts with its danger in
    // words – the problem, not the answer (the answer is the player's choice).
    surge: { ratio: 1.6, min: 4 },
    danger: { runner: 'mehr als je zuvor', swarm: 'Einzelschüsse kommen nicht nach', beetle: 'Bolzen prallen ab',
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
  // POLISH 1.5 (CEO 03.12.): the one-time gesture hint from map 2 on (panhint.js). delay: seconds of calm before it shows.
  // gap: px between the hint and the top of the build bar's tab row (CEO 07.12.: it covered the tabs).
  panHint: { seconds: 8, delay: 1.5, gap: 16 },
  goldPlan: { maxUps: 30, modes: ['focus', 'spread'], minSaved: 0.5, idleShare: 0.5 },
  // Ernte 07.12. (CEO: „Die Vorschau nimmt die Entscheidung ab“): a build in the build phase that changes the forecast
  // of the same wave pops „+5 ♥“ at the building (forecastjump.js). seconds: life of the pop, popIn: grow time,
  // lift/rise: tiles above the building centre at the start / risen by the end, fontPx/subPx/outlinePx: screen px,
  // badgeSeconds: the badge in the preview head („Prognose: … +5 ♥“).
  forecastJump: { seconds: 2.4, popIn: 0.18, lift: 0.7, rise: 0.6, fontPx: 24, subPx: 14, outlinePx: 4, badgeSeconds: 5, minMade: 1, infoScale: 0.8, stageLift: 0.7 }, // minMade/infoScale: grey answer without ♥ change (QA-Spaß 07.12.); stageLift: tiles higher after a tower upgrade (over „Stufe II“, POLISH 5)
  forecast: { fromWave: 1, sliceTicks: 20, frameMs: 4, checkSeconds: 0.25, refreshSeconds: 3, maxTicks: 12000,
    // QA 07.12. (Frostsee W8): a tower empty for at least this share of the forecast wave counts as „leer“ – the
    // preview names the cause at its maker („Flak leer – Flakwerk bekommt zu wenig Eisen“), a build pop says so.
    emptyShare: 0.8 },
  // CEO 2026-12-02: a build advice of the wave preview is tried on a copy first (sim/trial.js). openWeight: a path
  // point no tower reaches counts this many times when the trial picks the tile of the new tower.
  trial: { openWeight: 3 },
  // CEO 06.12. (Frostsee W8): the ★ question of the preview looks up to `ahead` waves forward (sim/steertrial.js).
  steerTrial: { ahead: 2, drySeconds: 20, toastMs: 3200 }, // drySeconds: a tower counts as empty in the ★ trial from this long (QA 06.12.)
  stats: {
    // Build categories -> spending bucket (everything else counts as "Netz und Labor").
    buckets: { rohstoffe: 'industry', verarbeitung: 'industry', tuerme: 'towers', logistik: 'network' },
    bucketNames: { industry: 'Industrie', towers: 'Türme', network: 'Netz und Labor' },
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
    chart: { width: 420, height: 112 }, // css px of the wave history chart (QA: left column, no overlap with the buttons)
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
      { id: 'c2', numeral: 'II', name: 'Küste und Gebirge', first: 'bergpass', image: 'assets/chapter-2-kueste-gebirge.png', net: 'assets/chapter-2-kueste-gebirge-net.webp', menu: 'assets/chapter-2-kueste-gebirge-menu.webp', won: 'assets/chapter-2-won.webp', biome: 'coast' },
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
  dayPlate: ['kohlental'],
  // Depot mit Weiche (Paket E, 08.12.; bleibt, CEO 09.12.): maps where a depot upgrade is a choice
  // (buildings.depot.branches). Rollout v0.283.0: every map whose bots hold with the ways; the rest follows after a new
  // bot measurement (BACKLOG). 'all' = every map. Without the ways (09.12., measured): Salzküste (Umschlag II carries a
  // crossbow-only defence – the acid lesson falls), Nordlager (Umschlag drains the forests, the finale tips 20 → 0 ♥),
  // Polarnacht (probe „Meisterstufe im Finale“ runs there; bridge bot 9 → 7 ♥).
  depotBranches: ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel', 'bergpass', 'ausgeschoepft', 'vorposten', 'eisgang', 'gletscher', 'frostsee', 'hafenfestung'],
  // Probe „HQ mit Weiche“ (Paket E Scheibe 2, 09.12.): maps where the HQ upgrade is a choice (buildings.hq.branches).
  hqBranches: ['rostfluss'],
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
    kohlental: {
      name: 'Kohlental',
      blurb: 'Ein langer Pfad, viel Wald am HQ. Gut für deine erste Partie.',
      idea: 'Kette A: Holz, Bolzen, Armbrust', // one line: the new idea of this map (end screen „Weiter“)
      cols: 40,
      rows: 26,
      path: [[-1, 4], [33, 4], [33, 12], [6, 12], [6, 20], [40, 20]],
      hq: { col: 8, row: 7 }, // top-left tile of the 2×2 HQ
      camera: { col: 12, row: 9 }, // shows HQ and the path entrance
      // Resource fields as rectangles [col, row, w, h].
      resources: {
        forest: [[11, 7, 2, 3], [3, 6, 3, 4], [14, 14, 3, 3], [27, 6, 3, 3], [24, 22, 3, 2], [9, 23, 3, 2]],
        ore: [[18, 15, 3, 2]],
        coal: [[22, 15, 2, 3]],
        oil: [[36, 8, 2, 3]],
        copper: [[1, 22, 3, 2]],
      },
      where: {
        forest: 'rechts vom HQ',
        chainB: 'Baue Depots bis zu Erz und Kohle in der Kartenmitte.',
        chainC: 'Die Ölquelle liegt am rechten Kartenrand. Baue Depots bis dorthin.',
        chainD: 'Die Kupferader liegt links unten. Die Wickelei braucht auch Kohle.',
      },
      wonTip: 'Das Kohlental hält. Dein Nachschub ist nie ganz abgerissen.',
      // SL-021: short campaign map (20–30 min). waves: waves of the 40-wave skeleton in order, as a
      // number or { wave, add: extra groups }. Endless goes on with the skeleton after the last one.
      // tech: research nodes on this map (closed under `requires`, test). hp: enemy HP factor.
      campaign: {
        hp: 1.0, // SL-026: upgrades are stronger now (was 0.9)
        // CEO 05.12.: ranks open after wave 3, Verbund after wave 6 – the first waves stay as they were, from wave 6
        // the enemies grow to × 1.15 by wave 12 (bots: LAB_K 20 ♥, mixed 17 ♥, as before).
        // POLISH 1 (07.12.): the lab opens after wave 5 (was 2) – × 1.14 keeps LAB_K at 20 ♥ / mixed 16 / hoard 8
        // (with × 1.15: 16 / 15 / 7; × 1.12 made mixed lossless). Crossbows without research: 8 ♥ (was 4).
        hpRamp: [6, 12, 1.14],
        // Balance 2026-12-01: armoured beetles in waves 8 and 10 warn a build without „Durchschlag“
        // before the boss wave 14 decides everything.
        // Spielgefühl 2026-12-02: the finale is skeleton wave 13 plus flyers, a late runner group and the boss
        // (was skeleton 14: 40 runners in one dense group – a cliff after 13 calm waves; a build that
        // upgrades and builds at the same time lost 10 lives there). Measurement in BALANCE.md.
        waves: [1, 2, 3, 4, 5, 6, 7, { wave: 8, add: [['beetle', 2, 2.4, 6]] }, 9, { wave: 10, add: [['beetle', 3, 2.4, 6]] }, 11, 12, 13,
          // CEO 05.12. ranks + Verbund: 2 beetles before the boss, so the finale still costs lives without „Durchschlag“.
          { wave: 13, add: [['flyer', 6, 0.9, 4], ['runner', 16, 0.5, 30], ['beetle', 2, 2.4, 20], ['colossus', 1, 1, 26]] }],
        tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve'], // Balance 2026-12-01: no 'masterwork' – the campaign stops at tier 2. Balance 2026-12-02: no 'storage'/'depot3' (the bots measured no gain)
        // Third star: a small network that still supplies every tower.
        challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' },
        // SL-022: the systems open one after another (src/sim/learn.js). Each opening shows a card.
        // tipHead names what the tip says: „Wann?“ for a moment, „So geht’s:“ for a how-to.
        learn: [
          {
            id: 'network', opens: ['depot'], when: { built: 'crossbow' }, locked: 'Kommt, sobald deine erste Armbrust steht.',
            title: 'Neu: Depot', icon: 'depot',
            text: 'Ein Depot macht dein Netz größer. Träger bringen Güter über das Depot weiter.',
            tipHead: 'Wann?',
            tip: 'Baue ein Depot, wenn Wald oder ein guter Platz am Pfad außerhalb deines Netzes liegen.',
          },
          {
            // CEO 05.12.: ranks on every campaign map; here they start once the tutorial is over (sim/veterans.js).
            id: 'veterans', opens: [], when: { after: 3 }, locked: 'Kommt nach Welle 3.',
            title: 'Neu: Veteranen', icon: 'crossbow',
            text: 'Nach 12, 30 und 60 besiegten Gegnern steigt ein Turm auf Rang I, II und III. Je Rang macht er 10 % mehr Schaden.',
            tipHead: 'So geht’s:',
            tip: 'Halte deine Veteranen versorgt. Reißt du einen Turm ab, ist sein Rang verloren.',
          },
          {
            id: 'upgrade', opens: ['upgrade'], when: { after: 4 }, locked: 'Kommt nach Welle 4.',
            title: 'Neu: Turm-Ausbau', icon: 'crossbow',
            text: 'Tippe auf einen Turm. Er hat 2 Ausbaulinien mit je 2 Stufen.',
            tipHead: 'Wann?',
            tip: 'Baue aus, wenn dein Nachschub hält. Gegen den Boss am Ende hilft „Durchschlag“.',
          },
          {
            id: 'research', opens: ['lab', 'research'], when: { after: 5 }, locked: 'Kommt nach Welle 5.',
            title: 'Neu: Labor und Forschung', icon: 'lab',
            text: 'Das Labor macht aus Bolzen Forschungspunkte. Mit „Depot II“ baust du HQ und Depots auf Stufe II aus: größerer Netzradius, doppelter Durchsatz.',
            tipHead: 'Wann?',
            // Erstspieler-Pass 2026-12-03: towers first – „Forsche jetzt“ led newcomers to a lab that starved 2 crossbows.
            // POLISH 1 (CEO 03.12.): the card came after wave 2, long before the preview asks for more (≈ wave 9).
            // Now the cards come one per wave (3 ranks, 4 upgrades, 5 lab, 6 Verbund); hpRamp above (BALANCE.md).
            tip: 'Das Labor verbraucht Bolzen. Forsche, wenn deine Armbrüste voll bleiben – ab Welle 8 kommen Panzerkäfer.',
          },
          {
            // CEO 05.12.: Verbund on every campaign map; on the first map only after the tutorial (sim/bonds.js).
            id: 'bonds', opens: [], when: { after: 6 }, locked: 'Kommt nach Welle 6.',
            title: 'Neu: Verbund', icon: 'crossbow',
            text: 'Zwei gleiche Türme nebeneinander (auch schräg) bilden einen Verbund: je Nachbar +8 % Feuerrate, höchstens 4 zählen. Der Verbund teilt ein Magazin, ein Träger bringt bis zu 3 Munition auf einmal.',
            tipHead: 'So geht’s:',
            tip: 'Ein Verbund spart Fahrten durch volle Depots. Ist sein Weg gekappt, stehen alle seine Türme zugleich leer.',
          },
        ],
      },
    },
    messingkueste: {
      name: 'Messingküste',
      blurb: 'Ein Hafenbecken: Dein HQ steht draußen auf der Mole. Gegner landen an 2 Stegen und laufen an den Kais entlang. Kohle ist knapp.',
      idea: 'Neu: 2 Stege, Mörser und Flammenwerfer', // one line: the new idea of this map (end screen „Weiter“)
      cols: 40,
      rows: 26,
      // SL 1.1 Punkt 7 (09.12.): its own face – a harbour basin (was two mirrored snakes like Kohlental). The HQ stands out
      // on the mole between two water arms. The north pier route runs a loop through the north band and then along the
      // north quay (row 9), the south pier route comes up from the bottom and along the south quay (row 16). Both meet
      // at the neck of the mole (19,12); the shared tail runs round the west land to the gate top left. Water does not
      // stop carriers here (it only blocks building): towers on the mole reach the quays across the arms (1 row), a mortar
      // in the middle of the mole reaches both. The 3 coal fields lie in the T west of the neck, the best tower spot.
      path: [[40, 2], [22, 2], [22, 5], [35, 5], [35, 9], [19, 9], [19, 12], [15, 12], [15, 23], [3, 23], [3, 1], [-1, 1]],
      branches: [[[35, 26], [35, 16], [19, 16], [19, 12]]],
      hq: { col: 27, row: 12 },
      // The start view shows both piers (north pier row 2, the south pier lands on row 24) above the wave preview.
      camera: { col: 20, row: 12, rows: [2, 24], cols: [1, 39] },
      // One pier per route (same order as the routes): name, short name for the wave preview, label spot (tiles).
      piers: [
        { name: 'Nordsteg', short: 'Nord', label: [38.5, 3.6] },
        { name: 'Südsteg', short: 'Süd', label: [33.4, 24.6] },
      ],
      // Every enemy passes the neck, so towers there hit all of them. From wave 20 on the
      // enemies get tougher: +50 % HP from wave 36 on (waves.js mapHpFactor; SL-026: upgrades are stronger).
      // Own face 09.12.: 1.77 → 1.5 – the boss wave 40 is all or nothing; the main bot wins it up to 1.5, at 1.6 it falls.
      hpRamp: [20, 36, 1.5],
      resources: {
        // sea in the east, the basin (two arms round the mole and its mouth)
        water: [[37, 0, 3, 26], [36, 0, 1, 2], [32, 23, 5, 3], [21, 10, 16, 1], [21, 15, 16, 1], [34, 11, 3, 4]],
        forest: [[30, 12, 2, 2], [24, 14, 2, 1], [8, 4, 3, 3], [5, 13, 3, 3], [25, 20, 3, 2], [26, 3, 3, 2]],
        ore: [[21, 11, 2, 2]], // at the root of the mole
        coal: [[18, 13, 1, 3]], // scarce: 3 fields for chain B and D together, across the path from the ore
        oil: [[31, 3, 2, 2]], // in the north band, across the north arm
        copper: [[9, 18, 3, 2]], // west, inside the tail
      },
      where: {
        forest: 'neben dem HQ',
        chainB: 'Erz liegt am Anfang der Mole. Kohle liegt gegenüber, jenseits des Pfads, nur auf 3 Feldern.',
        chainC: 'Die Ölquelle liegt oben im Bogen des Nordwegs. Baue Depots über den Nordkai bis dorthin.',
        chainD: 'Die Kupferader liegt links im Westland. Die Wickelei braucht auch Kohle, und Kohle ist knapp.',
      },
      wonTip: 'Die Messingküste hält. Beide Stege sind gesichert.',
      campaign: {
        // Depot-Weiche Scheibe 2b (09.12., tests/weiche-preload.mjs): ways up to stage II here – with stage III the endless
        // bot missed HQ V (v0.283.0 measurement); with stage II all 27 test files of the map stay green. Free play keeps
        // stage III (SOLID_M takes the Arsenal at the junction: 20 ♥ as without the Weiche).
        depotTop: 2,
        hp: 1.08, // SL-026; CEO 04.12.: 1.1 → 1.08, a 50-gold mistake no longer loses the map
        // CEO 05.12.: ranks + Verbund – the first waves stay, from wave 6 the enemies grow to × 1.3 by wave 13.
        hpRamp: [6, 13, 1.3],
        // Balance 2026-11-30: armoured beetles from wave 13 on, so upgraded crossbows alone do not hold –
        // the mortar of chain B decides the map (bot test: crossbows only lose in wave 14).
        // Balance 2026-12-02: no beetles in wave 12 – the first mortar comes then, so upgrading before it pays.
        waves: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
          12, { wave: 13, add: [['beetle', 6, 1.6, 4]] },
          { wave: 14, add: [['beetle', 10, 1.6, 4]] }, { wave: 15, add: [['colossus', 2, 12, 22], ['beetle', 12, 1.6, 4]] }],
        tech: ['doubleShift', 'chainB', 'chainC', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES], // Balance 2026-12-01: no 'masterwork' – the campaign stops at tier 2. Balance 2026-12-02: no 'storage'/'depot3' (the bots measured no gain)
        // Third star (Balance 2026-12-01): at most 8 crossbows – mortars and flamers have to carry the map.
        // Bot test: the main bot builds 13 crossbows (13 ♥); with 8 it still wins, with 7 ♥.
        challenge: { kind: 'maxBuilt', type: 'crossbow', n: 8, plural: 'Armbrüste' },
        learn: [
          {
            // Forschung mit Weiche (CEO 05.12.: on every map from map 2 on): the card comes with the first lab.
            id: 'switches', opens: [], when: { built: 'lab' }, locked: 'Kommt mit deinem ersten Labor.',
            title: 'Neu: Forschung mit Weiche', icon: 'lab',
            text: 'Jeder Ast der Forschung hat zwei Weichen. An jeder Weiche wählst du einen von zwei Knoten, der andere bleibt zu. Die zweite Weiche eines Asts öffnet nach der ersten. Der Knoten zeigt vorher, was sich ändert.',
            tipHead: 'So geht’s:',
            tip: 'Jede Weiche kostet mehr: 100, 220, 400 … bis 760 FP. Baue das Labor früh, dann reicht es für zwei. Ein zweites Labor bringt dich weiter, nimmt deinen Türmen aber Munition.',
          },
        ],
      },
    },
    // SL-032 map 3: the new idea is chain D. Copper lies west, coal east of the HQ – the winder needs
    // both, so the network has to grow in two directions. Flyers and shield bearers suit the Tesla coil.
    kupferschlucht: {
      name: 'Kupferschlucht',
      blurb: 'Der Pfad windet sich um das HQ. Kupfer liegt links, Kohle rechts. Flieger und Schildträger kommen früh.',
      idea: 'Neu: Kette D und Tesla-Spule', // one line: the new idea of this map (end screen „Weiter“)
      cols: 40,
      rows: 26,
      path: [[3, 26], [3, 15], [16, 15], [16, 5], [27, 5], [27, 18], [36, 18], [36, -1]],
      hq: { col: 21, row: 9 },
      camera: { col: 20, row: 11 },
      resources: {
        forest: [[23, 11, 2, 3], [19, 12, 2, 2], [8, 18, 3, 3], [30, 7, 3, 2], [11, 4, 3, 3]],
        ore: [[32, 8, 2, 2]],
        coal: [[29, 11, 2, 3]],
        oil: [[38, 22, 2, 2]],
        copper: [[12, 9, 2, 2]],
      },
      where: {
        forest: 'neben dem HQ',
        chainB: 'Erz und Kohle liegen rechts vom HQ hinter dem Pfad. Baue Depots bis dorthin.',
        chainC: 'Die Ölquelle liegt ganz rechts unten. Baue Depots bis dorthin.',
        chainD: 'Kupfer liegt links vom HQ, Kohle rechts. Die Wickelei braucht beides: Baue Depots in beide Richtungen.',
      },
      wonTip: 'Die Kupferschlucht hält. Deine Spulen haben die Flieger vom Himmel geholt.',
      campaign: {
        // startTech: research the player brings from the earlier maps (chain B from map 2; chain C is
        // only the path to chain D – this map has no oil near the HQ).
        startTech: ['chainB', 'chainC', 'chainD'],
        hp: 1.08, // SL-026: upgrades are stronger now (1.05). Säule 1, Leiter (06.12.): 1.05 → 1.08, map 3 no longer easier than map 2
        waves: [
          1, 2, 3, { wave: 4, add: [['flyer', 4, 1.2, 8]] }, 5, { wave: 6, add: [['flyer', 6, 1, 6]] }, 7,
          { wave: 8, add: [['shield', 4, 1.6, 8]] }, 9, { wave: 10, add: [['flyer', 8, 0.9, 6], ['shield', 4, 1.6, 12]] }, 11,
          { wave: 12, add: [['shield', 6, 1.4, 8]] }, 13, { wave: 14, add: [['shield', 6, 1.4, 10]] },
          { wave: 15, add: [['flyer', 10, 0.8, 6], ['colossus', 1, 1, 26]] },
        ],
        tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES], // Balance 2026-12-01: no 'masterwork' – the campaign stops at tier 2. Balance 2026-12-02: no 'storage'/'depot3' (the bots measured no gain)
        // Third star: the Tesla coils carry the map (Balance 2026-12-01: 12 towers did not bind – upgrades replace towers).
        challenge: { kind: 'maxBuilt', type: 'crossbow', n: 4, plural: 'Armbrüste' },
        learn: [
          {
            id: 'coils', opens: ['coppermine', 'winder', 'tesla'], when: { after: 1 }, locked: 'Kommt nach Welle 1.',
            title: 'Neu: Kette D und Tesla-Spule', icon: 'tesla',
            text: 'Die Kupfermine fördert Kupfer. Die Wickelei macht aus Kupfer und Kohle Spulen. Die Tesla-Spule schießt Blitze, die auf weitere Gegner springen.',
            tipHead: 'So geht’s:',
            tip: 'Kupfer liegt links, Kohle rechts vom HQ. Baue Depots in beide Richtungen. Tesla trifft auch Flieger.',
          },
        ],
      },
    },
    // SL-032 map 4: the new idea is the river. Carriers do not cross water (bridgesOnly, network.js):
    // the network reaches the far bank only over the 2 bridges (and the 2 path crossings). Ore and coal
    // lie east of the river, the forests west – shells and coils have to cross a bridge.
    rostfluss: {
      name: 'Rostfluss',
      blurb: 'Ein Fluss teilt die Karte. Träger kommen nur über Brücken. Erz und Kohle liegen am anderen Ufer, Panzerkäfer kommen früh.',
      idea: 'Neu: Fluss und Brücken', // one line: the new idea of this map (end screen „Weiter“)
      cols: 40,
      rows: 26,
      bridgesOnly: true,
      path: [[41, 3], [27, 3], [27, 9], [7, 9], [7, 18], [30, 18], [30, 26]],
      hq: { col: 13, row: 12 },
      camera: { col: 18, row: 13 },
      resources: {
        // River: north part in columns 19–20, south part in columns 21–22 (2 tiles wide, no corner gaps).
        water: [[19, 0, 2, 13], [21, 12, 2, 14]],
        bridge: [[21, 13, 2, 2], [21, 22, 2, 2]],
        forest: [[9, 11, 2, 3], [15, 15, 2, 2], [2, 12, 3, 3], [13, 4, 3, 3], [10, 21, 3, 2]],
        ore: [[25, 11, 2, 2]],
        coal: [[25, 14, 2, 2]],
        oil: [[35, 10, 2, 3]],
        copper: [[3, 20, 2, 2]],
      },
      where: {
        forest: 'neben dem HQ',
        chainB: 'Erz und Kohle liegen am anderen Ufer. Baue Depots über die Brücke rechts vom HQ.',
        chainC: 'Die Ölquelle liegt rechts am anderen Ufer, weit hinter der Brücke.',
        chainD: 'Kupfer liegt links unten, Kohle am anderen Ufer. Die Spulen müssen über die Brücke.',
      },
      wonTip: 'Der Rostfluss hält. Dein Nachschub fließt über die Brücken.',
      campaign: {
        hp: 1.15, // SL-026: upgrades are stronger now (was 1.05)
        // Chain B last: its tip ("ore and coal lie on the far bank") is the one this map shows (hints.js).
        startTech: ['chainC', 'chainD', 'chainB'],
        waves: [
          1, 2, 3, 4, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6, { wave: 7, add: [['beetle', 3, 2.4, 8]] }, 8,
          { wave: 9, add: [['beetle', 4, 2.2, 8]] }, 10, 11, 12, 13, 14,
          { wave: 15, add: [['colossus', 2, 14, 24]] },
        ],
        tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES], // Balance 2026-12-01: no 'masterwork' – the campaign stops at tier 2. Balance 2026-12-02: no 'storage'/'depot3' (the bots measured no gain)
        // Third star: plan the crossings – every depot counts.
        challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' }, // Balance 2026-12-01: 6 did not bind
        learn: [
          {
            // Opens nothing: the card explains the river rule when the network starts to grow.
            id: 'river', opens: [], when: { built: 'depot' }, locked: 'Kommt mit deinem ersten Depot.',
            title: 'Neu: Fluss und Brücken', icon: 'depot',
            text: 'Träger kommen nicht über das Wasser. Nur über eine Brücke reicht dein Netz ans andere Ufer.',
            tipHead: 'So geht’s:',
            tip: 'Baue ein Depot direkt an die Brücke. Dann baue das nächste Depot am anderen Ufer.',
          },
        ],
      },
    },
    // SL-032 map 5, the finale: two fronts. Both routes enter in the east and leave through their own
    // gate in the west (north and south). The HQ sits between them: the network grows in two directions.
    eisenkessel: {
      name: 'Eisenkessel',
      blurb: 'Das Finale: Die Fronten greifen wie eine Zange um dein HQ. Nordfront von oben, Südfront von unten, jede mit eigenem Tor.',
      idea: 'Neu: Zwei Fronten', // one line: the new idea of this map (end screen „Weiter“)
      cols: 40,
      rows: 26,
      // SL 1.1 Punkt 7 (08.12.): its own face – a pinwheel (was two mirrored snakes like Kohlental). The north front
      // comes down from the top, the south front up from the bottom; they turn round the HQ (point symmetric) and leave
      // through gates on opposite edges (west and east). Each front passes the HQ once (hub lanes row 11 east, row 14
      // west): a tower on a corner of the HQ (18,12) or (21,13) reaches both. Two more corners reach both fronts at the
      // sides (≈ (11,11) and (28,13)).
      path: [[27, -1], [27, 6], [37, 6], [37, 11], [17, 11], [17, 2], [11, 2], [11, 9], [5, 9], [5, 3], [-1, 3]],
      fronts: [[[12, 26], [12, 19], [2, 19], [2, 14], [22, 14], [22, 23], [28, 23], [28, 16], [34, 16], [34, 22], [40, 22]]],
      hq: { col: 19, row: 12 },
      gateNames: ['Nordtor', 'Südtor'], // gate signs at the screen edge (route 0 = north, front = south)
      // The start view shows the HQ hub, ore (row 5) and coal (row 19).
      camera: { col: 20, row: 13, rows: [4, 21] },
      piers: [
        { name: 'Nordfront', short: 'Nord', label: [29.6, 1.2] },
        { name: 'Südfront', short: 'Süd', label: [9.4, 24.6] },
      ],
      resources: {
        forest: [[21, 8, 2, 2], [17, 16, 2, 2], [24, 3, 2, 2], [14, 21, 2, 2], [6, 11, 3, 2], [31, 13, 3, 2]],
        ore: [[19, 5, 2, 2]], // inside the north blade, above the HQ
        coal: [[19, 19, 2, 2]], // inside the south blade, below the HQ
        oil: [[31, 8, 2, 1]],
        copper: [[7, 16, 2, 1]],
      },
      where: {
        forest: 'neben dem HQ',
        chainB: 'Erz liegt oben in der Schleife der Nordfront, Kohle unten in der Schleife der Südfront. Baue Depots in beide Richtungen.',
        chainC: 'Die Ölquelle liegt rechts oben in der Schleife der Nordfront.',
        chainD: 'Kupfer liegt links unten, Kohle in der Schleife der Südfront.',
      },
      wonTip: 'Der Eisenkessel hält. Beide Fronten stehen – Kapitel I ist gewonnen.',
      campaign: {
        hp: 1.1, // SL-026 (was 0.85 → 0.9); CEO 05.12.: ranks + Verbund. Own face 08.12. (pinwheel): 1.04 → 1.1 – the cauldron towers reach both fronts (BOTH_E 16 ♥)
        // Chain B last: its tip ("ore behind the north front, coal behind the south front") is the one shown.
        startTech: ['chainC', 'chainD', 'chainB'],
        waves: [
          1, 2, 3, { wave: 4, add: [['flyer', 4, 1.2, 8]] }, 5, { wave: 6, add: [['beetle', 2, 2.4, 8]] }, 7,
          { wave: 8, add: [['shield', 4, 1.6, 8]] }, 9, 10, 11, 12, 13, 14,
          { wave: 15, add: [['colossus', 2, 10, 20], ['leviathan', 1, 1, 34]] },
        ],
        tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES], // Balance 2026-12-01: no 'masterwork' – the campaign stops at tier 2. Balance 2026-12-02: no 'storage'/'depot3' (the bots measured no gain)
        // Third star: towers in the cauldron beside the HQ reach both fronts – place them well instead of building many.
        // Own face 08.12.: 8 towers in the cauldron (LEAN_E) win with 18 lives, the same 8 in the blades (one front each)
        // only with 3; the usual plan (BOTH_E, 12 towers) breaks the limit.
        challenge: { kind: 'maxTowers', n: 8 },
        learn: [
          {
            // Opens nothing: the card explains the two gates once the first enemies are on the way.
            id: 'fronts', opens: [], when: { built: 'crossbow' }, locked: 'Kommt mit deiner ersten Armbrust.',
            title: 'Neu: Zwei Fronten', icon: 'crossbow',
            text: 'Gegner kommen auf 2 Pfaden. Jeder Pfad hat sein eigenes Tor. Die Wellenvorschau zählt die Gegner je Front.',
            tipHead: 'So geht’s:',
            tip: 'Beide Fronten laufen am HQ vorbei: oben die Nordfront, unten die Südfront. Ein Turm direkt neben dem HQ erreicht beide.',
          },
        ],
      },
    },
    ...CHAPTER_2,
    ...CHAPTER_2B,
    ...CHAPTER_3,
  },
};

// Late waves (Gesellschafter 07.12., „länger und tiefer“): every map of chapter II and III gets the late waves of its
// chapter (or its own `campaign.late`) before the finale. Their HP is the skeleton HP times a factor that falls from 1
// to `lateHp` (hpRamp), so the pressure rises evenly. Finite fields (maps 8 and 14) grow with the match length.
for (const [maps, late] of [[{ ...CHAPTER_2, ...CHAPTER_2B }, CONFIG.campaign.late.c2], [CHAPTER_3, CONFIG.campaign.late.c3]]) {
  for (const id in maps) {
    const c = CONFIG.maps[id].campaign;
    const n = c.waves.length;
    c.waves = longer(c.waves, c.late ?? late.waves);
    c.hpRamp ??= [n - 1, c.waves.length, c.lateHp ?? late.hp];
    const per = CONFIG.maps[id].deplete;
    for (const kind in per) per[kind] = Math.round((per[kind] * c.waves.length * late.fields) / n);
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
