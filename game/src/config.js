// Ember Clash: every number the fight runs on. Two original fighters, two stages,
// one move table each: every move has its own reach, damage and recovery, so the
// match-up is something you can learn instead of one button winning every trade.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 608;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// A move: how far it reaches, how hard it hits, how long it takes to come out
// (startup), stay out (active) and recover, and how far it shoves the other fighter.
function move(range, damage, startup, active, recovery, knockback, meter) {
  return { range, damage, startup, active, recovery, knockback, meter };
}

export const FIGHTERS = {
  kai: {
    id: 'kai',
    name: 'KAI',
    title: 'Ember Fist',
    colors: { gi: '#c22e1f', giDark: '#7e1a10', skin: '#e8b98a', hair: '#1c1210', accent: '#ffb02e', pants: '#2b2320' },
    width: 74,
    height: 168,
    walkSpeed: 235,
    jumpSpeed: 760,
    bulk: 1.18,
    moves: {
      punch: move(96, 7, 0.08, 0.08, 0.16, 90, 8),
      kick: move(128, 11, 0.16, 0.10, 0.26, 170, 12),
      special: move(0, 14, 0.22, 0.0, 0.34, 220, 0),
    },
    specialName: 'Ember Fireball',
    specialHint: 'a slow fireball that trades space for damage',
  },
  rin: {
    id: 'rin',
    name: 'RIN',
    title: 'Gale Dancer',
    colors: { gi: '#0f7d8c', giDark: '#09525e', skin: '#f0c49a', hair: '#101820', accent: '#7fe8d8', pants: '#16242c' },
    width: 62,
    height: 172,
    walkSpeed: 305,
    jumpSpeed: 800,
    bulk: 0.92,
    moves: {
      punch: move(84, 5, 0.05, 0.07, 0.11, 60, 7),
      kick: move(118, 9, 0.11, 0.09, 0.19, 130, 11),
      special: move(150, 13, 0.10, 0.16, 0.30, 260, 0),
    },
    specialName: 'Gale Dash Slash',
    specialHint: 'a fast dashing slash that closes the gap',
  },
};

// Two stages, picked on the title screen with 1 / 2. Rooftop is the default:
// a dusk skyline that stays dark behind the fighters so the sprites never fight it.
export const STAGES = {
  rooftop: {
    id: 'rooftop',
    name: 'Neon Rooftop',
    skyTop: '#1b1035',
    skyMid: '#4a1e52',
    skyLow: '#c65a2e',
    sun: '#ffb02e',
    far: '#2c1846',
    near: '#1a0f2e',
    floor: '#3a2b4d',
    floorLine: '#ffb02e',
    accent: '#ff5a7a',
  },
  dojo: {
    id: 'dojo',
    name: 'Ember Dojo',
    skyTop: '#2b0f0a',
    skyMid: '#5c1f10',
    skyLow: '#a03d16',
    sun: '#ffd27a',
    far: '#3d1a0e',
    near: '#241009',
    floor: '#4a2c17',
    floorLine: '#ffd27a',
    accent: '#ff8c42',
  },
};
export const DEFAULT_STAGE = 'rooftop';

// Input bits, shared by the keyboard reader and the autopilot that stages screenshots.
export const ACT = {
  LEFT: 1,
  RIGHT: 2,
  JUMP: 4,
  BLOCK: 8,
  PUNCH: 16,
  KICK: 32,
  SPECIAL: 64,
  CONFIRM: 128,
  PAUSE: 256,
};
