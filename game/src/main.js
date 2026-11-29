// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and match over. ?seed=N fixes the match. ?shot=title|fight|special|ko (with
// &seed=N and &stage=rooftop|dojo) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { ACT, DEFAULT_STAGE, STAGES, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_ROUND, PHASE_FIGHT, PHASE_MATCH_END, createWorld, resetMatch, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const stageParam = params.get('stage');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
window.addEventListener('error', (event) => {
  document.title = `SHOT-ERROR: ${event.message}`;
});
const world = createWorld(createRandom(seed), stageParam ?? DEFAULT_STAGE);
const renderer = createRenderer(canvas);

function runShot(name) {
  document.body.classList.add('shot');
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.title = 'SHOT-READY';
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    audio.unlock();
    resetMatch(world);
    screen = SCREEN_PLAY;
    announce(`Round 1. ${world.fighters[0].def.name} versus ${world.fighters[1].def.name}.`);
  }

  function step() {
    const shared = input.takeShared();
    if (shared & ACT.CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (shared & ACT.PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (shared & (ACT.PAUSE | ACT.CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    const pick = input.takeStagePick();
    if (pick && screen === SCREEN_TITLE) {
      world.stage = STAGES[pick] ?? STAGES[DEFAULT_STAGE];
      announce(`Stage: ${world.stage.name}. Press Space to fight.`);
    }
    if (screen !== SCREEN_PLAY) return;
    const events = stepWorld(world, [input.read(0), input.read(1)], STEP);
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_KO) audio.ko();
    if (events & EVENT_ROUND) {
      audio.bell();
      if (world.phase === PHASE_MATCH_END) {
        screen = SCREEN_OVER;
        announce(`${world.fighters[world.matchWinner].def.name} wins the match. Press Space to fight again.`);
      } else {
        announce(`${world.fighters[world.roundWinner].def.name} takes round ${world.round}.`);
      }
    }
    if (world.phase === PHASE_FIGHT && world.banner === 'FIGHT!' && world.phaseTime < STEP * 2) audio.bell();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += 1 / 60;
    step();
    if (screen === SCREEN_TITLE) {
      // The title screen idles the fighters behind the text.
      stepWorld(world, [{ held: 0, pressed: 0 }, { held: 0, pressed: 0 }], 0);
    }
    renderer.draw(world, screen, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  canvas.addEventListener('click', () => {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startMatch();
  });

  announce('Ember Clash. Two players, one keyboard. Press Space to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
