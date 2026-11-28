// Gobble Dash — tuning constants shared by the world simulation and renderer.
export const VIEW = { width: 1280, height: 720, groundY: 600 };

export const TURKEY = {
  x: 300,
  width: 92,
  height: 96,
  duckHeight: 58,
  gravity: 2600,
  jumpVelocity: -1080,
  flapVelocity: -780,
  maxFall: 1500,
};

export const RUN = {
  startSpeed: 430,
  maxSpeed: 880,
  accelPerSecond: 7.5,
  goalMeters: 1600,
  pixelsPerMeter: 46,
};

export const FARMER = {
  startGap: 560,
  maxGap: 640,
  creepPerSecond: 9,
  stumbleCost: 150,
  cornBonus: 34,
  surgeEvery: [9, 14],
  surgeSpeed: 95,
  surgeTime: 2.2,
};

export const STAGES = [
  { name: 'Stage 1 · The Farmyard', from: 0, sky: ['#ffd9a0', '#ffb36b'], ground: '#8a5a33', groundDark: '#6e4525' },
  { name: 'Stage 2 · Barn & Pumpkin Fields', from: 520, sky: ['#ffc98a', '#ff9e5e'], ground: '#7c4f2c', groundDark: '#5f3b20' },
  { name: 'Stage 3 · The Kitchen Gauntlet', from: 1060, sky: ['#f7e3c3', '#e8c9a0'], ground: '#b8b0a4', groundDark: '#8f877c' },
];

export const OBSTACLES = {
  fence: { width: 84, height: 74, action: 'jump' },
  hay: { width: 96, height: 66, action: 'jump' },
  puddle: { width: 150, height: 16, action: 'jump' },
  branch: { width: 130, height: 54, action: 'duck' },
  knife: { width: 92, height: 26, action: 'duck' },
  pumpkin: { width: 104, height: 84, action: 'jump' },
  scarecrow: { width: 120, height: 44, action: 'duck' },
  oven: { width: 120, height: 118, action: 'jump' },
  pots: { width: 92, height: 92, action: 'jump' },
  pin: { width: 110, height: 40, action: 'jump' },
};

export const STAGE_OBSTACLES = [
  ['fence', 'hay', 'puddle', 'branch', 'knife'],
  ['pumpkin', 'scarecrow', 'fence', 'hay', 'puddle', 'branch', 'knife', 'pin'],
  ['oven', 'pots', 'knife', 'pin', 'oven'],
];

export const SCORE = { corn: 25, goldenCorn: 150, nearMiss: 10, meter: 1 };

// Near-miss combo: every clean close shave raises the multiplier by one
// (capped); taking a hit resets it to zero.
export const COMBO = { maxMultiplier: 5 };
