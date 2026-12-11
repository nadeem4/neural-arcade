// The stage's sound: a world's bank ({ base, cues: { name: file }, bed, voice }) of mp3 files, fetched once sound is on.
// With no bank the stage is silent.
// The bed loops quietly; the voice loops silent until follow(level) sets its volume and pitch.
// A browser plays nothing until unlock() runs from a tap.
const KEY = 'na-sound';

export function makeSound(bank = { base: '', cues: {} }) {
  let ac = null, out = null, muted = false, fetched = false, voice = null, level = 0;
  const bufs = {};
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* blocked storage: sound stays on */ }

  const sample = (buf, vol, loop = false) => {
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = buf; src.loop = loop; g.gain.value = vol;
    src.connect(g).connect(out); src.start();
    return { g, src };
  };
  const drive = () => {
    voice.g.gain.setTargetAtTime(level * 0.5, ac.currentTime, 0.05);
    voice.src.playbackRate.setTargetAtTime(0.7 + level * 0.9, ac.currentTime, 0.05);
  };
  const fetchBank = () => {
    if (fetched || muted || !ac) return;
    fetched = true;
    const get = async file => {
      try { return await ac.decodeAudioData(await (await fetch(bank.base + file)).arrayBuffer()); } catch { return null; }
    };
    for (const [name, file] of Object.entries(bank.cues)) get(file).then(b => { bufs[name] = b; });
    if (bank.bed) get(bank.bed).then(b => b && sample(b, 0.35, true));
    if (bank.voice) get(bank.voice).then(b => { if (b) { voice = sample(b, 0, true); drive(); } });
  };

  return {
    get muted() { return muted; },
    unlock() {
      try {
        if (ac) return void (muted || ac.resume());
        ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination);
        if (muted) ac.suspend(); else fetchBank();
      } catch { ac = null; /* no Web Audio: the stage stays silent */ }
    },
    hush(away) { if (ac) away || muted ? ac.suspend() : ac.resume(); },
    toggle() {
      muted = !muted;
      if (ac) muted ? ac.suspend() : ac.resume();
      fetchBank();
      try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* blocked storage: the choice lasts this visit */ }
    },
    follow(l) {
      level = l;
      if (voice && !muted) drive();
    },
    play(what) {
      if (!ac || muted) return;
      if (bufs[what]) sample(bufs[what], 0.8);
    },
  };
}
