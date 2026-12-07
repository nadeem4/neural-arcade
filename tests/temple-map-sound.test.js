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
