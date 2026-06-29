export const VEHICLES = {
  airplane: {
    id: 'airplane',
    label: 'Dragon',
    emoji: '🐲',
    flavor: 'Ancient fire-breather. Soar above and scorch the earth.',
    stats: { speed: 4, agility: 3, armor: 3 },
    physics: {
      planeMinSpeed:       1.2,
      planeMaxSpeed:       1.6,
      planeMoveSensivity:  0.005,
      planeRotXSensivity:  0.0008,
      planeRotZSensivity:  0.0004,
      planeAmpWidth:       75,
      planeAmpHeight:      80,
      planeMinRadius:      120,
      planeMaxRadius:      2300,
      planeOrbitSpeedMin:  0.10,
      planeOrbitSpeedMax:  0.42,
      planeRadialSpeed:    380,
      maxLifes:            3,
      distanceForEnemiesSpawn: 50,
    },
    skins: {
      classic:  { label: 'Forest Green',  primary: 0x2d7a3a, secondary: 0x4fc066, accent: 0x1a3a1f },
      crimson:  { label: 'Crimson Scale', primary: 0xc0392b, secondary: 0xe74c3c, accent: 0x7b241c },
      obsidian: { label: 'Obsidian',      primary: 0x1a1a2e, secondary: 0x2d2d44, accent: 0x9b59b6 },
    },
  },
  helicopter: {
    id: 'helicopter',
    label: 'Helicopter',
    emoji: '🚁',
    flavor: 'Slow and steady. Enemies approach slower. Hard to kill.',
    stats: { speed: 2, agility: 2, armor: 4 },
    physics: {
      planeMinSpeed:       0.6,
      planeMaxSpeed:       0.9,
      planeMoveSensivity:  0.003,
      planeRotXSensivity:  0.0004,
      planeRotZSensivity:  0.0002,
      planeAmpWidth:       55,
      planeAmpHeight:      80,
      planeMinRadius:      120,
      planeMaxRadius:      2300,   // near disc edge
      planeOrbitSpeedMin:  0.07,
      planeOrbitSpeedMax:  0.28,   // helicopter slower
      planeRadialSpeed:    280,
      maxLifes:            4,
      distanceForEnemiesSpawn: 70,
    },
    skins: {
      classic:  { label: 'Classic Yellow', primary: 0xf4ce93, secondary: 0x59332e, accent: 0x23190f },
      rescue:   { label: 'Rescue Orange',  primary: 0xff6b35, secondary: 0xd8d0d1, accent: 0x23190f },
      military: { label: 'Military Green', primary: 0x4a7c59, secondary: 0x2d4a38, accent: 0x1a2e1f },
    },
  },
  boat: {
    id: 'boat',
    label: 'Boat',
    emoji: '⛵',
    flavor: 'Sail the open seas. Collect treasure, dodge mines.',
    stats: { speed: 2, agility: 2, armor: 5 },
    physics: {
      planeMinSpeed:       0.4,
      planeMaxSpeed:       0.8,
      planeMoveSensivity:  0.003,
      planeRotXSensivity:  0.0002,
      planeRotZSensivity:  0.0002,
      planeAmpWidth:       40,
      planeAmpHeight:      0,
      planeMinRadius:      450,   // open water only, outside inner island ring
      planeMaxRadius:      3000,  // can reach near disc edge
      planeOrbitSpeedMin:  0.04,
      planeOrbitSpeedMax:  0.18,
      planeRadialSpeed:    220,
      maxLifes:            4,
      distanceForEnemiesSpawn: 60,
    },
    skins: {
      classic:  { label: 'Wooden',        primary: 0xc8400a, secondary: 0xf2ede4, accent: 0x1a1a1a },
      painted:  { label: 'Crimson',        primary: 0xcc2200, secondary: 0xf0ead6, accent: 0x1a1a1a },
      tropical: { label: 'Island Yellow',  primary: 0xe8b800, secondary: 0xf5f0e0, accent: 0x2a1a00 },
    },
  },
};

export const DEFAULT_VEHICLE_ID = 'airplane';
export const DEFAULT_SKIN_ID    = 'classic';
