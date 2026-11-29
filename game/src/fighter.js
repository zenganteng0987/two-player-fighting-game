// One fighter: a small state machine. Idle, walk and jump move; punch, kick and
// special run through startup, active and recovery, so every move can be read and
// punished; block holds a guard; hit staggers; ko falls. The world asks the fighter
// for its attack hitbox while a move is active and tells it when a hit lands.
import { ACT, GROUND_Y, MAX_HP, MAX_METER } from './config.js';

export const FIGHTER_IDLE = 'idle';
export const FIGHTER_WALK = 'walk';
export const FIGHTER_JUMP = 'jump';
export const FIGHTER_PUNCH = 'punch';
export const FIGHTER_KICK = 'kick';
export const FIGHTER_BLOCK = 'block';
export const FIGHTER_HIT = 'hit';
export const FIGHTER_KO = 'ko';
export const FIGHTER_WIN = 'win';
export const FIGHTER_SPECIAL = 'special';

const GRAVITY = 2300;
const HIT_STAGGER = 0.32;
const BLOCK_STAGGER = 0.14;

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: MAX_HP,
    meter: 0,
    state: FIGHTER_IDLE,
    stateTime: 0,
    attackId: 0,
    attackHasHit: false,
    blocking: false,
    walkPhase: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = GROUND_Y;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = MAX_HP;
  f.meter = 0;
  f.state = FIGHTER_IDLE;
  f.stateTime = 0;
  f.attackHasHit = false;
  f.blocking = false;
}

function startAttack(f, kind) {
  f.state = kind;
  f.stateTime = 0;
  f.attackId += 1;
  f.attackHasHit = false;
  f.vx = 0;
}

function attackDone(f, kind) {
  const m = f.def.moves[kind];
  return f.stateTime >= m.startup + m.active + m.recovery;
}

// The hurtbox: where this fighter can be hit. The hitbox: where its attack reaches.
export function hurtbox(f) {
  const w = f.def.width;
  const h = f.state === FIGHTER_KO ? 46 : f.def.height;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

export function attackHitbox(f) {
  if (f.state !== FIGHTER_PUNCH && f.state !== FIGHTER_KICK && f.state !== FIGHTER_SPECIAL) return null;
  const m = f.def.moves[f.state];
  if (f.stateTime < m.startup || f.stateTime >= m.startup + m.active) return null;
  const reach = f.state === FIGHTER_SPECIAL && f.def.id === 'rin' ? m.range : m.range;
  const front = f.x + f.facing * (f.def.width / 2);
  const x0 = f.facing > 0 ? front : front - reach;
  const top = f.state === FIGHTER_KICK ? f.y - 108 : f.y - 138;
  return { x: x0, y: top, w: reach, h: f.state === FIGHTER_KICK ? 56 : 46 };
}

export function updateFighter(f, input, canAct, dt) {
  f.stateTime += dt;
  const inAttack = f.state === FIGHTER_PUNCH || f.state === FIGHTER_KICK || f.state === FIGHTER_SPECIAL;
  if (inAttack) {
    const kind = f.state;
    if (attackDone(f, kind)) {
      f.state = FIGHTER_IDLE;
      f.stateTime = 0;
    }
    f.x += f.vx * dt;
    f.x = Math.max(70, Math.min(1210, f.x));
    return;
  }
  if (f.state === FIGHTER_HIT) {
    f.x += f.vx * dt;
    f.vx *= 0.86;
    if (f.stateTime >= HIT_STAGGER) {
      f.state = FIGHTER_IDLE;
      f.stateTime = 0;
    }
    f.x = Math.max(70, Math.min(1210, f.x));
    return;
  }
  if (f.state === FIGHTER_KO || f.state === FIGHTER_WIN) return;

  const onGround = f.y >= GROUND_Y;
  const wantLeft = (input.held & ACT.LEFT) !== 0;
  const wantRight = (input.held & ACT.RIGHT) !== 0;
  const dir = wantLeft ? -1 : wantRight ? 1 : 0;
  f.blocking = (input.held & ACT.BLOCK) !== 0 && onGround && dir === 0;

  if (!canAct) {
    f.state = FIGHTER_IDLE;
    f.vx = 0;
  } else if (f.blocking) {
    f.state = FIGHTER_BLOCK;
    f.vx = 0;
  } else if (!onGround) {
    f.state = FIGHTER_JUMP;
  } else if ((input.pressed & ACT.JUMP) !== 0) {
    f.vy = -f.def.jumpSpeed;
    f.y -= 1;
    f.state = FIGHTER_JUMP;
  } else if ((input.pressed & ACT.SPECIAL) !== 0 && f.meter >= 50) {
    f.meter -= 50;
    startAttack(f, FIGHTER_SPECIAL);
  } else if ((input.pressed & ACT.PUNCH) !== 0) {
    startAttack(f, FIGHTER_PUNCH);
  } else if ((input.pressed & ACT.KICK) !== 0) {
    startAttack(f, FIGHTER_KICK);
  } else if (dir !== 0) {
    f.state = FIGHTER_WALK;
    f.walkPhase += dt * 11;
    f.vx = dir * f.def.walkSpeed;
  } else {
    f.state = FIGHTER_IDLE;
    f.vx = 0;
  }

  f.x += f.vx * dt;
  f.x = Math.max(70, Math.min(1210, f.x));
  if (!onGround || f.vy !== 0) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      if (f.state === FIGHTER_JUMP) {
        f.state = FIGHTER_IDLE;
        f.stateTime = 0;
      }
    }
  }
}

export function applyHit(f, damage, knockback, fromX, blocked) {
  if (f.state === FIGHTER_KO) return;
  const real = blocked ? Math.max(1, Math.round(damage * 0.1)) : damage;
  f.hp = Math.max(0, f.hp - real);
  f.meter = Math.min(MAX_METER, f.meter + (blocked ? 4 : 10));
  if (f.hp <= 0) {
    f.state = FIGHTER_KO;
    f.stateTime = 0;
    f.vx = (f.x < fromX ? -1 : 1) * knockback * 0.9;
    return;
  }
  if (blocked) {
    f.state = FIGHTER_BLOCK;
    f.stateTime = 0;
    f.vx = (f.x < fromX ? -1 : 1) * knockback * 0.25;
    f.blocking = true;
    return;
  }
  f.state = FIGHTER_HIT;
  f.stateTime = 0;
  f.vx = (f.x < fromX ? -1 : 1) * knockback;
}

export function gainMeter(f, amount) {
  f.meter = Math.min(MAX_METER, f.meter + amount);
}

export { BLOCK_STAGGER };
