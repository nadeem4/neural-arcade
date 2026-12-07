import { makeSound } from '../../../assets/stage/sound.js';

// Footsteps and the chime are made in code by the stage's own sound; the music loop is a file fetched only once sound is on.
export function makeMapSound() {
  const fx = makeSound();
  const src = new URL('../art/music.mp3', import.meta.url).href;
  let music = null, started = false, away = false;
  const sync = () => {
    if (started && !away && !fx.muted) {
      music ??= Object.assign(new Audio(src), { loop: true, volume: 0.35 });
      music.play().catch(() => {});
    } else music?.pause();
  };
  return {
    get on() { return started && !fx.muted; },
    begin() { fx.unlock(); started = true; sync(); },
    press() {
      if (!started) { if (fx.muted) fx.toggle(); this.begin(); return; }
      fx.toggle();
      sync();
    },
    hush(hidden) { away = hidden; fx.hush(hidden); sync(); },
    play: what => fx.play(what),
  };
}
