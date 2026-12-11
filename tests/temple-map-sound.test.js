import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeMapSound } from '../worlds/temple/map/sound.js';

const made = [];
class FakeAudio {
  constructor(src) { this.src = src; this.playing = false; made.push(this); }
  play() { this.playing = true; return Promise.resolve(); }
  pause() { this.playing = false; }
}
afterEach(() => { vi.unstubAllGlobals(); made.length = 0; });

describe('the temple screen sound', () => {
  it('asks for no music until sound is begun', () => {
    vi.stubGlobal('Audio', FakeAudio);
    const snd = makeMapSound();
    snd.hush(true);
    snd.hush(false);
    expect(made).toHaveLength(0);
    expect(snd.on).toBe(false);
  });

  it('suspends the recorded cues too while the screen is hidden, without changing the saved choice', () => {
    const calls = [], saved = [];
    class FakeContext {
      constructor() { this.destination = {}; }
      createGain() { return { gain: {}, connect: o => o }; }
      resume() { calls.push('resume'); }
      suspend() { calls.push('suspend'); }
    }
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: (k, v) => saved.push([k, v]) });
    const snd = makeMapSound();
    snd.begin();
    snd.hush(true);
    snd.hush(false);
    expect(calls.slice(-2)).toEqual(['suspend', 'resume']);
    expect(saved).toEqual([]);
  });

  it('fetches only the footstep and the chime for the recorded cues, and only once sound is begun', async () => {
    const fetched = [];
    vi.stubGlobal('AudioContext', class {
      constructor() { this.destination = {}; }
      createGain() { return { gain: {}, connect: o => o }; }
      decodeAudioData() { return Promise.resolve({}); }
    });
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('fetch', url => { fetched.push(url.split('/').pop()); return Promise.resolve({ arrayBuffer: () => Promise.resolve({}) }); });
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
    const snd = makeMapSound();
    await new Promise(r => setTimeout(r, 0));
    expect(fetched).toEqual([]);
    snd.begin();
    await new Promise(r => setTimeout(r, 0));
    expect(fetched.sort()).toEqual(['chime.mp3', 'step.mp3']);
  });

  it('makes no Audio when the saved choice is off', () => {
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('localStorage', { getItem: () => 'off', setItem() {} });
    makeMapSound().begin();
    expect(made).toHaveLength(0);
  });

  it('plays the music loop, and stops it when the screen is hidden', () => {
    vi.stubGlobal('Audio', FakeAudio);
    const snd = makeMapSound();
    snd.begin();
    expect(made).toHaveLength(1);
    expect(made[0].src).toMatch(/art\/music\.mp3$/);
    expect(made[0].playing).toBe(true);
    snd.hush(true);
    expect(made[0].playing).toBe(false);
    snd.hush(false);
    expect(made[0].playing).toBe(true);
    snd.press();
    expect(made[0].playing).toBe(false);
    expect(snd.on).toBe(false);
  });
});
