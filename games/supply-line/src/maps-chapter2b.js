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
};
