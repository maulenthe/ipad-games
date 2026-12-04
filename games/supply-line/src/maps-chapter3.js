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
    path: [[-1, 3], [31, 3], [31, 11], [7, 11], [7, 20], [40, 20]],
    hq: { col: 19, row: 7 },
    camera: { col: 19, row: 11 },
    resources: {
      // The lake between the middle and the south lane, a pond in the east beside the turn of the path.
      water: [[12, 14, 14, 4], [34, 6, 4, 3]],
      forest: [[15, 7, 2, 2], [24, 7, 2, 2], [2, 5, 3, 3], [34, 13, 3, 3], [27, 22, 3, 2], [12, 22, 3, 2]],
      ore: [[25, 5, 2, 2]], // east of the HQ, one depot away
      coal: [[13, 5, 2, 2]], // west of the HQ, one depot away
      // Chains C and D only outside the campaign (classic and endless use all chains).
      oil: [[36, 23, 2, 2]],
      copper: [[2, 22, 2, 2]],
    },
    where: {
      forest: 'links und rechts neben dem HQ',
      chainB: 'Erz liegt rechts vom HQ, Kohle links. Je ein Depot reicht.',
      chainC: 'Die Ölquelle liegt rechts unten hinter dem letzten Pfad.',
      chainD: 'Kupfer liegt links unten. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es am Eis: am See unter dem mittleren Pfad oder am Teich rechts. Das Flakwerk braucht auch Eisen.',
    },
    wonTip: 'Der Frostsee hält. Deine Flak hat den Himmel frei geschossen.',
    campaign: {
      hp: 0.85,
      startTech: ['chainB', 'chainF'],
      // Air waves: flyers in tight flocks (one burst hits several), airships (armour 3) from wave 6.
      waves: [
        1, 2, { wave: 3, add: [['flyer', 4, 0.6, 6]] }, 4, { wave: 5, add: [['flyer', 6, 0.6, 8]] },
        { wave: 6, add: [['airship', 2, 4, 10]] }, 7, { wave: 8, add: [['flyer', 14, 0.3, 6], ['airship', 3, 4, 14]] }, 9,
        { wave: 10, add: [['airship', 5, 3, 8]] }, { wave: 11, add: [['flyer', 20, 0.3, 4]] },
        { wave: 12, add: [['airship', 6, 3, 6]] }, 13, { wave: 14, add: [['flyer', 24, 0.3, 4], ['airship', 6, 3, 16]] },
        { wave: 15, add: [['colossus', 1, 1, 20], ['airship', 8, 3, 10]] },
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve'],
      // Third star: at most 6 crossbows at any time – the air needs flak, the ground mortars.
      challenge: { kind: 'maxBuilt', type: 'crossbow', n: 6, plural: 'Armbrüste' },
      learn: [
        {
          id: 'flak', opens: ['gaswell', 'flakworks', 'flak'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          title: 'Neu: Kette F und Flak', icon: 'flak',
          text: 'Kette F ist frei. Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger, aber alle im Umkreis der Explosion.',
          tipHead: 'So geht’s:',
          tip: 'Eine Flak zwischen zwei Pfaden trifft beide. Das Eisen brauchen auch deine Mörser: Teile es klug auf.',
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
      forest: 'left and right of the HQ',
      chainB: 'Ore lies right of the HQ, coal on the left. One depot each is enough.',
      chainC: 'The oil well lies bottom right behind the last path.',
      chainD: 'Copper lies bottom left. The coil works also needs coal.',
      chainF: 'Gas comes from the ice: at the lake below the middle path or at the pond on the right. The flak works also needs iron.',
    },
    wonTip: 'Frost Lake holds. Your flak has cleared the sky.',
    campaign: {
      challenge: { plural: 'crossbows' },
      learn: [{
        locked: 'Comes after wave 2.', title: 'New: Chain F and flak',
        text: 'Chain F is open. The gas well stands only by the ice. The flak works turns gas and iron into shrapnel. The flak hits only flyers, but every one near the burst.',
        tipHead: 'How to:', tip: 'A flak between two paths hits both. Your mortars need the iron too: share it wisely.',
      }],
    },
  },
};
