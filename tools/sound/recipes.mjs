/**
 * How each sound file is made from its recordings (doc 05). One entry for
 * each file in `public/assets/audio/`. Change a number here, run
 * `npm run sound -- <file>`, and listen.
 *
 * `loop`: seconds of a loop whose end runs into its start over `cross`
 * seconds. Without it, the sound plays once. `level` is the loudness in LUFS
 * for a loop, and the highest peak in dBFS for the others.
 *
 * Each layer takes a Freesound recording by its number, from `from` seconds
 * through ffmpeg filters. One that plays once lasts `for` seconds, with
 * `shape` the seconds it takes to rise and to fall. `db` sets the layers
 * against each other, `at` delays one, and `own` is the length of a recording
 * too short for the loop, which then goes round by itself.
 *
 * A track of music is one layer. Its `from` and `loop` are where the piece
 * sounds most like itself again, so that it goes round without a seam.
 */

/** Under water: the top is gone and the bottom is not boomy. */
const under = (hz) => `highpass=f=45,lowpass=f=${hz}`;

/**
 * The recordings the sounds are made from, all from Freesound and all in the
 * public domain (CC0 1.0), checked on each one's own page on 2026-12-22, and
 * the coast's on 2026-12-23. `user`
 * is the number in the address of the recording's preview.
 */
export const SOURCES = {
  meanwhile: buckley('Meanwhile', 'meanwhile', '2025/01/Meanwhile'),
  solace: buckley('Solace', 'solace', '2020/05/sb_solace'),
  petrichor: buckley('Petrichor', 'petrichor', '2019/05/sb_petrichor'),
  permafrost: buckley('Permafrost', 'permafrost', '2022/08/Permafrost'),
  aurora: buckley('Aurora', 'aurora', '2021/10/Aurora'),
  computations: buckley(
    'Computations in a Snowstorm (No Cello)',
    'computations',
    '2019/01/sb_computations_altmix',
  ),
  ephemera: buckley('Ephemera', 'ephemera', '2020/03/sb_ephemera'),
  222893: { title: 'Wind Chimes 02.wav', by: 'Adelantemos', user: 2386532 },
  279048: { title: 'Sea waves in a cave', by: 'Eelke', user: 670687 },
  146408: { title: 'Sand on Paper, Dragged - Long', by: 'crashoverride6', user: 1274078 },
  581338: {
    title: 'dekk_fractanimal_dragging_brick_concrete.wav',
    by: 'johnnydekk',
    user: 5790048,
  },
  799521: { title: 'Rock sliding', by: 'Throndronis', user: 14610131 },
  807186: { title: 'Boulder Roll', by: 'sound368', user: 4846901 },
  352356: {
    title: 'Gentle small waves lapping on shore.wav',
    by: 'Alex_hears_things',
    user: 2309965,
  },
  382286: { title: 'Glass Harp.wav', by: 'BeeProductive', user: 4298084 },
  121193: { title: 'crack nut.wav', by: 'gusgus26', user: 2147722 },
  552006: { title: 'Twig being snapped (multiple takes)', by: 'ZoshP', user: 11786132 },
  148319: {
    title: 'Hydrophone under North Saskatchewan River, Edmonton',
    by: 'darren154',
    user: 1305800,
  },
  170672: { title: 'Singing bowl, low and quiet', by: 'eliasheuninck', user: 1407 },
  194712: { title: 'tadpole munching on hydrophone', by: 'acs272', user: 1168680 },
  256251: { title: 'Wine Glass Sustained Note F#6', by: 'spectral9', user: 2511199 },
  322990: { title: 'Glass Aquaphone Drone 2', by: 'be-steele', user: 589889 },
  326304: { title: 'sandfall5.wav', by: 'Wagna', user: 3271346 },
  328307: {
    title:
      "Aquatic sound of the mangrove from the boat close to Punta Allen in the Sian Ka'an Biosphere Reserve",
    by: 'felix.blume',
    user: 1661766,
  },
  331047: { title: 'Kalimba (C-note)', by: 'foochie_foochie', user: 2603667 },
  393819: { title: 'Underwater Ambience', by: 'Kinoton', user: 2247456 },
  447731: { title: 'HAND-LEAF-CRUNCH.WAV', by: 'Emerare', user: 6166553 },
  459813: { title: 'Waves on a sand bar', by: 'plantmonkey', user: 182472 },
  486271: { title: 'R30-25-Strange Rain into Water.wav', by: 'craigsmith', user: 2524442 },
  490339: { title: 'OCEAN_FAR.aif', by: 'muse88', user: 371140 },
  517614: { title: 'LITTLE GUIRO "ANIMAL" - 4', by: 'SamuelGremaud', user: 8031303 },
  521950: { title: 'Water Impact', by: 'Kastenfrosch', user: 311243 },
  530167: {
    title: 'Underwater Beneath Waterfall or Rain (Loopable).wav',
    by: 'Osiruswaltz',
    user: 4574070,
  },
  539808: { title: 'Sea light surf_distant.wav', by: 'denkmal', user: 2396346 },
  551921: { title: 'Tiny_Soft_Lay_Down_Wood_Table_12.wav', by: 'Joao_Janz', user: 9961300 },
  558764: { title: 'Fishing trawler engine.wav', by: 'itinerantmonk108', user: 2397507 },
  616335: { title: 'Singing Bowl - Soft Stick Meditative Hit', by: 'Rimych', user: 11045601 },
  628404: { title: 'Water dripping after the rain', by: 'xkeril', user: 13504080 },
  630436: {
    title: 'Underwater crackling sounds_Hydrophone.wav',
    by: 'KaleidacousticsAudio',
    user: 13875907,
  },
  635282: { title: 'soft knocks on door', by: 'DrFahrts', user: 10249017 },
  661853: { title: 'Sea Snails in a rockpool.wav', by: 'sertuser', user: 14502819 },
  691805: { title: 'G4 soft - kalimba', by: 'hollandm', user: 5309408 },
  695925: { title: 'whale', by: 'cera.stes', user: 15102983 },
  705058: {
    title: 'Sea waves underwater, back and forth, close to the rocks with water bubbles',
    by: 'felix.blume',
    user: 1661766,
  },
  760849: { title: 'Underwater Motion', by: 'NapierFreesound', user: 15363503 },
  761559: { title: 'crab walking', by: 'stuniverso', user: 16036556 },
  824088: {
    title: 'Sea blowhole, splashing. Bufador de mar, salpica.',
    by: 'SonoRec',
    user: 2467044,
  },
  828623: { title: 'bug legs tapping', by: 'c64cosmin', user: 7834773 },
  842183: { title: 'Page Turn Free', by: 'AardsReal', user: 13307919 },
  868855: {
    title: 'Mangrove Ambience at the Old Port - Cayenne, French Guiana',
    by: 'felix.blume',
    user: 1661766,
  },
};

export const RECIPES = {
  // Music: a piece for each place, one for fear, and the two layers (T175).
  'music-drift': track('meanwhile', 30.4, 100.3),
  'music-mangrove': track('solace', 43.1, 115.2),
  'music-lagoon': track('petrichor', 15, 126.2),
  'music-channel': track('permafrost', 65.4, 137.8),
  'music-sea': track('aurora', 13.3, 111.5),
  'music-coast': track('ephemera', 23.5, 113.5),
  'music-uneasy': track('computations', 179.2, 115.4),
  // Both are in D: A, B, D, E and F sharp, without the glass's G.
  'layer-chime': {
    ...track(222893, 14.4, 53.9),
    stereo: false,
    layers: [{ id: 222893, from: 11.4, af: 'highpass=f=200,lowpass=f=2600', db: 0 }],
    cross: 3,
  },
  'layer-shimmer': {
    ...track(382286, 29, 62.2),
    stereo: false,
    layers: [
      {
        id: 382286,
        from: 26,
        af: 'highpass=f=350,bandreject=f=805:width_type=h:w=90,bandreject=f=805:width_type=h:w=90,aecho=0.7:0.6:340|710:0.35|0.25',
        db: 0,
      },
    ],
    cross: 3,
  },

  // Beds, one for each place.
  'drift-bed': {
    stereo: true,
    loop: 60,
    cross: 4,
    level: -20,
    layers: [
      // The recording is nearly all below hearing: lift what is above it.
      { id: 393819, from: 20, af: 'highpass=f=60,highpass=f=60,lowpass=f=700', db: 24 },
      { id: 490339, from: 6, af: under(420), db: 0 },
    ],
  },
  'mangrove-bed': {
    stereo: true,
    loop: 60,
    cross: 4,
    level: -20,
    layers: [
      // Recorded under a mangrove's water: the small clicks of what lives there.
      { id: 328307, from: 30, af: 'highpass=f=80,lowpass=f=6000', db: 0 },
      // The birds and insects above, heard through the surface.
      { id: 868855, from: 20, af: 'highpass=f=250,lowpass=f=1100', db: 10 },
      { id: 628404, from: 12, af: 'highpass=f=200,lowpass=f=1800', db: 9 },
    ],
  },
  'lagoon-bed': {
    stereo: true,
    loop: 60,
    cross: 4,
    level: -20,
    layers: [
      // Snapping shrimp, the real sound of warm shallow seas.
      { id: 630436, from: 60, af: 'highpass=f=300,lowpass=f=9000', db: 0 },
      { id: 539808, from: 5, af: under(700), db: 4 },
    ],
  },
  'channel-bed': {
    stereo: true,
    loop: 60,
    cross: 4,
    level: -20,
    layers: [
      // Under a river: water that moves.
      { id: 148319, from: 60, af: 'highpass=f=70,lowpass=f=1600', db: 0 },
      { id: 630436, from: 200, af: 'highpass=f=1200,lowpass=f=5000', db: -16 },
    ],
  },
  'sea-bed': {
    stereo: true,
    loop: 70,
    cross: 6,
    level: -24,
    layers: [
      { id: 393819, from: 120, af: 'highpass=f=50,highpass=f=50,lowpass=f=260', db: 22 },
      { id: 490339, from: 2, af: under(220), db: 0 },
    ],
  },
  'pools-bed': {
    stereo: true,
    loop: 60,
    cross: 4,
    level: -21,
    layers: [
      // Under water beside rocks: the swell comes in, bubbles, and goes.
      { id: 705058, from: 0.2, own: 18, af: 'highpass=f=60,lowpass=f=1500', db: 0 },
      { id: 279048, from: 47, af: 'highpass=f=90,lowpass=f=1000', db: -2 },
      // The small ticks of what lives in a rock pool.
      { id: 661853, from: 13, own: 34, af: 'highpass=f=500,lowpass=f=6000', db: -12 },
    ],
  },
  'cove-bed': {
    stereo: true,
    loop: 60,
    cross: 4,
    level: -23,
    layers: [
      { id: 352356, from: 4, af: 'highpass=f=80,lowpass=f=1100', db: 4 },
      { id: 393819, from: 60, af: 'highpass=f=60,highpass=f=60,lowpass=f=420', db: 9 },
    ],
  },
  rain: {
    stereo: true,
    loop: 40,
    cross: 3,
    level: -20,
    layers: [
      { id: 486271, from: 8, af: 'highpass=f=150,lowpass=f=2600', db: 0 },
      { id: 530167, from: 0, own: 13.333, af: 'highpass=f=120,lowpass=f=900', db: -12 },
    ],
  },
  engine: {
    loop: 20,
    cross: 3,
    level: -18,
    layers: [{ id: 558764, from: 2, af: 'highpass=f=35,lowpass=f=320', db: 0 }],
  },
  // Something very heavy pulled over the bed: stone on stone, slowed down until it is low.
  'net-drag': {
    loop: 20,
    cross: 3,
    level: -18,
    layers: [
      {
        id: 799521,
        from: 14,
        af: 'asetrate=48000*0.42,aresample=48000,highpass=f=40,lowpass=f=420,lowpass=f=700,acompressor=threshold=0.01:ratio=5:attack=30:release=500:makeup=4',
        db: 0,
      },
      {
        id: 581338,
        from: 40,
        af: 'asetrate=48000*0.35,aresample=48000,highpass=f=35,lowpass=f=160,acompressor=threshold=0.004:ratio=8:attack=20:release=500:makeup=8',
        db: -4,
      },
      {
        id: 799521,
        from: 24,
        af: 'asetrate=48000*0.3,aresample=48000,highpass=f=40,lowpass=f=300,acompressor=threshold=0.01:ratio=5:attack=30:release=500:makeup=4',
        db: 0,
      },
      // The sand that hisses over it.
      {
        id: 146408,
        from: 0,
        af: 'asetrate=48000*0.7,aresample=48000,highpass=f=500,lowpass=f=2600,acompressor=threshold=0.03:ratio=4:attack=50:release=600',
        db: -8,
      },
      // The weight, met by a stone, twice.
      ...[
        [7.4, 0.42, -7],
        [16.1, 0.36, -9],
      ].map(([at, slow, db]) => ({
        id: 807186,
        from: 0,
        af: `asetrate=48000*${slow},aresample=48000,lowpass=f=220,afade=t=in:d=0.02,afade=t=out:st=0.5:d=0.9,adelay=${at * 1000}:all=1,apad=whole_dur=30`,
        db,
      })),
    ],
  },

  // What the shrimp does, for as long as it does it.
  graze: {
    loop: 3.2,
    cross: 0.1,
    level: -28,
    layers: [{ id: 194712, from: 0.1, af: 'highpass=f=500,lowpass=f=5000', db: 0 }],
  },
  sense: {
    loop: 20,
    cross: 3,
    level: -26,
    layers: [
      { id: 322990, from: 60, af: 'highpass=f=250,lowpass=f=2400', db: 0 },
      {
        id: 256251,
        from: 1,
        own: 10,
        af: 'asetrate=48000*0.5,aresample=48000,lowpass=f=1500',
        db: -14,
      },
    ],
  },
  burrow: {
    loop: 3.4,
    cross: 0.3,
    level: -26,
    layers: [{ id: 326304, from: 0.7, af: 'highpass=f=300,lowpass=f=3800', db: 0 }],
  },

  // Played once.
  // One small foot on the bed: a crab's claw tip, and the body of a finger tap under it.
  ...many(
    'tap',
    [
      [0.65, 4.996, 4],
      [1.909, 4.953, 6],
      [0.529, 3.82, 5],
      [1.31, 3.35, 14],
      [1.788, 3.672, 4],
      [2.487, 2.242, 22],
    ].map(([crab, finger, db]) =>
      once(-16, [
        {
          id: 761559,
          from: crab - 0.006,
          for: 0.05,
          af: 'highpass=f=600,lowpass=f=2800,lowpass=f=4200',
          shape: [0.004, 0.036],
        },
        {
          id: 828623,
          from: finger - 0.006,
          for: 0.07,
          af: 'highpass=f=250,lowpass=f=1500',
          db,
          shape: [0.004, 0.05],
        },
      ]),
    ),
  ),
  // One beat of a pair of swimmerets: a single stroke of a run of quick ones.
  ...many(
    'beat',
    [35.82, 36.26, 36.68, 37.06].map((from) =>
      once(-16, [
        {
          id: 760849,
          from,
          for: 0.15,
          af: 'highpass=f=120,lowpass=f=1100',
          shape: [0.02, 0.09],
        },
      ]),
    ),
  ),
  'tail-1': once(-7, [
    {
      id: 760849,
      from: 10.18,
      for: 0.5,
      af: 'highpass=f=120,lowpass=f=1100,lowpass=f=1600',
      shape: [0.03, 0.4],
    },
    { id: 552006, from: 1.8, for: 0.1, af: 'highpass=f=300,lowpass=f=3200', db: -20, at: 0.05 },
  ]),
  'tail-2': once(-7, [
    {
      id: 760849,
      from: 16.28,
      for: 0.5,
      af: 'highpass=f=120,lowpass=f=1100,lowpass=f=1600',
      shape: [0.03, 0.4],
    },
    { id: 552006, from: 2.72, for: 0.1, af: 'highpass=f=300,lowpass=f=3000', db: -22, at: 0.04 },
  ]),
  'warm-note': once(-9, [
    { id: 331047, from: 0, for: 3.4, af: 'lowpass=f=1800', shape: [0.01, 2.2] },
  ]),
  greeting: once(-12, [
    {
      id: 635282,
      from: 1.25,
      for: 0.22,
      af: 'asetrate=44100*1.7,aresample=48000,highpass=f=300,lowpass=f=2500',
      shape: [0.004, 0.15],
    },
    {
      id: 635282,
      from: 1.25,
      for: 0.22,
      af: 'asetrate=44100*1.9,aresample=48000,highpass=f=300,lowpass=f=2500',
      db: -3,
      at: 0.17,
      shape: [0.004, 0.15],
    },
  ]),
  'rustle-1': once(-12, [
    { id: 447731, from: 2.9, for: 0.7, af: 'highpass=f=250,lowpass=f=1900', shape: [0.08, 0.4] },
  ]),
  'rustle-2': once(-12, [
    { id: 447731, from: 3.9, for: 0.7, af: 'highpass=f=250,lowpass=f=1700', shape: [0.08, 0.4] },
  ]),
  'rustle-3': once(-12, [
    { id: 447731, from: 5, for: 0.7, af: 'highpass=f=250,lowpass=f=1800', shape: [0.08, 0.4] },
  ]),
  'molt-crack': once(-9, [
    {
      id: 121193,
      from: 0.62,
      for: 0.36,
      af: 'asetrate=44100*0.6,aresample=48000,highpass=f=150,lowpass=f=2600',
      shape: [0.005, 0.25],
    },
  ]),
  'molt-release': once(-12, [
    // One slow breath of a far wave.
    { id: 539808, from: 20, for: 3.8, af: 'highpass=f=180,lowpass=f=1100', shape: [1.2, 2.4] },
  ]),
  bell: once(-14, [
    { id: 170672, from: 0, for: 5, af: 'highpass=f=80,lowpass=f=1600', shape: [0.004, 4] },
  ]),
  'threat-cue': once(-14, [
    {
      id: 616335,
      from: 1,
      for: 4,
      af: 'asetrate=48000*0.5,aresample=48000,lowpass=f=240',
      shape: [1.8, 2],
    },
  ]),
  splash: once(-9, [
    { id: 521950, from: 0, for: 2, af: 'highpass=f=50,lowpass=f=750', shape: [0.005, 1.4] },
  ]),
  // A burst out of a hole in the rock, heard from under water.
  'blowhole-1': once(-7, [
    { id: 824088, from: 1.6, for: 2.2, af: 'highpass=f=45,lowpass=f=1300', shape: [0.05, 0.9] },
  ]),
  'blowhole-2': once(-7, [
    { id: 824088, from: 8.25, for: 2.3, af: 'highpass=f=45,lowpass=f=1300', shape: [0.05, 0.9] },
  ]),
  'blowhole-3': once(-7, [
    { id: 824088, from: 15.6, for: 2.2, af: 'highpass=f=45,lowpass=f=1300', shape: [0.05, 0.9] },
  ]),
  // One small wave that runs up the sand and drains back.
  'wave-1': once(-13, [
    { id: 459813, from: 36.8, for: 6.4, af: 'highpass=f=90,lowpass=f=1700', shape: [1, 1.7] },
  ]),
  'wave-2': once(-13, [
    { id: 459813, from: 47, for: 6.4, af: 'highpass=f=90,lowpass=f=1700', shape: [1, 1.7] },
  ]),
  'wave-3': once(-13, [
    { id: 459813, from: 54.6, for: 6.2, af: 'highpass=f=90,lowpass=f=1700', shape: [1, 1.7] },
  ]),
  // The spiny lobster's, two strokes: a small wooden scraper stands in for it.
  rasp: once(
    -12,
    [1.14, 1.86].map((from, n) => ({
      id: 517614,
      from,
      for: 0.52,
      af: 'asetrate=44100*0.6,aresample=48000,highpass=f=120,lowpass=f=2600',
      at: n * 0.53,
      shape: [0.02, 0.1],
    })),
  ),
  rush: once(-10, [
    {
      id: 760849,
      from: 43.5,
      for: 1.6,
      af: 'asetrate=48000*0.72,aresample=48000,highpass=f=60,lowpass=f=900',
      shape: [0.2, 0.9],
    },
  ]),
  relief: once(-14, [
    {
      id: 691805,
      from: 0,
      for: 2.4,
      af: 'asetrate=44100*0.667,aresample=48000,lowpass=f=1400',
      shape: [0.01, 1.8],
    },
    {
      id: 691805,
      from: 0,
      for: 2.4,
      af: 'asetrate=44100*0.5,aresample=48000,lowpass=f=1200',
      at: 0.55,
      db: 1,
      shape: [0.01, 2.2],
    },
  ]),
  startle: once(-11, [
    {
      id: 760849,
      from: 11.42,
      for: 0.3,
      af: 'asetrate=48000*1.3,aresample=48000,highpass=f=200,lowpass=f=2200',
      shape: [0.01, 0.2],
    },
  ]),
  step: once(-10, [
    {
      id: 521950,
      from: 0.05,
      for: 0.8,
      af: 'asetrate=44100*0.7,aresample=48000,highpass=f=40,lowpass=f=380',
      shape: [0.02, 0.7],
    },
  ]),
  'long-sound': once(-12, [
    {
      id: 695925,
      from: 1,
      for: 9,
      af: 'asetrate=44100*0.45,aresample=48000,highpass=f=40,lowpass=f=420,aecho=0.7:0.6:380|760:0.35|0.2',
      shape: [2.2, 5.5],
    },
  ]),
  'menu-tap': once(-16, [
    { id: 551921, from: 0.34, for: 0.16, af: 'highpass=f=150,lowpass=f=1500', shape: [0.004, 0.1] },
  ]),
  'menu-page': once(-16, [
    { id: 842183, from: 0.12, for: 0.42, af: 'highpass=f=200,lowpass=f=4200', shape: [0.03, 0.15] },
  ]),
};

/** A piece by Scott Buckley (CC BY 4.0), whose page asks for this very credit. */
function buckley(title, page, file) {
  const site = 'www.scottbuckley.com.au/library';
  return {
    title,
    by: 'Scott Buckley',
    page: `${site}/${page}`,
    url: `https://${site}/wp-content/uploads/${file}.mp3`,
    licence: 'CC BY 4.0',
  };
}

function track(id, from, loop) {
  const cross = 6;
  const layers = [{ id, from: from - cross, af: 'anull', db: 0 }];
  return { stereo: true, music: true, loop, cross, level: -20, layers };
}

/** Several takes of one sound: `tap-1`, `tap-2` and on. */
function many(name, recipes) {
  return Object.fromEntries(recipes.map((recipe, n) => [`${name}-${n + 1}`, recipe]));
}

function once(level, layers) {
  return { level, layers };
}
