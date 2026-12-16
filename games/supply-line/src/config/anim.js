// Animation and effect values of the map view (ART.md).
// Code-Umbau (Code-Atlas): moved out of config.js; config.js imports it as CONFIG.anim.
export const ANIM = {
  // ART B2 biome features, live part: surf lines wander `surfShift` tiles onto the beach and back in `surfPeriod` s;
  // the lighthouse beam turns once in `beamPeriod` s (ART AB2: no moving waves in the basin).
  biome: { surfPeriod: 4, surfShift: 0.08, beamPeriod: 10 },
  // short highlight when the slope lesson opens: the glacier band at `alpha`; hachures light up (`hachureA`) in a band
  // `band` deep (share of the slope) that runs down the slope (ART U2)
  slopeFlash: { seconds: 1.6, alpha: 0.35, hachureA: 0.9, band: 0.3 },
  // ART M1 (Art 07.12.): the runner (and the body of the shield bearer) as a wind-up automaton. rim = width of the
  // red ring (× r), face = dark disc, eye = brass eye, key = the brass key on top (turns `keyTurns` per second,
  // its phase per enemy). minKeyPx: below this drawing radius the key is left out (icons in lists, where the body is a dot).
  windup: { rim: 0.2, face: 0.8, eye: 0.3, eyeDy: -0.12, keyR: 0.3, keyDy: -1.1, keyW: 0.1, keyTurns: 0.45, minKeyPx: 7 },
  // ART AG2 (Gletscher `trail`, src/pennantview.js): the pennant of a free marker pole is `w` × `h` tiles; every `every` s
  // it waves once (scaleX 1 → `low` → 1 in `wave` s, ease-in-out), one pole after the other up the trail (`stagger` s).
  // The pole's shadow is `shadow` tiles long to the bottom right; `tapPx` = the least tap target on screen (CSS px).
  pennant: { w: 0.28, h: 0.18, every: 6, wave: 0.8, low: 0.8, stagger: 0.1, shadow: 0.3, tapPx: 44 },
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
  // Probe „Feuer am Osttor“: „🔥 N Brut verbrannt“ over the flamer stands `ttl` s after its last burnt swarm, fades the last `fade` s.
  broodBurn: { ttl: 3, fade: 0.4 },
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
    // ART AK (Art 16.12.) Tross: ruts = 2 lines `len` tiles behind the wagon in `steps` fading pieces, `gap` tiles off
    // the path centre, `w` tiles wide. loot = the fall: crates pop (`pop` s, scale ×popScale), `n` bolt goods (Ø 2·good
    // tiles) fly an arc (`arc` tiles above the line) to the HQ in `fly` s, `stagger` s apart, fading the last `fade` s;
    // the HQ pulses ×pulseScale for `pulse` s when they land. Under `minZoom` no flight, only the sign.
    ruts: { len: 1.5, steps: 6, gap: 0.1, w: 0.035 },
    loot: { pop: 0.12, popScale: 1.15, n: 3, good: 0.11, fly: 0.9, stagger: 0.08, arc: 1.5, fade: 0.15, pulse: 0.2,
      pulseScale: 1.06, minZoom: 0.6 },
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
    // ART M2 „Licht an der Front“ (src/frontlight.js; tiles, s): only where the dusk colour is dark (luma ≤ duskLuma)
    // and the darkness (dusk alpha × endless shift) is ≥ minDark – Polarnacht and the endless nights on it. Muzzle
    // light `reach` tiles ahead of the tower, hit glow at the enemy; at most `max` spots (the oldest goes), none under
    // minZoom or while the effect budget is full. px/stops: the one pre-rendered sprite. Colours: THEME.fx.front.
    // ART M2 decision 16.12. („ein Blitz, kein Hof“): muzzle only (the hit glow made the halo round the targets), at
    // most `max` spots; a spot that would lift a spot centre over THEME.fx.front.cap gives way (front-light.test.js).
    front: { minDark: 0.3, duskLuma: 0.1, minZoom: 0.6, max: 8, px: 64, stops: [[0, 1], [0.35, 0.6], [1, 0]], reach: 0.35,
      muzzle: { r: 0.6, life: 0.06 } },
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
        tag: { font: 0.24, minPx: 11, dx: 1.05, dy: 1.3, pad: 0.35 },  // QA 06.12.: „−3“ tag (font × tile, min screen px, offset × radius)
        // QA 12.12. (Probe „Säure zersetzt“): the first etched enemy of a match carries the sign „Geätzt: +40 % Schaden“
        // for `sign` s, `lift` tiles over its bar; every etched enemy's life bar gets an acid rim `rim` px wide.
        vuln: { sign: 4, lift: 0.35, rim: 2 } } },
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
};
