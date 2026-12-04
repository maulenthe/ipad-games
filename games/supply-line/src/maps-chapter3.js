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
    // Probe Luftweg (QA-Spaß 04.12.): flyers and air ships leave the middle lane at column 22 and fly straight over the
    // frozen lake to the south lane (sim/map.js buildAir). A flak by the lake is its own choice of place.
    airway: [[-1, 3], [31, 3], [31, 11], [22, 11], [12, 20], [40, 20]],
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
          tip: 'Flieger kürzen über den See ab (gestrichelte Linie). Eine Flak am Ufer trifft sie dort. Das Eisen brauchen auch deine Mörser.',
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
    blurb: 'Der Fluss ist gefroren, dein Netz reicht über das Eis. Nach Welle 7 bricht es – dann zählen nur die Brücken.',
    idea: 'Neu: Das Eis bricht',
    biome: 'winter',
    cols: 40,
    rows: 26,
    thaw: 7, // the ice carries until this wave is over (sim/thaw.js)
    path: [[41, 6], [25, 6], [25, 12], [7, 12], [7, 19], [33, 19], [33, 26]],
    hq: { col: 13, row: 15 },
    camera: { col: 17, row: 13 },
    resources: {
      // The river runs in three steps from the north-west to the south (2 tiles wide, no corner gaps).
      water: [[17, 0, 2, 9], [18, 8, 2, 9], [19, 16, 2, 10]],
      bridge: [[17, 2, 2, 2], [19, 22, 2, 2]],
      forest: [[10, 13, 2, 2], [15, 17, 2, 2], [3, 21, 3, 2], [30, 9, 3, 2], [26, 15, 2, 2], [2, 7, 3, 2]],
      coal: [[9, 16, 2, 2]], // beside the HQ
      ore: [[21, 13, 2, 2], [20, 4, 2, 2]], // only on the far bank: over the ice, or by the north bridge
      oil: [[35, 22, 2, 2]],
      copper: [[2, 3, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ',
      chainB: 'Kohle liegt links vom HQ. Erz gibt es nur am anderen Ufer: über das Eis oder an der Brücke oben.',
      chainC: 'Die Ölquelle liegt rechts unten hinter der Brücke.',
      chainD: 'Kupfer liegt links oben. Die Wickelei braucht auch Kohle.',
      chainF: 'Gas gibt es am Eis: eine Gasbohrung am Ufer neben dem HQ reicht.',
    },
    wonTip: 'Das Eis ist weg, dein Nachschub fließt über die Brücken.',
    campaign: {
      hp: 0.9,
      startTech: ['chainB', 'chainF'],
      // Ground waves with beetles (armour: mortars need iron from the far bank), flyers and airships for the flak.
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 4, 0.6, 6]] }, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6,
        { wave: 7, add: [['beetle', 3, 2.4, 8], ['flyer', 6, 0.5, 6]] }, 8, { wave: 9, add: [['beetle', 4, 2.2, 8]] },
        { wave: 10, add: [['airship', 3, 4, 10]] }, 11, { wave: 12, add: [['beetle', 5, 2, 8], ['flyer', 12, 0.3, 6]] },
        13, { wave: 14, add: [['airship', 5, 3, 10], ['beetle', 5, 2, 12]] },
        { wave: 15, add: [['colossus', 1, 1, 20], ['beetle', 6, 2, 8]] },
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve'],
      // Third star: few depots – plan one crossing instead of two.
      challenge: { kind: 'maxBuilt', type: 'depot', n: 9, plural: 'Depots' },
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
          title: 'Kette F und Flak', icon: 'flak',
          text: 'Die Gasbohrung steht nur am Eis. Das Flakwerk macht aus Gas und Eisen Schrapnell. Die Flak trifft nur Flieger.',
          tipHead: 'So geht’s:',
          tip: 'Auch die Flak braucht Eisen. Ohne Weg über den Fluss steht sie nach dem Eisgang still.',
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
        tipHead: 'How to:', tip: 'Flyers cut across the lake (dashed line). A flak on the shore hits them there. Your mortars need the iron too.',
      }],
    },
  },
  eisgang: {
    name: 'Ice Break',
    blurb: 'The river is frozen, your network reaches over the ice. After wave 7 it breaks – then only the bridges count.',
    idea: 'New: The ice breaks',
    where: {
      forest: 'next to the HQ',
      chainB: 'Coal lies left of the HQ. Ore lies only on the far bank: over the ice or at the bridge at the top.',
      chainC: 'The oil well lies bottom right behind the bridge.',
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
        locked: 'Comes after wave 3.', title: 'Chain F and flak',
        text: 'The gas well stands only by the ice. The flak works turns gas and iron into shrapnel. The flak hits only flyers.',
        tipHead: 'How to:', tip: 'The flak needs iron too. Without a way over the river it stands still after the ice breaks.',
      }],
    },
  },
};
