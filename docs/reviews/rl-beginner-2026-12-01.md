# Neural Arcade: reinforcement learning track, beginner review

Reviewed Dec 1, 2026 in a cloud browser (desktop 1280 wide, plus a 500-wide narrow check). I played it as a developer who has heard of agents, rewards and maybe Q-learning, but can't explain a value function or a policy gradient. I read every live lesson in order, ran every step card, and played every demo. I didn't read the repo.

The site changed while I was reviewing. At the start the track said "18 lessons · 8 coming soon". By the end it said "0 of 20 lessons done", with lessons 18 and 19 live. So this covers lessons 1 to 19 and 25.

Screenshots are in `rl-beginner-2026-12-01/` next to this file.

---

## 1. Verdict

This is the best beginner RL path I've seen. Lessons 1 to 4 and 9, 10, 12, 13, 15, 16, 17, 18, 19 and 25 each land one idea with a demo that proves it with real numbers. The SARSA "205 falls vs 18" and the network "neighbour moved too" cards are genuine aha moments.

What stops a beginner is not the ideas. It's that the numbers don't add up from lesson to lesson, the isometric room makes it hard to tell which number sits on which tile, and a few cards point back to the wrong lesson. Each of these makes you doubt that you understood when you actually did.

Fix the room labels and make the numbers consistent, and this goes from "very good if you already half know RL" to "works for a real beginner".

---

## 2. Lesson by lesson

| # | Teaches | Understood? | Biggest fix |
|---|---|---|---|
| 1 | Learning by reward | **Yes**. A strong opener. | Hide the stale "After 3,000 tries / 12.1" chip until play. The chart's y-axis shows only "80". |
| 2 | Agent–environment loop | **Yes** | Say the hero follows a hand-written rule and isn't learning yet. "Hide the answer" says the level says nothing back while the score still climbs, which blurs reward and observation. |
| 3 | Bandit, value as a running average | **Mostly** | Explain `2 + (13 − 2) / 2` in words: "old guess plus half the surprise". The key terms give away the answer before you play. |
| 4 | Explore vs exploit (ε-greedy) | **Yes**. Very clear (7.2 vs 5.0). | The status says "then be greedy" even with Explore on. An ε slider would make it stick. |
| 5 | State | **Partly** | The isometric room: "Right" moves diagonally on screen, sub-tiles blur the 16 states, the chest hides tile 4, and the buttons sit below the fold. The −0.1 step cost and terminal tiles appear without explanation. |
| 6 | Return and discount | **Partly** | The treasures say +3 and +10, but the sums use 2.9 and 9.9. The step cost is folded in silently. "−0.19" and "a sixteenth" don't match what's on screen. There are no tile numbers. |
| 7 | Policy | **Yes, but confused** | A 0.9 discount appears with no mention, so the same pit walk is −8.37 here and −10.3 in L5. The arrows don't sit on their tiles. |
| 8 | State value | **Mostly** | "The idea" says "if you follow the policy", but the demo spreads the *best* value. That mixes policy value with optimal value. It's also already the Bellman recursion, two lessons early. |
| 9 | MDP and slippery moves | **Yes**. The short path drops from 6.15 to 1.43 and the safe path wins at 3.40. A great flip. | The arrows don't show which route is "short" and which is "safe". Decorative recesses look like pits. |
| 10 | Bellman equation | **Yes** | The maths is right but dense. The 1,000-walk average lands exactly on 5.63, which looks rigged; say why it matches. Step 4 ends with no "done" line. |
| 11 | Value iteration | **Partly** | "Keep the best of four moves" is a *new* rule (Bellman optimality), not L10's rule. Flag it. The sweep-1 formula `0.8×9.9 − 0.2×0.1` has a different shape from L10. The labels are tiny, the Start pill sits on a "1.5" tile while the counter says 3.42, and the spoiler "arrows stopped after sweep 9" shows before you sweep. |
| 12 | Policy iteration | **Yes** | The short path scores 1.22 here but 1.43 in L9, and the card calls that "near". "Evaluate" is a black box. The step says "best neighbour" when it means expected one-step value. |
| 13 | Monte Carlo | **Yes** | "Lesson 10 scored the tiles on this path" is wrong (L10 scored tile 21 at 5.63). 3.39 here vs 3.40 (L9) vs 3.42 (L11/12). Say that MC scores one fixed policy. |
| 14 | TD learning | **Mostly** | The key term and "The idea" drop the 0.9 that the formula uses. "Reward was 9.9" redefines reward. After 2 walks TD looks *slower* than MC (−0.02 vs 2.73), which undercuts "why wait?" and is never addressed. It repeats the wrong L10 cross-reference. |
| 15 | Q-values | **Yes**. Picking Up for slip risk is a nice point. | "31 floor tiles" (124 Q-values) vs "36 tiles" everywhere else. The explorer's tile label doesn't match "Value: 4.11". Link back to L3, where block values *were* action values. |
| 16 | Q-learning | **Yes**. "Act curious, learn greedy" is great. | "2 moves in 10 random, as in lesson 4": L4 used 1 in 10, and "2 in 10" was L9's slip rate. "Lesson 9 found the best values with the rulebook": L9 ran walks. The step 3 example is 7.83 → 7.83, so nothing visibly moves. The counter says 6.15, the tile 6.2, and the Start pill's tile 5.4. |
| 17 | SARSA | **Yes**. 205 falls vs 18, and an average of 5.31 vs 8.73. The best card on the site. | The table says "reward for one walk" where it means return. Show both rooms side by side, Q-learning vs SARSA. |
| 18 | Function approximation | **Yes** | The chart overlaps the "Start again" button. The comparison table stays "Not tried yet" until 1,500 tries, and switching option wipes progress, so filling it takes about 20 clicks. 100M cells vs "200,000,000 numbers" (×2 actions) is unexplained. |
| 19 | DQN | **Mostly** | γ jumps to 0.97 without a word, where everything before used 0.9. The memory fix is never *shown*, only the frozen copy is (step 2). "Show every card" wipes step 1's run, and step 3's "network alone" row says "Not tried yet" right after you tried it. |
| 25 | Reward design | **Yes**. Instantly clear and fun. | The text talks about red lights and one-way streets that the demo doesn't have. It mixes courier, taxi and passenger. "Previous" jumps to L18/19 because 20 to 24 are coming soon; say so. There's no video. |

---

## 3. Content

**Numbers that don't agree** (the biggest problem; each one made me think I'd misunderstood):
- The treasure says +10, but every sum uses 9.9. The step cost is folded into the reward without saying so (from L6 on).
- The discount appears silently in L7 and is introduced in L8. L19 switches to 0.97.
- The safe-path value is 3.39 (L13/14), 3.40 (L9) and 3.42 (L11/12). The short path under slip is 1.43 (L9) and 1.22 (L12).
- "36 tiles" everywhere, but "31 floor tiles" in L15.
- The pit walk is −10.3 (L5) and −8.37 (L7).
- Pick one canonical table of values and show it once ("these are the true values, every method below should land near them").

**Wrong cross-references**
- L13 and L14: "Lesson 10 scored the tiles on this path". It didn't.
- L16: "as the hero did in lesson 4" (wrong rate) and "Lesson 9 found the best values with the rulebook" (L9 used walks; L11 used the rulebook).

**Concept jumps that aren't flagged**
- Policy value vs optimal value (L8 vs L11). A beginner can't tell that "the value" quietly changed meaning.
- Bellman expectation (L10) → Bellman optimality (L11). One sentence would do: "L10 scored one move. Now try all four and keep the best."
- MC and TD *evaluate* a fixed policy (L13/14). Control starts at L15. Say so.
- "Value" in L3 (of an action) vs L8 (of a tile). L15 is the place to connect them.

**Undefined or overloaded terms**
- Reward vs return: L14 "reward was 9.9", L17 "reward for one walk".
- "2 in 10" means both slip rate and exploration rate.
- In L14's TD error the 0.9 is missing. `− −0.02` renders awkwardly.
- The key terms use "-0.1" with a hyphen while the maths uses a proper minus.

**Ordering**
- L8's demo is already the Bellman recursion. Either name it there or make L8 a pure "average of walks".
- The track page says "Played in Treasure Maze", but L1 to L4 use Coin Runner.

---

## 4. Presentation

**What works**
- The step-card pattern ("Step N of M", fill one card, read, continue) is excellent. It paces you without walls of text.
- "Show every card without the steps" is a good escape hatch.
- The design is clean and calm. The math font is readable.
- Key terms tables give the general meaning next to "in this game", which is very good.

**The isometric room** (L5 to L17; the single biggest presentation issue)
- Directions don't match the screen. "Right" goes down and right diagonally.
- Value labels are tiny at desktop width. At narrow width they're actually bigger and easier to read (see `l11-phone-width.png`).
- It's ambiguous which tile a label belongs to. The Start pill sits on a "1.5" tile while the counter reads 3.42 (L11), and the counter, tile and pill show 6.15, 6.2 and 5.4 (L16).
- Arrows float between tiles. Decorative recesses and slabs look like pits.
- The explorer sprite hides the label of the tile it stands on.
- Suggestion: add a "flat grid" toggle that shows the same room top-down with tile numbers. Keep the iso view as the pretty default.

**Bugs** (lesson, what I did, what happened)
- L1: Watch → "Video unavailable". This may only be my cloud browser; worth checking on a real device. L25 shows "Video coming soon".
- L1: before pressing play, a chip reads "After 3,000 tries · Score 12.1".
- L3: pressing 20× tops blocks up to 20 instead of adding 20.
- L10: after step 4 there's no completion line. L13 says "All 4 steps are done" where others say "All N cards are filled".
- L11: the "arrows stopped changing after sweep 9" note sits above Key terms and shows before you've swept.
- L16: the stray paragraph "In this game: The explorer learns…" sits outside the normal layout.
- L18: the curve chart overlaps the orange "Start again" button (`l18-chart-overlaps-button.png`).
- L18 and L19: the comparison tables only fill after 1,500 tries per option (5 clicks each), and switching option or switch resets the run. "Show every card" wipes the step 1 run.
- L19: the Next link skips to L25. That's fine, but nothing says 20 to 24 are coming.

**Narrow / phone width** (500 px, the narrowest this browser allows)
- Lesson pages reflow well. Cards stack, and the room scales and is readable.
- The track page squeezes each lesson's description into a thin column beside three icon buttons, so each row gets very tall. Put the icons under the text on narrow screens.
- The nav wraps "About" onto its own line.
- In L5 the step buttons were already below the fold at desktop size. On a phone you scroll between pressing and watching.

---

## 5. Top five changes, ranked by impact on a beginner

1. **Make the room readable.** Add tile numbers or a flat top-down toggle. Put each value label clearly inside its tile. Fix the Start pill, the counter and the tile disagreeing. Make on-screen directions match Up, Down, Left and Right. Every lesson from 5 to 17 depends on this.
2. **One set of numbers, said out loud.** Say once that "+10 treasure minus the 0.1 step = 9.9". Introduce the 0.9 discount before L7 uses it, and flag the 0.97 in L19. Reconcile 3.39/3.40/3.42 and 1.22/1.43, or say why they differ (sampling noise vs exact). Explain 31 vs 36 tiles.
3. **Fix the wrong cross-references** in L13, L14 and L16 (L10 and L9 claims, and "2 in 10 as in lesson 4"). These are the moments a beginner scrolls back, can't find it, and decides they're lost.
4. **Name the two quiet concept switches**: policy value → optimal value (L8 → L11, expectation → "keep the best"), and evaluation → control (MC/TD score a fixed policy, Q-learning improves it). One sentence each.
5. **Track page and video polish.** Fix the counts (the header said 18, then 20). Change "Played in Treasure Maze" to cover Coin Runner. Explain the jump from L19 to L25 ("20 to 24 are coming"). Fix or hide the unavailable videos. Fix the L18 chart overlap.

---

## Screenshots

**L1 Watch: "Video unavailable"**

![L1 Watch: "Video unavailable"](rl-beginner-2026-12-01/l01-video-unavailable.png)

**L5 room orientation and tile-number confusion**

![L5 room orientation and tile-number confusion](rl-beginner-2026-12-01/l05-isometric-room.png)

**L9 arrows don't show which route is which**

![L9 arrows don't show which route is which](rl-beginner-2026-12-01/l09-mdp-arrows.png)

**L11 Start pill on a 1.5 tile while the counter says 3.42**

![L11 Start pill on a 1.5 tile while the counter says 3.42](rl-beginner-2026-12-01/l11-start-pill-label.png)

**L11 at narrow width: labels are actually more readable**

![L11 at narrow width: labels are actually more readable](rl-beginner-2026-12-01/l11-phone-width.png)

**L16 counter 6.15, tile 6.2, Start pill tile 5.4**

![L16 counter 6.15, tile 6.2, Start pill tile 5.4](rl-beginner-2026-12-01/l16-three-numbers.png)

**L17 full card set: the strongest lesson**

![L17 full card set: the strongest lesson](rl-beginner-2026-12-01/l17-sarsa.png)

**L18 curve overlaps "Start again"**

![L18 curve overlaps "Start again"](rl-beginner-2026-12-01/l18-chart-overlaps-button.png)

**L25 reward-design demo**

![L25 reward-design demo](rl-beginner-2026-12-01/l25-pay-slip.png)
