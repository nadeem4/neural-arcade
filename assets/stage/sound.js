// Temple sound, made in code with no audio files. A browser plays nothing until unlock() runs from a tap.
const KEY = 'na-sound';

export function makeSound() {
  let ac = null, out = null, hiss = null, muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* blocked storage: sound stays on */ }

  const noise = (at, dur, cut, vol, loop) => {
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(), t0 = ac.currentTime + at;
    src.buffer = hiss; src.loop = !!loop; lp.type = 'lowpass'; lp.frequency.value = cut;
    g.gain.setValueAtTime(vol, t0);
    if (!loop) g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(lp).connect(g).connect(out); src.start(t0, Math.random() * 0.5);
    if (!loop) src.stop(t0 + dur);
  };
  const tone = (at, dur, from, to, vol, type) => {
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(from, t0); o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(out); o.start(t0); o.stop(t0 + dur);
  };

  return {
    get muted() { return muted; },
    unlock() {
      try {
        if (ac) return void (muted || ac.resume());
        ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination);
        hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = hiss.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        noise(0, 0, 220, 0.05, true);
        if (muted) ac.suspend();
      } catch { ac = null; /* no Web Audio: the stage stays silent */ }
    },
    hush(away) { if (ac) away || muted ? ac.suspend() : ac.resume(); },
    toggle() {
      muted = !muted;
      if (ac) muted ? ac.suspend() : ac.resume();
      try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* blocked storage: the choice lasts this visit */ }
    },
    play(what) {
      if (!ac || muted) return;
      if (what === 'coins') for (let k = 0; k < 7; k++) tone(0.03 + k * 0.045, 0.13, 1900 + (k % 3) * 340, 1900 + (k % 3) * 340, 0.06, 'triangle');
      else if (what === 'pit') { tone(0, 0.32, 120, 55, 0.2, 'sine'); noise(0.02, 0.2, 200, 0.5); }
      else if (what === 'tick') tone(0, 0.04, 2100, 2100, 0.03, 'triangle');
      else if (what === 'stone') { tone(0, 0.18, 190, 120, 0.05, 'sawtooth'); noise(0, 0.14, 600, 0.2); }
      else if (what === 'chime') [523, 659, 784].forEach((f, i) => tone(i * 0.09, 0.7, f, f, 0.14, 'triangle'));
      else noise(0, 0.08, 520, 0.3);
    },
  };
}
