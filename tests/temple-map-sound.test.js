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
    const snd = makeMapSound('');
    snd.hush(true);
    snd.hush(false);
    expect(made).toHaveLength(0);
    expect(snd.on).toBe(false);
  });

  it('stops the stage hiss too while the screen is hidden, without changing the saved choice', () => {
    const calls = [];
    class FakeContext {
      constructor() { this.currentTime = 0; this.sampleRate = 8; this.destination = {}; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: o => o }; }
      createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
      createBufferSource() { return { connect: () => ({ connect: () => ({ connect: o => o }) }), start() {} }; }
      createBiquadFilter() { return { frequency: {}, connect: o => o }; }
      resume() { calls.push('resume'); }
      suspend() { calls.push('suspend'); }
    }
    const saved = [];
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: (k, v) => saved.push([k, v]) });
    const snd = makeMapSound('');
    snd.begin();
    snd.hush(true);
    snd.hush(false);
    expect(calls.slice(-2)).toEqual(['suspend', 'resume']);
    expect(saved).toEqual([]);
  });

  it('makes no Audio when the saved choice is off', () => {
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('localStorage', { getItem: () => 'off', setItem() {} });
    makeMapSound('').begin();
    expect(made).toHaveLength(0);
  });

  it('plays the loop named by ?music=, and stops it when the screen is hidden', () => {
    vi.stubGlobal('Audio', FakeAudio);
    const snd = makeMapSound('?music=3');
    snd.begin();
    expect(made).toHaveLength(1);
    expect(made[0].src).toMatch(/art\/music-3\.mp3$/);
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
