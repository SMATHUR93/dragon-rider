import { COLOR_SEA } from './colors';
import { VEHICLES, DEFAULT_VEHICLE_ID } from './vehicles';
import { makePRNG } from '../utils/math';

// ─── Disc world ───────────────────────────────────────────────────────────────
export const DISC = {
  radius:        2400,   // terrain disc radius
  oceanRadius:   3200,   // ocean plane half-extent
  rimWallY:       -90,   // world Y of rim wall centre
  rimWallHeight:  100,   // height of open-ended rim cylinder
  rimWallExtra:   140,   // how much wider than disc the rim flares (R + rimWallExtra)
  rimWallColor: 0x6b4423,
};

// ─── Ocean ────────────────────────────────────────────────────────────────────
export const OCEAN = {
  y:          -2,    // world Y of ocean surface
  wavesAmp:    5,    // max per-vertex wave displacement
  wavesSpeed:  0.002,
  segments:    48,   // PlaneGeometry subdivisions per axis
};

// ─── Central island ───────────────────────────────────────────────────────────
export const CENTRAL_ISLAND = {
  worldY:       50,   // group Y (island bottom at y=0)
  bodyRadiusTop:   320,
  bodyRadiusBot:   380,
  bodyHeight:      100,
  bodySides:        10,
  bodyColor:   0x4a7c59,
  beachRadiusTop:  356,
  beachRadiusBot:  420,
  beachHeight:       6,
  beachOffsetY:    -55,  // local Y within the group
  beachColor:  0xc8a96e,
};

// ─── Mountain (lives inside CENTRAL_ISLAND group, offset from its centre) ─────
export const MOUNTAIN = {
  localY: 56,
  tiers: [
    // broad rocky base — wide flat top, stubby, dark stone
    { radiusTop: 140, radiusBot: 210, height: 120, sides: 9, color: 0x6b5f58, stackY:   0 },
    // mid body — narrower, slight taper, lighter stone
    { radiusTop:  90, radiusBot: 145, height: 160, sides: 8, color: 0x7a7065, stackY: 100 },
    // upper cliffs — steeper taper, lighter grey
    { radiusTop:  42, radiusBot:  96, height: 140, sides: 7, color: 0x8c8278, stackY: 230 },
    // near-peak rocky shoulder — very flat top
    { radiusTop:  28, radiusBot:  48, height:  80, sides: 6, color: 0xa09690, stackY: 348 },
    // snow cap — small rounded tip, pure white
    { radiusTop:   8, radiusBot:  30, height:  60, sides: 6, color: 0xf0eeec, stackY: 412 },
    { radiusTop:   0, radiusBot:  10, height:  30, sides: 5, color: 0xffffff, stackY: 458 },
  ],
  rockAngles:  [0.8, 1.9, 3.3, 4.7, 5.8, 2.6, 4.1],
  rockRadius:  280,
  rockY:        60,
  rockBaseSize:  32,
  rockSizeStep:  10,
  rockColor:  0x4e4540,
};

// ─── Archipelago patches ──────────────────────────────────────────────────────
export const PATCH = {
  beachColor:  0xd4b483,
  beachRim:    0.10,   // how far the sandy disc peeks out beyond land base (fraction of rx)
  landTopMult: 0.88,   // land top-radius multiplier vs rx (slight taper)
};

// ─── Trees ────────────────────────────────────────────────────────────────────
export const TREE = {
  trunkRadiusTop:  6, trunkRadiusBot:  9, trunkHeight: 40, trunkSides: 5,
  trunkColor: 0x8b5e3c,
  cone1Radius: 42, cone1Height: 90, cone1Sides: 6, cone1Y:  60, cone1Color: 0x2d6a4f,
  cone2Radius: 28, cone2Height: 65, cone2Sides: 6, cone2Y: 120, cone2Color: 0x1b4332,
  clusterMin: 3, clusterMax: 4,
  placementInnerFrac: 0.2, placementOuterFrac: 0.5,
  scaleMin: 0.45, scaleRange: 0.35,
  angleJitter: 0.4,
};

export const TREE_ROUND = {
  trunkRadiusTop:  7, trunkRadiusBot: 10, trunkHeight: 28, trunkSides: 5,
  trunkColor: 0x8b5e3c,
  canopyRadius: 38, canopyWidthSegs: 5, canopyHeightSegs: 4,
  canopyY: 44, canopyColor: 0x3a7d44,
};

export const TREE_PALM = {
  trunkRadiusTop:  4, trunkRadiusBot:  7, trunkHeight: 70, trunkSides: 5,
  trunkColor: 0xa07840,
  frondRadius: 32, frondHeight: 14, frondSides: 5, frondColor: 0x5a8a3c,
  // 3 fronds: [angle offset, tilt-x, tilt-z, y offset from trunk top]
  fronds: [
    { ay: 0.0,  tx:  0.30, tz:  0.0,  dy: 0  },
    { ay: 2.1,  tx:  0.25, tz:  0.15, dy: 4  },
    { ay: 4.2,  tx:  0.25, tz: -0.15, dy: 4  },
  ],
};

// ─── Clouds ───────────────────────────────────────────────────────────────────
export const CLOUD = {
  count:        20,    // number of cloud clusters around the ring
  altitude:    800,
  minRadius:   600,    // keep clouds away from central island
  maxRadius:   2200,   // spread wider toward disc edge
  rotateSpeed: 0.006,
  blockW: [50, 80, 40, 65, 45],
  blockH: [28, 35, 22, 30, 25],
  blockD: [40, 55, 32, 48, 36],
  color:   0xffffff,
  opacity: 0.45,
};

// ─── Radial fog rings ─────────────────────────────────────────────────────────
export const FOG_RINGS = [
  { r: 1900, h: 1600, o: 0.04 },
  { r: 2100, h: 1700, o: 0.07 },
  { r: 2300, h: 1800, o: 0.10 },
  { r: 2550, h: 1900, o: 0.13 },
  { r: 2800, h: 2000, o: 0.16 },
  { r: 3100, h: 2100, o: 0.19 },
  { r: 3450, h: 2200, o: 0.21 },
  { r: 3850, h: 2400, o: 0.23 },
  { r: 4250, h: 2600, o: 0.25 },
];
export const FOG_COLOR  = 0xd6eaf8;
export const FOG_NEAR   = 2400;
export const FOG_FAR    = 7000;

// ─── Camera ───────────────────────────────────────────────────────────────────
export const CAMERA = {
  fov:          55,
  near:          0.1,
  far:       16000,
  initPos:   [0, 1800, 2600],  // intro lookAt-origin position
  followDist:  760,   // units behind orbital radius
  followY:     520,   // units above plane
  trailAngle:  0.35,  // radians behind plane angle
  zoomDefault:  0.7,   // starting zoom (scrolled in view)
  zoomMin:     0.55,   // scroll-wheel zoom factor min (zoomed in)
  zoomMax:     1.1,    // scroll-wheel zoom factor max — capped to prevent flying off to infinity
  zoomSpeed:   0.001, // per wheel-delta unit
};

// ─── Lighting ─────────────────────────────────────────────────────────────────
export const LIGHTING = {
  hemiSky:      0xaaddff,
  hemiGround:   0x224422,
  hemiIntensity: 0.7,
  ambientColor: 0xffeedd,
  ambientIntensity: 0.5,
  sunPos:       [800, 2400, 1200],
  sunIntensity:  1.1,
  shadowMapSize: 2048,
  shadowExtent:  3600,
  shadowFar:     8000,
};

// ─── World constants (gameplay) ───────────────────────────────────────────────
export const WORLD = {
  initSpeed:              0.00035,
  incrementSpeedByTime:   0.0000025,
  incrementSpeedByLevel:  0.000005,
  distanceForSpeedUpdate: 100,
  ratioSpeedDistance:     50,

  simpleGunLevelDrop: 1.1,
  flameGunLevelDrop:  1.5,
  doubleGunLevelDrop: 2.3,
  betterGunLevelDrop: 3.5,

  pauseLifeSpawn:  400,

  levelCount:              6,
  distanceForLevelUpdate:  500,

  planeDefaultHeight:  500,

  // Aliases — kept for components that import WORLD directly
  discRadius:      DISC.radius,
  discOceanRadius: DISC.oceanRadius,
  discWavesAmp:    OCEAN.wavesAmp,
  discWavesSpeed:  OCEAN.wavesSpeed,

  cameraSensivity: 0.002,

  coinDistanceTolerance:        30,
  coinsSpeed:                   0.5,
  distanceForCoinsSpawn:        50,

  collectibleDistanceTolerance: 40,
  collectiblesSpeed:            0.6,

  enemyDistanceTolerance: 22,
  enemiesSpeed:           0.6,
};

// ─── Island generation ────────────────────────────────────────────────────────
const ISLAND_BIOMES = [
  { color: 0x4a7c59, beach: 0xd4b483 },  // tropical green
  { color: 0x556b2f, beach: 0xc8b87a },  // olive savanna
  { color: 0x3d6b4a, beach: 0xe0c88e },  // deep jungle
  { color: 0x7a9e6a, beach: 0xdabb7a },  // pale meadow
  { color: 0x5a7a50, beach: 0xcfaa70 },  // mid-green
];

export function generateIslands(seed = 42) {
  const rng = makePRNG(seed);
  const islands = [];

  const rings = [
    { count: 14, rMin: 550,  rMax: 1400, hMin: 18, hMax:  80, rxMin:  90, rxMax: 220 },
    { count: 12, rMin: 1450, rMax: 2100, hMin: 12, hMax:  50, rxMin:  60, rxMax: 160 },
  ];

  const MIN_GAP = 160;

  for (const ring of rings) {
    let attempts = 0;
    let placed = 0;
    while (placed < ring.count && attempts < ring.count * 12) {
      attempts++;
      const angle  = rng() * Math.PI * 2;
      const radius = ring.rMin + rng() * (ring.rMax - ring.rMin);
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;

      if (radius < 420) continue;
      const tooClose = islands.some(isl => {
        const dx = isl.pos[0] - px, dz = isl.pos[2] - pz;
        return Math.sqrt(dx * dx + dz * dz) < MIN_GAP;
      });
      if (tooClose) continue;

      const rx     = ring.rxMin + rng() * (ring.rxMax - ring.rxMin);
      const rz     = rx * (0.7 + rng() * 0.5);
      const h      = ring.hMin + rng() * (ring.hMax - ring.hMin);
      const sides  = 5 + Math.floor(rng() * 4);
      const biome  = ISLAND_BIOMES[Math.floor(rng() * ISLAND_BIOMES.length)];
      const buildings = _generateBuildings(rng, rx, h);

      islands.push({ pos: [px, 0, pz], rx, rz, h, color: biome.color, sides, buildings });
      placed++;
    }
  }

  return islands;
}

function _generateBuildings(rng, rx, h) {
  const buildings = [];
  if (rx < 100) return buildings;

  const hascastle = rx > 160 && rng() < 0.30;
  if (hascastle) {
    buildings.push({ type: 'castle', x: (rng() - 0.5) * rx * 0.4, z: (rng() - 0.5) * rx * 0.4 });
    return buildings;
  }

  const count = rx < 130 ? 1 : rx < 160 ? 1 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 2);
  for (let i = 0; i < count; i++) {
    let x, z, tries = 0;
    do {
      x = (rng() - 0.5) * rx * 0.9;
      z = (rng() - 0.5) * rx * 0.9;
      tries++;
    } while (tries < 10 && buildings.some(b => Math.hypot(b.x - x, b.z - z) < 50));
    buildings.push({ type: 'hut', x, z });
  }
  return buildings;
}

// ─── Initial game state factory ───────────────────────────────────────────────
export function makeInitialGame(physics = VEHICLES[DEFAULT_VEHICLE_ID].physics) {
  return {
    status: 'intro',
    paused: false,
    speed:           0,
    baseSpeed:       WORLD.initSpeed,
    targetBaseSpeed: WORLD.initSpeed,
    speedLastUpdate: 0,

    distance:      0,
    coins:         0,
    fpv:           false,

    spawnedSimpleGun:  false,
    spawnedFlameGun:   false,
    spawnedDoubleGun:  false,
    spawnedBetterGun:  false,
    enemyAirplaneCounter:    0,
    _enemyPlaneStartSpawned: false,
    ceasefireUntil:          0,
    lastLifeSpawn:     0,

    level:           1,
    levelLastUpdate: 0,

    planeFallSpeed:               0.001,
    planeSpeed:                   0,
    planeAngle:                   0,
    planeOrbitRadius:             0,
    planeOrbitSpeed:              0,
    planeCollisionDisplacementX:  0,
    planeCollisionSpeedX:         0,
    planeCollisionDisplacementY:  0,
    planeCollisionSpeedY:         0,

    coinLastSpawn:  0,
    enemyLastSpawn: 0,

    seaColor: COLOR_SEA[0],

    vehicleId: '',
    worldSeed: Math.floor(Math.random() * 0xffffff),

    statistics: {
      coinsCollected: 0, coinsSpawned:   0,
      enemiesKilled:  0, enemiesSpawned: 0,
      shotsFired:     0, lifesLost:      0,
    },

    ...physics,
    lifes: physics.maxLifes,
  };
}
