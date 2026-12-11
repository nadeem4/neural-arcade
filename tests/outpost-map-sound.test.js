import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeMapSound } from '../worlds/outpost/map/sound.js';

function world(saved = null) {
  const w = { fetched: [], started: [] };
  const param = () => ({ value: 0, setTargetAtTime() {} });
  class Ctx {
    constructor() { this.destination = {}; this.currentTime = 0; }
    createGain() { return { gain: param(), connect: o => o }; }
    createBufferSource() {
      const s = { buffer: null, loop: false, playbackRate: param(), connect: o => o, start() { w.started.push({ file: s.buffer.file, loop: s.loop }); } };
      return s;
    }
    decodeAudioData(b) { return Promise.resolve({ file: b.file }); }
    resume() {}
    suspend() {}
  }
  vi.stubGlobal('AudioContext', Ctx);
  vi.stubGlobal('fetch', url => { w.fetched.push(url.split('/').pop()); return Promise.resolve({ arrayBuffer: () => Promise.resolve({ file: url.split('/').pop() }) }); });
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem() {} });
  return w;
}
const settle = () => new Promise(r => setTimeout(r, 0));
afterEach(() => vi.unstubAllGlobals());

describe('the outpost screen sound', () => {
  it('fetches nothing until the first tap, then loops the wind and the hum and has the arrive beep ready', async () => {
    const w = world();
    const snd = makeMapSound();
    await settle();
    expect(w.fetched).toEqual([]);
    snd.begin();
    await settle();
    expect(w.fetched.sort()).toEqual(['arrive.mp3', 'hum.mp3', 'wind.mp3']);
    expect(w.started.filter(x => x.loop).map(x => x.file).sort()).toEqual(['hum.mp3', 'wind.mp3']);
    expect(snd.on).toBe(true);
    snd.play('arrive');
    expect(w.started.at(-1)).toEqual({ file: 'arrive.mp3', loop: false });
  });

  it('stays silent after a first tap when the saved choice is off, and the Sound button turns it on', async () => {
    const w = world('off');
    const snd = makeMapSound();
    snd.begin();
    await settle();
    expect(w.fetched).toEqual([]);
    expect(snd.on).toBe(false);
    snd.press();
    await settle();
    expect(snd.on).toBe(true);
    expect(w.fetched).toHaveLength(3);
  });

  it('the Sound button before any tap turns sound on, and the next press turns it off', async () => {
    world();
    const snd = makeMapSound();
    snd.press();
    expect(snd.on).toBe(true);
    snd.press();
    expect(snd.on).toBe(false);
  });
});
