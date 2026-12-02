# Neural Arcade

Small browser games where tiny neural networks learn in front of you; each game teaches one machine learning idea.

## Constraints
- Static site: plain HTML, CSS, ES modules, no build step, deployed to Vercel
- Browser only: no backend, no accounts, state in localStorage
- One game teaches one ML idea; brief, (i) buttons, How it works, no tours or quizzes
- Phone first: playable at 390 px wide; 3D keeps frame rate on a mid phone
- Art and models CC0 only; three.js r160 pinned in assets/vendor
- Generated files (track/lesson pages, story.json, lesson-runs.js, chicago.json) never hand-edited
- Tests: Vitest only; full suite stays under ~3 minutes

## Check and release

Check command: npm test && node scripts/build-pages.mjs --check
Check [games/city/*, scripts/city/*]: npx vitest run city-

Release targets:
- site: vercel, from main, auto-release: yes

## Commands
- Setup: npm install
- Run: npm run dev (serves http://localhost:4173)
- Test: npm test (Vitest; runner-presets takes ~90 s)
- Pages: `npm run pages` rewrites the generated pages (the three `<track id>/index.html` and `concepts/<id>/index.html` for every live lesson) from assets/tracks/; `node scripts/build-pages.mjs --check` exits 1 if any differ (a test also checks this)
- Record the cart lessons' runs: `node games/balance/lesson-data.js` rewrites games/balance/lesson-runs.js (about 17 s; a test fails if it drifts)
- Record Reward City footage: open `/games/city/?record=1&card=<preset id>&fps=<n>&cam=<default|map|auto>&endcard=1&maxms=<n>` (frame-stepped through `window.__rc`; see README)

## Layout
- `docs/`: layout.md is the file-by-file map; keep it current when a file is added, moved or removed (two tests check it)
- `about/`: the About page; `index.html` is home and `games/index.html` browses all games
- `category/`: a redirect stub, as is `concepts/index.html`
- `concepts/`: one lesson page per live lesson in `concepts/<id>/` (index.html generated from config + writeup.html + page.js)
- `assets/`: shared code and styles (studio.css, site.js, game.css + game-page.js, home.js, video.js); games.js lists the games; tracks/ holds the three track configs (lessons live only there), page builder (build.js) and progress; vendor/three/ is the one pinned three.js r160, imported by path in Reward City
- `neural-networks/`: generated track page
- `reinforcement-learning/`: generated track page
- `physical-ai/`: generated track page
- `games/`: one game per folder (index.html, sim.js, ai.js, main.js, words.js, story-data.js, how-it-works/); city/ is Reward City, a 3D taxi on an OSM Chicago grid (start at sim.js, presets.js, main.js)
- `engine/`: shared learning code (tinynet, evolve, reinforce, qlearn, train, brain-panel, curve)
- `scripts/`: build-pages.mjs writes the generated pages; city/ makes chicago.json; check_pr.py, with .githooks/pre-push and .github/workflows/check.yml, is the PR check
- `tests/`: Vitest tests, flat, named `<game>-*.test.js`

## Conventions
- Adding a lesson is one config entry in its track, its stage or game, one write-up, then `npm run pages`. Generated pages are committed; a test fails on drift. A game's chips and track crumb come from the track configs, so adding a game to a lesson (`game` or a `wild` entry) is all a game page needs; the game's own HTML carries only the empty `#uses` and `#moreFrom` sections
- Adding a whole-game lesson: add it to its track config with its `game`; the page shows the game banner (`concepts/<id>/share.png` if it exists, else `games/<game>/share.png`) with Play, the lesson's video or the game's, Same idea in other games and Mark as done, and loads only studio.css, concept.css and lesson.css. Add `concepts/<id>/writeup.html` and `page.js` for a write-up and playground; without them Read links to the game's How it works. A lesson may instead bring `concepts/<id>/stage.html`, shown inside `#play` in place of the banner and wired by its `page.js`; lessons 1 to 4 on Coin Runner do this (`games/runner/stage-view.js` gives their `page.js` the canvas fit and art loading; lessons 3 and 4's three coin blocks are drawn by `games/runner/blocks-view.js`), their stage rules (including the `.rs-terms` strip and `.rs-cols` block columns of lessons 3 and 4) under `.runner-stage` and their write-up blocks under `.rs-flow`, `.rs-pair` and `.rs-more` in lesson.css; lessons 5 to 17 (state, return, policy, value, mdp, bellman-equation, value-iteration, policy-iteration, monte-carlo, td-learning, action-values, q-learning, sarsa) do it on Treasure Maze's room: `games/maze/lesson-room.js` (`makeRoom`, `run`) and `stage-view.js` (`mountStage`, `arrowSvg`) give its `page.js` the room, the walk and the lines under it, its rules sit under `.maze-stage` with `.ms-` names in lesson.css; each maze `stage.html` opens with a bridge sentence, the idea card (`.ms-idea`) and one line of intent, lessons 6, 7 and 9 fill one `data-score` table built by `scoreTable` in lesson-room.js, and lessons 8 and 10 to 17 are derived in a step slideshow (`games/maze/step-cards.js`, `stepper`: one step on screen with Back and Next, a step's `body` short and its `sums` folded on a phone); lessons 10 to 12 (Planning with the rulebook) run the slippery 6 by 6 room of lesson 9 and take their sums from `games/maze/planning.js`; lessons 13 to 17 (Learning without the rulebook) are step-card lessons on the same room and take their walks from `games/maze/sampling.js`, with each lesson's seed a constant in its `sim.js`; lessons 13 to 15 run the slippery floor on the safe arrows, lessons 16 and 17 run the dry floor with no arrows and 2 random moves in 10, and lesson 17 reads lesson 16's learner and random-move step from `concepts/q-learning/sim.js`; lessons 18 (function approximation) and 19 (DQN) are step-card lessons on the cart and pole: the third card of each is live (a replay of a recorded run, nothing trains on the page), their numbers come from `games/balance/lesson-runs.js` through each `sim.js` (lesson 19 reads the four network runs (`plain`, `mem`, `frz`, `both`) and the one-push `sum` from the same file, and has two switches, Memory and Frozen copy, in place of a picker), `games/balance/stage-view.js` (`mountCartLesson`) wires each `page.js`, which brings only its picker, and the stage root is `maze-stage cart-stage` with the cart's own rules under `.cart-stage` and `.cs-` names. Then run `npm run pages`
- Every lesson page has one order: lead, learn line (config `learn`), way line ("k of N in this part"), room or game banner, own-game line, tries, video, write-up, "The lesson", Same idea in other games, then the foot: Previous, Done and Next (`lessonBodyHtml`; a section a lesson lacks is absent). A lesson with a `question` in its config (a string ending in "?") runs the six-beat order instead: the question as the lead under the title, the learn line, the way line, the room, own-game line, `<h2>The idea</h2>` with `says`, the video (or "Video coming soon"), the write-up, then "The lesson", Same idea in other games and the foot; one test in lesson-view.test.js checks the shape of every live lesson with a `question`. The takeaway is config `takeaway`, rendered after the write-up under "The lesson" (and again in the finish block), and must keep the `learn` line's promise (a live lesson needs both, model.js checks). A lesson with its own `stage.html` carries a finish block inside `#play`, hidden until its stage calls `finish()` (the `lesson-finish` event, `assets/finish.js`): step lessons finish on their last step (`stepper`), the others by the rule in their `page.js` (lesson 1 reaches `TARGET` tries, 2 ends its first turn, 3 bumps every block once, 4 finishes a run with Explore on, 5 ends its first walk, 6 sees both walks at one discount, 7 runs every ready-made policy, 9 runs both paths on both floors). A write-up of a lesson with a `question` (lessons 1 to 4 on Coin Runner, 5 to 17 on Treasure Maze, 18 and 19 on the cart) runs the picture if any, In numbers (not on lessons 5 to 19, which put sums in their paragraphs and tables on the stage), Key terms (three rows at most), In code (folded), and its tries move into the stage's step hints. The lead is the lesson's `says`, plain text of the idea in two sentences at most, which is also the track row text and meta description
- A track page row is one link with one state (Done, a Continue pill, or Coming soon for a soon lesson, which is not a link); the Continue target is `nextLesson` in progress.js (the first live lesson not done after the last done one, else the first not done), used by the track page button and the home panel alike, and the home panel looks in a track already started before an untouched one; the page is the progress card, the "In this track" outline (861px and wider only) and the rows (`track-view.js`, `track.css`)
- The shell stylesheets (lesson.css, track.css, concept.css) follow the rules under Series shell in DESIGN.md (font sizes 14, 17, 22 and 12 px mono, radius 12 px, 999 px, 50% or 6 px and under, one breakpoint at 861px, targets 44 px, contrast 4.5 to 1); `tests/shell-rules.test.js` fails on a break. Stage controls use the kit (`.seg`, `.sw`, `.opts`, `.b`) from lesson.css
- Sums in a write-up are plain text marked `data-math` on a `<td>` or `<span>` (`x` for times, `-` for minus, `^` for a power, `/` for a fraction); `assets/tracks/math.js` turns them into MathML in `build.js`, so no maths library loads and the typeset sum is generated, never hand-written; a maze stage typesets its sums with `mathHtml` from the same file (`games/maze/step-cards.js` `table` and `sums`)
- Text a learner reads (stage lines, term strips, write-ups) is plain full sentences, never clipped phrases, and says "explorer" on the maze, not "robot"
- Every page carries share/SEO tags (canonical, og:*, twitter:*) hard-coded in its HTML; a game banner is games/<name>/share.png (1280x720), copied from its video thumbnail, or its shot.jpg if it has no video; assets/share.png is the site default
- Every page links assets/studio.css; game pages add game.css and a game-only file, How it works pages add assets/story.css (and a story.css of their own if they need one); concept pages add assets/concept.css and carry share tags like any page. Adding a youtube id to assets/games.js, and copying its thumbnail to games/<name>/share.png, is all a video needs
- A game with a video also gets a `demo` block in assets/games.js (net, learns, panel, alt words) and a games/<name>/demo.js exporting `startDemo(canvas, panelEl)`, so it can be the home hero: the home page picks the newest game with a youtube id and a demo, and its stage words and recorded run come from those, with no home-page code change
- One optional narrated explainer video per game, hosted on YouTube, shown as a click-to-play facade (assets/video.js)
- How it works figures come from a seeded run recorded by story-data.js; regenerate it when the sim changes
- Lesson pages load studio.css, concept.css and lesson.css together, so a class added to lesson.css or a writeup.html takes a name neither of the other two defines, or is scoped under its own parent like `.rs-pair .rs-node` (a test in lesson-view.test.js lists the shared names)
- When a heading, term or file is renamed or removed, grep README.md, DESIGN.md and docs/layout.md for the old name in the same commit; when a lesson moves off a game, drop that game's `wild` entry on the lesson in the same commit
- When a lesson goes live, grep README.md, DESIGN.md, CLAUDE.md and docs/layout.md in the same commit for every range ending at the old last lesson number (`1 to N`, `5 to N`), the old live count (`N live`) and the old last lesson's folder id in each folder list
- One test per behaviour across all of tests/: before adding or moving a test of a function, grep tests/ for its name and drop the copy in the other file
- Plans live in `.plan/` (local, not in git); Notion is the dashboard only. docs/ is git-ignored except docs/layout.md
