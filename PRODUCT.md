# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static site: plain HTML, CSS and vanilla JavaScript ES modules, no framework, no build step, no ML library. three.js r160 and MuJoCo 4.1.0 are vendored for the 3D scenes and the robot's physics. Vitest is the only dev dependency. Hosted as its own Vercel project at arcade.codewithnk.com and linked from codewithnk.com's Live Projects.

## Users

Anyone curious about how neural networks learn: people who have never seen training happen, and ML practitioners who know the theory and want intuition. Copy must be understandable without ML background, yet never wrong or dumbed down for an expert. It should feel like play, not a lesson.

## Product Purpose

Small browser games where tiny neural networks learn in front of you, and the player is part of the training loop instead of a spectator. Each game teaches one ML idea, and three tracks of short lessons put the ideas in order, so the arcade doubles as a curriculum. Success: a player changes a lever, sees the consequence in the learning, and can say why.

## Positioning

"AI learns to drive" videos can only be watched. Here the player sets the fitness, mutation rate, track, data or reward, and every neuron and weight is drawn live, because networks stay tiny (under 200 weights).

## Capabilities and Constraints

- In every game the network is always visible, the player always has a lever that changes training, and there is a way to break learning on purpose.
- Runs on a phone browser; under 1M multiply-adds per frame at the fastest speed.
- Six games: Neural Racer (cars learn a track by breeding), Teach by Driving (a network copies your lap), Coin Runner (an original platformer learned from points alone), Balance (a cart-pole balanced by you, a PID controller, evolution and a small network), Treasure Maze (an explorer learns a room by Q-learning) and Reward City (a taxi learns from the reward you write).
- Three tracks, every lesson live: Neural networks (2 lessons), Reinforcement learning (26 lessons, played in one temple that grows room by room) and Physical AI (29 lessons, one robot from its first wobble to a skill that survives the yard).
- The site shows only what is built: no counts of games, no "Coming soon" tiles.
- Direction: childhood games rebuilt with AI inside, always with original art and names (never a real game's name, characters or assets).
- Undecided: leaderboards (deferred, needs shared state), share-a-brain links, Breeder mode.

## Brand Commitments

Name: Neural Arcade. Part of Nadeem's codewithnk.com body of work.

## Evidence on Hand

The six games and 57 lessons are live. No user metrics, testimonials or play counts exist; do not invent any.

## Product Principles

- The learning is the show: the brain and its consequences take the stage, chrome recedes.
- Every control changes training, not just playback.
- Failure is a lesson: breaking learning on purpose is a feature.
- Plain words first, the real term second.
