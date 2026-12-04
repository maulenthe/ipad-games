// Chapter II, maps 8–10 (SL-055 … SL-057, CODEX SLC-032 … SLC-034; FEEDBACK 2026-12-04 01:30: Claude builds 8–10,
// Codex 6–7 in maps-chapter2.js). Same shape as CONFIG.maps entries; English texts in CHAPTER_2B_EN.

export const CHAPTER_2B = {
  // Map 8: the new idea is finite resource fields (src/sim/reserves.js). Every field holds deplete[kind] units
  // per tile. The small forests next to the HQ run dry around wave 5–7; the big fields lie far out, behind or
  // between the path lanes. The network has to wander, and worked-out extractors are torn down for a refund.
  ausgeschoepft: {
    name: 'Ausgeschöpft',
    blurb: 'Ein altes Bergbautal. Jedes Feld gibt nur eine bestimmte Menge her. Die großen Vorkommen liegen weit draußen.',
    idea: 'Neu: Versiegende Vorkommen',
    biome: 'mountain',
    cols: 40,
    rows: 26,
    path: [[40, 4], [17, 4], [17, 11], [30, 11], [30, 15], [5, 15], [5, 21], [40, 21]],
    hq: { col: 12, row: 7 },
    camera: { col: 15, row: 9 },
    // Units per tile of a field (reserves.js). A 2×2 forest holds 4 × deplete.forest wood.
    deplete: { forest: 40, ore: 45, coal: 45, oil: 60, copper: 45 },
    resources: {
      // Near the HQ: small forests (run dry first). Far out: big forests west, inside the loop and east.
      forest: [[10, 10, 2, 2], [14, 7, 2, 1], [5, 2, 3, 3], [20, 12, 3, 3], [33, 6, 4, 4], [8, 17, 5, 2], [1, 9, 3, 4]],
      ore: [[22, 6, 2, 2], [35, 13, 2, 3]],
      coal: [[24, 12, 2, 2], [1, 17, 2, 3]],
      // Chains C and D only outside the campaign (classic and endless use all chains).
      oil: [[36, 23, 2, 2]],
      copper: [[14, 23, 3, 2]],
    },
    where: {
      forest: 'neben dem HQ',
      chainB: 'Erz liegt oben in der Pfadschleife, Kohle unten darin. Größere Vorkommen liegen weit rechts und links unten.',
      chainC: 'Die Ölquelle liegt rechts unten hinter dem letzten Pfad.',
      chainD: 'Kupfer liegt unten in der Mitte hinter dem letzten Pfad. Die Wickelei braucht auch Kohle.',
    },
    wonTip: 'Das Tal ist ausgeschöpft, aber es hält. Dein Netz ist mit dem Nachschub gewandert.',
    campaign: {
      hp: 1.0,
      startTech: ['chainB'],
      waves: [
        1, 2, 3, 4, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6, 7, { wave: 8, add: [['shield', 3, 1.6, 8]] },
        9, 10, 11, 12, 13, 14,
        { wave: 15, add: [['colossus', 2, 14, 24]] },
      ],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve'],
      // Third star: at most 4 sawmills at any time – tear down a worked-out sawmill before you build the next.
      challenge: { kind: 'maxBuilt', type: 'sawmill', n: 4, plural: 'Sägewerke' },
      learn: [
        {
          id: 'reserves', opens: [], when: { built: 'sawmill' }, locked: 'Kommt mit deinem ersten Sägewerk.',
          title: 'Neu: Versiegende Vorkommen', icon: 'sawmill',
          text: 'Jedes Feld hat einen Vorrat. Die Zahl auf dem Feld zeigt, wie viel es noch hergibt. Bei 0 steht das Werk still.',
          tipHead: 'So geht’s:',
          tip: 'Baue rechtzeitig Depots zu den großen Feldern. Reiß leere Werke ab, dann bekommst du Gold zurück.',
        },
      ],
    },
  },

  // Map 9: the new idea is a second, small HQ (Vorposten, CONFIG.buildings.hq.outpost) in the east, between the two
  // middle lanes. The path passes the Vorposten first and the HQ last. Wood lies at both, ore only in the west, coal
  // only at the Vorposten: two chain-A networks run on their own, grenades need ore and coal in one network – 5 depots.
  vorposten: {
    name: 'Vorposten',
    blurb: 'Dein HQ steht im Westen, ein kleiner Vorposten im Osten. Versorge zwei Netze getrennt oder verbinde sie teuer.',
    idea: 'Neu: Zweites HQ',
    biome: 'coast',
    cols: 40,
    rows: 26,
    path: [[40, 6], [29, 6], [29, 20], [20, 20], [20, 4], [11, 4], [11, 18], [-1, 18]],
    hq: { col: 5, row: 10 },
    outpost: { col: 23, row: 10 },
    camera: { col: 15, row: 11 },
    resources: {
      forest: [[2, 6, 3, 3], [25, 7, 3, 3], [14, 8, 3, 3], [33, 9, 3, 3], [6, 20, 3, 2], [31, 23, 3, 2]],
      ore: [[7, 14, 2, 2]],
      coal: [[25, 13, 2, 2]],
      oil: [[1, 22, 2, 2]],
      copper: [[37, 1, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ und neben dem Vorposten',
      chainB: 'Erz liegt beim HQ im Westen, Kohle beim Vorposten. Für Granaten brauchst du beides in einem Netz.',
      chainC: 'Die Ölquelle liegt links unten hinter dem Ausgang.',
      chainD: 'Kupfer liegt oben rechts am Eingang.',
    },
    wonTip: 'Beide Lager halten. Dein Nachschub reicht von einem Ende der Karte zum anderen.',
    campaign: {
      hp: 1.0,
      startTech: ['chainB'],
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 4, 1.2, 8]] }, 5, { wave: 6, add: [['beetle', 2, 2.4, 8]] }, 7,
        { wave: 8, add: [['shield', 4, 1.6, 8]] }, 9, 10, 11, 12, 13, 14,
        { wave: 15, add: [['colossus', 2, 12, 22]] },
      ],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve'],
      challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' },
      learn: [
        {
          id: 'outpost', opens: [], when: { built: 'crossbow' }, locked: 'Kommt mit deiner ersten Armbrust.',
          title: 'Neu: Vorposten', icon: 'depot',
          text: 'Der Vorposten ist ein kleines zweites HQ mit eigenem Lager. Sein Netz ist klein, du kannst es ausbauen wie ein Depot.',
          tipHead: 'So geht’s:',
          tip: 'Die Gegner kommen zuerst am Vorposten vorbei. Baue dort Sägewerk, Werkstatt und Armbrüste. Verbinde beide Netze, wenn du Erz und Kohle zusammenbringen willst.',
        },
      ],
    },
  },
};

export const CHAPTER_2B_EN = {
  ausgeschoepft: {
    name: 'Worked Out',
    blurb: 'An old mining valley. Every field yields only so much. The big deposits lie far out.',
    idea: 'New: Fields run dry',
    where: {
      forest: 'next to the HQ',
      chainB: 'Ore lies at the top inside the path loop, coal at the bottom. Bigger deposits lie far right and bottom left.',
      chainC: 'The oil well lies bottom right beyond the last path.',
      chainD: 'Copper lies bottom centre beyond the last path. The coil works also needs coal.',
    },
    wonTip: 'The valley is worked out, but it holds. Your network moved with the supply.',
    campaign: {
      challenge: { plural: 'sawmills' },
      learn: [{
        locked: 'Comes with your first sawmill.', title: 'New: Fields run dry',
        text: 'Every field has a reserve. The number on the field shows how much it still yields. At 0 the works stop.',
        tipHead: 'How to:', tip: 'Build depots to the big fields in time. Tear down empty works to get gold back.',
      }],
    },
  },
  vorposten: {
    name: 'Outpost',
    blurb: 'Your HQ stands in the west, a small outpost in the east. Supply two networks on their own or link them at a cost.',
    idea: 'New: A second HQ',
    where: {
      forest: 'next to the HQ and next to the outpost',
      chainB: 'Ore lies at the HQ in the west, coal at the outpost. Shells need both in one network.',
      chainC: 'The oil well lies bottom left beyond the exit.',
      chainD: 'Copper lies top right at the entrance.',
    },
    wonTip: 'Both stores hold. Your supply reaches from one end of the map to the other.',
    campaign: {
      challenge: { plural: 'depots' },
      learn: [{
        locked: 'Comes with your first crossbow.', title: 'New: Outpost',
        text: 'The outpost is a small second HQ with its own store. Its network is small; you can upgrade it like a depot.',
        tipHead: 'How to:', tip: 'The enemies pass the outpost first. Build a sawmill, a workshop and crossbows there. Link both networks if you want to bring ore and coal together.',
      }],
    },
  },
};
