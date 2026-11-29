# two-player-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/zenganteng0987/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/zenganteng0987/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** — an original two-player fighting game that runs offline in a desktop browser from static files. Two fighters share one screen and one keyboard: **Kai, the Ember Fist** (slow, heavy, long reach) against **Rin, the Gale Dancer** (fast, light, quick recovery). Best of 3 rounds, 60-second timer, health bars, a special meter, blocking, hit sparks, hitstop and screen shake. Two stages: Neon Rooftop and Ember Dojo, picked on the title screen with 1 / 2.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. No network request, no build step.

| | Player 1 — Kai | Player 2 — Rin |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch | F | , |
| Kick | G | . |
| Special | H | / |

Space starts, P pauses, 1 / 2 pick a stage on the title screen. Click also starts.

## Moves

Every move has its own reach, damage, startup and recovery, so the match-up is something you can learn: Kai's kick reaches further and hits harder but recovers slowly; Rin's punch comes out in a blink but barely reaches. At 50% meter either fighter can spend it on a special — Kai throws a slow Ember Fireball, Rin dashes in with a Gale Dash Slash. Blocking stops most of a hit but still takes chip damage, and a blocked hit builds meter.

## Files

- `game/src/config.js` — numbers: fighters, moves, stages, input bits
- `game/src/random.js` — seeded random source for deterministic scenes
- `game/src/input.js` — keyboard for two players on one screen
- `game/src/fighter.js` — one fighter's state machine (idle, walk, jump, punch, kick, block, hit, ko, win, special)
- `game/src/world.js` — the match: rounds, timer, projectiles, hit sparks, hitstop
- `game/src/render.js` — the stage, the fighters, the HUD and the screens
- `game/src/shots.js` — staged screenshot scenes, played by an autopilot
- `game/src/audio.js` — synthesized sound effects (Web Audio, no files)
- `game/src/main.js` — boot and the one game loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7z4nfrpv&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
