<p align="center">
  <a href="https://arcade.codewithnk.com"><img src="assets/readme/hero.png" alt="Neural Arcade: tiny neural networks learn in front of you. Small browser games, each one teaches one machine learning idea."></a>
</p>

<p align="center">
  <a href="https://arcade.codewithnk.com"><b>Play now</b></a> &nbsp;·&nbsp;
  <a href="#games">Games</a> &nbsp;·&nbsp;
  <a href="#learning-tracks">Learning tracks</a> &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a>
</p>

# Neural Arcade

Small browser games where tiny neural networks learn in front of you, and you are part of the training loop. Each game teaches one machine learning idea and comes with an illustrated write-up. Nothing to install, and it works on a phone: **[arcade.codewithnk.com](https://arcade.codewithnk.com)**.

## Games

Pick a card to play.

<p align="center">
  <a href="https://arcade.codewithnk.com/games/racer/"><img src="assets/readme/game-racer.png" width="32%" alt="Neural Racer: play it"></a>
  <a href="https://arcade.codewithnk.com/games/teach/"><img src="assets/readme/game-teach.png" width="32%" alt="Teach by Driving: play it"></a>
  <a href="https://arcade.codewithnk.com/games/runner/"><img src="assets/readme/game-runner.png" width="32%" alt="Coin Runner: play it"></a>
</p>
<p align="center">
  <a href="https://arcade.codewithnk.com/games/balance/"><img src="assets/readme/game-balance.png" width="32%" alt="Balance: play it"></a>
  <a href="https://arcade.codewithnk.com/games/maze/"><img src="assets/readme/game-maze.png" width="32%" alt="Treasure Maze: play it"></a>
  <a href="https://arcade.codewithnk.com/games/city/"><img src="assets/readme/game-city.png" width="32%" alt="Reward City: play it"></a>
</p>

<details>
<summary>Write-ups and videos</summary>

- **Neural Racer**: [play](https://arcade.codewithnk.com/games/racer/), [how it works](https://arcade.codewithnk.com/games/racer/how-it-works/), [video](https://youtu.be/tG00TxTB8ns)
- **Teach by Driving**: [play](https://arcade.codewithnk.com/games/teach/), [how it works](https://arcade.codewithnk.com/games/teach/how-it-works/), [video](https://youtu.be/qfzRiq3DoJo)
- **Coin Runner**: [play](https://arcade.codewithnk.com/games/runner/), [how it works](https://arcade.codewithnk.com/games/runner/how-it-works/), [video](https://youtu.be/K1I7QxfrgIk)
- **Balance**: [play](https://arcade.codewithnk.com/games/balance/), [how it works](https://arcade.codewithnk.com/games/balance/how-it-works/), [video](https://youtu.be/ui3l3xSUZ4U)
- **Treasure Maze**: [play](https://arcade.codewithnk.com/games/maze/), [how it works](https://arcade.codewithnk.com/games/maze/how-it-works/), [video](https://youtu.be/74Q8P1r7xeo)
- **Reward City**: [play](https://arcade.codewithnk.com/games/city/), [how it works](https://arcade.codewithnk.com/games/city/how-it-works/)

</details>

## Learning tracks

A track is a set of short lessons in order. Each lesson is one idea you play, on its own stage or on one of the games, and your progress is saved in the browser. The reinforcement-learning track opens on a 3D map of the temple where you pick a room or continue where you left off.

<p align="center">
  <a href="https://arcade.codewithnk.com/neural-networks/"><img src="assets/readme/track-neural-networks.png" width="32%" alt="Neural networks: start the track"></a>
  <a href="https://arcade.codewithnk.com/reinforcement-learning/"><img src="assets/readme/track-reinforcement-learning.png" width="32%" alt="Reinforcement learning: start the track"></a>
  <a href="https://arcade.codewithnk.com/physical-ai/"><img src="assets/readme/track-physical-ai.png" width="32%" alt="Physical AI: start the track"></a>
</p>

The Physical AI track plays on the outpost, a base on a red mesa where a simulated robot stands, drives, corrects itself, plans a way round crates and moves an arm. It copies a teacher and sees why the copy drifts and why it must choose one of two right answers. It works out a simulator of its own one step of time at a time, tunes the friction and the floor it touches and wraps the simulator in the five cards of an environment. Then it learns a force instead of a button, sees that a reward gets what it pays for and not what you meant, and learns that a policy may only be given what real sensors can read. It learns why robots practise in a simulator, where a thousand copies run at once, and why a robot that never fell in the lab falls in the yard and how practising in many labs gets it through. It measures the yard to match the lab to it, learns how a student guesses a number only its teacher was told, and learns what it takes to call a robot ready to ship. It then learns to act from a camera picture alone and why that takes so much data, sees how one model follows an instruction in words and why a word it never saw is a gamble, and ends on a map of the six layers of a robot and which layers each task needs. Lessons 1 to 29 play there. The track page opens on a 3D map of the outpost with a pin on each of its nine stations.

New to all of it? Start with [lesson 1 of Reinforcement learning](https://arcade.codewithnk.com/concepts/learning-by-reward/).

## Run locally

```
npm install
npm run dev     # serves the site at http://localhost:4173
npm test        # Vitest
```

The site is plain HTML, CSS and JavaScript ES modules with no build step. Every simulation is a DOM-free module, so it runs under test.

## For contributors

- [docs/internals.md](docs/internals.md): how each game works inside, deploying, and adding a game, lesson or video
- [docs/layout.md](docs/layout.md): the file-by-file map
- [DESIGN.md](DESIGN.md): the look and the page rules

## Credits

Pixel and dungeon art by [Kenney](https://kenney.nl) (CC0). Reward City cars, people and street props from the [Kenney](https://kenney.nl) Car Kit and City Kit (Roads) and from [Quaternius](https://quaternius.com) Ultimate Modular Men and Women, its sky from [Poly Haven](https://polyhaven.com) and its ground textures from [ambientCG](https://ambientcg.com) (all CC0). Outpost models from the [KayKit](https://kaylousberg.com) Space Base Bits (CC0). Robot physics by [MuJoCo](https://mujoco.org) 4.1.0 (Apache-2.0). Reward City map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, Open Database License. 3D by [three.js](https://threejs.org) r160 (MIT).
