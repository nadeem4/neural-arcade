# Neural Arcade

[![Neural Arcade: small games where tiny neural networks learn in front of you](assets/share.png)](https://arcade.codewithnk.com)

Small browser games where tiny neural networks learn in front of you. Each game teaches one machine learning idea, and each comes with an illustrated "How it works" write-up. Nothing to install: every game runs in the browser, on a phone too.

**Play now: [arcade.codewithnk.com](https://arcade.codewithnk.com)**

## Games

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://arcade.codewithnk.com/games/racer/"><img src="games/racer/share.png" alt="Neural Racer"></a>
      <br><b><a href="https://arcade.codewithnk.com/games/racer/">Neural Racer</a></b>
      <br>Ten cars with random brains learn to lap a track by breeding. Teaches fitness, selection, mutation and overfitting.
      <br><a href="https://arcade.codewithnk.com/games/racer/">Play</a> · <a href="https://arcade.codewithnk.com/games/racer/how-it-works/">How it works</a> · <a href="https://youtu.be/tG00TxTB8ns">Video</a>
    </td>
    <td width="33%" valign="top">
      <a href="https://arcade.codewithnk.com/games/teach/"><img src="games/teach/share.png" alt="Teach by Driving"></a>
      <br><b><a href="https://arcade.codewithnk.com/games/teach/">Teach by Driving</a></b>
      <br>You drive one lap and a tiny network learns to steer like you. Teaches training data, loss, gradient descent and distribution shift.
      <br><a href="https://arcade.codewithnk.com/games/teach/">Play</a> · <a href="https://arcade.codewithnk.com/games/teach/how-it-works/">How it works</a> · <a href="https://youtu.be/qfzRiq3DoJo">Video</a>
    </td>
    <td width="33%" valign="top">
      <a href="https://arcade.codewithnk.com/games/runner/"><img src="games/runner/share.png" alt="Coin Runner"></a>
      <br><b><a href="https://arcade.codewithnk.com/games/runner/">Coin Runner</a></b>
      <br>A hero learns a platformer level from points alone, and finds loopholes when the points are wrong. Teaches reward, exploration and reward hacking.
      <br><a href="https://arcade.codewithnk.com/games/runner/">Play</a> · <a href="https://arcade.codewithnk.com/games/runner/how-it-works/">How it works</a> · <a href="https://youtu.be/K1I7QxfrgIk">Video</a>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="https://arcade.codewithnk.com/games/balance/"><img src="games/balance/share.png" alt="Balance"></a>
      <br><b><a href="https://arcade.codewithnk.com/games/balance/">Balance</a></b>
      <br>A cart must keep a pole upright. You, a PID controller and a tiny evolving network all try. Teaches feedback control, PID and evolution.
      <br><a href="https://arcade.codewithnk.com/games/balance/">Play</a> · <a href="https://arcade.codewithnk.com/games/balance/how-it-works/">How it works</a> · <a href="https://youtu.be/ui3l3xSUZ4U">Video</a>
    </td>
    <td width="33%" valign="top">
      <a href="https://arcade.codewithnk.com/games/maze/"><img src="games/maze/share.png" alt="Treasure Maze"></a>
      <br><b><a href="https://arcade.codewithnk.com/games/maze/">Treasure Maze</a></b>
      <br>An explorer learns a small grid by trial and error, and you set how much far-off reward counts. Teaches reward, value, the discount and exploring.
      <br><a href="https://arcade.codewithnk.com/games/maze/">Play</a> · <a href="https://arcade.codewithnk.com/games/maze/how-it-works/">How it works</a> · <a href="https://youtu.be/74Q8P1r7xeo">Video</a>
    </td>
    <td width="33%" valign="top">
      <a href="https://arcade.codewithnk.com/games/city/"><img src="games/city/share.png" alt="Reward City"></a>
      <br><b><a href="https://arcade.codewithnk.com/games/city/">Reward City</a></b>
      <br>An AI taxi learns to cross downtown Chicago in 3D from the reward you write, and finds every loophole in it. Teaches reward design.
      <br><a href="https://arcade.codewithnk.com/games/city/">Play</a> · <a href="https://arcade.codewithnk.com/games/city/how-it-works/">How it works</a>
    </td>
  </tr>
</table>

[Browse all games](https://arcade.codewithnk.com/games/)

## Learning tracks

A track is a set of short lessons in order. Each lesson is one idea, played on one of the games, and your progress is saved in the browser.

| Track | What you learn | Plays on |
|---|---|---|
| **[Neural networks](https://arcade.codewithnk.com/neural-networks/)** | How a network learns: from examples, and by selection. | Teach by Driving, Neural Racer |
| **[Reinforcement learning](https://arcade.codewithnk.com/reinforcement-learning/)** | Learning by reward, in one room that grows: from one choice to deep RL. | Treasure Maze, Coin Runner, Balance, Reward City |
| **[Physical AI](https://arcade.codewithnk.com/physical-ai/)** | How robots learn to move, steer and stay upright. | Balance |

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

- Pixel and dungeon art: [Kenney](https://kenney.nl) (CC0)
- Reward City map data: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, Open Database License
- 3D: [three.js](https://threejs.org) r160 (MIT)
