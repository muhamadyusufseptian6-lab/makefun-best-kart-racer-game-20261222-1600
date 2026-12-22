// LANTERN GP — every named thing in the cup lives here: the three circuits,
// the eight racers, the six items, and the tuning numbers the race reads.
// Brake late, drift the lanterns awake: the whole game is tuned from this file.

export const VIEW = { width: 1280, height: 720 };
export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per red/white rumble band
export const ROAD_W = 2100;          // half-width of the tarmac
export const CAM_H = 1150;           // chase camera height
export const CAM_DEPTH = 0.84;       // 1 / tan(fov/2), the classic value
export const DRAW_DIST = 110;        // segments drawn ahead of the kart
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const MAX_SPEED = SEG_LEN * 60;
export const LAPS = 3;
export const RACERS = 8;

export const COLORS = {
  skyTop: '#2b1055', skyMid: '#7b2d8b', skyLow: '#ff7e47', sun: '#ffd166',
  hillFar: '#4a1e6e', hillNear: '#33124f',
  grassA: '#1d7a4f', grassB: '#1a6e47',
  roadA: '#4a4458', roadB: '#443e52',
  rumbleA: '#f4f1de', rumbleB: '#e63946',
  lane: '#ffe9b8', fog: '#ff9e5e',
  ink: '#1b1030', paper: '#fff6e5', gold: '#ffc93c', teal: '#2ec4b6',
};

// A circuit is a recipe of road pieces: [enter, hold, leave, curve, hill].
// curve bends the road sideways, hill lifts it; names are the corners the
// HUD calls out as you reach them, so a lap is a place you can learn.
export const TRACKS = [
  {
    id: 'lantern-bay', name: 'LANTERN BAY', place: 'the harbour at dusk',
    palette: { grassA: '#177e5a', grassB: '#14704f', roadA: '#4c465e', roadB: '#463f56' },
    pieces: [
      [25, 25, 25, 0, 0], [30, 30, 30, 2, 10], [30, 30, 30, -3, -6],
      [25, 25, 25, 0, 18], [35, 35, 35, 4, -12], [25, 25, 25, -2, 0],
      [30, 30, 30, 5, 8], [25, 25, 25, 0, -16], [35, 35, 35, -4, 6],
      [30, 30, 30, 2, 0], [25, 25, 25, -5, -8], [30, 30, 30, 0, 4],
    ],
    corners: ['Paper Pier', 'Moth Bend', 'Candle Steps', 'Harbour Hairpin',
      'Gull Swoop', 'Amber Alley', 'Tidepool Turn', 'Last Lantern'],
  },
  {
    id: 'bamboo-hollow', name: 'BAMBOO HOLLOW', place: 'the green tunnel',
    palette: { grassA: '#0f6b3a', grassB: '#0d5f33', roadA: '#544a3d', roadB: '#4d4336' },
    pieces: [
      [25, 25, 25, 0, 6], [35, 35, 35, -4, -10], [25, 25, 25, 3, 14],
      [30, 30, 30, 6, 0], [25, 25, 25, -2, -18], [35, 35, 35, -5, 8],
      [25, 25, 25, 0, 20], [30, 30, 30, 4, -6], [35, 35, 35, -6, 0],
      [25, 25, 25, 2, -12], [30, 30, 30, -3, 10], [25, 25, 25, 0, 0],
    ],
    corners: ['First Shoot', 'Panda Steps', 'Rain Barrel', 'Hollow Chicane',
      'Firefly Gate', 'Old Root', 'Mist Ladder', 'Bamboo Bell'],
  },
  {
    id: 'volcano-market', name: 'VOLCANO MARKET', place: 'stalls on warm stone',
    palette: { grassA: '#8a4b2a', grassB: '#7d4224', roadA: '#3d3644', roadB: '#372f3e' },
    pieces: [
      [25, 25, 25, 0, -4], [30, 30, 30, 5, 16], [35, 35, 35, -6, -14],
      [25, 25, 25, 2, 0], [30, 30, 30, -4, 22], [25, 25, 25, 0, -20],
      [35, 35, 35, 6, 6], [30, 30, 30, -3, -8], [25, 25, 25, 4, 12],
      [35, 35, 35, -5, 0], [30, 30, 30, 0, -6], [25, 25, 25, 3, 2],
    ],
    corners: ['Ash Market', 'Chili Row', 'Ember Bridge', 'Sulfur Steps',
      'Magma Hairpin', 'Smoke Alley', 'Obsidian Gate', 'Crater Bell'],
  },
];

// Eight racers, eight colours, eight tempers. skill bends their top speed,
// nerve bends how late they brake; you are the gold kart, first on the grid
// sheet and last in nobody's heart.
export const RACER_DEFS = [
  { name: 'YOU · PETIR', body: '#ffc93c', suit: '#e63946', skill: 1.00, nerve: 0.80, you: true },
  { name: 'MOTH', body: '#f4f1de', suit: '#7b2d8b', skill: 0.985, nerve: 0.90 },
  { name: 'GULL', body: '#a8dadc', suit: '#1d3557', skill: 0.975, nerve: 0.70 },
  { name: 'EMBER', body: '#e63946', suit: '#ffb703', skill: 0.990, nerve: 0.95 },
  { name: 'BAMBOO', body: '#2a9d8f', suit: '#e9c46a', skill: 0.965, nerve: 0.60 },
  { name: 'PLUM', body: '#9d4edd', suit: '#ffcfd2', skill: 0.980, nerve: 0.85 },
  { name: 'TIDE', body: '#4361ee', suit: '#caf0f8', skill: 0.970, nerve: 0.75 },
  { name: 'ASH', body: '#6c757d', suit: '#212529', skill: 0.995, nerve: 1.00 },
];

// Six items. weight is [front, mid, back]: the further back you run, the
// kinder the lanterns are. That is the comeback engine of the whole cup.
export const ITEMS = [
  { id: 'chili', name: 'CHILI ROCKET', glyph: '🌶', color: '#e63946',
    blurb: 'a mouthful of fire: +boost', weight: [3, 4, 3] },
  { id: 'bubble', name: 'BUBBLE SHIELD', glyph: '🫧', color: '#4cc9f0',
    blurb: 'one hit pops the bubble, not you', weight: [5, 3, 1] },
  { id: 'magnet', name: 'SPARK MAGNET', glyph: '🧲', color: '#f72585',
    blurb: 'lantern sparks fly to you', weight: [3, 4, 2] },
  { id: 'bell', name: 'THUNDER BELL', glyph: '🔔', color: '#ffd166',
    blurb: 'the leader hears it. once.', weight: [0, 1, 5] },
  { id: 'slick', name: 'OIL SLICK', glyph: '🛢', color: '#343a40',
    blurb: 'drop it where they land', weight: [4, 3, 1] },
  { id: 'star', name: 'STAR LANTERN', glyph: '⭐', color: '#ffb703',
    blurb: 'lit, fast, untouchable', weight: [0, 2, 5] },
];

export const itemById = (id) => ITEMS.find((i) => i.id === id);

// Deterministic dice: the same seed always deals the same race, so a
// screenshot pose and a rematch are both honest.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeIn = (a, b, t) => a + (b - a) * t * t;
export const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
};
export const fmtTime = (t) => {
  if (!isFinite(t) || t == null) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
export const ordinal = (n) => ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
