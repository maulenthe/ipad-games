// Chapter II map data. Mountain logistics will be added in its own follow-up.
export const CHAPTER_2 = {
  bergpass: {
    name: 'Bergpass',
    biome: 'mountain',
    slopes: [[10, 6, 3, 5]], // the supply route from the first forest crosses the mountain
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
      challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' },
      learn: [{ id: 'pass', opens: [], when: { built: 'crossbow' },
        locked: 'Kommt mit deiner ersten Armbrust.', title: 'Neu: Bergpass', icon: 'depot',
        text: 'Auf den markierten Steigungen laufen Träger 40 % langsamer.',
        tipHead: 'So geht’s:', tip: 'Umgehe die Steigung zu Fuß oder baue eine teure Seilbahn mit wenig Durchsatz.' }],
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
      text: 'Carriers move 40% slower on the marked slopes.',
      tipHead: 'How to:', tip: 'Walk around the slope or build a costly cableway with limited throughput.' }] },
  },
};

// The salt works and acid tower will follow as their own tested rule.
CHAPTER_2.salzkueste = {
  ...CHAPTER_2.bergpass,
  name: 'Salzküste', biome: 'coast', bridgesOnly: true,
  blurb: 'Ein langer Küstenweg umschließt die Lagune. Baue dein Netz zwischen Wald und Wasser.',
  idea: 'Neu: Küstenweg an der Lagune',
  path: [[-1, 4], [20, 4], [20, 12], [6, 12], [6, 21], [31, 21], [31, 17], [40, 17]],
  resources: { ...CHAPTER_2.bergpass.resources, coal: [[31, 9, 2, 2]], oil: [[31, 13, 2, 2]], water: [[33, 0, 7, 14], [34, 14, 6, 3], [35, 18, 5, 8], [25, 7, 5, 3]] },
  where: { forest: 'rechts vom HQ', chainB: 'Erz liegt südlich, Kohle östlich der Lagune. Dein Netz muss um das Wasser.',
    chainC: 'Die Ölquelle liegt an der Küste.', chainD: 'Kupfer liegt links unten. Die Wickelei braucht auch Kohle.' },
  wonTip: 'Die Salzküste hält. Der Wind bringt heute nur Salz, keine Gegner.',
  campaign: { ...CHAPTER_2.bergpass.campaign, hp: 0.75,
    challenge: { kind: 'maxGateLeak', n: 1 },
    tech: ['doubleShift', 'chainB', 'depot2', 'ammoEff', 'reserve'],
    waves: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, { wave: 16, add: [['flyer', 6, 0.9, 4], ['runner', 16, 0.5, 30], ['colossus', 1, 1, 26]] }],
    learn: [{ id: 'coast', opens: [], when: { built: 'crossbow' },
      locked: 'Kommt mit deiner ersten Armbrust.', title: 'Neu: An der Lagune', icon: 'depot',
      text: 'Wasser versperrt Bauplätze und Lieferwege. Plane dein Netz um die Lagune herum.',
      tipHead: 'So geht’s:', tip: 'Suche trockenen Boden für Depots. Salz in der Suppe zählt nicht als Baumaterial.' }] },
};
CHAPTER_2_EN.salzkueste = {
  name: 'Salt Coast', blurb: 'A long coastal road surrounds the lagoon. Build your network between forest and water.',
  idea: 'New: Coastal road by the lagoon',
  where: { forest: 'right of the HQ', chainB: 'Ore lies south and coal east of the lagoon. Your network must go around the water.',
    chainC: 'The oil well lies by the coast.', chainD: 'Copper lies bottom left. The coil works also needs coal.' },
  wonTip: 'Salt Coast holds. Today the wind brings only salt, no enemies.',
  campaign: { learn: [{ locked: 'Comes with your first crossbow.',
    title: 'New: By the lagoon', text: 'Water blocks building sites and deliveries. Plan your network around the lagoon.',
    tipHead: 'How to:', tip: 'Find dry ground for depots. Salt in the soup does not count as building material.' }] },
};
