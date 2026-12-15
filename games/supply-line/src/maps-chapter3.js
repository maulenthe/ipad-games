import { SWITCHES } from './switches.js';
// Chapter III „Winterfront“, map 11 (Kapitel III opener, probe chain F). Same shape as CONFIG.maps entries;
// English texts in CHAPTER_3_EN. Biome `winter`: water is ice (THEME.biomes.winter).

export const CHAPTER_3 = {
  // Map 11: the new idea is chain F and the flak. Air waves (flyers in flocks, armoured airships) cross the frozen
  // land; gas lies under the ice of the lake south of the middle lane and of a pond in the east. Gas + iron (chain B)
  // become flak shells: the flak hits every flyer near its burst, but never a ground enemy. Iron is shared with the
  // mortar – the player decides how much of the iron goes to the air and how much to the ground.
  frostsee: {
    name: 'Frostsee',
    blurb: 'Der Winter beginnt. Über den gefrorenen See kommen Flieger und Luftschiffe. Unter dem Eis liegt Gas.',
    idea: 'Neu: Kette F und Flak',
    biome: 'winter',
    cols: 40,
    rows: 26,
    // SL 1.1 Punkt 7 (08.12.): its own face – a ring round the frozen lake. Enemies come up from the south, go round
    // the lake against the clock and leave east through their own way in (crossing at (31,20)). The HQ stands inside the
    // ring in the north-east corner, where they turn; the rest of the ring is reached only along the shore.
    path: [[31, 26], [31, 3], [7, 3], [7, 20], [40, 20]],
    // Luftweg: flyers and air ships leave the ring at the north-east corner and fly straight over the frozen lake to
    // its south-west corner (sim/map.js buildAir). A flak by the lake is its own choice of place.
    airway: [[31, 26], [31, 3], [7, 20], [40, 20]],
    hq: { col: 26, row: 5 },
    camera: { col: 20, row: 11 },
    // Werk-Vorrang (Probe 06.12., CEO-Ja 07.12., sim/steer.js): Frost – the smelter takes 2.5× as long, so iron is short for
    // mortars and flak at once. Every factory can get Vorrang (★): it takes its goods before the other factories.
    slowRecipe: { smelter: 2.5 },
    factoryPrio: true,
    // Probe „★ als Tausch“ (QA-Spaß 14.12.: „der ★ ist alles oder nichts“): every 3rd delivery round the ★ works goes
    // last, so the other works gets about 1 of 3 iron (sim/logistics.js yieldRound). Both ways cost, none loses all.
    prioYield: 3,
    resources: {
      // The lake in the middle of the ring (an oval from five rects), a pond in the east outside the ring.
      water: [[13, 11, 14, 5], [15, 10, 10, 1], [15, 16, 10, 1], [11, 12, 2, 3], [27, 12, 2, 3], [34, 6, 4, 3]],
      forest: [[23, 7, 2, 2], [15, 5, 2, 2], [2, 5, 3, 3], [34, 13, 3, 3], [27, 22, 3, 2], [12, 22, 3, 2]],
      ore: [[29, 10, 2, 2]], // south of the HQ on the east shore, one depot away
      coal: [[20, 4, 2, 2]], // west of the HQ on the north shore, one depot away
      // Chains C and D only outside the campaign (classic and endless use all chains).
      oil: [[36, 23, 2, 2]],
      copper: [[2, 22, 2, 2]],
    },
    where: {
      forest: 'links unter dem HQ und weiter links am Nordufer',
      chainB: 'Kohle liegt links vom HQ, Erz unter dem HQ am Ostufer. Je ein Depot reicht.',
      chainC: 'Die Ölquelle liegt rechts unten hinter dem letzten Pfad.',
      chainD: 'Kupfer liegt links unten. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es am Eis: am See vor dem HQ oder am Teich rechts hinter dem Pfad. Das Flakwerk braucht auch Eisen.',
    },
    wonTip: 'Der Frostsee hält. Deine Flak hat den Himmel frei geschossen.',
    campaign: {
      // v0.256 (ring round the lake): 0.95 – the main bot with ★ Vorrang 20 ♥ (plateau 0.86–0.98, cliff at 0.99 in W9/W10),
      // without ★ 6 ♥, a second smelter instead 4 ♥, always ★ flak and crossbows without flak lose (tests/bots-frost.js).
      hp: 0.97,
      // Kurs 2 (14.12., „Kapitel III länger“): 28 waves. The late waves ask the ★ question in turn – ground armour (the
      // iron to the foundry), air flocks (to the flak works), both at once, a swarm mass. Before, W15–W24 were plain
      // skeletons and cost the main bot nothing (tests/frost-late-try.mjs, BALANCE.md).
      late: [null, [['beetle', 10, 1.2, 4]], null, [['flyer', 28, 0.3, 6]], [['airship', 6, 3, 6], ['beetle', 8, 1.2, 4]], null,
        [['swarm', 50, 0.12, 8]], [['flyer', 32, 0.3, 4]], null, [['beetle', 14, 1.1, 4]], [['airship', 8, 2.5, 8]],
        [['flyer', 24, 0.3, 4], ['beetle', 10, 1.2, 6]], null],
      // Balance 09.12.: at 1.0 the main bot lost no ♥ after W9 and ended with 3.600 gold. 14.12. (28 waves): 2.5 cost the
      // main bot nothing; 3 → with grow 17 ♥ in 39 min (iron 7), crossbows lose W22, the fixed bot without new towers
      // falls to 3 ♥ in the W18 flock and loses W24; 3.5 → 13 ♥, 4 → 7 ♥ and Eisern loses.
      lateHp: 3,
      startTech: ['chainB', 'chainF'],
      // Air waves: flyers in tight flocks (one burst hits several), airships (armour 3) from wave 6.
      // Ernte 08.12. („Keine Welle ohne Wahl“, tests/choice-map.mjs): W8 the air (flak), W10 a beetle column instead of
      // airships (★ to the foundry: the iron goes to the ground), W12 air and armour at once (the ★ cannot serve both –
      // a mortar more), W13 a swarm mass (mortar, area). Nothing new built costs 8–14 ♥ in W8, W12 and W13.
      waves: [
        1, 2, { wave: 3, add: [['flyer', 4, 0.6, 6]] }, 4, { wave: 5, add: [['flyer', 6, 0.6, 8]] },
        { wave: 6, add: [['airship', 2, 4, 10]] }, 7, { wave: 8, add: [['flyer', 14, 0.3, 6], ['airship', 3, 4, 14]] }, 9,
        { wave: 10, add: [['beetle', 8, 1.2, 4]] }, { wave: 11, add: [['flyer', 20, 0.3, 4]] },
        { wave: 12, add: [['airship', 6, 3, 6], ['beetle', 8, 1.2, 4]] }, { wave: 13, add: [['swarm', 40, 0.12, 8]] },
        { wave: 14, add: [['flyer', 24, 0.3, 4], ['airship', 6, 3, 16]] },
        { wave: 15, add: [['colossus', 1, 1, 20], ['airship', 8, 3, 10]] },
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES],
      // Third star: at most 6 crossbows at any time – the air needs flak, the ground mortars.
      challenge: { kind: 'maxBuilt', type: 'crossbow', n: 6, plural: 'Armbrüste' },
      learn: [
        {
          id: 'flak', opens: ['gaswell', 'flakworks', 'flak'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          title: 'Neu: Kette F und Flak', icon: 'flak',
          text: 'Kette F ist frei. Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger, aber alle im Umkreis der Explosion.',
          tipHead: 'So geht’s:',
          tip: 'Flieger kürzen über den See ab (gestrichelte Linie). Eine Flak am Ufer trifft sie dort: Wo die Linie leuchtet, trifft deine Flak. Das Eisen brauchen auch deine Mörser.',
        },
        {
          // Probe Werk-Vorrang: opens with the flak works – from then on two factories want the short iron.
          id: 'frost', opens: [], when: { built: 'flakworks' }, locked: 'Kommt mit deinem ersten Flakwerk.',
          title: 'Frost: Eisen ist knapp', icon: 'flak',
          text: 'Im Frost braucht die Schmelze 2,5-mal so lange. Das Eisen reicht nicht für Gießerei und Flakwerk zugleich. Das Werk, das zuerst gebaut ist, bekommt es zuerst.',
          tipHead: 'So geht’s:',
          tip: 'Tippe ein Werk an und gib ihm ★ Vorrang: Es bekommt 2 von 3 Eisen. Die Wellen-Vorschau zeigt beide Wege mit ihren ♥, ein Tipp setzt den ★.',
        },
      ],
    },
  },
  // Map 12: one winter rule – the ice breaks. A frozen river splits the map; the ore lies on the far bank. Until wave 7
  // the network reaches over the ice (two depots). After wave 7 the ice breaks (sim/thaw.js): only the bridges in
  // the north and the south lead over the water. The player decides when to pay for the long way – before the thaw
  // (while gold is short) or after it (while the mortars run dry). Beetles need mortars: iron is the stake.
  eisgang: {
    name: 'Eisgang',
    blurb: 'Dein HQ steht im Knie eines gefrorenen Flusses. Dein Netz reicht über das Eis. Nach Welle 7 bricht es – dann zählen nur die zwei Brücken.',
    idea: 'Neu: Das Eis bricht',
    biome: 'winter',
    cols: 40,
    rows: 26,
    thaw: 7, // the ice carries until this wave is over (sim/thaw.js)
    // Probe „Sperrfeuer“ (09.12.): flyers dodge bolts until a flak hit makes them tumble (CONFIG.combat.dodge). Measured
    // BRIDGE_E 12 → 15 ♥, without flak W20 → W16. Not on Frostsee: there the frost starves the flak until W10.
    dodge: true,
    // SL 1.1 Punkt 7 (08.12.): its own face – a river knee. The river comes down from the north edge and turns west at
    // the knee; the HQ stands inside the knee. The road follows the far bank (Uferstraße: east bank down, south bank
    // west), turns south before the west bank and comes back east as a loop through the south land to the gate.
    path: [[41, 2], [26, 2], [26, 14], [10, 14], [10, 22], [36, 22], [36, 26]],
    // Luftweg: flyers follow the river down the north arm and along the west arm, then cut over the loop to the gate.
    // The flak belongs on the bank inside the knee, not at the far loop.
    airway: [[41, 2], [25, 2], [25, 12], [14, 12], [36, 26]],
    hq: { col: 11, row: 8 },
    camera: { col: 19, row: 12 },
    resources: {
      // North arm (columns 24–25) and west arm (rows 12–13), 2 tiles wide; the knee at (24–25, 12–13).
      water: [[24, 0, 2, 14], [0, 12, 24, 2]],
      // Two bridges, both far from the HQ: at the top of the north arm (to the east bank and its ore) and at the west end
      // of the west arm (back to the west bank after the thaw).
      bridge: [[24, 0, 2, 2], [0, 12, 2, 2]],
      forest: [[9, 5, 3, 2], [15, 10, 2, 2], [4, 5, 3, 2], [19, 5, 2, 2], [28, 17, 3, 2], [3, 22, 3, 2], [33, 9, 2, 2]],
      coal: [[7, 9, 2, 2]], // inside the knee, beside the HQ
      ore: [[6, 16, 2, 2], [27, 3, 2, 2]], // only beyond the river: on the west bank (over the ice) and the east bank
      oil: [[20, 24, 2, 2]],
      copper: [[3, 2, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ',
      chainB: 'Kohle liegt links vom HQ. Erz gibt es nur am anderen Ufer: über das Eis am Westufer oder über die Brücke oben am Ostufer.',
      chainC: 'Die Ölquelle liegt ganz unten, südlich der Schleife.',
      chainD: 'Kupfer liegt links oben. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es am Eis: eine Gasbohrung am Ufer neben dem HQ reicht.',
    },
    wonTip: 'Das Eis ist weg, dein Nachschub fließt über die Brücken.',
    campaign: {
      // Own face 08.12.: the knee keeps the HQ far from the roads (only the bank line reaches them). The middle is the
      // narrow part (the bank line and the way to the bridge cost gold before the flak), the full bank line then holds
      // the late waves easily – so a low start and a steep late ramp. BRIDGE_E: hp 0.7 → 16 ♥, 0.75 → 13 ♥,
      // 0.8 → 10 ♥, 0.9 loses W12; lateHp 1.3 costs nothing late, 2.2 → 14 → 12 ♥ (flak 24 damage per gold), 3.5 loses.
      hp: 0.75,
      // Kurs 2 (14.12., „Kapitel III länger“): 27 waves. The late waves change between the two things the north bridge
      // feeds – armour columns (mortar shells) and flocks along the river (flak, Sperrfeuer) – then both at once. Before,
      // W16–W25 were only flocks and airships (chapter skeleton) – now beetles, a swarm and both at once ask for mortars too.
      // QA-Spaß 14.12. („die neuen Wellen fragen nichts“: ab W21 nichts gebaut, mit 9 ♥ gewonnen, 3.159 Gold übrig): W22–W26
      // change between heavy beetle columns (mortars) and big air fleets (flak). tests/late-idle-try.mjs: BRIDGE_E to W21,
      // then no build → falls W26; the same bot with grow (towers for the saved gold) holds 15 ♥. Easy forgives (24 ♥).
      // Measured: a ground wave mixed into the last air wave dried the flak of a weaker net at once (16 → 0 ♥) – kept apart.
      // QA-SOFORT 14.12. (W26 „von 15 ♥ auf 0 in einer Welle“, no build saved it): W26 6 airships and 20 flyers (was 12/36).
      // From the QA state (BRIDGE_E to W21, then saved): +6 sawmills +4 workshops at W23 and the rest as upgrades 7 ♥,
      // plus coal and a flak works 9 ♥; without a build W26 still falls (tests/late-air.test.js).
      late: [null, [['beetle', 5, 1.4, 4]], null, [['flyer', 28, 0.3, 6]], [['airship', 4, 3, 6]], null,
        [['swarm', 30, 0.12, 8]], [['flyer', 32, 0.3, 4], ['beetle', 12, 1.2, 6]], [['beetle', 16, 1, 4]],
        [['airship', 10, 2.2, 8], ['flyer', 32, 0.3, 4]], [['beetle', 18, 1, 4], ['swarm', 30, 0.12, 8]],
        [['airship', 6, 2.8, 8], ['flyer', 20, 0.3, 4]]],
      // Probe „Sperrfeuer“ (09.12.): flak and crossbows together hold the late flocks easily (2.2: 15 → 15 ♥ late), so the
      // late ramp rose to 2.55. 14.12. (27 waves, tests/late-map-try.mjs, arsenal-moment.test.js): 2.42 → BRIDGE_E 11 ♥ in
      // 41 min (late −4, with new towers 15 ♥), early calls with Arsenal 10 ♥, with Umschlag lost W26 – the Arsenal's
      // moment holds. Narrow: 2.4 → late only −1 (late-air.test.js wants ≥ 2), 2.44 → the Arsenal falls too (W26);
      // heavier beetle columns (8/12/10) broke the Arsenal from 2.25.
      lateHp: 2.42,
      startTech: ['chainB', 'chainF'],
      // Ground waves with beetles (armour: mortars need iron from the far bank), flyers and airships for the flak.
      // Luftweg 05.12.: the air takes the short way down the river and passes only the towers on the bank, so there is
      // far less of it (W4 4 → 2, W7 6 → 3, W12 36 → 12 flyers, W14 16 → 4 airships). The first airship comes in W11,
      // after the thaw: then the flak on the bank needs the iron from the north bridge.
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 2, 0.6, 6]] }, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6,
        { wave: 7, add: [['beetle', 3, 2.4, 8], ['flyer', 3, 0.5, 6]] }, 8, { wave: 9, add: [['beetle', 4, 2.2, 8]] },
        // Balance 06.12.: W10 was a cliff right after the thaw (36 runners 0.6 s apart) – the bridge way lost there.
        // Now 28 runners 0.75 s apart + 3 beetles: the bridge way holds with few ♥, the plan before the thaw stays better.
        // ease: a planned breather after the map event (the only dip in a wave plan, test campaign-maps).
        { wave: 8, add: [['beetle', 3, 2.4, 8]], ease: true }, { wave: 11, add: [['airship', 1, 4, 10]] }, { wave: 12, add: [['beetle', 5, 2, 8], ['flyer', 12, 0.25, 6]] },
        13, { wave: 14, add: [['airship', 4, 3, 10], ['beetle', 5, 2, 12]] },
        { wave: 15, add: [['colossus', 1, 1, 20], ['beetle', 6, 2, 8], ['airship', 2, 4, 14]] },
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES],
      // Third star: few depots – one line along the bank and one way to the bridge (bot: 3 over the ice, 7 to the bridge, 4 on the bank).
      challenge: { kind: 'maxBuilt', type: 'depot', n: 14, plural: 'Depots' },
      learn: [
        {
          // Opens nothing: the card explains the ice when the network starts to grow.
          id: 'ice', opens: [], when: { built: 'depot' }, locked: 'Kommt mit deinem ersten Depot.',
          title: 'Neu: Das Eis bricht', icon: 'depot',
          text: 'Der Fluss ist gefroren: Dein Netz reicht über das Eis. Nach Welle 7 bricht das Eis. Dann führen nur die zwei Brücken ans andere Ufer.',
          tipHead: 'So geht’s:',
          tip: 'Hol das Erz zuerst über das Eis. Baue vor dem Eisgang einen Weg über eine Brücke.',
        },
        {
          id: 'flak', opens: ['gaswell', 'flakworks', 'flak'], when: { after: 3 }, locked: 'Kommt nach Welle 3.',
          // Probe „Sperrfeuer“ (09.12.): the card names the rule before the first flyers (W4).
          title: 'Kette F und Trudeln', icon: 'flak',
          text: 'Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger. Hier weichen Flieger aus: Jeder zweite Bolzen fliegt vorbei. Nach einem Flak-Treffer trudeln sie 3 s. Dann trifft jeder Bolzen.',
          tipHead: 'So geht’s:',
          tip: 'Flieger folgen dem Fluss (gestrichelte Linie). Stelle die Flak an das Ufer im Knie. Auch die Flak braucht Eisen: Ohne Weg über eine Brücke steht sie nach dem Eisgang still.',
        },
      ],
    },
  },
  // Map 13: no new rule – the building blocks of chapters II and III meet. A glacier (slope, map 6) lies between the
  // HQ and the ore; saboteurs (map 9) cut links beside the road from wave 7; flyers and airships need the flak (chain F,
  // map 11); beetles need mortars. Iron is the stake: mortars, flak shells and the ice crossing all hang on the ore.
  // SL 1.1 Punkt 7 (08.12.): its own face – the road runs round the glacier like an Ω. It climbs the east flank, crosses
  // the ice at the top and comes down the west flank past the HQ to the gate. The HQ stands in the forefield below the
  // snout (meltwater lake). The ore lies in a pocket high on the east flank, where the road passes four times. Two ways
  // there: over the ice (slow, safe) or along the narrow flat strip between the ice and the east road (fast, but every
  // link there is in reach of a saboteur – and the saboteurs climb the east flank first).
  gletscher: {
    name: 'Gletscher',
    blurb: 'Die Straße führt rund um einen Gletscher. Dein HQ steht unter der Zunge, das Erz liegt oben am Ostrand.',
    idea: 'Gletscher und Saboteure',
    biome: 'winter',
    cols: 40,
    rows: 26,
    // Die Tasche wird leer (14.12., Kurs „Karten länger und tiefer“; before: no ♥ lost from W9 to W21): only ore runs
    // dry (sim/reserves.js, map 8). 37 per tile grows with the late waves (config.js) to 80: the pocket (4 tiles) is
    // empty around W16; the big vein on the north edge (9 tiles) lasts to the end. tests/glacier-mid-try.mjs: ice +
    // north 12 ♥, edge + north 7 ♥, both without the vein L18.
    deplete: { ore: 37 },
    // The glacier: columns 15–25, rows 0–12, flowing south. Column 14 (west) and column 26 (east) are the flat strips
    // between the ice and the road.
    slopes: [[15, 0, 11, 13]],
    // QA-Spaß 15.12. („Die Szenerie zeigt den Weg“): marker poles with a pennant mark the safe way over the ice – from
    // the snout up the glacier, past the pocket and over the top road to the vein on the north edge (the way of the
    // lesson cards). QA 15.12. (SOFORT): every pole is a depot tile, each within a depot radius (3) of the one before –
    // from the first depot by the lake (20,15) up the ice to 22,10, then a fork: east to the pocket (24,8, the main
    // bot's way), north to the vein (22,7, 22,4). The Kettenplan follows the poles (sim/chainplan.js). A building on a
    // pole hides it.
    trail: [[20, 15], [20, 12], [22, 10], [24, 8], [22, 7], [22, 4]],
    path: [[40, 21], [27, 21], [27, 9], [29, 9], [29, 3], [13, 3], [13, 21], [-1, 21]],
    // Luftweg: flyers and airships fly straight over the forefield below the snout – past the HQ, not round the ice.
    // (Two rows further south they miss the corner crossbows: the main bot lost W16, 08.12.)
    airway: [[40, 21], [-1, 21]],
    // Sperrfeuer (Spaß-Tor bleibt, CEO 12.12.; third map after Eisgang and Nordlager): flyers dodge bolts until a flak
    // hit. Measured (tests/dodge-try.mjs): without flak the line falls W16 (before W20), flak by the west road W16;
    // the main bot needs its two flak before the twelve flyers of W12 (ICE_G 12 ♥, strip 9 ♥).
    dodge: true,
    hq: { col: 17, row: 17 }, // nearer the west corner: the first towers reach the west road without a depot
    camera: { col: 20, row: 13 },
    resources: {
      water: [[17, 13, 7, 2]], // the meltwater lake below the snout
      forest: [[15, 16, 2, 2], [17, 21, 2, 2], [23, 19, 2, 2], [4, 12, 3, 2], [33, 13, 3, 2], [8, 23, 3, 2], [32, 5, 2, 2]],
      coal: [[21, 16, 2, 2]], // beside the HQ
      // The pocket high on the east flank (columns 26–28, rows 4–8, between the ice and the road), then the vein on the
      // north edge beyond the top road (over the ice: 2 depots; along the east edge: 3, next to the road).
      ore: [[26, 5, 2, 2], [19, 0, 3, 3]],
      oil: [[35, 23, 2, 2]],
      copper: [[3, 3, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ',
      chainB: 'Kohle liegt rechts neben dem HQ. Erz liegt oben am Ostrand des Gletschers: über das Eis oder am Rand entlang. Später am Nordrand.',
      chainC: 'Die Ölquelle liegt rechts unten, jenseits der Straße.',
      chainD: 'Kupfer liegt links oben, jenseits der Straße. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es am Schmelzsee unter der Gletscherzunge.',
    },
    wonTip: 'Der Gletscher hält. Dein Erz kam aus der Tasche am Ostrand und dann vom Nordrand.',
    campaign: {
      // Own face 08.12. (Ω round the glacier): kept from the old shape.
      hp: 1.02, // CEO 05.12.: ranks + Verbund everywhere, 0.85 × 1.2 (bot measurement)
      // Own face 08.12.: lateHp 1.3–1.6 cost the main bot nothing after W9; 2.0 → ICE_G 13 ♥, strip 9 ♥; 2.4 → 5 ♥, strip loses.
      lateHp: 2.0,
      startTech: ['chainB', 'chainF'],
      // Beetles (armour: mortars), flyers and airships (flak), saboteurs from wave 7 (they cut the links on the east
      // strip). The air flies straight over the forefield; without flak the main bot loses in the late Staffeln (W20).
      waves: [
        1, 2, { wave: 3, add: [['flyer', 2, 1, 6]] }, 4, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6,
        { wave: 7, add: [['saboteur', 3, 2.5, 4]] }, { wave: 8, add: [['flyer', 6, 0.8, 6], ['beetle', 3, 2.4, 10]] },
        { wave: 9, add: [['saboteur', 4, 2.2, 2]] }, { wave: 10, add: [['airship', 2, 4, 10]] },
        { wave: 11, add: [['saboteur', 5, 2, 6], ['beetle', 4, 2.2, 8]] }, { wave: 12, add: [['flyer', 12, 0.4, 4], ['airship', 2, 4, 12]] },
        { wave: 13, add: [['saboteur', 6, 1.8, 4]] }, { wave: 14, add: [['airship', 4, 3, 10], ['beetle', 5, 2, 12]] },
        { wave: 15, add: [['colossus', 1, 1, 20], ['saboteur', 4, 2, 10], ['airship', 3, 3, 16]] },
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES],
      // Third star: few depots – one way to the ore, not two (ice or strip: 5 depots, plus 4 for the two corners, plus 2
      // over the ice to the north vein; the edge needs 3 there).
      challenge: { kind: 'maxBuilt', type: 'depot', n: 11, plural: 'Depots' },
      learn: [
        {
          id: 'glacier', opens: [], when: { built: 'crossbow' }, slopeFlash: true, locked: 'Kommt mit deiner ersten Armbrust.',
          title: 'Gletscher', icon: 'depot',
          text: 'Auf dem Gletscher laufen Träger 40 % langsamer; Verbindungen schaffen 40 % weniger. Das Erz liegt oben am Ostrand.',
          tipHead: 'So geht’s:',
          tip: 'Zwei Wege: über das Eis an den Stangen entlang (sicher, langsam; tippe auf eine Stange) oder am Rand neben der Straße (schnell, aber Saboteure).',
        },
        {
          id: 'flak', opens: ['gaswell', 'flakworks', 'flak'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          // Sperrfeuer (12.12.): the card names the rule before the twelve flyers of W12.
          title: 'Kette F und Trudeln', icon: 'flak',
          text: 'Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger. Hier weichen Flieger aus: Jeder zweite Bolzen fliegt vorbei. Nach einem Flak-Treffer trudeln sie 3 s. Dann trifft jeder Bolzen.',
          tipHead: 'So geht’s:',
          tip: 'Flieger fliegen gerade über das Vorfeld unter dem Gletscher (gestrichelte Linie). Stelle zwei Flak vor Welle 12 dorthin. Auch die Flak braucht Eisen aus der Tasche am Ostrand.',
        },
        {
          id: 'saboteur', opens: [], when: { after: 6 }, locked: 'Kommt nach Welle 6.',
          title: 'Saboteure am Ostrand', icon: 'saboteur',
          text: 'Saboteure bleiben an der ersten Depot-Verbindung nahe am Pfad stehen und kappen sie für 50 s. Liegt eine Verbindung nahe am Pfad, zeigt ein violetter Ring vorher, welche. Stelle Türme an der Kreuzung auf Ziel „Netz“.',
          tipHead: 'So geht’s:',
          tip: 'Ein Weg am Ostrand braucht Türme an der Ostecke. Über den Gletscher bist du sicher.',
        },
        {
          // Die Tasche wird leer (14.12.): the bots mine the pocket from W8; it is empty around W16.
          // QA-Spaß 14.12. (5/10: „ich folge, ich plane nicht“): the card names the choice, not the recipe; the forecast
          // line is live from the player's own mines (`live`, sim/reserves.js stageReserve).
          id: 'ore', opens: [], when: { after: 10 }, locked: 'Kommt nach Welle 10.', live: 'reserve',
          title: 'Die Tasche wird leer', icon: 'mine',
          text: 'Das Erz in der Tasche am Ostrand ist endlich. Oben am Nordrand, jenseits der Straße, liegt eine große Erzader. Ohne Erz fehlen dir Granaten und Schrapnell.',
          tipHead: 'Wann?',
          tip: 'Die Ader ist groß, aber weit: zwei Depots über das Eis, zwei Minen. Bevor in Welle 12 die 12 Flieger kommen: Was baust du zuerst – die Flak oder den Weg zur Ader?',
        },
      ],
    },
  },
  // Map 14: no new rule – the camp moves. Fields run dry (map 8, sim/reserves.js) and a second, small HQ stands in
  // the east (Vorposten, map 9). The fields at the HQ are small and run dry around wave 6; the big ones lie at the
  // Vorposten, which the enemies pass first. The player decides: move the defence east (bots: 20 lives), or feed the
  // long bend at the HQ over a chain of 5 depots across two lanes – saboteurs (map 9) cut it from wave 9 (bots: lost).
  // Gas (chain F) never runs dry: at the frozen lake in the north and at a pond beside the HQ.
  nordlager: {
    name: 'Nordlager',
    blurb: 'Am HQ sind die Felder klein und bald leer. Die großen Vorkommen liegen beim Vorposten im Nordosten.',
    idea: 'Das Lager zieht um',
    biome: 'winter',
    cols: 40,
    rows: 26,
    // Units per tile of a field (sim/reserves.js); gas from the ice never runs dry.
    // Der letzte Wald (14.12.): forest 40 → 30 – the camp forests run dry in the late waves (W13 north, W22 south), the
    // big forest south of the bend is the third camp (tests/nord-mid-try.mjs: 0.75 of 40 – with it 12 ♥, without L25).
    deplete: { forest: 30, ore: 45, coal: 45 },
    // Enemies enter in the north-east, pass the Vorposten on one lane (column 25), then wind around the HQ (row 18,
    // column 14, row 9, column 5): the long part of the path lies at the HQ, the big fields at the Vorposten.
    path: [[41, 1], [36, 1], [36, 4], [25, 4], [25, 18], [14, 18], [14, 9], [5, 9], [5, 22], [-1, 22]],
    // Luftweg (CEO-Ja 05.12.): flyers and airships pass the Vorposten on column 25 like the ground, then cut straight
    // to the west gate – the long loop around the HQ never sees them. The flak moves with the camp: on column 25
    // (bots: flak at the Vorposten lane 18 ♥, at the entry 10 ♥, no flak 10 ♥).
    airway: [[41, 1], [36, 1], [36, 4], [25, 4], [25, 18], [-1, 22]],
    // Sperrfeuer (Spaß-Tor bleibt, CEO 12.12.; second map after Eisgang): flyers dodge bolts until a flak hit. Measured
    // (tests/dodge-try.mjs): without the flak the line falls W22 (before 10 ♥), the entry plan CORNER_N 20 → 3 ♥ – the
    // Luftweg lesson holds again; the main bot needs its first flak before W12 (EAST_N 20 → 14 ♥).
    dodge: true,
    hq: { col: 10, row: 11 },
    outpost: { col: 29, row: 10 },
    camera: { col: 18, row: 12 },
    resources: {
      water: [[13, 0, 4, 4], [6, 16, 2, 2], [29, 14, 2, 1]], // the frozen lake in the north, ponds at both camps
      // At the HQ: small fields (dry around wave 6). At the Vorposten (inside the loop of columns 25 and 34): big ones.
      forest: [[7, 13, 2, 2], [2, 11, 2, 1], [27, 6, 3, 3], [29, 17, 4, 2], [18, 20, 4, 3]],
      ore: [[10, 18, 2, 1], [26, 13, 3, 2]],
      coal: [[6, 19, 2, 1], [31, 13, 2, 2]],
      // Chains C and D only outside the campaign.
      oil: [[37, 15, 2, 2]],
      copper: [[1, 1, 2, 2]],
    },
    where: {
      forest: 'klein am HQ, groß beim Vorposten, der letzte große Wald südlich der Biegung',
      chainB: 'Wenig Erz und Kohle am HQ. Die großen Felder liegen beim Vorposten.',
      chainC: 'Die Ölquelle liegt rechts außen am Eingang.',
      chainD: 'Kupfer liegt links oben. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es an den Teichen bei HQ und Vorposten und am See im Norden. Es versiegt nicht.',
    },
    wonTip: 'Das Lager ist umgezogen. Der Vorposten hält die Front.',
    campaign: {
      // Low: the economy is split in two camps, and the HQ fields run dry (bots: tests/bots-nord.js).
      hp: 0.76, // CEO 05.12.: ranks + Verbund everywhere, 0.7 × 1.086 (bots: from 0.78 the camp bot bleeds)
      // Meisterstufe (Spaß-Tor bleibt, CEO 12.12.; second map after Polarnacht): the gold sink without new land. Balance
      // 09.12.: from W12 the late waves cost nothing, ~2.500 gold lay idle. Measured 12.12. with Sperrfeuer: lateHp 1.3 –
      // tier 3 (hard or wide line) 14 ♥, „no tier 3“ L25 (see below), entry flak L25, no flak L20, Eisern 4 ♥;
      // 1.6 the main bot loses W25. (Before Sperrfeuer the entry plan won at 1.2 – the Luftweg lesson did not carry.)
      // QA SOFORT 12.12.: at 1.3 the bot WITH the research but without buying tier 3 won (14 ♥, 2.528 gold idle) – the
      // old „no tier 3“ row only lost through the earlier Doppelschicht (now out of the list). tests/nord-master-try.mjs:
      // 1.7 – hard line 14 ♥ (up to 1.9), Eisern 4 ♥, with the Gletscher delivery 12 ♥; no tier 3 and wide line L25.
      // 1.6: no tier 3 still won (5 ♥).
      // Kurs 2 (15.12., tests/late-map-try.mjs, BALANCE.md): 28 waves measured, not built – the lane kills every late
      // wave, only the HP ramp counts, so every line falls in W26–W28 at once (or at 1.3 the „no last forest“ lesson
      // falls only in W26). Stays at 25 waves.
      lateHp: 1.7,
      // v0.237: the late waves bring airships over the camp lane (crossbows scratch them – the flak pays)
      late: [null, [['airship', 5, 2.5, 8]], null, [['airship', 7, 2.2, 8]], null, [['airship', 9, 2, 8]], null, [['airship', 10, 1.8, 8]], null, null],
      startTech: ['chainB', 'chainF'],
      // Flyers (flak), beetles (mortars), saboteurs from wave 9 (they cut the chain between both camps).
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 5, 0.6, 6]] }, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6,
        { wave: 7, add: [['flyer', 8, 0.5, 6], ['beetle', 3, 2.4, 8]] }, 8, { wave: 9, add: [['saboteur', 3, 2.5, 4]] },
        { wave: 10, add: [['airship', 3, 4, 10]] }, { wave: 11, add: [['saboteur', 4, 2.2, 4], ['beetle', 4, 2.2, 8]] },
        { wave: 12, add: [['flyer', 14, 0.3, 6], ['airship', 2, 4, 12]] }, { wave: 13, add: [['saboteur', 5, 2, 4]] },
        { wave: 14, add: [['airship', 4, 3, 10], ['beetle', 5, 2, 12]] },
        { wave: 15, add: [['colossus', 1, 1, 20], ['saboteur', 4, 2, 10], ['airship', 3, 3, 16]] },
      ],
      // QA SOFORT 12.12.: no Doppelschicht here – it empties the camp forest earlier, and with lateHp 1.7 every bot with
      // it lost W25, with or without tier 3 (tests/nord-master-try.mjs). A trap, not a choice: the finale asks for tier 3.
      tech: ['depot2', 'service', 'ammoEff', 'reserve', 'masterwork', ...SWITCHES],
      // Third star: few depots – move the camp instead of a long chain between both. 14.12.: 9 (the move to the last
      // forest takes three depots past the bend; the chain between both camps takes 11).
      challenge: { kind: 'maxBuilt', type: 'depot', n: 9, plural: 'Depots' },
      learn: [
        {
          id: 'camp', opens: [], when: { built: 'sawmill' }, locked: 'Kommt mit deinem ersten Sägewerk.',
          title: 'Das Lager zieht um', icon: 'sawmill',
          text: 'Die Felder am HQ sind klein und bald leer. Die großen Felder liegen beim Vorposten. Dort kommen die Gegner zuerst vorbei.',
          tipHead: 'So geht’s:',
          tip: 'Zieh mit deiner Verteidigung zum Vorposten. Eine Depot-Kette zum HQ ist lang, und ab Welle 9 kappen Saboteure sie.',
        },
        {
          id: 'flak', opens: ['gaswell', 'flakworks', 'flak'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          // Sperrfeuer (12.12.): the card names the rule before the first flyers (W4).
          title: 'Kette F und Trudeln', icon: 'flak',
          text: 'Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger. Hier weichen Flieger aus: Jeder zweite Bolzen fliegt vorbei. Nach einem Flak-Treffer trudeln sie 3 s. Dann trifft jeder Bolzen.',
          tipHead: 'So geht’s:',
          tip: 'Flieger fliegen nicht um das HQ (gestrichelte Linie). Stelle die Flak vor Welle 12 an die Gasse beim Vorposten, neben deine Armbrüste: Dort liegt das Eisen, und Gas versiegt nicht.',
        },
        {
          id: 'saboteur', opens: [], when: { after: 8 }, locked: 'Kommt nach Welle 8.',
          title: 'Saboteure', icon: 'saboteur',
          text: 'Saboteure bleiben an der ersten Depot-Verbindung nahe am Pfad stehen und kappen sie für 50 s. Liegt eine Verbindung nahe am Pfad, zeigt ein violetter Ring vorher, welche. Stelle Türme an der Kreuzung auf Ziel „Netz“.',
          tipHead: 'So geht’s:',
          tip: 'Eine Kette zwischen den Lagern braucht Türme an den Kreuzungen. Volle Magazine überbrücken den Schnitt.',
        },
        {
          // Meisterstufe (12.12.): the late waves need tier 3 – the card comes before the ramp (W14).
          id: 'master', opens: [], when: { after: 10 }, locked: 'Kommt nach Welle 10.',
          title: 'Meisterstufe', icon: 'lab',
          text: 'Neu im Nordlager: Erforsche im Labor die Meisterstufe. Dann darf jeder Turm eine Ausbaulinie auf Stufe 3 bringen. Das kostet viel Gold, aber dein Gold liegt sonst still.',
          tipHead: 'So geht’s:',
          tip: 'Ab Welle 15 haben die Gegner mehr Lebenspunkte. Ohne Stufe 3 fällt die Linie in Welle 25, auch mit viel Gold. Bring zuerst die Türme an der Gasse auf Stufe 3. Wähle die Linie, die hart trifft (Scharfschütze, Großkaliber).',
        },
        {
          // Der letzte Wald (14.12., Kurs „Karten länger und tiefer“): forest 30 – the camp forests run dry (bot: W15 north,
          // W21 south). The big forest south of the bend is the third camp. Without it the main bot loses W25.
          id: 'wood', opens: [], when: { after: 12 }, locked: 'Kommt nach Welle 12.',
          title: 'Der letzte Wald', icon: 'sawmill',
          text: 'Auch die Wälder am Vorposten werden leer. Südlich der Biegung liegt der letzte große Wald. Ohne sein Holz fehlen dir in den letzten Wellen die Bolzen.',
          tipHead: 'So geht’s:',
          tip: 'Bau vor Welle 20 drei Depots an der Ecke des Pfads vorbei und zwei Sägewerke an den Wald. Die Zahl am Feld zeigt, wie viel Holz noch liegt.',
        },
      ],
    },
  },
  // Map 15, finale of chapter III: no new rule – two fronts (map 5, map 10) on both banks of a frozen fjord (map 12).
  // Own face (SL 1.1 Punkt 7, 08.12.; before: two serpentines like the Hafenfestung): the fjord runs from north to south
  // through the middle of the map. Both fronts hug it in opposite directions – the west front comes down the west shore,
  // the east front goes up the east shore – then each turns into its own bank in a hook to its gate. The east front is
  // the west front turned by 180° (equal length). The HQ stands in the north-west with wood and coal, a Vorposten (map 9)
  // in the south-east with wood; the ore lies only on the east shore, opposite the HQ. Until wave 8 two depots reach it
  // over the ice; then only the bridge in the middle of the fjord leads over. Every chain over the fjord crosses both
  // shore lanes: from wave 9 saboteurs cut the first crossing they meet (tests/bots-polar.js).
  // The shore strips (columns 18 and 21) lie between lane and ice: a mortar there reaches both fronts.
  polarnacht: {
    name: 'Polarnacht',
    blurb: 'Das Finale der Winterfront: Ein Fjord teilt das Land. Beide Fronten laufen an seinen Ufern entlang, in entgegengesetzter Richtung. Nach Welle 8 bricht das Eis – dann führt nur die Brücke in der Mitte hinüber.',
    idea: 'Zwei Fronten am Fjord',
    biome: 'winter',
    cols: 40,
    rows: 26,
    thaw: 8, // the ice carries until this wave is over (sim/thaw.js)
    coldOil: 2, // Probe „Feuer am Osttor“, Stufe 2 (QA 13.12.): a new pump runs after 2 whole waves (sim/coldoil.js)
    // West front: down from the north, east along row 2, down the west shore (column 17), west along row 23, a hook
    // through the west (column 3, row 15, column 13) and out along row 9 to the west gate. East front = the same turned
    // by 180° ((x, y) → (39 − x, 25 − y)): up the east shore (column 22), out along row 16 to the east gate.
    path: [[6, -1], [6, 2], [17, 2], [17, 23], [3, 23], [3, 15], [13, 15], [13, 9], [-1, 9]],
    fronts: [[[33, 26], [33, 23], [22, 23], [22, 2], [36, 2], [36, 10], [26, 10], [26, 16], [40, 16]]],
    // Luftweg: flyers and airships come down the fjord from the north to the bridge and cut over the west bank to the
    // west gate. The lane towers miss them: the flak stands at the shores (bots: 3 flak on the strips and at the bend
    // 11 ♥ and 21 damage per gold; flak by the camps loses W14; turning at row 19 needed 6 flak for 13 damage per gold).
    airway: [[19, -1], [19, 11], [-1, 9]],
    hq: { col: 14, row: 4 }, // near the west shore: one depot reaches the ice
    outpost: { col: 24, row: 19 },
    gateNames: ['Westtor', 'Osttor'],
    camera: { col: 20, row: 12, rows: [2, 22] },
    piers: [
      { name: 'Westfront', short: 'West', label: [10.5, 0.8] },
      { name: 'Ostfront', short: 'Ost', label: [29.5, 24.8] },
    ],
    resources: {
      // The fjord (columns 19–20) splits the map; the only bridge stands in its middle (rows 12–13).
      water: [[19, 0, 2, 26]],
      bridge: [[19, 12, 2, 2]],
      // West bank: wood and coal at the HQ. East bank: ore on the shore opposite the HQ, wood at the Vorposten, a small
      // coal field in the east pocket (each bank alone).
      forest: [[13, 7, 2, 2], [2, 4, 3, 2], [8, 18, 3, 2], [30, 6, 2, 2], [27, 18, 2, 2], [33, 20, 3, 2]],
      coal: [[10, 5, 2, 2], [36, 12, 2, 2]],
      ore: [[23, 6, 2, 2]], // one depot from the ice depot (21,6)
      // Chain D only outside the campaign. Probe „Feuer am Osttor“ (13.12.): chain C is open in the campaign, a small
      // oil field lies at the east gate (24–25, 13–14), next to the bend where the late colossus falls.
      oil: [[8, 11, 2, 2], [24, 13, 2, 2]],
      copper: [[29, 12, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ und neben dem Vorposten',
      chainB: 'Erz liegt nur am Ostufer, gegenüber vom HQ. Kohle liegt am HQ und klein rechts im Osten. Nach dem Eisgang braucht das HQ die Brücke.',
      chainC: 'Öl liegt am Osttor, neben dem Pfad, und links im Westen zwischen den Pfaden.',
      chainD: 'Kupfer liegt rechts im Osten, zwischen den Pfaden. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es am Fjord, an beiden Ufern. Das Flakwerk braucht auch Eisen.',
    },
    wonTip: 'Die Polarnacht ist vorbei. Beide Ufer halten – Kapitel III ist gewonnen.',
    campaign: {
      // Luftweg 05.12.: 0.86 → 0.82, saboteurs 06.12.: 0.82 → 0.78. Own face 08.12.: unchanged (main bot 11 ♥, 35 min).
      hp: 0.78,
      // Own face 08.12.: 1.3 costs the main bot nothing after W13; 1.5 → 11 ♥ (airships W18; with the Granat-Werk 9 ♥);
      // 1.6 with the Granat-Werk 6 ♥; 1.8 → 2 ♥, 2.0 loses the boss.
      // Probe „Meisterstufe im Finale“ (09.12., Balance „das Gold hat einen Zweck“): tier 3 opens here, late HP 1.5 → 1.8.
      // Main bot (tests/polarnacht.test.js): tier 3 on the heavy line 9 ♥; no tier 3 loses W25 with ~1.150 gold idle;
      // tier 3 on the wide line (Bolzenhagel, Sperrfeuer) loses W25 too – two armoured colossi need hard hits.
      // No map rule Sperrfeuer here (measured 12.12., tests/dodge-try.mjs): the flak is already decisive (flak by the
      // camps L13), and the dodging only bites the few flyers of W3/W7 before a flak can stand – main bot 9 → 6 ♥,
      // flak earlier in the plan L22. It would punish without a choice.
      lateHp: 1.8,
      // Probe „Feuer am Osttor“ (13.12., Mauritz 07.12.: „nie Flammenwerfer“, Kapitel III „wirklich volle lange Ketten“):
      // without tier 3 the second colossus of W25 falls at the east gate and its 12 swarms run through (all lost lives
      // of W25). One fire chain there (depot, pump, refinery, flamer ≈ 220 gold, built from W21) catches the brood:
      // no tier 3 L25 → 7 ♥, wide line L25 → 7 ♥, hard line 9 ♥ (tests/polarnacht.test.js, bots-polar.js fireAt).
      startTech: ['chainB', 'chainF', 'chainC'],
      // Ground groups split over both fronts (waves.js routeOf); the air takes the Luftweg over the fjord. Beetles need
      // mortars (iron), flyers and airships the flak (iron and gas). Luftweg 05.12.: the air takes the short way, so
      // fewer flyers and airships (W3 6 → 2, W7 10 → 3, W11 16 → 8, W12 6 → 3, W13 16 → 8, W14 5 → 3, W15 6 → 3), and
      // the first airships come in W12, not W10: after the thaw the flakworks needs the bridge for its iron.
      // Saboteurs (06.12., net enemy of map 9, CEO-Ja): from wave 9, after the thaw. Every link from the HQ to the west
      // shore crosses the west lane; the saboteurs cut the first crossing they meet. Own face 08.12.: one crossing loses
      // W13–W14, two crossings 11 ♥ (tests/bots-polar.js).
      waves: [
        1, 2, { wave: 3, add: [['flyer', 2, 0.6, 6]] }, 4, { wave: 5, add: [['beetle', 4, 2.4, 10]] }, 6,
        { wave: 7, add: [['flyer', 3, 0.5, 6], ['beetle', 4, 2.4, 8]] }, 8,
        { wave: 9, add: [['beetle', 6, 2.2, 8], ['saboteur', 1, 2.5, 4]] },
        10, { wave: 11, add: [['flyer', 8, 0.3, 4], ['beetle', 6, 2, 10], ['saboteur', 2, 2.5, 4]] },
        { wave: 12, add: [['airship', 3, 3, 8]] },
        { wave: 13, add: [['beetle', 8, 2, 8], ['flyer', 8, 0.3, 14], ['saboteur', 3, 2.2, 4]] },
        { wave: 14, add: [['airship', 3, 3, 10], ['beetle', 8, 2, 12]] },
        { wave: 15, add: [['colossus', 2, 10, 20], ['airship', 3, 3, 14], ['saboteur', 2, 2, 10]] },
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', 'masterwork', ...SWITCHES],
      // Third star: no front breaks – the bank the player leaves alone must hold too.
      challenge: { kind: 'maxGateLeak', n: 2 },
      learn: [
        {
          id: 'fjord', opens: [], when: { built: 'depot' }, locked: 'Kommt mit deinem ersten Depot.',
          title: 'Zwei Fronten am Fjord', icon: 'depot',
          text: 'Jede Front hat ihr eigenes Tor. Am HQ im Westen hast du Kohle, am Ostufer liegt das Erz. Eisen braucht beide Ufer. Nach Welle 8 bricht das Eis.',
          tipHead: 'So geht’s:',
          tip: 'Baue vor dem Eisgang eine Kette über die Brücke in der Mitte. Ein Mörser direkt am Eis trifft beide Fronten.',
        },
        {
          id: 'flak', opens: ['gaswell', 'flakworks', 'flak'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          title: 'Kette F und Flak', icon: 'flak',
          text: 'Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger.',
          tipHead: 'So geht’s:',
          tip: 'Flieger fliegen den Fjord hinab (gestrichelte Linie), nicht durch die Gassen. Stelle die Flak an das Ufer. Ohne Weg über den Fjord hat nur ein Ufer Eisen.',
        },
        {
          id: 'saboteur', opens: [], when: { after: 8 }, locked: 'Kommt nach Welle 8.',
          title: 'Saboteure am Ufer', icon: 'saboteur',
          text: 'Ab Welle 9 kommen Saboteure. Jede Kette über den Fjord kreuzt die Pfade an beiden Ufern. Ein Saboteur kappt die erste Verbindung über den Pfad für 50 s.',
          tipHead: 'So geht’s:',
          tip: 'Führe zwei Depot-Wege vom HQ über den Westpfad ans Ufer. Ist ein Weg gekappt, trägt der andere.',
        },
        {
          id: 'master', opens: [], when: { after: 10 }, locked: 'Kommt nach Welle 10.',
          title: 'Meisterstufe', icon: 'lab',
          text: 'Wie im Nordlager: Erforsche im Labor die Meisterstufe. Dann darf jeder Turm eine Ausbaulinie auf Stufe 3 bringen. Das kostet viel Gold, aber dein Gold liegt sonst still.',
          tipHead: 'So geht’s:',
          tip: 'In Welle 25 kommen zwei gepanzerte Dampfkolosse. Wähle die Linie, die hart trifft (Scharfschütze, Großkaliber), nicht die Linie, die viele trifft.',
        },
        {
          // Probe „Feuer am Osttor“ (13.12.): the first colossus comes in W20 – the card names the second answer.
          id: 'brood', opens: [], when: { after: 19 }, locked: 'Kommt nach Welle 19.',
          title: 'Feuer fängt die Brut', icon: 'flamer',
          text: 'Fällt ein Dampfkoloss, laufen seine 12 Schwärme weiter. Fällt er nah am Tor, kommen sie durch. Ein Flammenwerfer trifft mit einem Stoß alle Schwärme in seinem Kegel. Das Öl am Osttor ist gefroren: Eine Pumpe läuft erst 2 Wellen nach dem Bau.',
          tipHead: 'So geht’s:',
          // QA-Spaß 13.12. (Stufe 2: „die Karte nennt das Rezept“): only the problem and the deadline – from W20 the
          // preview shows the finale with price and result (CONFIG.finale.maps).
          tip: 'Feuer für Welle 25 braucht eine Pumpe bis Welle 22. Nach Welle 20 zeigt die Wellen-Vorschau das Finale: was hält, was fehlt und was es kostet.',
        },
      ],
    },
  },
};

export const CHAPTER_3_EN = {
  frostsee: {
    name: 'Frost Lake',
    blurb: 'Winter begins. Flyers and airships come over the frozen lake. Gas lies under the ice.',
    idea: 'New: Chain F and flak',
    where: {
      forest: 'below left of the HQ and further left on the north shore',
      chainB: 'Coal lies left of the HQ, ore below the HQ on the east shore. One depot each is enough.',
      chainC: 'The oil well lies bottom right behind the last path.',
      chainD: 'Copper lies bottom left. The coil works also needs coal.',
      chainF: 'Gas comes from the ice: at the lake in front of the HQ or at the pond on the right behind the path. The flak works also needs iron.',
    },
    wonTip: 'Frost Lake holds. Your flak has cleared the sky.',
    campaign: {
      challenge: { plural: 'crossbows' },
      learn: [{
        locked: 'Comes after wave 2.', title: 'New: Chain F and flak',
        text: 'Chain F is open. The gas well stands only by the ice. The flak works turns gas and iron into shrapnel. The flak hits only flyers, but every one near the burst.',
        tipHead: 'How to:', tip: 'Flyers cut across the lake (dashed line). A flak on the shore hits them there: where the line glows, your flak hits. Your mortars need the iron too.',
      }, {
        locked: 'Comes with your first flak works.', title: 'Frost: iron is short',
        text: 'In the frost the smelter takes 2.5 times as long. The iron is not enough for the foundry and the flak works at once. The works you built first gets it first.',
        tipHead: 'How to:', tip: 'Tap a works and give it ★ priority: it gets 2 of 3 iron. The wave preview shows both ways with their ♥, one tap sets the ★.',
      }],
    },
  },
  eisgang: {
    name: 'Ice Break',
    blurb: 'Your HQ stands in the knee of a frozen river. Your network reaches over the ice. After wave 7 it breaks – then only the two bridges count.',
    idea: 'New: The ice breaks',
    where: {
      forest: 'next to the HQ',
      chainB: 'Coal lies left of the HQ. Ore lies only on the far bank: over the ice on the west bank, or over the bridge at the top on the east bank.',
      chainC: 'The oil well lies at the very bottom, south of the loop.',
      chainD: 'Copper lies top left. The coil works also needs coal.',
      chainF: 'Gas comes from the ice: one gas well on the bank next to the HQ is enough.',
    },
    wonTip: 'The ice is gone, your supply flows over the bridges.',
    campaign: {
      challenge: { plural: 'depots' },
      learn: [{
        locked: 'Comes with your first depot.', title: 'New: The ice breaks',
        text: 'The river is frozen: your network reaches over the ice. After wave 7 the ice breaks. Then only the two bridges lead to the far bank.',
        tipHead: 'How to:', tip: 'Fetch the ore over the ice first. Before the ice breaks, build a way over a bridge.',
      }, {
        locked: 'Comes after wave 3.', title: 'Chain F and tumbling',
        text: 'The flak works turns gas and iron into shrapnel. The flak hits only flyers. Here flyers dodge: every second bolt flies past. After a flak hit they tumble for 3 s. Then every bolt hits.',
        tipHead: 'How to:', tip: 'Flyers follow the river (dashed line). Set the flak on the bank in the knee. The flak needs iron too: without a way over a bridge it stands still after the ice breaks.',
      }],
    },
  },
  gletscher: {
    name: 'Glacier',
    blurb: 'The road runs round a glacier. Your HQ stands below its tongue, the ore lies high on the east side.',
    idea: 'Glacier and saboteurs',
    where: {
      forest: 'next to the HQ',
      chainB: 'Coal lies right of the HQ. Ore lies high on the east side of the glacier: over the ice or along its edge. Later on the north edge.',
      chainC: 'The oil well lies bottom right, beyond the road.',
      chainD: 'Copper lies top left, beyond the road. The coil works also needs coal.',
      chainF: 'Gas comes from the meltwater lake below the glacier tongue.',
    },
    wonTip: 'The glacier holds. Your ore came from the pocket on the east side and then from the north edge.',
    campaign: {
      challenge: { plural: 'depots' },
      learn: [{
        locked: 'Comes with your first crossbow.', title: 'Glacier',
        text: 'On the glacier carriers move 40% slower; links carry 40% less. The ore lies high on the east side.',
        tipHead: 'How to:', tip: 'Two ways: over the ice along the poles (safe, slow; tap a pole) or along the edge beside the road (fast, but saboteurs).',
      }, {
        locked: 'Comes after wave 2.', title: 'Chain F and tumbling',
        text: 'The gas well stands only by the ice. The flak works turns gas and iron into shrapnel. The flak hits only flyers. Here flyers dodge: every second bolt flies past. After a flak hit they tumble for 3 s. Then every bolt hits.',
        tipHead: 'How to:', tip: 'Flyers fly straight over the forefield below the glacier (dashed line). Put two flak there before wave 12. The flak needs iron from the pocket on the east side too.',
      }, {
        locked: 'Comes after wave 6.', title: 'Saboteurs on the east side',
        text: 'Saboteurs stop at the first depot link near the path and cut it for 50 s. If a link lies near the path, a violet ring shows which one first. Set towers at the crossing to target “Net”.',
        tipHead: 'How to:', tip: 'A way along the east side needs towers at the east corner. Over the glacier you are safe.',
      }, {
        locked: 'Comes after wave 10.', title: 'The pocket runs dry',
        text: 'The ore in the pocket on the east side runs out. High on the north edge, beyond the road, lies a big ore vein. Without ore you have no grenades and no shrapnel.',
        tipHead: 'When?', tip: 'The vein is big but far: two depots over the ice, two mines. Before the 12 flyers come in wave 12: what do you build first – the flak or the way to the vein?',
      }],
    },
  },
  nordlager: {
    name: 'North Camp',
    blurb: 'At the HQ the fields are small and soon empty. The big fields lie at the outpost in the north-east.',
    idea: 'The camp moves',
    where: {
      forest: 'small at the HQ, big at the outpost, the last big forest south of the bend',
      chainB: 'Little ore and coal at the HQ. The big fields lie at the outpost.',
      chainC: 'The oil well lies far right at the entrance.',
      chainD: 'Copper lies top left. The coil works also needs coal.',
      chainF: 'Gas comes from the ponds at the HQ and the outpost and from the lake in the north. It never runs dry.',
    },
    wonTip: 'The camp has moved. The outpost holds the front.',
    campaign: {
      challenge: { plural: 'depots' },
      learn: [{
        locked: 'Comes with your first sawmill.', title: 'The camp moves',
        text: 'The fields at the HQ are small and soon empty. The big fields lie at the outpost. The enemies pass it first.',
        tipHead: 'How to:', tip: 'Move your defence to the outpost. A depot chain to the HQ is long, and from wave 9 saboteurs cut it.',
      }, {
        locked: 'Comes after wave 2.', title: 'Chain F and tumbling',
        text: 'The gas well stands only by the ice. The flak works turns gas and iron into shrapnel. The flak hits only flyers. Here flyers dodge: every second bolt flies past. After a flak hit they tumble for 3 s. Then every bolt hits.',
        tipHead: 'How to:', tip: 'Flyers do not fly around the HQ (dashed line). Before wave 12, set the flak at the lane by the outpost, next to your crossbows: the iron lies there, and gas never runs dry.',
      }, {
        locked: 'Comes after wave 8.', title: 'Saboteurs',
        text: 'Saboteurs stop at the first depot link near the path and cut it for 50 s. If a link lies near the path, a violet ring shows which one first. Set towers at the crossing to target “Net”.',
        tipHead: 'How to:', tip: 'A chain between the camps needs towers at the crossings. Full magazines bridge the cut.',
      }, {
        locked: 'Comes after wave 10.', title: 'Master level',
        text: 'New in North Camp: research the master level in the lab. Then every tower can bring one upgrade line to level 3. It costs a lot of gold, but else your gold lies idle.',
        tipHead: 'How to:', tip: 'From wave 15 the enemies have more hit points. Without level 3 the line falls in wave 25, even with much gold. Bring the towers at the lane to level 3 first. Choose the line that hits hard (Sharpshooter, Heavy calibre).',
      }, {
        locked: 'Comes after wave 12.', title: 'The last forest',
        text: 'The forests at the outpost run dry too. South of the bend lies the last big forest. Without its wood your bolts run short in the last waves.',
        tipHead: 'How to:', tip: 'Before wave 20, build three depots past the corner of the path and two sawmills at the forest. The number on the field shows how much wood is left.',
      }],
    },
  },
  polarnacht: {
    name: 'Polar Night',
    blurb: 'The finale of the Winter Front: a fjord splits the land. Both fronts run along its shores, in opposite directions. After wave 8 the ice breaks – then only the bridge in the middle leads over.',
    idea: 'Two fronts at the fjord',
    piers: [{ name: 'West front', short: 'West' }, { name: 'East front', short: 'East' }],
    gateNames: ['West gate', 'East gate'],
    where: {
      forest: 'next to the HQ and next to the outpost',
      chainB: 'Ore lies only on the east shore, opposite the HQ. Coal lies at the HQ and a little in the far east. After the ice breaks the HQ needs the bridge.',
      chainC: 'Oil lies at the east gate, next to the path, and on the left in the west between the paths.',
      chainD: 'Copper lies on the right in the east, between the paths. The coil works also needs coal.',
      chainF: 'Gas comes from the fjord, on both banks. The flak works also needs iron.',
    },
    wonTip: 'The polar night is over. Both banks hold – Chapter III is won.',
    campaign: {
      learn: [{
        locked: 'Comes with your first depot.', title: 'Two fronts at the fjord',
        text: 'Each front has its own gate. At the HQ in the west you have coal, the ore lies on the east shore. Iron needs both banks. After wave 8 the ice breaks.',
        tipHead: 'How to:', tip: 'Before the ice breaks, build a chain over the bridge in the middle. A mortar right at the ice hits both fronts.',
      }, {
        locked: 'Comes after wave 2.', title: 'Chain F and flak',
        text: 'The gas well stands only by the ice. The flak works turns gas and iron into shrapnel. The flak hits only flyers.',
        tipHead: 'How to:', tip: 'Flyers fly down the fjord (dashed line), not the lanes. Set the flak at the shore. Without a way over the fjord only one bank has iron.',
      }, {
        locked: 'Comes after wave 8.', title: 'Saboteurs at the shore',
        text: 'From wave 9 saboteurs come. Every chain over the fjord crosses the paths on both shores. A saboteur cuts the first link over the path for 50 s.',
        tipHead: 'How to:', tip: 'Lead two depot ways from the HQ over the west path to the shore. When one way is cut, the other carries.',
      }, {
        locked: 'Comes after wave 10.', title: 'Master level',
        text: 'As in North Camp: research the master level in the lab. Then every tower can bring one upgrade line to level 3. It costs a lot of gold, but else your gold lies idle.',
        tipHead: 'How to:', tip: 'In wave 25 two armoured steam colossi come. Choose the line that hits hard (Sharpshooter, Heavy calibre), not the line that hits many.',
      }, {
        locked: 'Comes after wave 19.', title: 'Fire catches the brood',
        text: 'When a steam colossus falls, its 12 swarms run on. If it falls near the gate, they get through. A flamer hits every swarm in its cone with one blast. The oil at the east gate is frozen: a pump runs only 2 waves after you build it.',
        tipHead: 'How to:', tip: 'Fire for wave 25 needs a pump by wave 22. After wave 20 the wave preview shows the finale: what holds, what is missing and what it costs.',
      }],
    },
  },
};
