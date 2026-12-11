import { makeSound } from '../../../assets/stage/sound.js';
import { BANK } from '../sound.js';

const HUM = 0.2;

export function makeMapSound() {
  const fx = makeSound({ base: BANK.base, cues: { arrive: 'arrive.mp3' }, bed: BANK.bed, voice: 'hum.mp3' });
  let started = false;
  return {
    get on() { return started && !fx.muted; },
    begin() {
      if (started) return;
      started = true;
      fx.unlock();
      fx.follow(HUM);
    },
    press() {
      if (!started) { if (fx.muted) fx.toggle(); this.begin(); return; }
      fx.toggle();
    },
    hush: away => fx.hush(away),
    play: cue => fx.play(cue),
  };
}
