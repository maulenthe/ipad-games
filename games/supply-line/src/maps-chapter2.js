import { SWITCHES } from './switches.js';
// Chapter II map data. Mountain logistics will be added in its own follow-up.
export const CHAPTER_2 = {
  bergpass: {
    name: 'Bergpass',
    biome: 'mountain',
    // Karten mit eigenem Gesicht (SL 1.1 Punkt 7, 08.12.): the enemies wind down four tight bends (Kehren) on a high
    // plateau in the east. A steep slope (Hang) separates it from the HQ valley in the west; it is flat only south of
    // row 15, where the last lane runs. Towers between two bends cover both lanes, but their supply has to cross the
    // slope (40 % slower) or go round its foot (more depots – the star allows only 4).
    slopes: [[15, 0, 4, 16]],
    slopeFall: [-1, 0], // ART U2: the plateau (top edge) is east, the slope falls to the HQ valley in the west
    blurb: 'Der Weg windet sich in vier Kehren über die Hochebene. Ein steiler Hang trennt sie vom Tal mit deinem HQ.',
    idea: 'Neu: Kehren im Bergpass',
    cols: 40, rows: 26,
    path: [[32, -1], [32, 3], [21, 3], [21, 5], [31, 5], [31, 7], [21, 7], [21, 9], [31, 9], [31, 11], [21, 11], [21, 17], [17, 17], [17, 26]],
    hq: { col: 12, row: 13 },
    camera: { col: 15, row: 11 },
    resources: {
      forest: [[8, 11, 2, 3], [12, 9, 2, 2], [4, 20, 3, 2], [11, 20, 3, 2], [19, 12, 2, 2], [35, 1, 3, 2]],
      ore: [[24, 19, 3, 2]], coal: [[29, 17, 2, 2]], oil: [[1, 23, 2, 2]], copper: [[31, 21, 3, 2]],
    },
    where: {
      forest: 'neben dem HQ und zwischen den Kehren',
      chainB: 'Erz und Kohle liegen zwischen den Kehren auf der Hochebene.',
      chainC: 'Die Ölquelle liegt links unten am Rand.',
      chainD: 'Kupfer liegt rechts unten hinter dem letzten Weg. Die Wickelei braucht auch Kohle.',
    },
    wonTip: 'Der Bergpass hält. Deine Träger haben sich den Weg verdient.',
    campaign: {
      // Depot-Weiche Scheibe 2 (09.12., tests/weiche-preload.mjs): the ways stop at stage II here. With Umschlag III
      // (radius 5) a network only at the foot of the slope reached the upper bends and won (7 ♥) – the lesson of the
      // map („über den Hang“) fell. Stage II keeps every bot test of the map as before.
      depotTop: 2,
      hp: 1.245, // own shape 08.12. (tests/bots-berg.js): FOOT_P 18 ♥ (20 ♥ at 1.24, 16 ♥ at 1.25, 12 ♥ at 1.26)
      // Karten länger und tiefer (09.12., tests/late-c2.mjs): the late waves ask the questions of the map again –
      // swarm masses (more crossbows), beetle columns („Durchschlag“), flyer flocks (crossbows where they pass).
      // lateHp 0.55 → 0.8: a bot that stops building after its list loses W20 with 733 gold left; one that spends the
      // gold on more crossbows keeps 18 ♥ (the gold has a purpose).
      lateHp: 0.8, late: [null, [['swarm', 30, 0.12, 6]], null, [['beetle', 5, 1.4, 6]], [['flyer', 14, 0.35, 6]], null,
        [['beetle', 6, 1.2, 6], ['swarm', 30, 0.12, 20]]],
      // Ernte 08.12. („Keine Welle ohne Wahl“, tests/choice-map.mjs): W6 a swarm mass (more crossbows), W9 a beetle column
      // (tiers: „Durchschlag“), W12 a flyer flock (crossbows where the flyers pass). Nothing new built costs 4–6 ♥.
      waves: [1, 2, 3, 4, 5, { wave: 6, add: [['swarm', 24, 0.15, 8]] }, 7, { wave: 8, add: [['beetle', 2, 2.4, 6]] },
        { wave: 9, add: [['beetle', 7, 1.1, 6]] }, { wave: 10, add: [['beetle', 3, 2.4, 6]] }, 11,
        { wave: 12, add: [['flyer', 11, 0.4, 6]] }, 13,
        { wave: 13, add: [['flyer', 6, 0.9, 4], ['runner', 16, 0.5, 30], ['colossus', 1, 1, 26]] }],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve', ...SWITCHES],
      challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' },
      learn: [{ id: 'pass', opens: [], when: { built: 'crossbow' },
        locked: 'Kommt mit deiner ersten Armbrust.', title: 'Neu: Bergpass', icon: 'depot',
        text: 'Auf Steigungen laufen Träger 40 % langsamer; Verbindungen schaffen 40 % weniger.',
        tipHead: 'So geht’s:', tip: 'Führe die Verbindungen am Fuß des Hangs entlang. Ein Umweg mit einem Depot mehr ist schneller als der Weg über den Hang. Zwischen zwei Kehren trifft eine Armbrust beide Wege.' }],
    },
  },
};

export const CHAPTER_2_EN = {
  bergpass: {
    name: 'Mountain Pass', blurb: 'The road winds over the plateau in four bends. A steep slope separates it from the valley with your HQ.',
    idea: 'New: Bends in Mountain Pass',
    where: { forest: 'next to the HQ and between the bends', chainB: 'Ore and coal lie between the bends on the plateau.',
      chainC: 'The oil well lies at the bottom left edge.', chainD: 'Copper lies bottom right behind the last lane. The coil works also needs coal.' },
    wonTip: 'Mountain Pass holds. Your carriers earned their way through.',
    campaign: { challenge: { plural: 'depots' }, learn: [{ locked: 'Comes with your first crossbow.', title: 'New: Mountain Pass',
      text: 'Carriers move 40% slower on slopes; links carry 40% less.',
      tipHead: 'How to:', tip: 'Lead your links along the foot of the slope. A detour with one more depot is faster than the way over the hill. Between two bends a crossbow hits both lanes.' }] },
  },
};

// The salt works and acid tower will follow as their own tested rule.
CHAPTER_2.salzkueste = {
  ...CHAPTER_2.bergpass,
  name: 'Salzküste', biome: 'coast', bridgesOnly: true, slopes: [],
  // Karten mit eigenem Gesicht (SL 1.1 Punkt 7, 08.12.): a horseshoe round the lagoon. The HQ stands on the spit
  // (Nehrung) north of the lagoon; the enemies land on a jetty in the north-east, come down the east shore, along the
  // south beach (round the ore cove) and up the west shore to the exit next to the spit. The lagoon (harbour basin) lies inside: carriers never cross it, so the south lane is
  // the far side – the network goes round the lagoon (west or east) or the towers stay at the two ends near the HQ.
  hq: { col: 11, row: 2 }, camera: { col: 17, row: 10 },
  quays: [[10, 6, 18, 9]], // ART B2: the lagoon is a harbour basin with a quay wall, the open sea has a beach
  // ART AH (Art 15.12.): under the canal (rows 6–7) the lagoon is a salt garden – main dam at y `dam` with a sluice,
  // cross dam at y `cross`, long dams at x `top` (upper row) and `bottom` (lower row), offset. Tiles; view only (saltview.js).
  saltGarden: { x0: 10, x1: 28, y1: 15, dam: 8, cross: 11.5, top: [16, 21], bottom: [15, 22], sluice: 12.5 },
  blurb: 'Der Küstenweg umrundet die Lagune. Dein HQ steht auf der Nehrung, die Südseite liegt jenseits des Wassers.',
  idea: 'Neu: Salz und Säure',
  // „Säure zersetzt“ (Probe 12.12., Spaß-Tor bleibt 13.12., CONFIG.combat.acidVuln): etched enemies take +40 % damage.
  acidVuln: true,
  path: [[41, 1], [31, 1], [31, 18], [24, 18], [24, 21], [14, 21], [14, 18], [6, 18], [6, 3], [-1, 3]],
  resources: { forest: [[14, 0, 2, 3], [21, 1, 3, 2], [1, 8, 3, 3], [33, 5, 2, 3], [9, 20, 3, 2], [25, 20, 3, 2]],
    ore: [[17, 19, 3, 2]], copper: [[1, 19, 3, 2]], coal: [[2, 13, 2, 2], [33, 12, 2, 2]], oil: [[33, 19, 2, 2]],
    water: [[10, 6, 18, 9], [36, 0, 4, 26], [35, 3, 1, 7], [0, 23, 36, 3], [7, 22, 8, 1], [30, 21, 6, 2]] },
  where: { forest: 'neben dem HQ auf der Nehrung', chainB: 'Erz liegt in der Bucht am Südstrand hinter der Lagune, Kohle außen an beiden Ufern.',
    chainC: 'Die Ölquelle liegt am Südoststrand.', chainD: 'Kupfer liegt links unten. Die Wickelei braucht auch Kohle.' },
  wonTip: 'Die Salzküste hält. Der Wind bringt heute nur Salz, keine Gegner.',
  campaign: { ...CHAPTER_2.bergpass.campaign, hp: 1.1, // own shape 08.12. (tests/bots-salz.js): ACID_S 20 ♥ (plateau 1.0–1.11, cliff from 1.13); BOWS_S and WEST_S lose
    challenge: { kind: 'maxGateLeak', n: 1 },
    // Karten länger und tiefer (09.12., tests/late-c2.mjs): beetle columns for the acid, flyer flocks it cannot hit.
    // lateHp 0.55 → 0.7: acid bot that keeps building 20 ♥, the same bot without more towers loses W23, crossbows
    // alone (keep building) 8 ♥. Probe „Säure zersetzt“ (12.12., tests/acid-vuln-try.mjs, seeds 1–3): 0.7 → 0.85 – acid
    // bot that keeps building 20 ♥ (without the vulnerability L23), without more towers L24, crossbows only that keep
    // building L23 (was 8 ♥): the acid is the answer to the late beetle columns now.
    lateHp: 0.85, late: [null, [['beetle', 5, 1.4, 6]], null, [['flyer', 16, 0.35, 6]], [['swarm', 30, 0.12, 6], ['beetle', 5, 1.4, 10]], null,
      [['beetle', 8, 1.1, 6], ['shield', 8, 1.1, 10]]],
    tech: ['doubleShift', 'chainE', 'depot2', 'ammoEff', 'reserve', ...SWITCHES],
    // QA-Spaß 07.12. („Die Säure kam bei mir nie ins Spiel“, 82 FP in W11): chain B comes along from the earlier maps
    // like a delivery – only chain E (40 FP) stands between the player and the acid, around wave 5.
    startTech: ['chainB'],
    // Probe „Säure frisst Panzer“ (06.12.): beetle columns test the acid sprayer in front of the crossbows.
    // Ernte 08.12. („Keine Welle ohne Wahl“, tests/choice-map.mjs): from wave 6 every 3rd wave asks for another answer –
    // W6 swarm mass (more crossbows or tiers), W9 beetles (acid), W12 a flyer flock (crossbow tiers – acid cannot hit
    // the air), W15 a beetle column (acid). Nothing new built costs 4–10 ♥ in these waves; the right build saves them.
    waves: [1, 2, 3, 4, 5, { wave: 6, add: [['swarm', 24, 0.15, 8]] }, 7, 8, { wave: 9, add: [['beetle', 4, 1.4, 6]] }, 10, 11,
      { wave: 12, add: [['flyer', 14, 0.4, 6]] }, 13, 14, { wave: 15, add: [['beetle', 10, 0.9, 8]] }, 16,
      { wave: 16, add: [['flyer', 6, 0.9, 4], ['runner', 16, 0.5, 30], ['colossus', 1, 1, 26]] }],
    // needs (QA 07.12., „Die Lernkarte schickt in eine Sackgasse“): research the card's buildings wait for. The card
    // names it first, the research button glows until it is done (main.js researchFirst).
    learn: [{ id: 'coast', opens: [], needs: ['chainE'], when: { built: 'crossbow' },
      locked: 'Kommt mit deiner ersten Armbrust.', title: 'Neu: Salz und Säure', icon: 'depot',
      text: 'Saline am Wasser: Salz wird im Säurewerk zu Munition.',
      tipHead: 'So geht’s:', tip: 'Säure zersetzt: Ein geätzter Gegner hat 3 Panzerung weniger und nimmt 40 % mehr Schaden von jedem Turm. Stelle den Säurewerfer vor deine Armbrüste, dann trifft jeder Bolzen härter.' }] },
};
CHAPTER_2_EN.salzkueste = {
  name: 'Salt Coast', blurb: 'The coastal road runs round the lagoon. Your HQ stands on the spit; the south side lies beyond the water.',
  idea: 'New: Salt and acid',
  where: { forest: 'next to the HQ on the spit', chainB: 'Ore lies in the cove on the south beach beyond the lagoon; coal lies outside on both shores.',
    chainC: 'The oil well lies on the south-east beach.', chainD: 'Copper lies bottom left. The coil works also needs coal.' },
  wonTip: 'Salt Coast holds. Today the wind brings only salt, no enemies.',
  campaign: { learn: [{ locked: 'Comes with your first crossbow.',
    title: 'New: Salt and acid', text: 'Build a saltworks by the water. The acid works turns salt into ammunition.',
    tipHead: 'How to:', tip: 'Acid corrodes: an etched enemy has 3 less armour and takes 40 % more damage from every tower. Put the acid sprayer in front of your crossbows, then every bolt hits harder.' }] },
};
