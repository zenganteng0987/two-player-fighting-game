// Everything the eye sees: the stage, the two fighters, the sparks, the HUD and
// the screens. Fighters are drawn from vector shapes, one pose per state, so the
// two read apart at a glance: Kai is wide, red and heavy; Rin is slim, teal and
// quick, with a scarf that trails her. The stage stays dark behind them so it
// never fights the sprites.
import { GROUND_Y, VIEW } from './config.js';
import { PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { FIGHTER_BLOCK, FIGHTER_HIT, FIGHTER_JUMP, FIGHTER_KICK, FIGHTER_KO, FIGHTER_PUNCH, FIGHTER_SPECIAL, FIGHTER_WALK, FIGHTER_WIN } from './fighter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x0, y0, x1, y1, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

// ---- the stage ----

function drawSkyline(ctx, stage, random) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.55, stage.skyMid);
  g.addColorStop(1, stage.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Low sun, half sunk behind the far skyline.
  ctx.fillStyle = stage.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(640, 470, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Far skyline: dark slabs with a few lit windows.
  ctx.fillStyle = stage.far;
  let x = -20;
  let i = 0;
  while (x < VIEW.width) {
    const w = 70 + ((i * 53) % 90);
    const h = 120 + ((i * 97) % 190);
    ctx.fillRect(x, GROUND_Y - h, w, h);
    ctx.fillStyle = 'rgba(255, 176, 46, 0.55)';
    for (let wy = GROUND_Y - h + 18; wy < GROUND_Y - 20; wy += 34) {
      for (let wx = x + 12; wx < x + w - 14; wx += 26) {
        if ((wx * 7 + wy * 13) % 5 === 0) ctx.fillRect(wx, wy, 9, 12);
      }
    }
    ctx.fillStyle = stage.far;
    x += w + 14;
    i += 1;
  }
  // Near skyline, lower and darker, with one neon sign.
  ctx.fillStyle = stage.near;
  ctx.fillRect(0, GROUND_Y - 120, 210, 120);
  ctx.fillRect(1070, GROUND_Y - 150, 210, 150);
  ctx.fillRect(880, GROUND_Y - 84, 150, 84);
  ctx.save();
  ctx.fillStyle = stage.accent;
  ctx.font = 'bold 26px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = stage.accent;
  ctx.shadowBlur = 18;
  ctx.fillText('EMBER', 105, GROUND_Y - 132);
  ctx.fillText('CLASH', 105, GROUND_Y - 102);
  ctx.restore();
}

function drawDojo(ctx, stage) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.55, stage.skyMid);
  g.addColorStop(1, stage.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);
  ctx.fillStyle = stage.sun;
  ctx.beginPath();
  ctx.arc(640, 300, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(640, 300, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Torii gate, dark against the sun.
  ctx.fillStyle = stage.near;
  ctx.fillRect(500, 300, 280, 16);
  ctx.fillRect(520, 330, 240, 12);
  ctx.fillRect(560, 316, 18, 180);
  ctx.fillRect(702, 316, 18, 180);
  ctx.fillRect(480, 282, 320, 14);
  // Paper screens left and right.
  for (const sx of [60, 1060]) {
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(sx, 300, 160, 220);
    ctx.strokeStyle = '#3d1a0e';
    ctx.lineWidth = 6;
    ctx.strokeRect(sx, 300, 160, 220);
    ctx.beginPath();
    ctx.moveTo(sx + 80, 300);
    ctx.lineTo(sx + 80, 520);
    ctx.moveTo(sx, 410);
    ctx.lineTo(sx + 160, 410);
    ctx.stroke();
  }
  // Hanging lanterns.
  for (const lx of [300, 980]) {
    ctx.strokeStyle = '#1c0d06';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 180);
    ctx.lineTo(lx, 230);
    ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.ellipse(lx, 262, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 122, 0.85)';
    ctx.beginPath();
    ctx.ellipse(lx, 262, 15, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloor(ctx, stage) {
  ctx.fillStyle = stage.floor;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.floorLine;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 40; x < VIEW.width; x += 130) ctx.fillRect(x, GROUND_Y + 26, 90, 3);
}

// ---- the fighters ----

function drawFighter(ctx, f, time) {
  const c = f.def.colors;
  const bulk = f.def.bulk;
  const bob = f.state === FIGHTER_WALK ? Math.sin(f.walkPhase) * 3 : Math.sin(time * 3 + f.x) * 2;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing * 1.12, 1.12);
  if (f.state === FIGHTER_KO) {
    ctx.rotate(0.12);
    ctx.translate(0, -18);
  }
  ctx.scale(f.facing, 1);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 52 * bulk, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -86 + bob * 0.4;
  const shoulderY = -138 + bob * 0.5;
  const headY = -152 + bob * 0.5;
  const lean = f.state === FIGHTER_HIT ? -0.22 : f.state === FIGHTER_PUNCH || f.state === FIGHTER_KICK ? 0.14 : f.state === FIGHTER_SPECIAL ? 0.2 : 0;
  const ko = f.state === FIGHTER_KO;
  const win = f.state === FIGHTER_WIN;

  if (ko) {
    // Lying flat, one arm out.
    ctx.fillStyle = c.gi;
    roundRect(ctx, -70, -34, 132, 30, 12);
    ctx.fill();
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(74, -22, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(72, -30, 12, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -40, -20, -84, -8, 9, c.skin);
    limb(ctx, 30, -8, 60, 2, 11, c.pants);
    limb(ctx, 30, -8, 62, 14, 11, c.pants);
    ctx.restore();
    return;
  }

  // Legs.
  const step = f.state === FIGHTER_WALK ? Math.sin(f.walkPhase) * 16 : 0;
  const jumpTuck = f.state === FIGHTER_JUMP ? 26 : 0;
  limb(ctx, 0, hipY, -14 + step, -6 - jumpTuck * 0.4, 13, c.pants);
  limb(ctx, 0, hipY, 16 - step, -6 - jumpTuck * 0.6, 13, c.pants);

  // Torso: wide for Kai, slim for Rin.
  ctx.save();
  ctx.translate(0, (shoulderY + hipY) / 2);
  ctx.rotate(lean);
  ctx.fillStyle = c.gi;
  roundRect(ctx, -26 * bulk, -32, 52 * bulk, 64, 12);
  ctx.fill();
  ctx.fillStyle = c.giDark;
  ctx.fillRect(-26 * bulk, 18, 52 * bulk, 8);
  // Belt and gi tie.
  ctx.fillStyle = c.accent;
  ctx.fillRect(-26 * bulk, 8, 52 * bulk, 7);
  ctx.restore();

  // Head.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(4, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(2, headY - 5, 17, Math.PI, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'kai') {
    // Topknot.
    ctx.beginPath();
    ctx.arc(0, headY - 22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-8, headY - 24, 16, 4);
  } else {
    // Ponytail and headband, and a scarf that trails behind.
    ctx.beginPath();
    ctx.arc(-14, headY - 2, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -12, headY + 2, -30 - Math.sin(time * 5) * 6, headY + 14, 7, c.accent);
    ctx.fillStyle = c.accent;
    ctx.fillRect(-13, headY - 14, 34, 5);
  }
  // Eyes, always looking at the opponent.
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(12, headY - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Arms, posed by state.
  const shoulderX = 10;
  const guardY = shoulderY + 16;
  if (f.state === FIGHTER_PUNCH) {
    const ext = Math.min(1, Math.max(0, (f.stateTime - f.def.moves.punch.startup) / 0.05));
    const reach = 30 + ext * 52;
    limb(ctx, shoulderX, guardY, shoulderX + reach, guardY - 4, 12, c.skin);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(shoulderX + reach + 6, guardY - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -shoulderX, guardY + 4, -shoulderX + 18, guardY + 14, 11, c.skin);
  } else if (f.state === FIGHTER_KICK) {
    const ext = Math.min(1, Math.max(0, (f.stateTime - f.def.moves.kick.startup) / 0.06));
    const reach = 26 + ext * 66;
    limb(ctx, 0, hipY, reach, hipY - 34, 13, c.pants);
    ctx.fillStyle = c.pants;
    ctx.beginPath();
    ctx.arc(reach + 8, hipY - 34, 8, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, shoulderX, guardY, shoulderX + 16, guardY + 10, 11, c.skin);
    limb(ctx, -shoulderX, guardY + 4, -shoulderX + 14, guardY + 16, 11, c.skin);
  } else if (f.state === FIGHTER_BLOCK) {
    limb(ctx, shoulderX, guardY, shoulderX + 26, guardY - 22, 12, c.skin);
    limb(ctx, -shoulderX, guardY + 4, shoulderX + 22, guardY - 12, 12, c.skin);
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(shoulderX + 24, guardY - 16, 26, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === FIGHTER_SPECIAL) {
    if (f.def.id === 'kai') {
      limb(ctx, shoulderX, guardY, shoulderX + 40, guardY - 6, 12, c.skin);
      limb(ctx, -shoulderX, guardY + 4, shoulderX + 34, guardY + 8, 12, c.skin);
      ctx.fillStyle = '#ffb02e';
      ctx.shadowColor = '#ff7a2e';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(shoulderX + 52, guardY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      limb(ctx, shoulderX, guardY, shoulderX + 52, guardY - 10, 12, c.skin);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(shoulderX + 56, guardY - 10, 8, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, -shoulderX, guardY + 4, -shoulderX + 16, guardY + 14, 11, c.skin);
    }
  } else if (win) {
    limb(ctx, shoulderX, guardY, shoulderX + 14, guardY - 52, 12, c.skin);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(shoulderX + 14, guardY - 58, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -shoulderX, guardY + 4, -shoulderX + 18, guardY + 14, 11, c.skin);
  } else if (f.state === FIGHTER_HIT) {
    limb(ctx, shoulderX, guardY, shoulderX + 6, guardY - 30, 11, c.skin);
    limb(ctx, -shoulderX, guardY + 4, -shoulderX - 8, guardY - 26, 11, c.skin);
  } else {
    const guardBob = Math.sin(time * 4 + f.x) * 3;
    limb(ctx, shoulderX, guardY, shoulderX + 26, guardY - 14 + guardBob, 12, c.skin);
    limb(ctx, -shoulderX, guardY + 4, shoulderX + 20, guardY + 2 + guardBob, 11, c.skin);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(shoulderX + 30, guardY - 14 + guardBob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(shoulderX + 24, guardY + 2 + guardBob, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- HUD ----

function healthBar(ctx, x, y, w, hp, flip, color) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 14, 26);
  ctx.lineTo(0, 26);
  ctx.closePath();
  ctx.fill();
  const inner = Math.max(0, hp) / 100;
  if (inner <= 0) {
    ctx.restore();
    return;
  }
  const iw = (w - 8) * inner;
  ctx.fillStyle = hp > 30 ? color : '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(4 + iw, 4);
  ctx.lineTo(4 + iw - 10, 22);
  ctx.lineTo(4, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(4, 4, Math.max(0, iw), 5);
  ctx.restore();
}

function drawHud(ctx, world) {
  const [f0, f1] = world.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Arial Black", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 6;
  ctx.fillText(`${f0.def.name} — ${f0.def.title}`, 48, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${f1.def.title} — ${f1.def.name}`, 1232, 44);
  ctx.shadowBlur = 0;

  healthBar(ctx, 48, 58, 500, f0.hp, false, '#ffb02e');
  healthBar(ctx, 1232, 58, 500, f1.hp, true, '#7fe8d8');

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = world.wins[0] > i ? '#ffb02e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(60 + i * 26, 104, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = world.wins[1] > i ? '#7fe8d8' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1220 - i * 26, 104, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 596, 52, 88, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.timer)), 640, 92);

  // Special meters.
  const meter = (x, f, flip) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, 122, 220, 12);
    ctx.fillStyle = f.meter >= 50 ? f.def.colors.accent : 'rgba(255,255,255,0.4)';
    const w = 220 * (f.meter / 100);
    ctx.fillRect(flip ? x + 220 - w : x, 122, w, 12);
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = f.meter >= 50 ? f.def.colors.accent : 'rgba(255,255,255,0.65)';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(f.meter >= 50 ? `SPECIAL READY — press ${flip ? '/' : 'H'}` : `SPECIAL ${Math.floor(f.meter)}%`, flip ? x + 220 : x, 150);
  };
  meter(48, f0, false);
  meter(1012, f1, true);
}

function drawBanner(ctx, text, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px "Arial Black", sans-serif';
  ctx.fillText(text, 640, 300);
  if (sub) {
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#ffd27a';
    ctx.fillText(sub, 640, 348);
  }
  ctx.restore();
}

// ---- screens ----

function drawTitle(ctx, world, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 96px "Arial Black", sans-serif';
  ctx.fillText('EMBER CLASH', 640, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('A two-player fighting game — one screen, one keyboard', 640, 186);
  ctx.shadowBlur = 0;
  const pulse = 0.8 + Math.sin(time * 4) * 0.2;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Arial Black", sans-serif';
  ctx.fillText('PRESS SPACE TO FIGHT', 640, 246);
  ctx.globalAlpha = 1;
  ctx.font = '20px Arial, sans-serif';
  ctx.fillStyle = '#e8e0ff';
  ctx.fillText('Stage:  [ 1 ]  Neon Rooftop      [ 2 ]  Ember Dojo', 640, 640);
  ctx.restore();

  // Controls, one line each along the bottom, clear of the fighters' feet.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb02e';
  ctx.font = 'bold 15px Arial, sans-serif';
  const p1Label = 'P1 — KAI:  ';
  const p1LabelWidth = ctx.measureText(p1Label).width;
  ctx.fillText(p1Label, 48, 672);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText('A/D move · W jump · S block · F punch · G kick · H special', 48 + p1LabelWidth, 672);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe8d8';
  ctx.font = 'bold 15px Arial, sans-serif';
  const p2Label = '  P2 — RIN:';
  const p2LabelWidth = ctx.measureText(p2Label).width;
  ctx.fillText(p2Label, 1232, 672);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText('←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 1232 - p2LabelWidth, 672);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,6,24,0.65)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawBanner(ctx, 'PAUSED', 'Press P to keep fighting');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world, screen, time) {
      ctx.save();
      if (world.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      if (world.stage.id === 'dojo') drawDojo(ctx, world.stage);
      else drawSkyline(ctx, world.stage, world.random);
      drawFloor(ctx, world.stage);

      for (const pr of world.projectiles) {
        ctx.save();
        ctx.shadowColor = '#ff7a2e';
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#ff9a3e';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const f of world.fighters) drawFighter(ctx, f, time);

      for (const p of world.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, world, time);
        return;
      }
      drawHud(ctx, world);
      if (screen === SCREEN_PAUSED) {
        drawPaused(ctx);
        return;
      }
      if (world.phase === PHASE_INTRO || world.phase === PHASE_ROUND_END) {
        drawBanner(ctx, world.banner, world.bannerSub);
      } else if (world.phase === PHASE_MATCH_END) {
        drawBanner(ctx, world.banner, world.bannerSub);
      } else if (world.phaseTime < 0.7 && world.banner === 'FIGHT!') {
        drawBanner(ctx, 'FIGHT!', '');
      }
      if (screen === SCREEN_OVER && world.phase === PHASE_MATCH_END) {
        ctx.save();
        ctx.fillStyle = 'rgba(10,6,24,0.45)';
        ctx.fillRect(0, 560, VIEW.width, 70);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Press Space to fight again  •  1 / 2 to change stage', 640, 602);
        ctx.restore();
      }
    },
  };
}
