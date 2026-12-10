import { FELL } from './robot.js';

export const BANK = {
  base: new URL('./art/sound/', import.meta.url).href,
  cues: { tick: 'click.mp3', dial: 'dial.mp3', thud: 'thud.mp3', chime: 'chime.mp3' },
  bed: 'wind.mp3',
  voice: 'motor.mp3',
};

const MOTOR_MAX = 8;

// A fall is one thud: the robot has to stand again before the next one.
export const makeFrame = audio => {
  let down = false;
  return ({ F, th }) => {
    audio.follow(Math.min(1, Math.abs(F) / MOTOR_MAX));
    const fell = Math.abs(th) > FELL;
    if (fell && !down) audio.play('thud');
    down = fell;
  };
};
