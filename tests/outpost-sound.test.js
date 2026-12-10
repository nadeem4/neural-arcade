import { describe, it, expect } from 'vitest';
import { makeFrame, BANK } from '../worlds/outpost/sound.js';
import { FELL } from '../worlds/outpost/robot.js';

const fake = () => {
  const log = { levels: [], played: [] };
  return { log, follow: v => log.levels.push(v), play: c => log.played.push(c) };
};

describe('outpost sound', () => {
  it('sets the motor level from the force, at most 1, whichever way it pushes', () => {
    const a = fake(), frame = makeFrame(a);
    frame({ F: 0, th: 0 }); frame({ F: 4, th: 0 }); frame({ F: -4, th: 0 }); frame({ F: 20, th: 0 });
    expect(a.log.levels).toEqual([0, 0.5, 0.5, 1]);
  });

  it('plays one thud when the lean passes the fall, none while it lies, another after it stands again', () => {
    const a = fake(), frame = makeFrame(a);
    frame({ F: 0, th: FELL - 0.1 });
    frame({ F: 0, th: FELL + 0.1 }); frame({ F: 0, th: FELL + 0.5 }); frame({ F: 0, th: -(FELL + 0.5) });
    expect(a.log.played).toEqual(['thud']);
    frame({ F: 0, th: 0 }); frame({ F: 0, th: -(FELL + 0.1) });
    expect(a.log.played).toEqual(['thud', 'thud']);
  });

  it('names each cue file the stage plays', () => {
    expect(BANK.cues).toMatchObject({ tick: 'click.mp3', dial: 'dial.mp3', thud: 'thud.mp3', chime: 'chime.mp3' });
    expect([BANK.bed, BANK.voice]).toEqual(['wind.mp3', 'motor.mp3']);
  });
});
