// Verdant Hollow — tiny WebAudio synth: no audio files, every sound is
// built from oscillators, and a soft music-box loop plays while you garden.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  const MELODY = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  const sounds = {
    plant() { tone(392, 0.12, 'triangle', 0.14); tone(523, 0.18, 'triangle', 0.1, 0.07); },
    water() { tone(880, 0.1, 'sine', 0.07); tone(1046, 0.12, 'sine', 0.06, 0.08); tone(1318, 0.14, 'sine', 0.05, 0.16); },
    harvest() { tone(523, 0.1, 'triangle', 0.14); tone(659, 0.1, 'triangle', 0.14, 0.08); tone(784, 0.22, 'triangle', 0.14, 0.16); },
    dig() { tone(180, 0.12, 'square', 0.06); tone(140, 0.14, 'square', 0.05, 0.06); },
    feed() { tone(330, 0.14, 'sine', 0.1); tone(440, 0.18, 'sine', 0.09, 0.09); },
    clear() { tone(220, 0.1, 'triangle', 0.08); },
    coin() { tone(988, 0.1, 'sine', 0.1); tone(1318, 0.2, 'sine', 0.1, 0.08); },
    error() { tone(160, 0.16, 'sawtooth', 0.05); },
    level() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.09)); },
  };

  function play(name) {
    if (muted) return;
    if (sounds[name]) sounds[name]();
  }

  function startMusic() {
    if (musicTimer) return;
    let step = 0;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = MELODY[step % MELODY.length];
      tone(note, 0.5, 'sine', 0.035);
      if (step % 4 === 2) tone(note / 2, 0.7, 'sine', 0.025);
      step += 1;
    }, 420);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { play, startMusic, toggleMute, isMuted: () => muted };
}
