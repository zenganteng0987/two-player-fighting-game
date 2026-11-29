// Keyboard for two players sharing one screen. Player 1 plays WASD + F/G/H,
// player 2 plays the arrow keys + , / . / /. Space or Enter starts, P pauses,
// 1 / 2 pick a stage on the title screen. A held key stays held; an attack key
// reports its press once, so mashing never queues a move you did not mean.
import { ACT } from './config.js';

const P1_KEYS = {
  KeyA: ACT.LEFT,
  KeyD: ACT.RIGHT,
  KeyW: ACT.JUMP,
  KeyS: ACT.BLOCK,
  KeyF: ACT.PUNCH,
  KeyG: ACT.KICK,
  KeyH: ACT.SPECIAL,
};
const P2_KEYS = {
  ArrowLeft: ACT.LEFT,
  ArrowRight: ACT.RIGHT,
  ArrowUp: ACT.JUMP,
  ArrowDown: ACT.BLOCK,
  Comma: ACT.PUNCH,
  Period: ACT.KICK,
  Slash: ACT.SPECIAL,
};
const SHARED_KEYS = {
  Space: ACT.CONFIRM,
  Enter: ACT.CONFIRM,
  KeyP: ACT.PAUSE,
  Escape: ACT.PAUSE,
};

export function createInput() {
  const held1 = { bits: 0 };
  const held2 = { bits: 0 };
  const pressed1 = { bits: 0 };
  const pressed2 = { bits: 0 };
  let sharedPressed = 0;
  let stagePick = null;

  function onKey(code, down) {
    if (code === 'Digit1' && down) stagePick = 'rooftop';
    if (code === 'Digit2' && down) stagePick = 'dojo';
    const p1 = P1_KEYS[code];
    if (p1 !== undefined) {
      if (down) {
        if (!(held1.bits & p1)) pressed1.bits |= p1;
        held1.bits |= p1;
      } else held1.bits &= ~p1;
      return;
    }
    const p2 = P2_KEYS[code];
    if (p2 !== undefined) {
      if (down) {
        if (!(held2.bits & p2)) pressed2.bits |= p2;
        held2.bits |= p2;
      } else held2.bits &= ~p2;
      return;
    }
    const shared = SHARED_KEYS[code];
    if (shared !== undefined && down) sharedPressed |= shared;
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash'].includes(event.code)) event.preventDefault();
    if (!event.repeat) onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => onKey(event.code, false));
  window.addEventListener('blur', () => {
    held1.bits = 0;
    held2.bits = 0;
  });

  return {
    // Held bits for this frame, plus the presses since the last read.
    read(player) {
      if (player === 0) {
        const out = { held: held1.bits, pressed: pressed1.bits };
        pressed1.bits = 0;
        return out;
      }
      const out = { held: held2.bits, pressed: pressed2.bits };
      pressed2.bits = 0;
      return out;
    },
    takeShared() {
      const out = sharedPressed;
      sharedPressed = 0;
      return out;
    },
    takeStagePick() {
      const out = stagePick;
      stagePick = null;
      return out;
    },
  };
}
