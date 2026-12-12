import { count, fk, ik, REACH } from '../../worlds/outpost/index.js';

export const TOL = .03, GOOD = { x: .4, y: .2 }, FAR = { x: .62, y: .25 };
export const DIAL_A = { min: -60, max: 150 }, DIAL_B = { min: -150, max: 150 };

export const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const cm = v => Math.round(v * 100);
export const dg = r => Math.round(r * 180 / Math.PI);
export const rad = d => d * Math.PI / 180;
export const rounded = q => ({ a: rad(dg(q.a)), b: rad(dg(q.b)) });
export const miss = bolt => { const d = dist(bolt, { x: 0, y: 0 }); return { d, short: d - REACH }; };

const mm = r => Math.max(1, Math.ceil(r * 1000));
const angles = q => `shoulder ${count(dg(q.a), 'degree')}, elbow ${count(dg(q.b), 'degree')}`;
const tol = count(cm(TOL), 'centimetre');
const reach = count(cm(REACH), 'centimetre');

export const WORDS = {
  alt: 'The robot arm seen from the side, with two joints, a hand and a bolt it has to reach',
  chipHand: h => `Hand ${cm(h.x)} cm across, ${cm(h.y)} cm up`,
  chipFrom: d => `${(d * 100).toFixed(1)} cm from the bolt`,
  label: (id, a, b) => (id === 'a' ? `Shoulder angle: ${dg(a)} degrees` : `Elbow bend: ${dg(b)} degrees`),
  noAnswer: 'The solver found no answer.',
  outOf: 'That spot is out of reach of the arm.',
  away: d => `The hand is ${(d * 100).toFixed(1)} cm from the bolt.`,
  elbow: ['elbow up', 'elbow down'],
  open: {
    story: 'Station 4: the cargo maze',
    title: 'Joints and the hand',
    start: 'Start',
    body: 'The robot has grown an arm with two joints. A bolt on the shelf needs the hand on it. You will turn the joints yourself first, then ask a solver to do it, and then see what happens when the bolt is too far away.',
    rules: [
      ['play', 'The picture is the arm seen from the side. The shoulder is fixed.'],
      ['flag', `The gold ring is the bolt. The hand must come within ${tol} of it.`],
      ['alert', 'The dotted circle is as far as the arm can reach.'],
    ],
  },
  turnTitle: 'Turn the joints',
  turnTask: last => `Turn the shoulder and elbow dials until the hand is within ${tol} of the bolt, then press Grab the bolt.${last ? ` ${WORDS.tooFar(last.d)}` : ''}`,
  grabBtn: 'Grab the bolt',
  tooFar: d => `The hand is ${(d * 100).toFixed(1)} centimetres from the bolt, and Grab the bolt needs ${tol} or less.`,
  fkTale: q => `With the shoulder at ${count(dg(q.a), 'degree')} and the elbow at ${count(dg(q.b), 'degree')}, the hand is ${(q.d * 100).toFixed(1)} centimetres from the bolt.`,
  fkMeans: 'You chose the angles and the hand went to one place. Working out where the hand ends up from the joint angles is called forward kinematics, and it always has exactly one answer.',
  fkNext: 'Press <b>Next</b>, then <b>Let the solver do it</b>. Can a solver find the joint angles for the bolt, instead of you turning the dials?',
  solveTitle: 'Let the solver do it',
  solveTask: shown => (shown ? 'The solver found more than one answer. Show each of them.' : 'Now go the other way. Press Let the solver do it, and the solver works out the joint angles from the place of the bolt.'),
  solveBtn: 'Let the solver do it',
  showBtn: ['Show elbow up', 'Show elbow down'],
  solveTale: (r, bolt) => `The solver found two answers. Elbow up: ${angles(r.up)}. Elbow down: ${angles(r.down)}. Each one puts the hand within ${count(mm(Math.max(...[r.up, r.down].map(q => dist(fk(q.a, q.b), bolt)))), 'millimetre')} of the bolt.`,
  solveMeans: 'Working out the joint angles from the place of the hand is called inverse kinematics. The same place can be reached with the elbow bent up or bent down, so the inverse has two answers.',
  solveNext: 'Press <b>Next</b>, then <b>Let the solver do it</b>. What does the solver do when the bolt is too far away to reach?',
  outTitle: 'Out of reach',
  outTask: (failed, bolt) => {
    if (!failed) return 'The bolt has been moved to the edge of the shelf. Press Let the solver do it to ask for the joint angles.';
    if (ik(bolt)) return 'The bolt is back in reach. Press Let the solver do it again.';
    return `The solver found no answer. The bolt is ${count(cm(miss(bolt).d), 'centimetre')} away and the arm reaches only ${reach}. Tap a spot inside the dotted circle to move the bolt back.`;
  },
  outTale: (m, back) => `The bolt was ${count(cm(m.d), 'centimetre')} away and the arm reaches ${reach}, so no angles can put the hand there. Even stretched out straight, the hand fell ${count(cm(m.short), 'centimetre')} short. After you moved the bolt ${count(cm(back.d), 'centimetre')} away, the solver found an answer again.`,
  outMeans: 'Some places have no answer at all. A good solver says so instead of guessing, because the robot would otherwise reach for something it cannot touch.',
  outNext: 'Press <b>Next</b> to see both directions side by side. How many answers does each direction have?',
  bothTitle: 'Both directions',
  bothTale: 'Forward kinematics starts from the angles and finds the place. Inverse kinematics starts from the place and finds the angles.',
  bothHead: ['You asked', 'Direction', 'Answers'],
  bothRows: (fk, m) => [
    ['Where does the hand end up?', 'Forward', `One: ${count(dg(fk.a), 'degree')} and ${count(dg(fk.b), 'degree')} put it ${(fk.d * 100).toFixed(1)} cm from the bolt`],
    ['Which angles reach the bolt?', 'Inverse', 'Two: elbow up and elbow down'],
    [`Which angles reach a place ${cm(m.d)} cm away?`, 'Inverse', `None: the arm reaches ${cm(REACH)} cm`],
  ],
  bothMeans: 'Angles decide where the hand is. Going the other way, from a place to angles, can have two answers or none.',
};
