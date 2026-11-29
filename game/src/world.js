// The match: two fighters, rounds, a timer, projectiles and hit sparks. It runs in
// fixed 1/60 s steps, so the same seed and the same inputs always play the same
// fight. Phases: intro (fighters square up), fight, roundEnd (a winner is named),
// matchEnd (best of 3 is settled). Events tell the loop what just happened.
import { DEFAULT_STAGE, FIGHTERS, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN, STAGES } from './config.js';
import {
  FIGHTER_KO, FIGHTER_SPECIAL, FIGHTER_WIN,
  applyHit, attackHitbox, createFighter, gainMeter, hurtbox, resetFighter, updateFighter,
} from './fighter.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_TIME = 1.6;
const ROUND_END_TIME = 2.6;

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(random, stageId) {
  const stage = STAGES[stageId ?? DEFAULT_STAGE] ?? STAGES[DEFAULT_STAGE];
  const world = {
    random,
    stage,
    fighters: [
      createFighter(FIGHTERS.kai, 440, 1),
      createFighter(FIGHTERS.rin, 840, -1),
    ],
    round: 1,
    wins: [0, 0],
    timer: ROUND_TIME,
    phase: PHASE_INTRO,
    phaseTime: 0,
    roundWinner: -1,
    matchWinner: -1,
    projectiles: [],
    particles: [],
    shake: 0,
    hitstop: 0,
    banner: 'ROUND 1',
    bannerSub: 'First to 2 rounds takes the match',
  };
  return world;
}

export function resetMatch(world) {
  world.round = 1;
  world.wins = [0, 0];
  world.matchWinner = -1;
  startRound(world);
}

export function startRound(world) {
  resetFighter(world.fighters[0], 440, 1);
  resetFighter(world.fighters[1], 840, -1);
  world.timer = ROUND_TIME;
  world.phase = PHASE_INTRO;
  world.phaseTime = 0;
  world.roundWinner = -1;
  world.projectiles = [];
  world.hitstop = 0;
  world.shake = 0;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = world.round === 1 ? 'First to 2 rounds takes the match' : 'Fight!';
}

function spawnSparks(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.random.range(0, Math.PI * 2);
    const v = world.random.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 60,
      life: world.random.range(0.18, 0.4),
      maxLife: 0.4,
      size: world.random.range(3, 8),
      color,
    });
  }
}

function spawnFireball(world, owner) {
  const f = owner;
  const dir = f.facing;
  world.projectiles.push({
    owner: f === world.fighters[0] ? 0 : 1,
    x: f.x + dir * 70,
    y: f.y - 120,
    vx: dir * 520,
    damage: f.def.moves.special.damage,
    radius: 22,
    life: 1.6,
  });
  spawnSparks(world, f.x + dir * 70, f.y - 120, '#ffb02e', 10, 160);
}

function resolveAttack(world, attacker, defender, events) {
  const box = attackHitbox(attacker);
  if (!box || attacker.attackHasHit) return events;
  // Rin's special is a dash: the hitbox rides the dash, and Kai's special is a
  // fireball spawned once at the move's start instead of a melee box.
  if (attacker.state === FIGHTER_SPECIAL && attacker.def.id === 'kai') {
    if (!attacker.attackHasHit && attacker.stateTime >= attacker.def.moves.special.startup) {
      attacker.attackHasHit = true;
      spawnFireball(world, attacker);
    }
    return events;
  }
  if (!boxesOverlap(box, hurtbox(defender))) return events;
  attacker.attackHasHit = true;
  const move = attacker.def.moves[attacker.state];
  const blocked = defender.blocking && defender.facing === -attacker.facing;
  applyHit(defender, move.damage, move.knockback, attacker.x, blocked);
  gainMeter(attacker, move.meter);
  world.hitstop = blocked ? 0.03 : 0.07;
  world.shake = blocked ? 3 : 6;
  const hx = defender.x - defender.facing * defender.def.width * 0.4;
  spawnSparks(world, hx, defender.y - 120, blocked ? '#9fd8ff' : '#ffd23e', blocked ? 8 : 16, blocked ? 180 : 320);
  if (defender.hp <= 0) return events | EVENT_KO;
  return events | (blocked ? EVENT_BLOCK : EVENT_HIT);
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const pr of world.projectiles) {
    pr.x += pr.vx * dt;
    pr.life -= dt;
    if (world.random.next() < 0.5) {
      world.particles.push({
        x: pr.x, y: pr.y + world.random.range(-14, 14),
        vx: -pr.vx * 0.1, vy: world.random.range(-30, 30),
        life: 0.25, maxLife: 0.25, size: 5, color: '#ff7a2e',
      });
    }
  }
  world.projectiles = world.projectiles.filter((pr) => pr.life > 0 && pr.x > 20 && pr.x < 1260);
}

function resolveProjectiles(world) {
  let events = 0;
  for (const pr of world.projectiles) {
    const target = world.fighters[1 - pr.owner];
    const box = { x: pr.x - pr.radius, y: pr.y - pr.radius, w: pr.radius * 2, h: pr.radius * 2 };
    if (!boxesOverlap(box, hurtbox(target))) continue;
    const blocked = target.blocking && target.facing === (pr.vx > 0 ? -1 : 1);
    applyHit(target, pr.damage, 200, pr.x - pr.vx, blocked);
    spawnSparks(world, pr.x, pr.y, blocked ? '#9fd8ff' : '#ff7a2e', 14, 300);
    world.hitstop = 0.06;
    world.shake = 6;
    pr.life = 0;
    if (target.hp <= 0) events |= EVENT_KO;
    else events |= blocked ? EVENT_BLOCK : EVENT_HIT;
  }
  return events;
}

function endRound(world, winner) {
  world.roundWinner = winner;
  world.wins[winner] += 1;
  world.phase = PHASE_ROUND_END;
  world.phaseTime = 0;
  const loser = world.fighters[1 - winner];
  const victor = world.fighters[winner];
  if (loser.state !== FIGHTER_KO) {
    loser.state = FIGHTER_KO;
    loser.stateTime = 0;
  }
  victor.state = FIGHTER_WIN;
  victor.stateTime = 0;
  world.banner = 'K.O.';
  world.bannerSub = `${victor.def.name} takes round ${world.round}`;
  if (world.wins[winner] >= ROUNDS_TO_WIN) {
    world.matchWinner = winner;
  }
  return EVENT_ROUND | EVENT_KO;
}

// One fixed step. `inputs` is [{held, pressed}, {held, pressed}]. Returns events.
export function stepWorld(world, inputs, dt) {
  world.phaseTime += dt;
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    stepParticles(world, dt * 0.2);
    return 0;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  stepParticles(world, dt);

  if (world.phase === PHASE_INTRO) {
    updateFighter(world.fighters[0], { held: 0, pressed: 0 }, false, dt);
    updateFighter(world.fighters[1], { held: 0, pressed: 0 }, false, dt);
    if (world.phaseTime >= INTRO_TIME) {
      world.phase = PHASE_FIGHT;
      world.phaseTime = 0;
      world.banner = 'FIGHT!';
      world.bannerSub = '';
    }
    return 0;
  }
  if (world.phase === PHASE_ROUND_END) {
    updateFighter(world.fighters[0], { held: 0, pressed: 0 }, false, dt);
    updateFighter(world.fighters[1], { held: 0, pressed: 0 }, false, dt);
    if (world.phaseTime >= ROUND_END_TIME) {
      if (world.matchWinner >= 0) {
        world.phase = PHASE_MATCH_END;
        world.phaseTime = 0;
        world.banner = `${world.fighters[world.matchWinner].def.name} WINS`;
        world.bannerSub = 'Best of 3 — press Space to fight again';
      } else {
        world.round += 1;
        startRound(world);
      }
    }
    return 0;
  }
  if (world.phase === PHASE_MATCH_END) return 0;

  // PHASE_FIGHT
  const [f0, f1] = world.fighters;
  f0.facing = f0.x <= f1.x ? 1 : -1;
  f1.facing = f1.x <= f0.x ? 1 : -1;
  updateFighter(f0, inputs[0], true, dt);
  updateFighter(f1, inputs[1], true, dt);
  // Keep the fighters from walking through each other.
  const minGap = (f0.def.width + f1.def.width) / 2 - 6;
  if (Math.abs(f0.x - f1.x) < minGap && f0.y > 500 && f1.y > 500) {
    const mid = (f0.x + f1.x) / 2;
    const dir = f0.x <= f1.x ? -1 : 1;
    f0.x = mid + dir * minGap / 2;
    f1.x = mid - dir * minGap / 2;
  }
  let events = 0;
  events |= resolveAttack(world, f0, f1, events);
  events |= resolveAttack(world, f1, f0, events);
  events |= resolveProjectiles(world);

  world.timer -= dt;
  if (f0.hp <= 0 || f1.hp <= 0) {
    const winner = f0.hp <= 0 && f1.hp <= 0 ? (f0.hp >= f1.hp ? 0 : 1) : (f0.hp <= 0 ? 1 : 0);
    return endRound(world, winner);
  }
  if (world.timer <= 0) {
    world.timer = 0;
    const winner = f0.hp === f1.hp ? (f0.x < f1.x ? 0 : 1) : (f0.hp > f1.hp ? 0 : 1);
    return endRound(world, winner);
  }
  return events;
}

export { MAX_HP };
