// Chapter II map data. Mountain logistics will be added in its own follow-up.
export const CHAPTER_2 = {
  bergpass: {
    name: 'Bergpass',
    biome: 'mountain',
    blurb: 'Enge Kehren ziehen sich durch den Pass. Wälder und Rohstoffe liegen weit auseinander.',
    idea: 'Neu: Kehren im Bergpass',
    cols: 40, rows: 26,
    path: [[-1, 4], [28, 4], [28, 12], [6, 12], [6, 21], [28, 21], [28, 17], [40, 17]],
    hq: { col: 8, row: 7 },
    camera: { col: 12, row: 9 },
    resources: {
      forest: [[11, 7, 2, 3], [3, 6, 3, 4], [14, 14, 3, 3], [32, 6, 3, 3], [22, 23, 3, 2], [9, 23, 3, 2]],
      ore: [[18, 15, 3, 2]], coal: [[22, 15, 2, 3]], oil: [[36, 8, 2, 3]], copper: [[1, 22, 3, 2]],
    },
    where: {
      forest: 'rechts vom HQ',
      chainB: 'Erz und Kohle liegen hinter der mittleren Wegschleife.',
      chainC: 'Die Ölquelle liegt weit rechts am Rand.',
      chainD: 'Kupfer liegt links unten. Die Wickelei braucht auch Kohle.',
    },
    wonTip: 'Der Bergpass hält. Deine Träger haben sich den Weg verdient.',
    campaign: {
      hp: 1.0,
      waves: [1, 2, 3, 4, 5, 6, 7, { wave: 8, add: [['beetle', 2, 2.4, 6]] }, 9,
        { wave: 10, add: [['beetle', 3, 2.4, 6]] }, 11, 12, 13,
        { wave: 13, add: [['flyer', 6, 0.9, 4], ['runner', 16, 0.5, 30], ['colossus', 1, 1, 26]] }],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve'],
      challenge: { kind: 'maxBuilt', type: 'depot', n: 5, plural: 'Depots' },
      learn: [{ id: 'pass', opens: [], when: { built: 'crossbow' },
        locked: 'Kommt mit deiner ersten Armbrust.', title: 'Neu: Bergpass', icon: 'depot',
        text: 'Der Weg zieht sich durch enge Kehren. Dein Nachschub nimmt die kurze Strecke durch das Netz.',
        tipHead: 'So geht’s:', tip: 'Baue Depots zu den Rohstoffen. Deine Träger mögen Abkürzungen genauso wie du.' }],
    },
  },
};

export const CHAPTER_2_EN = {
  bergpass: {
    name: 'Mountain Pass', blurb: 'Tight bends cross the pass. Forests and resources lie far apart.',
    idea: 'New: Bends in Mountain Pass',
    where: { forest: 'right of the HQ', chainB: 'Ore and coal lie beyond the middle bend.',
      chainC: 'The oil well lies far to the right.', chainD: 'Copper lies bottom left. The coil works also needs coal.' },
    wonTip: 'Mountain Pass holds. Your carriers earned their way through.',
    campaign: { challenge: { plural: 'depots' }, learn: [{ locked: 'Comes with your first crossbow.', title: 'New: Mountain Pass',
      text: 'The path has tight bends. Your supplies take the short route through the network.',
      tipHead: 'How to:', tip: 'Build depots toward the resources. Your carriers like shortcuts as much as you do.' }] },
  },
};
