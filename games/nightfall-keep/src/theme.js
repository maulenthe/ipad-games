// The one place for colours, fonts and visual constants (STANDARDS §5, ART.md).
// "Ein Märchenreich in Pastell": soft day palette, deep blue night, warm light.

export const THEME = {
  toastBottom: 128, // px: a message stands this far above the bottom edge (style.css .toast)
  // World palette per time of day; the renderer blends between them.
  day: {
    bg: '#cfd6d0',
    grass: '#93b77d',
    grassLight: '#bad29a',
    grassEdge: '#729453',
    road: '#e3d3b0',
    roadEdge: '#d2bf98',
    roof: '#d98c6a',
    stone: '#e9e1d3',
    fog: '#cfd6d0',
    fogAlpha: 0.85,
    enemy: '#5b3d6b',
    slot: '#fbf7ef',
    shadow: '#3b3a36',
    shadowAlpha: 0.14,
  },
  night: {
    bg: '#192436',
    nightHorizon: '#747297',
    grass: '#2c3a4f',
    grassLight: '#33445c',
    grassEdge: '#26334a',
    road: '#455164',
    roadEdge: '#404a5d',
    roof: '#9a6450',
    stone: '#a9b0bf',
    fog: '#0f1624',
    fogAlpha: 0.9,
    enemy: '#6b4a7d',
    slot: '#c9d2e3',
    shadow: '#05080f',
    shadowAlpha: 0.3,
  },
  // Accents that do not change with the time of day.
  accent: {
    gold: '#f2c46b',
    light: '#ffd98a',
    lightAlpha: 0.35,
    window: '#ffd98a',
    eye: '#ff9e7a',
    fire: '#ff9e5a',
    preview: '#e0645a',
    previewText: '#fff4ef',
    calm: '#56657a', // a way around a wall on a side that is secured anyway
    shieldPreview: '#494a75',
    arrowShaft: '#fffaf0',
    flash: '#ffffff',
    wood: '#c4956a',
    woodDark: '#9a7049',
    towerTop: '#7f9cc4',
    ruin: '#9a948a',
    hp: '#6fbf73',
    hpLow: '#e07a5f',
    hpBg: '#3b3a36',
    select: '#f2c46b',
    firefly: '#e9f7a8',
    frontier: '#826345',
    streetTree: '#6c9262',
    nightTree: '#607587',
    hostileOutline: '#ffc3ab',
    troopOutline: '#e5f2ff',
    forest: '#6f9a6a',
    grove: '#c8b6e2',
    troop: '#7f9cc4',
    ghostRim: '#3b2f25', // dark rim of a wall preview
    pair: '#4f9e57', // build preview: a pair bonus works here
    pairRim: '#f4ffe6',
  },
  painted: {
    daylight: '#e2e6ae', moonlight: '#546784',
    groveDay: '#496a4c', groveNight: '#31465b',
    leafDay: '#9aba65', leafNight: '#637991',
    flowerDay: '#f9d996', flowerNight: '#697dad',
    pathDay: '#f7e5bd',
    enemyCowl: '#443454',
  },
  // NK 3.0 landscape (terrain maps): [day, night] pairs, blended by the renderer.
  landscape: {
    meadow: ['#93b77d', '#2c3a4f'], meadowLight: ['#b9d398', '#36485f'], meadowDark: ['#7aa266', '#26334a'],
    hillLight: ['#c3da9c', '#40546f'], hillShade: ['#6a9160', '#1f2a3d'],
    water: ['#86bfd4', '#24405c'], waterLight: ['#e0f5f7', '#5d7fa0'], bank: ['#b9a27a', '#2f3a4d'],
    rock: ['#b7b2a7', '#535b6e'], rockLight: ['#ebe6da', '#737c91'], rockShade: ['#86817a', '#363d4e'],
    ore: ['#dcab32', '#7c7158'], oreLight: ['#fff2b0', '#a99f86'], // NK-188 gold vein: seams, nuggets, glints
    // NK-140 coast: open sea, shallow water at the shore, dark cracks in the cliff.
    deep: ['#4a86ab', '#142b47'], shallow: ['#a6dcd8', '#3a6680'], cliffDark: ['#6d675f', '#272c3a'],
    mountain: ['#a9b2ab', '#2b364a'], mountainShade: ['#848f8c', '#1d2638'], snow: ['#f6f3ec', '#9aa6bd'],
    trunk: ['#86603f', '#3a3640'], pine: ['#4f7a55', '#2a3d50'], leaf: ['#9aba65', '#4f6684'], leafDark: ['#5e8a56', '#2c3e52'],
    flower: ['#f9d996', '#697dad'], blossom: ['#f2a7a0', '#6c6f9c'], tuft: ['#6d9a5c', '#26344a'],
    lane: ['#dcc79c', '#414b5d'], laneEdge: ['#c2aa7c', '#363f50'],
    field: ['#dcc47c', '#4b5058'], furrow: ['#b39a56', '#3a3f49'], sprout: ['#8fb565', '#3d5060'],
    bridge: ['#a87b52', '#4b4249'], bridgeDark: ['#7a5538', '#2f2b33'],
    // NK-149 autumn cover (autumn.js): fallen leaves in gold, rust and brown (here, so the falling leaves never miss a colour).
    leafRed: ['#c4532f', '#3f3a56'], leafBrown: ['#8e5d34', '#302d3c'], leafGold: ['#efc25a', '#5c6380'],
    stake: ['#a97848', '#564a4d'], stakeLight: ['#d9b07a', '#7d6b66'],
    // NK-173 palisade logs: shaded right half, sharpened tips of fresh cut wood, rope lashings.
    stakeShade: ['#86592f', '#433a40'], stakeCut: ['#f0d6a4', '#8c7c72'], stakeCutShade: ['#c99d63', '#6a5c5a'], rope: ['#d8bf86', '#776b63'],
    roof: ['#c8674e', '#5e434b'],
    smoke: ['#f6f2ea', '#8d97ab'], villager: ['#d98c6a', '#7a5a58'], villagerAlt: ['#7f9cc4', '#4c5c78'],
    guard: ['#5b79a8', '#7088bb'], helm: ['#c9cdd2', '#b4bccb'],
    wool: ['#f6f1e6', '#8e97ab'], woolShade: ['#d8cebd', '#687288'], muzzle: ['#4b3d3b', '#2a2631'],
    villagerMoss: ['#8fa86a', '#4f5f55'], skin: ['#f1c9a3', '#8a7470'], hood: ['#8a5a44', '#4a3c42'],
    lamp: '#ffd27a', ok: '#5aa35f', blocked: '#d9574b',
    // Ground details (landscape.js): bare earth, wheel ruts, moss on stones, mushroom caps.
    dirt: ['#bfa274', '#363f51'], dirtLight: ['#d8c196', '#414a5c'], rut: ['#b39468', '#323b4c'],
    moss: ['#7f9c58', '#33465a'], cap: ['#d0584a', '#5e4152'],
    // NK-171 masonry of stone walls and gates (render-walls.js): warm light stone (ART.md #e9e1d3), shaded face, mortar joints.
    masonry: ['#ddd0b6', '#5d6376'], masonryTop: ['#f2eadb', '#787f96'], masonryShade: ['#a3906f', '#3a3f51'], mortar: ['#8a775c', '#2b2f3f'],
    // v0.155: Feldstein (stage 3) is grey and rough, Quader (stage 4) the warm stone above, the Festung (stage 5) nearly white.
    masonryField: ['#b9b0a4', '#525a70'], masonryTopField: ['#d3ccc1', '#6d768f'], masonryShadeField: ['#7f756a', '#343a4d'],
    masonryFine: ['#ebe3d2', '#6a7188'], masonryTopFine: ['#fbf6ea', '#8a92aa'], masonryShadeFine: ['#b3a68e', '#434a60'],
    banner: ['#c8402f', '#6e3a44'], bannerHem: ['#f2c46b', '#97805a'],
    // Trampled grass where enemies walked (render-trails.js).
    trodden: ['#b2a764', '#252f42'], straw: ['#e8dca0', '#4a556c'],
  },
  // A map's own face (CONFIG terrain `look`): these keys replace the landscape colours above.
  looks: {
    autumn: {
      meadow: ['#b3b06c', '#2e3a4a'], meadowLight: ['#d2c98a', '#38475a'], meadowDark: ['#9c9a58', '#283446'],
      hillLight: ['#d7cd8f', '#43546b'], hillShade: ['#8b8a4f', '#202a3b'],
      leaf: ['#e3a24c', '#5f6480'], leafDark: ['#c3693d', '#3a3f58'], pine: ['#5c7a4e', '#2a3d50'],
      flower: ['#f2c46b', '#6f7aa3'], blossom: ['#e2845a', '#6d6a92'], tuft: ['#968e4e', '#283446'],
      field: ['#e0b860', '#4b5058'], sprout: ['#c9a752', '#3d5060'],
    },
    // NK-149 Weidenfurt: fresh river meadow, silver-green willows, a gravel ford instead of a bridge.
    ford: {
      meadow: ['#8fba78', '#2b3b50'], meadowLight: ['#b6d696', '#35495f'], meadowDark: ['#73a262', '#25344a'],
      willow: ['#9fbd76', '#4a6080'], willowLight: ['#d6e6ae', '#6b809f'], willowDark: ['#5f8550', '#2a3c50'],
      gravel: ['#e0c99a', '#4d5366'], gravelDark: ['#b0946a', '#353b4c'],
    },
    moor: {
      meadow: ['#8a9566', '#27364a'], meadowLight: ['#a6aa7a', '#304258'], meadowDark: ['#6e7752', '#212e42'],
      // NK-144 moor cover (moor.js): peat, bog pools, reeds, lilies, cotton grass, snags, plank walks.
      peat: ['#6f5b3f', '#1d2534'], peatDark: ['#4a3b29', '#151b27'],
      bog: ['#4d6a5c', '#16263a'], bogShallow: ['#7d7a4c', '#1f2a36'], bogDeep: ['#2c4240', '#0e1a2a'], bogLight: ['#d8e8dc', '#6d8fae'],
      reed: ['#9c9250', '#384254'], reedLight: ['#d2c98a', '#4e5a70'], reedHead: ['#6a4529', '#2a2630'],
      lily: ['#6e9a4c', '#2a4253'], lilyLight: ['#a9c97a', '#3e5a6c'], cotton: ['#fbf8ef', '#a2aec6'],
      snag: ['#b2a898', '#545a6c'], snagDark: ['#6c6355', '#2c303c'],
      plank: ['#a5845a', '#4a4349'], plankLight: ['#c09e70', '#57505a'], plankDark: ['#5e4630', '#231f26'],
      hillLight: ['#a8b383', '#3c4f66'], hillShade: ['#5c6e4c', '#1c2737'],
      water: ['#6f9a8c', '#203b52'], waterLight: ['#cfe3d6', '#56788f'], bank: ['#8b7a58', '#2c3646'],
      leaf: ['#7f9a5a', '#4a6178'], leafDark: ['#4d6a46', '#2a3b4e'], pine: ['#3f5f48', '#253849'],
      flower: ['#ebe3b4', '#6b7da5'], blossom: ['#b99ccb', '#6a6c98'], tuft: ['#5c7748', '#233145'],
    },
    heath: {
      meadow: ['#aaa86d', '#3a3a52'], meadowLight: ['#c6c38b', '#44465f'], meadowDark: ['#8f8f58', '#2f3046'],
      hillLight: ['#c9a9c4', '#55507a'], hillShade: ['#86697f', '#2c2a42'],
      leaf: ['#8a9a55', '#4d5c74'], leafDark: ['#5e6f3e', '#2f3c4e'], pine: ['#4f6646', '#273a4b'],
      flower: ['#b073a8', '#7a6aa0'], blossom: ['#d99ac6', '#8270a4'], tuft: ['#8d7a8a', '#2f3046'],
      field: ['#dcc072', '#4e5060'], sprout: ['#b8a455', '#3f4e5e'],
      // NK-143 heath cover (landscape.js heathCover): heather mounds, gorse in bloom, birches.
      heather: ['#8f5288', '#4d4470'], heatherLight: ['#c487bb', '#6e6396'], heatherStem: ['#6b5a4a', '#2c2c40'],
      gorse: ['#f2c21c', '#6d6a76'], gorseLeaf: ['#6d7a3e', '#2c3a48'], bark: ['#efe9dc', '#8b90a5'], barkMark: ['#4a433d', '#2a2a38'],
    },
    coast: {
      meadow: ['#9fb88a', '#2c3b50'], meadowLight: ['#c2d3a6', '#36485f'], meadowDark: ['#83a074', '#25334a'],
      hillLight: ['#c8d6ae', '#42566f'], hillShade: ['#7a9170', '#1f2b3e'],
      water: ['#5f9fbf', '#1c3552'], waterLight: ['#d6eff3', '#5a7c9c'], bank: ['#e6d7a8', '#4a4e5c'],
      rock: ['#c2bdb2', '#575f72'], rockLight: ['#f2eee4', '#777f95'], rockShade: ['#8c877f', '#383f50'],
      deep: ['#3f7ea6', '#132a45'], shallow: ['#9fdad3', '#356179'],
      leaf: ['#8fae6a', '#4d6582'], leafDark: ['#587f56', '#2b3d51'],
      flower: ['#f6f1e2', '#7b8bb0'], blossom: ['#e9a6b8', '#706f9c'], tuft: ['#93a874', '#2a384c'],
    },
    deepwood: {
      meadow: ['#7da066', '#223246'], meadowLight: ['#9dbb7c', '#2b3d53'], meadowDark: ['#5f8550', '#1b283b'],
      hillLight: ['#a5c180', '#344861'], hillShade: ['#4f7448', '#172234'],
      water: ['#5f9aa0', '#1d3850'], waterLight: ['#cbe8df', '#527590'], bank: ['#8a6f4e', '#2a3242'],
      leaf: ['#6f9a52', '#3d5574'], leafDark: ['#3f6a44', '#22344a'], pine: ['#2f5a45', '#1d3144'],
      flower: ['#f3e7a0', '#7a8bb0'], blossom: ['#e07d6a', '#6c6890'], tuft: ['#4d7442', '#1e2b3e'],
      field: ['#cfbd6e', '#454b55'], sprout: ['#7aa555', '#35485a'],
    },
    // The final mountain: cool rock-green ground with scree, rock ridges with snow caps, a brook, dark pines.
    alpine: {
      meadow: ['#b9bfae', '#323e54'], meadowLight: ['#cfd3c3', '#3c4a62'], meadowDark: ['#a2aa95', '#2a354b'],
      hillLight: ['#e4e6dc', '#55647e'], hillShade: ['#7f8379', '#252f44'],
      water: ['#8fc4da', '#2f4d6c'], waterLight: ['#effafc', '#7f9fbd'], bank: ['#9c988e', '#3c4558'],
      rock: ['#bcb8b0', '#596176'], rockLight: ['#f1efea', '#79829a'], rockShade: ['#86837d', '#363d50'],
      mountain: ['#b4b6b2', '#2f3a50'], mountainShade: ['#868a88', '#1f283a'],
      crag: ['#b3b3a8', '#4a556b'], cragLight: ['#dcdcd2', '#6f7c96'], cragShade: ['#85857c', '#273044'],
      scree: ['#a3a297', '#3a4458'], foam: ['#ffffff', '#a6bdd4'],
      leaf: ['#7d9c6a', '#46607e'], leafDark: ['#4f7556', '#283c50'], pine: ['#2f5446', '#1d3142'],
      flower: ['#dcd6f2', '#7c8ab4'], blossom: ['#7f9ad8', '#5e6c9c'], tuft: ['#8a937a', '#2c374c'],
    },
    winter: {
      meadow: ['#e3e9ec', '#4a5a74'], meadowLight: ['#f7f9fa', '#56688a'], meadowDark: ['#ccd6dd', '#3e4c64'],
      hillLight: ['#ffffff', '#6b7d9c'], hillShade: ['#b4c2cd', '#34415a'],
      water: ['#a8cede', '#3a5878'], waterLight: ['#f3fbfd', '#8fb0cc'], bank: ['#c6d1d8', '#3c4860'],
      leaf: ['#e4ece9', '#7d8fae'], leafDark: ['#7d9a8a', '#3a4c62'], pine: ['#4a6c62', '#2c4054'],
      flower: ['#ffffff', '#8597b8'], blossom: ['#cf8a80', '#7a6a8c'], tuft: ['#b1bfc6', '#3e4c64'],
      lane: ['#cbbca2', '#56607a'], laneEdge: ['#b2a389', '#4a5470'],
      dirt: ['#c9c2b4', '#4a5670'], dirtLight: ['#dcd8cf', '#55627c'], rut: ['#b7ad9b', '#46526a'], moss: ['#f4f7f8', '#6b7d9c'],
      field: ['#ece8de', '#5a6278'], furrow: ['#c5bca9', '#4a5268'], sprout: ['#d4dcd6', '#55657c'],
      trodden: ['#b3c2cc', '#36435c'], straw: ['#97a9b6', '#2f3b52'],
      masonryTop: ['#f8fafb', '#8d9cba'], masonryTopField: ['#eef2f5', '#8494b2'], masonryTopFine: ['#ffffff', '#97a5c2'], // NK-171: snow lies on the walls
      stakeCut: ['#fbfdfe', '#9aa9c4'], stakeCutShade: ['#dfe7ee', '#7d8ba6'], // NK-173: snow caps on the palisade tips
      // NK-145 frost cover (frost.js): ice shelves, snow tracks, drifts.
      ice: ['#d6e8f0', '#5d7896'], iceLight: ['#f4fbfd', '#8aa4c0'], iceShade: ['#9fb6c8', '#33405a'],
      snowBright: ['#fbfdfe', '#6f82a3'], snowTrack: ['#dcdcd6', '#56627c'], snowGlint: ['#ffffff', '#8b9dbc'],
      // Snow hills (frost.js snowHill): lit side below the brightest snow, blue shade side (Art 14.12.).
      snowLit: ['#eef3f6', '#5e7090'], snowShade: ['#b9c6d6', '#33405a'],
    },
  },
  // Snow on winter (and a little on alpine) maps, mist on the moor, gulls on the coast, fireflies in the deep wood.
  // NK-110 moving water: light streaks drift downstream (px, per second); surf washes the beach on the coast.
  water: { step: 8, spacing: 18, seaSpacing: 12, lateral: 0.78, middle: 0.3, travel: 56, rate: 0.3, dash: 15, bend: 2.2, width: 1.7, seaWidth: 2.6,
    alpha: 0.65, nightAlpha: 0.15, bridgeClear: 14, seaBeach: 110, surf: 0.8, foam: 3.4, surfIn: 4, surfReach: 22, stackFoam: 7,
    swell: [70, 130, 200] },
  // NK-140 cliff coast (coast.js), distances in world px from the sea line towards the land: grass `lip` (± wiggle),
  // rock `face` height (± wiggle), coves at parts of the coast length (sand `sand` wide, face × (1 − coveFace)),
  // sea stacks (count, radius range, distance beyond the shore), shallow bands [width, colour, alpha],
  // broken ledges [depth × face, noise seed], share of skipped cracks, `jag` = rough edge, `shadow` = cliff shadow on the water.
  coast: { step: 8, lip: 388, lipWiggle: 12, face: 62, faceWiggle: 14, jag: 5, shadow: 26, crackSkip: 0.35, coves: [0.38, 0.66], coveHalf: 120, coveFace: 0.7,
    sand: 66, stacks: 9, stackR: [12, 30], stackNear: 18, stackFar: 150, stackGap: 30, open: 3000,
    shallow: [[260, 'water', 1], [130, 'shallow', 0.4], [55, 'shallow', 0.55]], ledges: [[0.55, 11], [0.8, 13]] },
  weather: { flakes: 70, flakeSpeed: 26, flakeShade: '#7f93a8', mist: 6, area: 700, gulls: 7, gull: '#3d4550',
    fireflies: 40, firefly: '#f3f7a0',
    // NK-149 falling leaves over Steinkrone: count, fall speed px/s, size range, sideways sway px.
    leaves: 40, leafSpeed: 30, leafSize: [3.6, 5.6], leafSway: 26 },
  // NK-149 autumn cover (autumn.js): leaf carpets on the rim of every forest (`perForest`, radius range, `rim` px beyond
  // the edge; `perHill`/`perRock` at hill feet and beside rocks), loose leaves (in threes, `leaf` px) on the meadow, leaf heaps blown to the roadside beyond the village (`heapEvery` px along a road).
  autumn: { perForest: 11, perHill: 3, perRock: 2, carpetR: [24, 50], carpetLeaves: 46, rim: 14, scatter: 200, leaf: 3, heapEvery: 120, heapSize: [9, 15],
    clearRoad: 22, roadSide: 26, villageMargin: 40 },
  // NK-149 Weidenfurt (ford.js): willows every `step` px on both banks in groups of `group` (share `groups` of the groups grow,
  // `skip` share of the trees left out), trunk `bank` (+ up to `bankSpread`) px beyond the
  // water, crown size range, hanging `strands`, kept `clearRoad` px off roads; the ford's gravel bed is `bed` × the bridge
  // width long and `bedWide` px across, with `stones` stepping stones.
  ford: { step: 40, group: 4, groups: 0.45, skip: 0.2, bank: 10, bankSpread: 16, size: [14, 25], strands: 13, clearRoad: 48,
    bed: 1.2, bedWide: 27, stones: 5, stone: 6.5, pebbles: 40 },
  // NK-078 village props (village-props.js): fences, woodpiles, stumps, training yard, tower torches, well and market.
  // Farm plots: a fan between `inner` and `outer` world px on the fence ellipse (`squash`), `gap` rad of headland,
  // an earth edge, furrows every `row` px, a crop mark every `mark` px along a furrow, poppies on grain.
  // Hills: a shaded flank (copy shifted `shift` × r to the top left) and a sunlit rim (`rim` × r to the bottom right).
  // Forest clumps: `wave` = frequency of the clump wave (1/world px); above `glade` a tree gives way to a glade;
  // trees grow up to `grow` larger in the dense part of the wave.
  // NK-136: `blossom` = share of leaf trees with blossoms; `sway` = crown sway in px per px of tree size at full bend;
  // leaf trees closer than `swayReach` × build radius sway (less towards that edge), the rest stay in the static picture.
  // NK-143 heath (Rabenhöhe): heather patches on open ground, gorse and birches only outside the largest village ground
  // (gorse from `gorseMargin` px beyond it, so the first picture shows its yellow bloom; QA 14.12.).
  // NK-144 moor (Nebelmoor): a pool is a main lobe and two side lobes (× r), squashed to `squash` in y (inside its circle);
  // reeds in `reedClumps` + r / `reedPerRadius` clumps on the rim, mostly on the far side,
  // a lily pad per `lilyEvery` px of radius, cotton grass around pools and loose, tussocks, snags and plank walks only
  // beyond the largest village ground + `villageMargin`; peat stains spread to `peatSpread` × pool radius.
  moor: { reedClumps: 2, reedPerRadius: 22, clumpSpread: 0.9, rim: 1.12, open: 0.86, cattails: 0.3, lilyEvery: 12, cottonPerPool: 10, cottonReach: 40, cotton: 160, tussocks: 120,
    snags: 26, clearRoad: 26, villageMargin: 40, peatSpread: 1.8, walkWidth: 26, plank: 7, plankGap: 2, missing: 0.04, postEvery: 6, bridgeGap: 24 },
  // NK-145 frost (Frostmark): open channel = `channel` × brook width (only there the streaks move), ice rim `rim` px,
  // a crack or snow patch every `crackStep` px (share `snowOnIce` snow); snow road: banks `bank` px, track `track` px,
  // grit every `gritEvery` px; wolf tracks only beyond the largest village ground + `villageMargin`.
  // Drifts only in the lee of forest, hills and keep: the wind blows along `wind` (top left → bottom right), a drift lies
  // `leeGap` px behind the obstacle edge (± `leeSpread` × r across the wind), size from `driftSize` × the obstacle's
  // `leeScale`, at least `driftGap` px apart, at most `perCell` drifts in each `cell` (one iPad picture at zoom 1) → never more than 4 × `perCell` in view.
  // Snow hill: cast shadow shifted `cast` × r, a soft blue flank in `flank` steps, a lit crest `rim` × r (Art 14.12.).
  frost: { channel: 0.38, rim: 3, crackStep: 14, snowOnIce: 0.3, bank: 40, track: 29, gritEvery: 23, driftSize: [20, 52],
    wind: [0.6, 0.8], leeGap: 10, leeSpread: 0.55, leeScale: { forest: 1.1, hill: 0.9, keep: 0.75 }, keepLee: 90, perCell: 3, cell: [1180, 820], driftGap: 90,
    hill: { cast: [0.1, 0.15], castAlpha: 0.65, flank: [[0.2, 0.3], [0.11, 0.35], [0.05, 0.4]], rim: 0.06, rimAlpha: 0.7, stalks: 7 },
    clearRoad: 24, villageMargin: 40, tracks: 6, trackReach: 260, trackPrints: 40, trackStep: 11, trackWander: 0.18,
    // NK-150 a road over the ice: the repainted brook reaches `reach` px beyond the crossing, footprints every `step` px.
    iceCross: { reach: 30, step: 7 } },
  // NK-170 calm meadow: share of clumps on edges, edge band and open-meadow cell (world px), road edge and bank offset,
  // flower patches (at most one per patchCell square, tries per cell, blossoms per patch, radius, gap between patches).
  meadowCalm: { edgeShare: 0.7, band: 22, cell: 200, clearRoad: 24, roadEdge: 17, bank: 7, tries: 30000,
    patchCell: 500, patchTries: 12, blossoms: [6, 12], patchR: 22, patchGap: 180 },
  heath: { patches: 90, sprigs: 34, mounds: 4, patchR: [26, 60], gorse: 90, gorseSize: [12, 22], gorseBloom: 16, gorseMargin: 12, birches: 18, clearRoad: 30, villageMargin: 60 },
  forest: { wave: 0.03, glade: 0.62, grow: 0.22, blossom: 0.18, sway: 0.11, swayReach: 2 },
  hillRelief: { shift: 0.09, rim: 0.05, shade: 0.3, light: 0.55 },
  // NK-181 hill face: contour strokes (rings × r, dash and gap in radians, the shade side as angle range from the light),
  // a few light strokes on the lit flank, stones on the shade foot (× r, size px), a sheep trail from the foot up to `top` × r.
  hillFace: { rings: [0.9, 0.74, 0.56], dash: 0.13, gap: 0.09, shadeFrom: -0.35, shadeTo: 2.75, width: 1.8, alpha: 0.5,
    lit: 12, litWidth: 1.5, litAlpha: 0.7, stones: [1, 3], stoneAt: [0.78, 0.9], stoneSize: [6, 11],
    trailFrom: 30, trail: 0.96, top: 0.32, wiggle: 0.13, trailWidth: 4, trailAlpha: 0.6 },
  // QA 16.12.: the crest of a ridge, back → spur tip (× reach), bend and shift (× r), band and line in world px.
  hillCrest: { back: 0.55, tip: 0.8, bend: 0.08, steps: 8, shift: [-0.06, -0.12], band: 14, bandAlpha: 0.35, line: 2.2,
    lineAlpha: 0.75, shade: [2, 4], shadeAlpha: 0.35 },
  // NK-139 mountains at the map edge: jag = ridge noise (× r), cap = snow depth below the peak (× r) and teeth on its foot.
  mountainForm: { jag: 0.12, shoulderLight: 0.55, bands: 3, capDepth: 0.36, capTeeth: 6, snowShade: 0.32, footPines: 5 },
  // NK-139 rocky knolls on the alpine map: ledges (× r), cliff band under each ledge (× ledge r), snow fields [dx, dy, size, seed] on the top ledge.
  cragForm: { shade: 0.14, shadeAlpha: 0.75, rim: 0.06, ledges: [0.72, 0.42], cliff: 0.17, cracks: 5, boulders: 6,
    snow: [[-0.3, -0.25, 0.42, 3], [0.25, -0.05, 0.22, 5], [-0.7, 0.45, 0.16, 9]] },
  // NK-176: the bowman on an archer tower. `spots` = where he stands on each picture ([x, y] as parts of the picture size from
  // its centre: the parapet's top edge); `loose` = part of the reload in which he pulls the bow; `pull` px; `lookSpeed` rad/s by day.
  towerCrew: { scale: 1.35, loose: 0.6, pull: 2.6, lookSpeed: 0.25, longbow: 1.7, // a longbow is this much taller than a bow
    spots: { 'tower-stage-1': [0.02, -0.02], 'tower-stage-2': [0, -0.09], 'tower-stage-3': [0, -0.06], 'tower-stage-4': [0, -0.04], 'tower-stage-5': [0, -0.05], 'tower-archer': [0.13, -0.03], 'tower-archer-longbow': [0.1, -0.085], 'tower-archer-ballista': [0.22, -0.15] },
    // QA-Spaß 16.12.: a fighting tower at the start zoom. Ring at the foot (world px, × upgrade scale; `minScreen` = least line
    // width in screen px), a wave per shot (`wave` s, grows to 1 + `grow`), a flash on top (`flash` s, radius `flashR` world px,
    // at least `flashScreen` screen px); `top` = shot point without a bowman ([x, y] as parts of the picture, like `spots`).
    fight: { rx: 30, squash: 0.5, drop: 12, width: 2.5, minScreen: 3, alpha: 0.85, color: '#f2c46b', core: '#fff6dc',
      wave: 0.45, grow: 0.7, flash: 0.16, flashR: 7, flashScreen: 9, top: { mage: [0, -0.39], other: [0, -0.3] } } },
  village: { field: { inner: 27, outer: 57, squash: 0.84, gap: 0.05, edge: 2.5, row: 5.5, mark: 7, poppies: 5, grow: 12 },
    // NK-128: ears bend with a wave (px, rad/s, rad/px); gusts swell and fade every ~2π/gustSpeed seconds.
    wind: { bend: 1.6, speed: 2.2, wave: 0.045, gustSpeed: 0.35 },
    // NK-129 chimney smoke: where it leaves each picture ([x, y] as parts of the picture size from its centre; a third value 1 =
    // the picture has no chimney, a small brick stack `stack` (w, h as parts of the size) is drawn there). Pictures without an entry
    // do not smoke. A puff rises `rise` px, drifts `drift` px downwind and up to `lean` px more in a full gust (the same gust
    // that bends the ears); a gust flattens the rise by `flatten`. Houses smoke `day` strong by day and `night` once their people are home.
    chimney: { puffs: 3, speed: 0.3, rise: 44, drift: 8, lean: 16, flatten: 0.3, wobble: 3, r0: 3.5, grow: 8, alpha: 0.62, day: 0.8, night: 1, tint: ['#ddd6cb', '#8d97ab'],
      stack: [0.07, 0.09], brick: ['#b0705a', '#4f4352'], cap: ['#6e4c44', '#2f2a36'],
      tops: {
        'village-house': [0.07, -0.3, 1], 'village-house-thatch': [-0.23, -0.34], 'village-house-shingle': [-0.125, -0.445],
        farm: [0.03, -0.37, 1], 'farm-large': [-0.11, -0.35, 1], 'barracks-v2': [0.056, -0.29, 1], 'barracks-knights': [-0.083, -0.33, 1],
        'farm-storehouse': [0.17, -0.2, 1], 'barracks-spears': [-0.19, -0.08, 1],
      } },
    // NK-129: spots tried for the fruit tree of a plain house, [back, across] from the lane; kept this far from other things.
    orchard: [[20, -32], [46, -22], [42, 34]], orchardClear: 10,
    // NK-130: preview of the next farm level while the farm is selected (dash and width in screen px).
    nextFields: { color: '#fbf7ef', fill: 0.3, line: 0.95, dash: 7, width: 2.5 },
    fenceRadius: 64, fenceStep: 0.24, stumps: 3, stumpReach: 150, clearBuilding: 30, clearRoad: 16, torchSpread: 25, torchDrop: 14,
    // NK-176 at the tower foot, [back, across] from the lane: an archer tower has a straw target and an arrow barrel, a mage tower
    // three rune stones whose glyphs glow at night in the tower's colour (`rune`: base, fire, frost path).
    tower: { target: [18, 38], quiver: [-8, -30], runes: [[30, -16], [36, 2], [30, 20]],
      rune: { base: '#f2c46b', fire: '#ff9a5c', frost: '#9fd8f0' }, glow: 14, orb: [0, -0.39], orbGlow: 16 },
    // NK-177 barracks, market and guild with life; spots are [dx, dy] from the building, in front of it (the first free one counts).
    // Sentry paces `sentrySpan` px every `sentryPeriod` s (walking `walkShare` of each half); buyers stand `buyerFront` px before
    // the stall, `buyerGap` apart (one per market level); the craftsman stands `smith[0]` px beside the bench.
    trades: { sentry: [[30, 30], [-30, 30], [38, 12]], stall: [[38, 28], [-38, 28], [0, 46]], crates: [[-36, 16], [36, 14], [-20, 40]],
      sign: [[-34, 22], [34, 22]], bench: [[36, 28], [-36, 28], [0, 44]], buyerFront: 11, buyerGap: 10, propGap: 6, yardClear: 34,
      sentryPeriod: 11, sentrySpan: 16, buyerPeriod: 7, buyerSpan: 12, buyerOffset: 1.3, walkShare: 0.15, hammerSpeed: 5.5, smith: [9],
      torchGlow: 16, signSwing: 0.12, signScale: 1.4, gild: ['#e0b04a', '#8a7444'],
      // NK-179 workers at woodcutter, stonemason and mine: tool per building, swing speed (rad/s), tunic colour, tool head
      // [back, front, width] px across the handle (hammer = the guild's mallet).
      tools: { lumber: 'axe', mason: 'chisel', mine: 'pick' }, swingSpeed: { axe: 3.6, chisel: 7, pick: 3 },
      tunic: { axe: 'villagerAlt', chisel: 'villager', pick: 'villagerMoss' },
      heads: { hammer: [1.3, 1.3, 2], axe: [0.4, 2.2, 1.8], chisel: [1.1, 1.1, 1.6], pick: [2.4, 2.4, 0.9] } },
    wellHouses: 3, marketBuildings: 8, flameOuter: '#ffb347', flameInner: '#fff1b8', oreGlint: '#f2c46b',
    roof: ['#d98c6a', '#6b4f55'], awning: ['#c9604f', '#5e3f4c'],
    // NK-079 damage: grey smoke below 66 % LP, flames below 33 %; ruins smoulder on ash.
    smokeBelow: 0.66, fireBelow: 0.33, smokeDark: ['#5a5054', '#8f8798'], ash: ['#7d7369', '#2b2a33'], char: '#3d332f',
    // NK-165 master stage (level 3): the building stands on a low cobbled plinth (rx × ry world px, `rise` px high,
    // `drop` px below the slot centre), cobbles in two rings; colours [day, night]. QA 15.12.: warm sandstone with dark
    // joints (`mortar`, `joint` px around each cobble) – grey on grey did not stand out from the towers and the grass.
    plinth: { rx: 26, ry: 12, rise: 4, drop: 15, cobbles: 12, cobble: [2.6, 3.8], joint: 0.9, kerb: 5, kerbDash: [7, 1.6],
      side: ['#9c6a3c', '#3f3a4a'], top: ['#d9a86a', '#6b6070'], stone: ['#efcd92', '#80748a'], mortar: ['#5e4127', '#2a2835'] },
    // NK-153 a ruin reads as a burnt house: a broken stone footing (`half` world px, stubs `stub` high), two charred posts
    // (`post` high), rubble in [day, night] stone, and embers that glow red at night (`emberGlow` = pool opacity at full night).
    ruin: { half: 17, stub: [3, 9], post: [15, 24], stones: 5, embers: 4, stone: ['#a59c8e', '#4f5468'], stoneTop: ['#cbc3b4', '#676d83'],
      ember: '#ff7a3d', emberCore: '#ffd27a', emberGlow: 0.6, glowRx: 34, glowRy: 22, flicker: 5,
      // NK-156 by day a thin column of smoke rises `rise` world px over a ruin (seen at start zoom); a tap on it (±`hitHalf`) opens the ruin.
      column: { rise: 120, puffs: 8, speed: 0.1, lean: 16, size: [3, 9], opacity: 0.6, color: ['#77716c', '#5a5866'], hitHalf: 22, signGap: 6, signHit: 24 } } },
  // The keep per stage (0 Holzturm .. 4 Festung): picture size and yard radius in keep radii / world units; `lift` = how far the picture's
  // middle stands above the site (share of its size). `growSeconds`: a new stage rises out of its dust.
  // NK-123: buildings at or below `front` keep radii (the yard centre) stand in front of the keep and are drawn after it.
  keep: { front: 0.42, size: [3.8, 4.7, 5.3, 5.9, 6.4], lift: [0.27, 0.1, 0.22, 0.22, 0.2], growSeconds: 0.7, squash: 0.62, yard: [126, 126, 126, 126, 126],
    wave: { delay: 0.35, speed: 330, dust: 0.55, color: ['#efe6d2', '#8088a0'] }, // the new material runs outwards at `speed` px/s, `dust` seconds of dust
    torches: [2, 3, 4, 5, 6], yardLight: 0.55,
    // NK-138 the yard grows with the keep: trodden earth → gravel → cobbles → flagstones with a cobbled border.
    // Colours are [day, night]; `wobble` = how ragged the edge is per stage; banners stand on the rim
    // (angles × π from east, + = towards the viewer); the first `banners[stage]` of them are up.
    court: { wobble: [0.07, 0.07, 0.05, 0.015, 0.012], scale: 2, banners: [0, 1, 2, 4, 6],
      bannerAt: [0.04, 0.96, -0.22, 1.22, 0.2, 0.8], pole: 30, cloth: [15, 10], wave: 1.6, waveSpeed: 3.1,
      earth: ['#d8c39b', '#46526a'], earthDark: ['#c4ab7f', '#3c475c'], straw: ['#ecd58c', '#6a6c70'],
      gravel: ['#e0d6c2', '#4f5a6e'], pebble: ['#b7ab96', '#38425a'], pebbleLight: ['#f5efe3', '#66718a'],
      cobble: ['#e0d6c3', '#535e77'], cobbleLight: ['#ebe4d6', '#5c6781'], mortar: ['#cbbfa8', '#465069'], cobbleSize: [9, 8],
      flag: ['#ebe3d4', '#5b6681'], curb: ['#bab2a4', '#4b5468'], curbDark: ['#8d8579', '#2f3749'], curbLight: ['#d9d2c5', '#5b6580'],
      tuft: ['#7da363', '#2b3a4e'], poleWood: ['#7a5a3a', '#3b3644'], fence: ['#c69a68', '#6b6070'], finial: ['#f2c46b', '#a08a5a'],
      colors: [['#d9644f', '#7d4c55'], ['#f2c46b', '#8e7d5a']], hem: ['#fbf7ef', '#8a90a6'] } },
  // 3.0: a lane starts as a thin trodden track and wears in over `wearNights` to its full width
  // (base + perLoad × √traffic, at most max); from `rutsFrom` px it shows cart ruts and pebbles.
  lane: { base: 5, perLoad: 2.4, max: 18, fresh: 0.4, wearNights: 4, rutsFrom: 11, pebbles: 0.05 },
  roadMark: { ink: '#fbf7ef', radius: 40 }, // the turning ring that shows a place on the map (gap in the ring, defence offer)
  // v0.154 the side the enemy comes from: a red cone from the edge to the keep, chevrons that walk inwards, one sign with faces and numbers.
  attackSide: { edge: { reach: 66, gap: 34, look: 200, step: 18, tries: 14, off: 62, clearWall: 90 }, out: 330, wide: 150, tip: 26, near: 0.1, far: 0.5, chevrons: 4, speed: 0.16, size: 17,
    sign: { face: 40, font: 20, pad: 10, gap: 10 } },
  // v0.154 squads: the way to the wall, the shield on a manned section, the pulse of a threatened one.
  squad: { route: '#e5f2ff', badge: '#33507f', ink: '#fbf7ef', lift: 46, pulse: 4.4, danger: '#c7372d', hot: '#ffb35c',
    veil: 'rgba(10, 16, 32, 0.3)' },
  archerTower: { size: 76, lift: 19 }, // v0.155: the tower picture of the keep's stage, its foot on the wall corner
  // Map signs keep `gap` screen px apart; a sign tries `tries` rows up and down.
  signs: { gap: 6, tries: 4, screenMargin: 14 },
  attackCamp: { size: 112, roadside: 68, glow: 0.58 }, // the camp stands CONFIG.map.campBack behind the attack marker
  attackEdge: { sidePadding: 104, bottomPadding: 98, margin: 14, stack: 34 },
  troopSpriteSize: 36,
  // NK-080 village life: troops drill on their yard by day and walk (not jump) between yard and post;
  // farms send a cart of food to the nearest barracks along the lanes.
  life: { walk: 260, snap: 900, row: 4, spacing: 18, rowGap: 12, drill: 3.2, lunge: 2.5,
    cartSpeed: 18, carts: 4, cartSteps: 10, doorClear: 30, keepClear: -14, ringFlat: 0.8,
    // Villagers: each house sends perHouse people to the nearest workplaces (farm, woodcutter, mine, mason) and back.
    perHouse: 2, villagers: 24, walkSpeed: 20, workTime: 7, homeTime: 4, step: 9, swing: 5, folkScale: 1.9,
    // NK-110 dusk: run home (px/s, at most runMax s), faster steps; the house light fades in over lightFade s.
    runSpeed: 55, runMax: 7, runStep: 1.7, lightFade: 0.6, lampGlow: 17,
    // NK-111: the pair bonus rises at the door for tagTime s when a paired carrier gets home.
    tagTime: 2.4, tagRise: 26, tagSize: 18,
    // NK-112 morning: people step out after dawnDelay s, spread over dawnStagger s; up to `menders` walk to the buildings
    // hit in the night and hammer for mendTime s (lane end within mendReach px, else straight); idle people stop greenClear px from the well.
    dawnDelay: 1.2, dawnStagger: 8, menders: 6, mendTime: 9, mendReach: 50, greenClear: 16,
    // NK-134 animals: sheep per farm level graze on open ground beside the fields (first free pasture of [angle from
    // "away from the keep", distance]); at dusk they trot to the lee of the farmhouse (`fold` px) and lie down; each starts
    // up to `lag` of the dusk blend later; `perHill` sheep graze at the top of each free hill trail (NK-181). Hens peck beside each house garden and go in at dusk.
    animals: { perFarm: [2, 3, 4], pastures: [[0, 88], [0.9, 88], [-0.9, 88], [2.1, 56], [-2.1, 56], [2.7, 56], [-2.7, 56]],
      perHill: 3, fieldArc: 1.75, spread: 14, amp: 7, amble: 0.35, fold: 30, huddle: 7, lag: 0.35, scale: 2.2, step: 10,
      hens: 2, henFront: 4, henSide: 36, henWander: 4, peck: 3.1, henScale: 1.7,
      legs: 5, heads: 6, box: [-17, -21, 34, 28] } }, // NK-191: a sheep as a still picture (leg and head steps, world px)
  // Approved enemy sprites. Sizes account for the transparent margins of each asset.
  enemySpriteSize: {
    raider: 45, wolf: 40, ram: 58, king: 112, shieldbearer: 64, ogre: 72, bat: 50, shaman: 50, hydra: 105, darkness: 112,
  },
  battleLight: { roadOpacity: 0.3, roadWidth: 9, enemyOpacity: 0.2, enemyRadius: 0.6, enemyOffset: 9 },
  // NK-131: cold counter-light. Home light is amber, the enemy's light is violet: every `every`-th walker (by id) of the
  // kinds in `carry` and every boss holds a torch (at most `max` on screen). Its pool lights the road around the troop;
  // the camp burns in the same colour. Sizes for a picture of 50 px (`base`), flame and pole grow with the picture.
  enemyTorch: { color: '#a46cff', core: '#f4ecff', every: 3, max: 24, carry: ['raider', 'shieldbearer', 'ram', 'shaman', 'ogre', 'king'],
    base: 50, rx: 72, ry: 40, drop: 10, pool: 1, hand: 0.3, grip: 0.08, pole: 28, flame: 8, flicker: 0.14, stick: '#4a3524',
    camp: { rx: 130, ry: 76, drop: 18, opacity: 0.95, day: 0.5 } },
  // QA 13.12.: smoke over each camp by day; puffs and rise (px) go from the lightest to the heaviest attack.
  // NK-168 stones (boulder in landscape.js): corners, radius range (× size), squash of the outline, flat foot (× size),
  // soft corner (× size), lit top face (offset × size, scale), bright facet (offset, scale), crack from this size on.
  // NK-187 rock fields: stones along the long axis (sizes × r: big in the middle, small at the tips; along/side × reach/r),
  // pebbles on the rim (rim = share of the reach, pebble size px), and the floor layers' alpha.
  rockField: { stones: 5, big: 0.4, small: 0.2, along: 0.62, side: 0.14, pebbles: 8, rim: [0.72, 0.9], pebble: [3, 5.5],
    shadowAlpha: 0.22, floorAlpha: 0.5, screeAlpha: 0.35, litAlpha: 0.3 },
  // NK-184 the sign under a build preview that takes a hill pasture (world px below the preview's centre)
  herdSign: { below: 54 },
  // NK-188 gold vein (landscape.js paintOreVein): stones along the seam like a rock field, gold seam width × stone size,
  // nuggets in the scree, glints `glintLift` px above the ground on the lit side (by day only).
  oreVein: { stones: 4, big: 0.42, small: 0.24, along: 0.55, side: 0.12, pebbles: 6, rim: [0.68, 0.88], pebble: [2.5, 4.5],
    shadowAlpha: 0.28, floorAlpha: 0.55, screeAlpha: 0.45, dustAlpha: 0.35, seam: 0.12, nuggets: 5, nugget: [2.2, 3.6], glints: 3, glint: 5, glintLift: 6 },
  rock: { corners: 7, round: [0.74, 1.1], squash: 0.78, foot: 0.5, soft: 0.14, top: [-0.1, -0.16], topScale: 0.74,
    lit: [-0.3, -0.32], litScale: 0.34, crackFrom: 7 },
  // NK-168 soft smoke puffs (drawPuff in drawing.js): picture size, night steps, size factor (the soft edge looks smaller),
  // alpha stops from the centre out, and a light top on the upper left [x, y, radius as parts of the picture, alpha by day].
  // NK-190: still props as pictures – `res` canvas px per world px, `box` [x0, y0, w, h] around the anchor, at most `cache` pictures.
  stamp: { res: 3, box: [-28, -32, 56, 50], cache: 400, plinth: [-30, -16, 60, 38] },
  puff: { size: 64, steps: 8, scale: 1.45, stops: [[0, 1], [0.45, 0.9], [0.75, 0.45], [1, 0]], light: [0.36, 0.34, 0.42, 0.5], lightColor: '#ffffff' },
  campSmoke: { puffs: [3, 7], rise: [70, 190], speed: 0.16, r0: 7, grow: 22, wobble: 6, lean: 26, alpha: 0.85, color: ['#6a46a8', '#9580bd'] },
  // QA 16.12.: the guide card keeps this gap above the button or the marked site of its step (ring = half the marker + border).
  levelStar: { r: 5.2, fill: '#f2c46b', rim: '#5b3a12' }, // one star at a building's foot per level above the first
  ghost: { alpha: 0.7, size: 62 }, // a building before ✓: its picture, this pale and this large
  // DOM panels (light paper look, also at night).
  ui: {
    panel: '#fbf7ef',
    panelAlpha: 0.96,
    text: '#3b3a36',
    muted: '#6f6a60',
    line: '#e4dccb',
    accent: '#f2c46b',
    accentText: '#8a5a00',
    danger: '#b5482f',
    safe: '#395e31',
    night: '#2c3a4f',
    nightText: '#fbf7ef',
    shadow: 'rgba(59,58,54,0.18)',
    backdrop: 'rgba(15,22,36,0.35)',
    field: '#ffffff',
  },
  // Council tree: one colour per branch (medallion) and a dark ink for outlines and text.
  council: { economy: { color: '#e3a92f', ink: '#7a4f00' }, military: { color: '#d0604a', ink: '#7c2617' },
    magic: { color: '#5d8fd0', ink: '#21446f' }, locked: '#e6e0d4' },
  report: { keep: '#b88631', houses: '#ce7857', workplaces: '#56814e', council: '#6c588e' },
  font: '-apple-system, BlinkMacSystemFont, "SF Pro Rounded", "SF Pro Text", system-ui, sans-serif',
  radius: { panel: 18, button: 14 },
  upgrade: { scale: [1, 1, 1.12, 1.24] },
  // NK-113: night light. A soft amber pool on the ground at each lit building (screen blend, no hard edge),
  // and a moonlit copy of each building sprite: moon blue over the roof, lighter at the foot where the pool lights it.
  nightLight: { color: '#ffa748', opacity: 0.95, rx: 74, ry: 44, drop: 12, keepRx: 190, keepRy: 120, keepDrop: 26,
    // Lit windows of the house pictures: [x, y, rx, ry] as parts of the picture size, from its centre (looked up per picture).
    windows: {
      'village-house': [[0.117, 0.183, 0.045, 0.09], [0.25, 0.15, 0.045, 0.09]],
      'village-house-thatch': [[-0.317, 0.133, 0.05, 0.06], [0.183, 0.15, 0.07, 0.06], [0.233, -0.067, 0.05, 0.04]],
      'village-house-shingle': [[0.117, 0.033, 0.07, 0.07], [-0.133, 0.033, 0.04, 0.05]],
      // NK-114: the keep in every stage, barracks, market, guild and mage tower (lit all night, no one walks home to them).
      'keep-stage-1': [[0, -0.06, 0.06, 0.05]],
      'keep-stage-2': [[-0.13, -0.19, 0.02, 0.025], [-0.07, -0.22, 0.02, 0.025], [0.09, -0.21, 0.02, 0.025], [0.17, -0.19, 0.02, 0.025]],
      'keep-stage-3': [[0.08, 0.017, 0.013, 0.03], [-0.073, 0.093, 0.013, 0.03]],
      'keep-stage-4': [[-0.11, -0.07, 0.012, 0.028], [-0.103, 0.017, 0.012, 0.028], [-0.107, 0.1, 0.012, 0.028], [-0.05, 0.13, 0.012, 0.028],
        [0.093, -0.06, 0.012, 0.028], [0.093, 0.05, 0.012, 0.028], [0.1, 0.15, 0.012, 0.028]],
      'keep-stage-5': [[-0.05, -0.15, 0.012, 0.028], [0, -0.18, 0.012, 0.028], [0.05, -0.15, 0.012, 0.028], [0, -0.083, 0.014, 0.03],
        [-0.347, -0.07, 0.012, 0.028], [0.35, -0.07, 0.012, 0.028], [-0.367, 0.217, 0.012, 0.028], [0.36, 0.217, 0.012, 0.028], [0, 0.33, 0.03, 0.03]],
      'barracks-v2': [[0.02, 0.075, 0.02, 0.015], [-0.25, 0.11, 0.03, 0.05]],
      'barracks-knights': [[0.066, -0.18, 0.012, 0.03], [0.3, 0.07, 0.012, 0.025]],
      'barracks-spears': [[-0.28, 0.19, 0.015, 0.035], [0.274, 0.22, 0.015, 0.035]],
      'village-market': [[0.18, -0.14, 0.02, 0.03], [-0.15, -0.11, 0.015, 0.03], [0.22, 0.23, 0.035, 0.07]],
      'village-guild': [[-0.06, -0.27, 0.012, 0.02], [0.01, -0.27, 0.012, 0.02], [0.14, 0.064, 0.012, 0.025], [0.22, 0.05, 0.012, 0.025],
        [0.286, 0.06, 0.012, 0.025], [0.13, 0.23, 0.012, 0.03], [0.24, 0.21, 0.012, 0.03], [-0.13, 0.03, 0.012, 0.025]],
      'tower-mage': [[-0.08, 0.1, 0.02, 0.04], [0.07, 0.1, 0.02, 0.04]],
    },
    windowOpacity: 0.9,
    flicker: 0.06, stops: [[0, 1], [0.15, 0.82], [0.3, 0.55], [0.45, 0.32], [0.6, 0.16], [0.75, 0.06], [0.9, 0.015], [1, 0]] },
  // Moonlight on building pictures: the picture is multiplied with a blue that is darker at the roof than at the foot,
  // so roofs and walls go blue-grey but keep their shading (not a flat blue veil).
  nightSprite: { top: '#45549a', foot: '#7279ad', size: 256, stretch: 1.25 }, // size: px of the small day and moonlit copies; day uses the copy up to size × stretch px on screen
  // Wooden wall line: upright pointed stakes (world px), drawn back to front.
  // NK-173: palisade logs `width` px thick every `gap` px, `rings` bark rings each, every `knot`-th log lashed at the rails;
  // a log of darker wood by chance `darkLog`; grass tufts at the outer foot every `tuftStep` px.
  wall: { gap: 5.5, width: 8, height: 19, jitter: 4, tip: 7, lean: 1.2, zigzag: 3.5, rails: [0.3, 0.68],
    rings: 2, knot: 2, darkLog: 0.3, tuftStep: 13, doubleBelow: 0.6, // a wall steeper than this on screen stands in two rows
    // NK-102: the bank of earth under a wall (width) and the gate where a road passes (half width, height, post, lintel).
    hpLift: 66, // QA 13.12.: the red LP badge over a hurt gate under attack, this far above the road
    banner: 2, // NK 3.0 point 4: the banner of a closed fortress stands this far above the right gate post
    bank: [12, 18, 20, 22, 26], walk: { offset: 11, lift: 9, width: 7, step: 9 }, // wall walk on the village side of a palisade
    fence: { height: 15, step: 21, post: 2.8, rails: [0.32, 0.72] }, // Holz: posts and rails
    // By look (0 Holz … 4 Festung): half width of the way, height, post or tower width, lintel; a road flatter than `sideGate` gets the side view.
    gate: [{ half: 23, height: 32, post: 9, lintel: 5, roof: 0 }, { half: 23, height: 42, post: 11, lintel: 6, roof: 11 }, { half: 25, height: 42, post: 14, lintel: 7 },
      { half: 25, height: 50, post: 15, lintel: 8 }, { half: 27, height: 58, post: 17, lintel: 9 }],
    sideGate: 0.72, gateBox: [-50, -140, 100, 184], // NK-191: the still picture of a gate (roof on top, near tower below)
    // Corner towers and wall ends by look: radius, height, torch height; an open end is `endScale` as wide.
    node: { r: [6, 12, 15, 17, 18], h: [22, 28, 27, 36, 44], torch: [24, 30, 30, 38, 46], endScale: 0.78, log: 4.2, box: [-30, -96, 64, 114] },
    // NK-116: torches along the wall (village side): distance by stage, none within gateClear of a gate;
    // within reach of a hurt gate they burn low (smoke: every second one, at `low`) or go out (broken).
    single: 36, // NK-116: half length of a single palisade across a road (drawn as a short wall)
    torch: { step: { wood: 84, stone: 68, fort: 56 }, inset: 12, gateClear: 40, reach: 110, low: 0.55,
      height: 24, drop: 6, poolRx: 58, poolRy: 34, halo: 22, pool: 0.75, flicker: 0.12,
      // NK-119 (QA 13.12.): flame and pole large enough to count the torches at start zoom.
      pole: 4, flame: [4.4, 7.6], core: 0.45 },
    // NK-121: guards walk the wall (one per `span` px by stage, at most `max`), `walk` px/s on patrol; when enemies strike a gate
    // within `reach`, they run (`run` px/s) to its sides, `flank` px apart. Drawn `scale` times the figure size, with a lantern at night.
    // NK-124 (QA 13.12.): larger and lighter, so they read at start zoom; two on a short wall. An attack on a building within
    // `watch` px of the wall calls them too: the lantern turns there as a `beam` (cone up to `length` px, `width` of it wide).
    guard: { span: { wood: 100, stone: 85, fort: 70 }, max: 9, margin: 14, walk: 9, run: 70, reach: 260, flank: 40,
      scale: 2.3, steps: 9, box: [-12, -44, 26, 58], lamp: 26, watch: 180, beam: { min: 24, length: 120, width: 0.36, spot: 28, light: 1 } },
    // NK-162: a small door (postern) where a village lane passes through a wall: `samples` steps per lane, none within `gateClear`
    // of a road gate or `endClear` of a wall end, doors closer than `merge` become one; no torch within `torchClear` (the door has a lamp).
    // Door `half` width and `height` by stage, a lamp `lamp` px right of it at `lampHeight`.
    postern: { samples: 16, gateClear: 46, endClear: 42, merge: 30, torchClear: 26,
      half: 9, height: { wood: 22, stone: 15, fort: 18 }, roof: 6, lamp: 13, lampHeight: 17, pool: 0.6, poolR: 30,
      box: [-16, -34, 34, 38] } }, // NK-191: the still picture of a postern (roof on top, hook to the right)
  // NK-171: stone walls as blocks of masonry. Height `h` and width `w` by stage; courses `course` px high, blocks `block` px long
  // (row offset ± `jitter` × block); merlons on the outer edge (`len` along, `depth` across, `h` tall, every `step` px);
  // moss or ivy at the foot every `mossStep` px (by chance `moss`); round corner towers of a fortified wall (`r`, `h`, `merlons`),
  // Each wall is painted once as a picture: `res` px per world px (at most `maxPic` px a side), `pad` px margin,
  // at most `cache` pictures; one not drawn for `keepMs` ms is dropped when a new one is painted.
  // Gates: towers `depth` × post deep; the portcullis hangs `raised` of the way down by day and drops at night.
  masonry: { walls: [{ h: 15, w: 8 }, { h: 26, w: 12 }, { h: 15, w: 15 }, { h: 19, w: 17 }, { h: 24, w: 20 }], bannerStep: 62, course: 4.6, block: 10, jitter: 0.15, faceMin: 0.05,
    merlon: { len: 6, depth: 4.5, h: 5, step: 11 }, mossStep: 30, moss: 0.6, ivy: 9,
    // v0.156: the wall walk is a darker band (`alpha`) between two rows of merlons, the inner row `inner` times wider apart; a wall that
    // runs towards the viewer (1 − |ux| over `from`) throws a shadow `reach` × its height to the right, `drop` of that down.
    walk: { alpha: 0.22, inner: 2 }, shadow: { from: 0.35, reach: 0.55, drop: 0.3, alpha: 0.26 },
    tower: { merlons: 10, squash: 0.55 }, gate: { depth: 0.75, raised: 0.3 },
    res: 2, maxPic: 1400, pad: 8, cache: 120, keepMs: 4000, // NK-173: wooden walls share the cache (day + night per wall)
    // NK-180: a stone wall near buildings is drawn in strips of about `strip` world px, each at its own depth: upright strips,
    // or strips across for a wall steeper than `stripSlope` (|dx| / length).
    strip: 56, stripSlope: 0.35 },
  ringPlan: { width: 7, dash: 14, color: '#f3e2b8' }, // NK-157: the rest of the chosen ring, dashed on screen
  hit: { shake: 2.5, swings: 3, door: '#d8452f', doorAlpha: 0.35 }, // NK-120: hit buildings shake, a hit gate's door glows red
  // Fog at the map edge (fog.js): colour day/night = the background, so the veil ends in it without a seam. The veil is one small picture
  // (`veilSize` px for the whole map, reaching `beyond` past the edge). `banks` soft clouds of `bank` world px radius (flattened by `flat`)
  // drift along the rim at `drift` px/s, `rim` px inside the fog's start, in rows `rows` apart, swaying `sway` px (`breathe` rad/s).
  // An enemy is fully visible after `emerge` px of road.
  // Gegenprobe 20.12.: the banks are lighter than the veil (`bankColor`, day/night) and lie in three rows deep into it,
  // so the fog reads as drifting clouds and not as a flat grey area.
  fog: { color: [[207, 214, 208], [25, 36, 54]], bankColor: [[243, 246, 240], [46, 61, 88]], veilSize: 256, beyond: 200, bankSize: 128, bankCore: 0.62,
    banks: 54, bank: [170, 320], flat: 0.6, drift: 7, rim: 40, rows: 150, sway: 26, breathe: 0.12, emerge: 110 },
  // Smooth motion (motion.js): a move longer than `snap` px in one step is a jump, not a slide. Figures closer than `gap` px step
  // apart (eased with `aside` per second, skipped above `crowd` figures). The step: one footfall every body × `stride` px,
  // lifted by body × `lift`, tilted by `tilt` rad – tied to the distance walked, so feet never slide.
  motion: { snap: 60, gap: 15, aside: 6, crowd: 140, stride: 0.6, lift: 0.085, tilt: 0.045, flap: [9, 2.2] },
  dayNightSeconds: 2, // soft palette blend between day and night
};

// --- Colour helpers (no allocation-heavy work per frame) -------------------

const cache = new Map();
function rgb(hex) {
  let c = cache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    cache.set(hex, c);
  }
  return c;
}

/** Blend two hex colours (t = 0 -> a, 1 -> b), optional alpha. Returns a CSS colour string. */
export function mix(a, b, t, alpha = 1) {
  const A = rgb(a); const B = rgb(b);
  const r = Math.round(A[0] + (B[0] - A[0]) * t);
  const g = Math.round(A[1] + (B[1] - A[1]) * t);
  const bl = Math.round(A[2] + (B[2] - A[2]) * t);
  return alpha >= 1 ? `rgb(${r},${g},${bl})` : `rgba(${r},${g},${bl},${alpha})`;
}

/** Hex colour with alpha as CSS string. */
export function alpha(hex, a) {
  const c = rgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

/** Blended world palette for night factor t (0 = day, 1 = night). Keys map to CSS strings. */
export function blendPalette(t, out = {}) {
  const D = THEME.day; const N = THEME.night;
  for (const k of Object.keys(D)) {
    if (typeof D[k] === 'number') out[k] = D[k] + (N[k] - D[k]) * t;
    else out[k] = mix(D[k], N[k], t);
  }
  return out;
}

/** Push the UI palette into CSS custom properties (style.css uses only these variables). */
export function applyCssTheme(root = document.documentElement) {
  const u = THEME.ui;
  const set = (k, v) => root.style.setProperty(k, v);
  set('--panel', alpha(u.panel, u.panelAlpha));
  set('--panel-solid', u.panel);
  set('--text', u.text);
  set('--muted', u.muted);
  set('--line', u.line);
  set('--accent', u.accent);
  set('--accent-text', u.accentText);
  set('--danger', u.danger);
  set('--safe', u.safe);
  set('--night', u.night);
  set('--night-text', u.nightText);
  set('--shadow', u.shadow);
  set('--backdrop', u.backdrop);
  set('--field', u.field);
  set('--bg', THEME.day.bg);
  set('--fire', THEME.accent.fire);
  set('--font', THEME.font);
  set('--r-panel', `${THEME.radius.panel}px`);
  set('--r-button', `${THEME.radius.button}px`);
  set('--locked', THEME.council.locked);
  for (const [source, color] of Object.entries(THEME.report)) root.style.setProperty('--report-' + source, color);
}
