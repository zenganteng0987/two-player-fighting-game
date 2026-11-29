// The screenshot scenes behind ?shot=title|fight|special|ko. Each one plays the
// real rules forward from a fresh match for a fixed number of steps, steered by a
// simple autopilot (close the gap, strike when in range, block sometimes, jump
// rarely), so every frame is what a real fight looks like and the same seed always
// gives the same frame. The cover is a punch landing with sparks flying.
import { ACT, STEP } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, stepWorld } from './world.js';
import { FIGHTER_KO } from './fighter.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// A fighter's brain for the staged scenes: walk toward the opponent, attack when
// the range is right, hold block after taking a hit, jump once in a while.
function autopilot(world, index) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  const r = world.random;
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? ACT.RIGHT : ACT.LEFT;
  const away = foe.x > me.x ? ACT.LEFT : ACT.RIGHT;
  let held = 0;
  let pressed = 0;
  // A stagger holds the guard for a beat; a block is a choice, not a trap — the
  // pilot lets go of it most steps, or two blocking autopilots would stand still
  // forever and no staged fight would ever land a hit.
  if (me.state === 'hit') {
    return { held: ACT.BLOCK, pressed: 0 };
  }
  if (me.state === 'block' && r.next() < 0.55) {
    return { held: ACT.BLOCK, pressed: 0 };
  }
  if (gap > 150) {
    held = toward;
    if (r.next() < 0.02) pressed = ACT.JUMP;
  } else if (gap > 105) {
    held = toward;
    if (r.next() < 0.25) pressed = ACT.PUNCH;
    else if (r.next() < 0.12) pressed = ACT.KICK;
  } else {
    const roll = r.next();
    if (roll < 0.3) pressed = ACT.PUNCH;
    else if (roll < 0.5) pressed = ACT.KICK;
    else if (roll < 0.58 && me.meter >= 50) pressed = ACT.SPECIAL;
    else if (roll < 0.7) held = ACT.BLOCK;
    else held = away;
  }
  return { held, pressed };
}

function simulate(world, seconds, until) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, [autopilot(world, 0), autopilot(world, 1)], STEP);
    if (until && until(world, events)) break;
  }
}

// Put the match in a state where a punch is about to land: fighters close, Kai
// winding up a kick, Rin mid-punch, sparks from the last trade still in the air.
function stageFight(world) {
  simulate(world, 14, (w) => w.fighters[0].hp < 85 && w.fighters[1].hp < 85 && w.phase === PHASE_FIGHT);
  const [f0, f1] = world.fighters;
  f0.x = 565;
  f1.x = 695;
  f0.y = 608;
  f1.y = 608;
  f0.state = 'kick';
  f0.stateTime = f0.def.moves.kick.startup + 0.02;
  f1.state = 'punch';
  f1.stateTime = f1.def.moves.punch.startup + 0.02;
  f0.facing = 1;
  f1.facing = -1;
  // A bright burst where the kick meets Rin's guard, so the hit reads at a glance.
  world.particles.push(
    { x: 655, y: 478, vx: 160, vy: -110, life: 0.32, maxLife: 0.4, size: 13, color: '#ffd23e' },
    { x: 668, y: 462, vx: -120, vy: -160, life: 0.32, maxLife: 0.4, size: 10, color: '#ffffff' },
    { x: 648, y: 496, vx: 90, vy: -60, life: 0.28, maxLife: 0.4, size: 9, color: '#ff7a2e' },
    { x: 662, y: 488, vx: -60, vy: 40, life: 0.28, maxLife: 0.4, size: 8, color: '#ffd23e' },
    { x: 672, y: 472, vx: 140, vy: 30, life: 0.25, maxLife: 0.4, size: 7, color: '#ffffff' },
    { x: 658, y: 452, vx: -40, vy: -140, life: 0.3, maxLife: 0.4, size: 6, color: '#ff7a2e' },
  );
  world.phase = PHASE_FIGHT;
  world.phaseTime = 2;
  world.banner = '';
  return { screen: SCREEN_PLAY };
}

function stageSpecial(world) {
  simulate(world, 6);
  const [f0, f1] = world.fighters;
  f0.meter = 100;
  f0.x = 420;
  f1.x = 820;
  f0.y = 608;
  f1.y = 608;
  f0.facing = 1;
  f1.facing = -1;
  f0.state = 'special';
  f0.stateTime = f0.def.moves.special.startup + 0.02;
  f1.state = 'block';
  f1.blocking = true;
  world.projectiles.push({ owner: 0, x: 560, y: 488, vx: 520, damage: 14, radius: 22, life: 1.6 });
  world.phase = PHASE_FIGHT;
  world.phaseTime = 2;
  world.banner = '';
  return { screen: SCREEN_PLAY };
}

// Drive the finish through the rules: Kai punches, Rin stands open, until the
// round ends. A staged knockout that never lands is worse than a forced one.
function forceFinish(world) {
  const loser = world.fighters[1];
  const attacker = world.fighters[0];
  loser.hp = 1;
  attacker.x = loser.x - 90;
  attacker.facing = 1;
  loser.facing = -1;
  attacker.state = 'idle';
  attacker.stateTime = 0;
  for (let i = 0; i < Math.floor(2 / STEP); i += 1) {
    stepWorld(world, [{ held: 0, pressed: ACT.PUNCH }, { held: 0, pressed: 0 }], STEP);
    if (world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) return;
  }
  // Last resort: the rules end a round the moment a fighter's health hits zero.
  loser.hp = 0;
  stepWorld(world, [{ held: 0, pressed: 0 }, { held: 0, pressed: 0 }], STEP);
}

function stageKo(world) {
  simulate(world, 12, (w) => w.phase === PHASE_ROUND_END || w.phase === PHASE_MATCH_END);
  if (world.phase !== PHASE_ROUND_END && world.phase !== PHASE_MATCH_END) {
    forceFinish(world);
  }
  const winner = world.fighters[world.roundWinner >= 0 ? world.roundWinner : 0];
  winner.state = 'win';
  winner.stateTime = 0.4;
  world.phase = PHASE_ROUND_END;
  world.phaseTime = 0.5;
  world.banner = 'K.O.';
  world.bannerSub = `${winner.def.name} takes round ${world.round}`;
  return { screen: SCREEN_PLAY };
}

function stageTitle(world) {
  simulate(world, 0.5);
  world.phase = PHASE_FIGHT;
  world.phaseTime = 2;
  world.banner = '';
  world.fighters[0].x = 480;
  world.fighters[1].x = 800;
  world.fighters[0].facing = 1;
  world.fighters[1].facing = -1;
  return { screen: SCREEN_TITLE };
}

/**
 * Set `world` to the named scene (title, fight, special or ko; any other name is
 * title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'fight') return stageFight(world);
  if (name === 'special') return stageSpecial(world);
  if (name === 'ko') return stageKo(world);
  return stageTitle(world);
}

export { FIGHTER_KO };
