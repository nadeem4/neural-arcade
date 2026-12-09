import { STOPS } from '../stops.js';
import physicalAi from '../../../assets/tracks/physical-ai.js';

const ENDS = physicalAi.parts.map((_, i) => physicalAi.parts.slice(0, i + 1).reduce((n, p) => n + p.lessons.length, 0));

const STATIONS = [
  { at: [-19, 20], gain: 'Two wheels and a body', beat: 'The robot comes out of its crate and falls over. You find out why a body is harder than a game.', job: 'A robotics technician gets a new machine standing and checks that it works.' },
  { at: [-5, 25], gain: 'A controller', beat: 'A deck that tilts under the wheels. You tune the controller that keeps the robot upright on it.', job: 'A controls engineer tunes the feedback that keeps a machine steady.' },
  { at: [9, 25], gain: 'Tilt sensors and a beacon reader', beat: 'The robot gets sensors that shake and drift, and you teach it to trust each one the right amount.', job: 'A state-estimation engineer turns noisy readings into one position the robot can trust.' },
  { at: [21, 21], gain: 'A map and an arm', beat: 'The robot plans a way through the cargo stacks, follows it, and gets an arm to lift with.', job: 'A motion-planning engineer plans a path and the arm moves that follow it.' },
  { at: [13, 10], gain: "A teacher's console", beat: 'You show the robot a job by hand at the console, and it learns to copy you.', job: 'A robot-learning engineer records demonstrations and trains a policy to copy them.' },
  { at: [-6, 6], gain: 'A simulator of its own', beat: 'Inside the dome you build the simulator the robot will train in, one small step of time after another.', job: 'A simulation engineer builds the virtual world that robots practise in.' },
  { at: [-13, -17], gain: 'A learned policy', beat: 'The lab projects a thousand copies of the robot onto this floor. They fall, get up and learn by reward.', job: 'A reinforcement-learning engineer designs the reward and trains the policy.' },
  { at: [11, -18], gain: 'A pass for real ground', beat: 'Up on the mesa the policy from the lab meets ice, a slope and loose rock. You find out why it falls, and you fix it.', job: 'A sim-to-real engineer closes the gap between the lab and the yard.' },
  { at: [24, -18], gain: 'A camera', beat: 'At the top of the outpost the robot sees through a camera and follows an instruction given in words.', job: 'A perception engineer gives a robot eyes and the ability to follow an instruction in words.' },
];

export const world = {
  id: 'outpost',
  stops: STOPS,
  stopOf: n => ENDS.findIndex(end => n <= end),
  at: stop => STATIONS[stop].at,
  beat: stop => STATIONS[stop].beat,
  gain: stop => STATIONS[stop].gain,
  job: stop => STATIONS[stop].job,
  loading: ['Switching on the lamps.', 'Laying the path.', 'Waking the robot.'],
  words: { unit: 'station', here: 'Your robot is here.', back: 'Back to the outpost', begin: 'Start', cont: 'Continue', again: 'Visit the stations again', gains: 'The robot gains:' },
};
