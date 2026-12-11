import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeSound } from '../assets/stage/sound.js';

const BANK = { base: 'http://x/snd/', cues: { thud: 'thud.mp3', tick: 'click.mp3' }, bed: 'wind.mp3', voice: 'motor.mp3' };

function world(saved = null) {
  const w = { fetched: [], started: [], gains: [], rates: [], states: [] };
  const param = log => ({ value: 0, setTargetAtTime(v) { log.push(v); this.value = v; } });
  class Ctx {
    constructor() { this.destination = {}; this.currentTime = 0; }
    createGain() { return { gain: param(w.gains), connect: o => o }; }
    createBufferSource() {
      const s = { buffer: null, loop: false, playbackRate: param(w.rates), connect: o => o, start() { w.started.push({ buffer: s.buffer, loop: s.loop }); } };
      return s;
    }
    decodeAudioData(b) { return Promise.resolve({ file: b.file }); }
    resume() { w.states.push('resume'); }
    suspend() { w.states.push('suspend'); }
  }
  vi.stubGlobal('AudioContext', Ctx);
  vi.stubGlobal('fetch', url => { w.fetched.push(url); return Promise.resolve({ arrayBuffer: () => Promise.resolve({ file: url.split('/').pop() }) }); });
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (k, v) => { w.saved = [k, v]; } });
  return w;
}
const settle = () => new Promise(r => setTimeout(r, 0));
afterEach(() => vi.unstubAllGlobals());

describe('the sample player', () => {
  it('fetches nothing until a tap turns sound on', async () => {
    const w = world();
    makeSound(BANK);
    await settle();
    expect(w.fetched).toEqual([]);
  });

  it('on the first tap fetches the bed, the voice and every cue once, and loops the bed and the voice', async () => {
    const w = world();
    const s = makeSound(BANK);
    s.unlock(); s.unlock();
    await settle();
    expect(w.fetched.sort()).toEqual(['http://x/snd/click.mp3', 'http://x/snd/motor.mp3', 'http://x/snd/thud.mp3', 'http://x/snd/wind.mp3']);
    expect(w.started.filter(x => x.loop).map(x => x.buffer.file).sort()).toEqual(['motor.mp3', 'wind.mp3']);
  });

  it('fetches nothing when the saved choice is off, until sound is turned on', async () => {
    const w = world('off');
    const s = makeSound(BANK);
    s.unlock();
    await settle();
    expect(w.fetched).toEqual([]);
    s.toggle();
    await settle();
    expect(w.fetched).toHaveLength(4);
    expect(w.saved).toEqual(['na-sound', 'on']);
  });

  it('plays a cue once, and nothing when muted', async () => {
    const w = world();
    const s = makeSound(BANK);
    s.unlock(); await settle();
    const before = w.started.length;
    s.play('thud');
    expect(w.started.slice(before)).toEqual([{ buffer: { file: 'thud.mp3' }, loop: false }]);
    s.toggle();
    s.play('thud');
    expect(w.started).toHaveLength(before + 1);
  });

  it('makes the voice louder and higher as the level rises, silent at 0', async () => {
    const w = world();
    const s = makeSound(BANK);
    s.unlock(); await settle();
    s.follow(0);
    const quiet = [w.gains.at(-1), w.rates.at(-1)];
    s.follow(1);
    const loud = [w.gains.at(-1), w.rates.at(-1)];
    expect(quiet[0]).toBe(0);
    expect(loud[0]).toBeGreaterThan(0);
    expect(loud[1]).toBeGreaterThan(quiet[1]);
  });

  it('ignores a cue or a voice level while the files are still loading', () => {
    const w = world();
    const s = makeSound(BANK);
    s.unlock();
    s.play('thud'); s.follow(1);
    expect(w.started).toEqual([]);
    expect(w.gains).toEqual([]);
  });

  it('applies a voice level set before the voice loaded once it has', async () => {
    const w = world();
    const s = makeSound(BANK);
    s.unlock();
    s.follow(0.4);
    await settle();
    expect(w.gains.at(-1)).toBeGreaterThan(0);
  });
});
