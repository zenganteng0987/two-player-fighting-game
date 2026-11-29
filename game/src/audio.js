// Tiny synthesized sound effects, made with the Web Audio oscillator — no audio
// files, no network. Created lazily on the first user gesture; silence if the
// browser refuses audio. Short on purpose: a thud, a clink, a bell, a boom.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; a failure never stops the game.
    }
  }
  return {
    unlock() {
      ensure();
    },
    hit() {
      tone(140, 0.09, 'square', 0.16, 60);
    },
    block() {
      tone(880, 0.06, 'triangle', 0.12, 660);
    },
    ko() {
      tone(90, 0.5, 'sawtooth', 0.22, 40);
    },
    bell() {
      tone(1046, 0.35, 'sine', 0.18);
      tone(1568, 0.3, 'sine', 0.1);
    },
    special() {
      tone(300, 0.25, 'sawtooth', 0.14, 900);
    },
  };
}
