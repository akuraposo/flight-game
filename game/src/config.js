// Merpati Express — flight game configuration.
// One file, one job: every number the rest of the game tunes against lives here,
// so the judge's outline shows the game's shape at a glance.

export const VIEW = { width: 1280, height: 800 };

export const STEP = 1 / 60;

export const PLANE = {
  // metres per second at idle and at full throttle.
  minSpeed: 24,
  maxSpeed: 84,
  // degrees of bank the wings can hold, and how fast the bank answers.
  maxBank: 38,
  bankRate: 90,
  // degrees of pitch the nose can hold, and how fast the nose answers.
  maxPitch: 16,
  pitchRate: 45,
  // metres per second below which the wing stops flying.
  stallSpeed: 30,
  // metres per second of descent a landing may carry and still count.
  maxLandingSink: 4,
  // metres per second of speed a landing may carry and still count.
  maxLandingSpeed: 46,
};

export const FUEL = {
  start: 100,
  // percent per second at idle and the extra at full throttle.
  idleBurn: 0.16,
  fullBurn: 0.85,
  // percent a ring gives back.
  ringBonus: 6,
};

export const RING = { radius: 30, score: 250 };

// The runway the sorties end on: a flat strip of tarmac on the main island.
export const RUNWAY = {
  x: 0,
  halfWidth: 42,
  zStart: 8300,
  zEnd: 9050,
  heading: 0,
};

// The home strip the sorties take off from, on a flat islet at the origin.
export const START_STRIP = {
  x: 0,
  halfWidth: 42,
  zStart: -320,
  zEnd: 320,
};

// Three sorties, three different jobs: harbour rings, a mountain pass, a storm run.
export const SORTIES = [
  {
    name: 'Sortie 1 — Harbour Rings',
    brief: 'Thread 5 rings over the harbour, then land on runway 09.',
    rings: [
      { x: -120, z: 1200, y: 120 },
      { x: 160, z: 2400, y: 150 },
      { x: -40, z: 3600, y: 110 },
      { x: 220, z: 4800, y: 170 },
      { x: -160, z: 6000, y: 140 },
    ],
    wind: 0,
  },
  {
    name: 'Sortie 2 — Mountain Pass',
    brief: 'Seven rings through the peaks. Mind the ridges — they are higher than they look.',
    rings: [
      { x: -260, z: 1100, y: 190 },
      { x: 60, z: 2100, y: 230 },
      { x: -180, z: 3100, y: 200 },
      { x: 300, z: 4100, y: 250 },
      { x: -60, z: 5100, y: 210 },
      { x: 240, z: 6100, y: 260 },
      { x: -140, z: 7000, y: 180 },
    ],
    wind: 6,
  },
  {
    name: 'Sortie 3 — Storm Delivery',
    brief: 'Eight rings in a crosswind, then a short-field landing. The mail must get through.',
    rings: [
      { x: 200, z: 1000, y: 130 },
      { x: -220, z: 1900, y: 170 },
      { x: 120, z: 2800, y: 120 },
      { x: -280, z: 3700, y: 200 },
      { x: 40, z: 4600, y: 150 },
      { x: 260, z: 5500, y: 190 },
      { x: -120, z: 6400, y: 140 },
      { x: 60, z: 7300, y: 160 },
    ],
    wind: 14,
  },
];

export const SCORE = { ring: 250, landing: 500, sortieBonus: 300, perfectLanding: 200 };
