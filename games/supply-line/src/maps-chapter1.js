import { SWITCHES } from './switches.js';
// Chapter I map data (Kohlerevier, maps 1–5). Code-Umbau (Code-Atlas): moved out of config.js like chapters II and III.
export const CHAPTER_1 = {
  kohlental: {
    name: 'Kohlental',
    blurb: 'Ein langer Pfad, viel Wald am HQ. Gut für deine erste Partie.',
    idea: 'Kette A: Holz, Bolzen, Armbrust', // one line: the new idea of this map (end screen „Weiter“)
    cols: 40,
    rows: 26,
    path: [[-1, 4], [33, 4], [33, 12], [6, 12], [6, 20], [40, 20]],
    // QA-Spaß 16.12. („Die Flieger in W11 sind keine Entscheidung, sie fliegen in meine Armbrüste“): the air route of the
    // winter maps, here only in the campaign and only once the card „Neu: Flieger“ is open (sim/map.js airOf). It comes
    // down column 19, far from the HQ, and joins the lane at the end. Bot `LAB_K`: no crossbow at the line 15 ♥,
    // `LAB_K_AIR` (depot + 3 crossbows with „Langer Lauf“) 18 ♥ (tests/kohlen-air-try.mjs, BALANCE.md).
    airway: [[19, -1], [19, 20], [40, 20]],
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
      // QA 16.12. („Sichtbarer machen: Boden- und Luft-Gegner“): the flyers came only in the finale, mixed with the boss.
      // 2 flyers alone after the ground groups of wave 11 – the preview marks them „neu · fliegt“ three waves earlier.
      // Bots unchanged (LAB_K mixed 16 ♥, hoard 8, crossbows 18 → 8; 3 flyers or wave 9 shift the finale by up to −6 ♥).
      waves: [1, 2, 3, 4, 5, 6, 7, { wave: 8, add: [['beetle', 2, 2.4, 6]] }, 9, { wave: 10, add: [['beetle', 3, 2.4, 6]] }, { wave: 11, add: [['flyer', 2, 1.2, 20]] }, 12, 13,
        // CEO 05.12. ranks + Verbund: 2 beetles before the boss, so the finale still costs lives without „Durchschlag“.
        // QA-Spaß 16.12. (air route): 3 flyers, not 6 – on the air route each one is a real threat (6: LAB_K 12 ♥, a bot
        // that builds and upgrades at once and reacts to the card lost the finale).
        { wave: 13, add: [['flyer', 3, 0.9, 4], ['runner', 16, 0.5, 30], ['beetle', 2, 2.4, 20], ['colossus', 1, 1, 26]] }],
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
        {
          // QA-Spaß 16.12.: the card opens the air route (sim/map.js airOf). QA-Spaß 17.12. („W11 kostet immer ♥, die
          // Entscheidung kommt zu spät“): after wave 9, one build phase before – wave 10 has no flyers, so only the warning
          // moves. Measured (tests/kohlen-air-try.mjs): line in the W10 build phase −1 ♥ in W11 (Leicht 0), line before W11
          // −2 ♥, saving all gold through W10 −7 ♥ in W10 – so the tip says „start now“, not „save“. Price = depot + 3
          // crossbows (airneed.js names ≈3 from the depot at 15,13); kohlental-air.test.js checks it against the costs.
          id: 'airway', opens: [], when: { after: 9 }, locked: 'Kommt nach Welle 9.',
          title: 'Neu: Flieger', icon: 'crossbow',
          text: 'Ab Welle 11 fliegen Flieger über die rote Strichlinie zum Ausgang, nicht über den Pfad. An deinem HQ kommen sie nicht vorbei.',
          tipHead: 'Wann?',
          tip: 'Jetzt, nicht erst vor Welle 11: Depot + 3 Armbrüste an der Linie ≈ 190 Gold. Ein Kreuz zeigt, wo eine Armbrust die Linie trifft.',
          // QA-SOFORT 17.12. (64 Gold after W9 with the bot LAB_K): while the gold does not pay the line, the card says
          // the way in two steps – W10 needs the gold at the path (sim/learn.js stageTip).
          price: ['depot', 'crossbow', 'crossbow', 'crossbow'],
          tipPoor: 'Dein Gold reicht noch nicht für die Linie. Halte zuerst Welle 10 am Pfad. Danach: Depot + 3 Armbrüste an der Linie ≈ 190 Gold. Jede Armbrust dort schwächt die Flieger.',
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
          text: 'Die Logistik hat eine Weiche: Schnellträger oder Lastkarren. Wählst du einen Knoten, bleibt der andere zu. Der Knoten zeigt vorher, was sich ändert.',
          tipHead: 'So geht’s:',
          tip: 'Die Weiche kostet 100 FP. Baue das Labor früh. Ein Labor verbraucht Munition – deine Türme bekommen dann weniger.',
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
      // Kurs 2 „Karten länger“ (14.12.): two late waves with the question of the map – W15 a flyer swarm (the coils
      // hit the air), W16 shields (the coil jumps through the group). lateHp 1 (tests/late-c1-try.mjs): TESLA_K 18 ♥
      // in 25 min (was 22), crossbows alone still fall in W14; without spending, 4 Tesla tiers 11 ♥ against 3 new
      // coils 4 ♥ (upgrade-value.test.js; 1.2 made both lose the boss with 1.500 gold unspent). Rostfluss stays at 15 waves: its HQ and depot ways
      // (Spaß-Tor „bleibt“) are measured on that length – longer, both HQ ways lose a finished network alike.
      late: [[['flyer', 14, 0.6, 6]], [['shield', 12, 0.9, 8]]],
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
      // Feindlicher Tross (ENTSCHEIDUNGEN 07.12.: „sichtbarer machen“; rule of Hafenfestung, Spaß-Tor Ja 05.12.): a wagon in
      // W5 (south front), W9 (north front) and two in W12 (5th field = front). The wagon of W9 decides W10, which gets
      // 4 shield bearers more (else a caught wagon makes the finale of chapter I the easiest map, tests/ladder.test.js).
      // tests/convoy-c1-try.mjs: BOTH_E 16 ♥, LEAN_E 17 ♥ (before 16/18); with wagons nobody can stop both 3 ♥.
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 4, 1.2, 8]] }, { wave: 5, add: [['convoy', 1, 1, 0, 1]] },
        { wave: 6, add: [['beetle', 2, 2.4, 8]] }, 7, { wave: 8, add: [['shield', 4, 1.6, 8]] },
        { wave: 9, add: [['convoy', 1, 1, 0, 0]] }, { wave: 10, add: [['shield', 4, 1.6, 8]] }, 11, { wave: 12, add: [['convoy', 2, 3, 0]] }, 13, 14,
        { wave: 15, add: [['colossus', 2, 10, 20], ['leviathan', 1, 1, 34]] },
      ],
      // Kurs 2 „Karten länger“ (14.12., Gesellschafter 07.12.: chapter I 15–18 waves): three late waves before the
      // finale (config.js, latewaves.js). W15 storms the south gate (shields), W16 flyers, W17 storms the north gate
      // (beetles – the mortars of chain B). lateHp 1.6 (tests/late-c1-try.mjs): BOTH_E 16 ♥ and LEAN_E 18 ♥ in 26 min,
      // crossbows in the north blade alone fall to the first storm (W15). Partien laufen 22 → 26 Minuten.
      late: [[['shield', 24, 0.6, 6, 1]], [['flyer', 16, 0.4, 4]], [['beetle', 14, 0.9, 6, 0]]],
      lateHp: 1.6,
      tech: ['doubleShift', 'chainG', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES], // Balance 2026-12-01: no 'masterwork' – the campaign stops at tier 2. Balance 2026-12-02: no 'storage'/'depot3' (the bots measured no gain)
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
        {
          // Feindlicher Tross (16.12.): the card comes before the first wagon (wave 5).
          id: 'convoy', opens: [], when: { after: 4 }, locked: 'Kommt nach Welle 4.',
          title: 'Neu: Feindlicher Tross', icon: 'convoy',
          text: 'Auch der Gegner hat Nachschub. Ein langsamer Trosswagen fährt mit den Wellen 5, 9 und 12. Er kostet kein ♥. Kommt er durch, hat die nächste Welle +10 % Lebenspunkte. Fällt er, bekommst du Gold und 15 Bolzen ins HQ, und die nächste Welle hat −10 %.',
          tipHead: 'So geht’s:',
          tip: 'Der erste Wagen fährt über die Südfront. Stelle Türme am Pfadende auf „Stärkster“, dann schießen sie auf den Wagen.',
        },
        {
          // Kurs 2 (14.12.): the storm rule of Hafenfestung („bleibt“, CEO 09.12.) – the card comes before the first storm.
          id: 'storm', opens: [], when: { after: 14 }, locked: 'Kommt nach Welle 14.',
          title: 'Neu: Sturm auf ein Tor', icon: 'shield',
          text: 'In den letzten Wellen stürmt eine große Gruppe nur ein Tor: Welle 15 das Südtor, Welle 17 das Nordtor. Die Wellenvorschau zählt die Gegner je Front.',
          tipHead: 'So geht’s:',
          tip: 'Sieh vor jeder Welle auf die Zahlen je Front. Ein Tor ohne Turm in Reichweite bricht beim Sturm.',
        },
      ],
    },
  },
};
