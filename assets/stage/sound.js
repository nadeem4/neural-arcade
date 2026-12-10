// The stage's sound. With no bank the cues are made in code (the temple's); with a bank
// ({ base, cues: { name: file }, bed, voice }) they are mp3 files fetched once sound is on.
// The bed loops quietly; the voice loops silent until follow(level) sets its volume and pitch.
// A browser plays nothing until unlock() runs from a tap.
const KEY = 'na-sound';

export function makeSound(bank) {
  let ac = null, out = null, hiss = null, muted = false, fetched = false, voice = null;
  const bufs = {};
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

  const loop = (buf, vol) => {
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = buf; src.loop = true; g.gain.value = vol;
    src.connect(g).connect(out); src.start();
    return { g, src };
  };
  const fetchBank = () => {
    if (!bank || fetched || muted || !ac) return;
    fetched = true;
    const get = async file => {
      try { return await ac.decodeAudioData(await (await fetch(bank.base + file)).arrayBuffer()); } catch { return null; }
    };
    for (const [name, file] of Object.entries(bank.cues)) get(file).then(b => { bufs[name] = b; });
    if (bank.bed) get(bank.bed).then(b => b && loop(b, 0.35));
    if (bank.voice) get(bank.voice).then(b => { if (b) voice = loop(b, 0); });
  };

  return {
    get muted() { return muted; },
    unlock() {
      try {
        if (ac) return void (muted || ac.resume());
        ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination);
        if (bank) { if (muted) ac.suspend(); else fetchBank(); return; }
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
      fetchBank();
      try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* blocked storage: the choice lasts this visit */ }
    },
    follow(level) {
      if (!voice || muted) return;
      voice.g.gain.setTargetAtTime(level * 0.5, ac.currentTime, 0.05);
      voice.src.playbackRate.setTargetAtTime(0.7 + level * 0.9, ac.currentTime, 0.05);
    },
    play(what) {
      if (!ac || muted) return;
      if (bank) {
        if (!bufs[what]) return;
        const src = ac.createBufferSource(), g = ac.createGain();
        src.buffer = bufs[what]; g.gain.value = 0.8; src.connect(g).connect(out); src.start();
        return;
      }
      if (what === 'coins') for (let k = 0; k < 7; k++) tone(0.03 + k * 0.045, 0.13, 1900 + (k % 3) * 340, 1900 + (k % 3) * 340, 0.06, 'triangle');
      else if (what === 'pit') { tone(0, 0.32, 120, 55, 0.2, 'sine'); noise(0.02, 0.2, 200, 0.5); }
      else if (what === 'tick') tone(0, 0.04, 2100, 2100, 0.03, 'triangle');
      else if (what === 'stone') { tone(0, 0.18, 190, 120, 0.05, 'sawtooth'); noise(0, 0.14, 600, 0.2); }
      else if (what === 'chime') [523, 659, 784].forEach((f, i) => tone(i * 0.09, 0.7, f, f, 0.14, 'triangle'));
      else noise(0, 0.08, 520, 0.3);
    },
  };
}
