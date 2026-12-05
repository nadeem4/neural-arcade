// Track: Physical AI. Lessons live only here (names, order, status).
export default {
  id: 'physical-ai',
  title: 'Physical AI',
  blurb: 'One robot, from its first wobble to a skill trained in a simulator that survives the real yard.',
  game: 'balance',
  needs: [{ track: 'neural-networks', before: 'behaviour-cloning' }, { track: 'reinforcement-learning', before: 'continuous-actions' }],
  parts: [
    {
      title: 'What is physical AI?',
      lessons: [
        { id: 'body-in-the-world', title: 'A body in the world', level: 'body-in-the-world', video: null, status: 'soon',
          says: "A robot's moves are forces, the world does not wait for its turn, and there is no undo. Physical AI is software that senses and acts fast enough to cope." },
        { id: 'open-loop', title: 'Why a script fails', level: 'open-loop', video: null, status: 'soon',
          says: 'Commands sent without looking are open loop. Small errors add up with every metre, so the robot has to look and correct.' },
      ],
    },
    {
      title: 'Feedback',
      lessons: [
        { id: 'feedback', title: 'Feedback', level: 'feedback', video: null, status: 'soon',
          says: 'Measure the error and push back in proportion to it, many times a second.' },
        { id: 'pid', title: 'PID control', game: 'balance', video: 'drtqgVse4jo', status: 'live',
          shareAlt: "PID, explained: a car's speed on a hill, P alone against P plus I",
          learn: "You'll learn how a PID controller steers by looking at how big the error is, how long it has lasted and how fast it is changing.",
          takeaway: 'Each part of PID fixes a different mistake. P reacts to the error now, I removes an error that lasts, and D calms the swing.',
          says: 'A PID controller steers by mixing three looks at the error: how big it is now, how long it has lasted, and how fast it is changing.',
          wild: [
            { game: 'balance', show: false, says: 'Its "A PID with three dials" mode: tune P, I and D yourself, then let evolution tune them.' },
          ] },
        { id: 'real-motors', title: 'The motor is not perfect', level: 'real-motors', video: null, status: 'soon',
          says: 'Real motors have limits and delays. A controller is tuned for the machine it runs on, not for the equations.' },
      ],
    },
    {
      title: 'Sensing',
      lessons: [
        { id: 'sensor-fusion', title: 'Two sensors, both wrong', level: 'sensor-fusion', video: null, status: 'soon',
          says: 'Trust the fast sensor over a short time and the steady one over a long time. Blending two bad readings gives one good one.' },
        { id: 'kalman-filter', title: 'The Kalman filter', level: 'kalman-filter', video: null, status: 'soon',
          says: 'Predict where you should be, then correct with the reading. Weigh each by how sure you are of it.' },
        { id: 'localization', title: 'Where am I?', level: 'localization', video: null, status: 'soon',
          says: 'Keep many guesses. Moving spreads them out, and a landmark removes the wrong ones.' },
      ],
    },
    {
      title: 'Moving with a purpose',
      lessons: [
        { id: 'path-planning', title: 'Plan a path', level: 'path-planning', video: null, status: 'soon',
          says: 'Search outward from the start, trying first the tiles that look closest to the goal.' },
        { id: 'path-following', title: 'A plan is not a motion', level: 'path-following', video: null, status: 'soon',
          says: 'A robot is layers. The planner picks a path, a follower turns it into speeds, and feedback turns speeds into motor force.' },
        { id: 'arm-kinematics', title: 'Joints and the hand', level: 'arm-kinematics', video: null, status: 'soon',
          says: 'Angles decide where the hand is. Going the other way, from a place to angles, can have two answers or none.' },
      ],
    },
    {
      title: 'Learning from a teacher',
      lessons: [
        { id: 'behaviour-cloning', title: 'Copy the teacher', level: 'behaviour-cloning', video: null, status: 'soon',
          says: 'Record what the robot saw and what you did. Train a network to give your action for what it sees.' },
        { id: 'compounding-error', title: 'Why the copy drifts', level: 'compounding-error', video: null, status: 'soon',
          says: 'One small mistake puts the robot where no demonstration ever was, and the next mistake is bigger. The fix is demonstrations from the places the learner really reaches.' },
        { id: 'multimodal-actions', title: 'Two right answers', level: 'multimodal-actions', video: null, status: 'soon',
          says: 'The average of two good answers can be a bad one. Modern policies choose one whole answer and predict a short run of actions, so they keep to it.' },
      ],
    },
    {
      title: 'Build the training world',
      lessons: [
        { id: 'physics-step', title: 'A world in steps', level: 'physics-step', video: null, status: 'soon',
          says: 'A simulator is one rule that turns a state and a force into the next state, repeated in small steps of time.' },
        { id: 'contact', title: 'The ground is the hard part', level: 'contact', video: null, status: 'soon',
          says: 'Touching and friction are approximations in every simulator. This is where a simulator and the world differ most.' },
        { id: 'environment', title: 'The environment', level: 'environment', video: null, status: 'soon',
          says: 'An environment is a simulator wrapped in five things: a start, what the robot sees, what it can do, what it is paid, and when a try ends.' },
      ],
    },
    {
      title: 'Learning by reward, with a body',
      lessons: [
        { id: 'continuous-actions', title: 'Actions that are not buttons', level: 'continuous-actions', video: null, status: 'soon',
          says: 'The policy gives a preferred force and a spread around it, and it learns both. Try, score, and shift toward the forces that scored well.' },
        { id: 'reward-for-a-body', title: 'Reward for a body', level: 'reward-for-a-body', video: null, status: 'soon',
          says: 'A body finds loopholes in a reward as an agent does. Each reward term puts a price on something you care about.' },
        { id: 'observations', title: 'What the robot may know', level: 'observations', video: null, status: 'soon',
          says: 'Give the policy only what real sensors give. A short history of readings stands in for what it cannot see.' },
        { id: 'parallel-training', title: 'A thousand robots at once', level: 'parallel-training', video: null, status: 'soon',
          says: 'A simulator gives cheap copies and no broken parts. That is why robots learn there first.' },
      ],
    },
    {
      title: 'From the lab to the yard',
      lessons: [
        { id: 'reality-gap', title: 'The reality gap', level: 'reality-gap', video: null, status: 'soon',
          says: 'The policy learned the simulator, mistakes included. The difference between the lab and the world is called the reality gap.' },
        { id: 'domain-randomization', title: 'Domain randomization', level: 'domain-randomization', video: null, status: 'soon',
          says: 'Train across many versions of the world so the real one is just one more of them.' },
        { id: 'system-identification', title: 'Measure, do not guess', level: 'system-identification', video: null, status: 'soon',
          says: 'Measure the real machine, set the simulator to match, and randomize only around what you measured.' },
        { id: 'teacher-student', title: 'Teacher and student', level: 'teacher-student', video: null, status: 'soon',
          says: 'Train a teacher that knows the hidden numbers, then a student that works them out from what it feels.' },
        { id: 'ready-to-ship', title: 'Is it ready?', level: 'ready-to-ship', video: null, status: 'soon',
          says: 'Judge a policy by its success rate on conditions it never trained on, and keep hard limits underneath anything learned.' },
      ],
    },
    {
      title: 'Robots that see and understand',
      lessons: [
        { id: 'camera-to-action', title: 'From camera to action', level: 'camera-to-action', video: null, status: 'soon',
          says: "A policy can go from pixels straight to actions. The price is data, and collecting robot data is the field's bottleneck." },
        { id: 'vision-language-action', title: 'Vision, language, action', level: 'vision-language-action', video: null, status: 'soon',
          says: 'One model takes a picture and an instruction and gives actions. Training on a lot of data lets it recombine what it knows, and it fails outside that.' },
        { id: 'map-of-physical-ai', title: 'The map of physical AI', level: 'map-of-physical-ai', video: null, status: 'soon',
          says: 'Every robot is the same stack: control, sensing, planning, learned skills, and a simulator to train them. The map also shows who does each part at work.' },
      ],
    },
  ],
};
