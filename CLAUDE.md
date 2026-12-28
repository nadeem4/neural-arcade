# Neural Arcade

Small browser games where tiny neural networks learn in front of you; each game teaches one machine learning idea.

## Constraints
- Static site: plain HTML, CSS, ES modules, no build step, deployed to Vercel
- Browser only: no backend, no accounts, state in localStorage
- One game teaches one ML idea; brief, (i) buttons, How it works, no tours or quizzes
- Phone first: playable at 390 px wide; 3D keeps frame rate on a mid phone
- Art, models, music and sound CC0 only, each art folder holding its licence file; sound files fetched only once sound is on; vendored code keeps its licence beside it (three.js r160 MIT, MuJoCo 4.1.0 Apache-2.0)
- Generated files (track and lesson pages, story.json, games/maze/cavern-runs.js, every concepts/<id>/runs.js, chicago.json) never hand-edited
- Tests: Vitest only; full suite stays under ~3 minutes

## Check and release

Check command: npm test && node scripts/build-pages.mjs --check
Check [games/city/*, scripts/city/*]: npx vitest run city-

Release targets:
- site: vercel, from main, auto-release: yes

Merging: squash-merge a finished PR (review findings fixed, CI `check` passed) without asking, then say so. This is the owner's standing yes for this project; it replaces the flow skill's ask before merging.

## New machine setup
If `.plan/` is missing, this is a fresh clone without the private working files. Clone the private repo `nadeem4/neural-arcade-private` beside this one, read its `RESTORE.md` and follow it. When its steps have passed, do its Cleanup section, which ends by removing this section in a PR.

## Commands
- Setup: npm install
- Run: npm run dev (serves http://localhost:4173)
- Test: npm test (Vitest; runner-presets takes ~90 s)
- Pages: `npm run pages` rewrites the generated pages (the three `<track id>/index.html` and `concepts/<id>/index.html` for every live lesson) from assets/tracks/; `node scripts/build-pages.mjs --check` exits 1 if any differ (a test also checks this)
- Record a lesson's runs: `node concepts/<id>/record.js` rewrites that lesson's `runs.js` (1 to 7 s; a test re-records and fails on drift). Lessons with one: ppo, model-based, search, and on Physical AI reward-for-a-body, observations, parallel-training, reality-gap, domain-randomization, system-identification, teacher-student, camera-to-action and vision-language-action. parallel-training's measured waits differ on every recording, so its test compares everything else, and its `record.js` throws if a run fails to reach the mark
- Record the cavern lessons' runs: `node games/maze/cavern-data.js` rewrites games/maze/cavern-runs.js (about 2 s; a test fails if it drifts)
- README cards: `node scripts/readme-cards.mjs` redraws assets/readme/ (hero, one card per game and per track) with headless Chrome, from assets/games.js and the track configs; run it when a game or track is added or renamed, or a shot.jpg changes
- Record the temple intro: open `/reinforcement-learning/?record=1` in a 1920 by 1080 window (header, rows and buttons hidden, sound off), then drive `window.__tm.frames(fps)` and `window.__tm.seek(ms)`; see docs/internals.md
- Rebuild Reward City's people from the Quaternius originals: `node scripts/city/people-glb.mjs <women folder> <men folder>` rewrites games/city/art/people/*.glb (see docs/internals.md; the originals are not in the repo)
- Record Reward City footage: open `/games/city/?record=1&card=<preset id>&fps=<n>&cam=<default|map|auto>&endcard=1&maxms=<n>&tile=<pay per tile>&fare=<fare>&time=<cost per second>&red=<red light fine>` (frame-stepped through `window.__rc`; see docs/internals.md)

## Layout
- `docs/`: layout.md is the file-by-file map, kept current when a file is added, moved or removed (two tests check it); internals.md is how each game, world and lesson works inside, deploying and adding a game; README.md is the public front page only (games, tracks, run locally)
- `about/`: the About page; `index.html` is home and `games/index.html` browses all games
- `category/`: a redirect stub, as is `concepts/index.html`
- `concepts/`: one folder per live lesson (`index.html` generated from its track config entry, `writeup.html` and `page.js`)
- `assets/`: shared code and styles: `games.js` lists the games; `tracks/` holds the three track configs (lessons live only there), the page builder (`build.js`) and progress; `stage/` is the stage shell (`mountStage`, `stage.css`) with nothing about one series in it; `world-map/` is the track page's map, lessons drawer and room card, shared by every world; `vendor/three/` is the one pinned three.js r160 with its `addons/`, unchanged, imported through an import map (`three` and `three/addons/`) on the reinforcement-learning, Physical AI and record pages and every temple and outpost lesson page; Reward City imports the core by path in most files and `three/addons/` through its own map; `vendor/mujoco/` is the pinned MuJoCo 4.1.0 (single-thread wasm and its loader, unchanged)
- `worlds/`: one folder per series that plays on the stage: `temple/` (reinforcement learning) and `outpost/` (Physical AI); each holds `index.js`, its map of places, its views, `art/` and `map/`, the 3D screen on its track page
- `record/`: the record page for lesson video shots on the real temple stage (`window.__rec`; not linked, not generated; see docs/internals.md)
- `neural-networks/`: generated track page
- `reinforcement-learning/`: generated track page
- `physical-ai/`: generated track page
- `games/`: one game per folder (index.html, sim.js, ai.js, main.js, words.js, story-data.js, how-it-works/); `city/` is Reward City, a 3D taxi on an OSM Chicago grid (start at sim.js, presets.js, main.js)
- `engine/`: shared learning code (tinynet, evolve, reinforce, qlearn, train, clone, brain-panel, curve)
- `scripts/`: build-pages.mjs writes the generated pages; city/ makes chicago.json; check_pr.py, with .githooks/pre-push and .github/workflows/check.yml, is the PR check
- `tests/`: Vitest tests, flat, named `<game>-*.test.js`

## Building a series
- The temple is the first world and the outpost (Physical AI) the second. A series is one world folder `worlds/<name>/` with `index.js` (`STOPS`, re-exported from `stops.js`, and `mount`), its map of places (`rooms.js` in the temple, `stations.js` in the outpost), its views and `art/`
- The stage shell is `assets/stage/`; `assets/stage.css` holds the temple's stage rules and tokens; a world never copies a button, chip, sheet or sound from it
- A lesson's `stage.html` is one `<div class="st-root" data-stage="<world>">` and its `page.js` calls `mount(root, build, '<room>', alt?)` (the outpost's calls `mount(root, make)` from `worlds/outpost/index.js`)
- A lesson's `sim.js` holds its sentences, seeds and numbers only
- A new room is one entry in `rooms.js`
- A grid room, the corridor and the chest room draw their floor in 3D: `worlds/temple/lens.js` puts the temple scene (`scene.js` in lesson mode) on a canvas behind the stage canvas, and the room view draws only its marks over it; flat scenes, lessons 23, 24 and 26, and a browser with no WebGL 2 stay 2D
- A change of look touches files under `worlds/<name>/` and nothing else, except the temple's tokens and `st-` rules in `assets/stage.css`; a new world adds one entry to the `WORLDS` table in `assets/tracks/build.js` (where words, stops, place, loader words, styles); `tests/world-rules.test.js` enforces this
- Art is CC0 and its licence file sits in `art/`
- A world never copies a sound from the shell: its files are mp3 in `worlds/<name>/art/sound/` (with `LICENSE-sound.txt`) and its cue list is `worlds/<name>/sound.js`, handed to `mountStage` as `world.sound`; the shared sample player is `makeSound(bank)` in `assets/stage/sound.js`
- A temple lesson's `build({ view, chips, tape, btn, addLine, said, resync, paint, audio })` returns its `place` (its stop's index in `worlds/temple/stops.js`; `tests/temple-stops.test.js` checks it), its `OPEN` card, its `STEPS` (title, task, controls, act, done, tale, means, next, sync, and when a scene needs them `keys` and `input`) and `auto` for Watch instead; an outpost lesson's `make(kit)` is described in docs/internals.md
- The stage bar holds one main gold button that `mountStage` works out from each scene's own `controls`, so a `task` never says to press the main button, and a `next` is the question the scene leaves open, never an instruction
- One home each: every map in `rooms.js`, the wet hall's sums in `games/maze/planning.js`, the sampled walks in `games/maze/sampling.js`; `tests/world-rules.test.js` fails when a lesson reaches into the world past `index.js` and `rooms.js` or holds a map `rooms.js` holds
- A lesson with a `record.js` never trains on the page: whatever was trained comes from its generated `runs.js`
- A lesson on a stage finishes when its last scene is done (`mountStage` calls `finish()`, the `lesson-finish` event in `assets/finish.js`)

## Conventions
- Adding a lesson is one config entry in its track, its stage or game, one write-up, then `npm run pages`. Generated pages are committed; a test fails on drift. A game's chips and track crumb come from the track configs, so adding a game to a lesson (`game` or a `wild` entry) is all a game page needs; the game's own HTML carries only the empty `#uses` and `#moreFrom` sections
- Adding a whole-game lesson: add it to its track config with its `game`; the page shows the game banner (`concepts/<id>/share.png` if it exists, else `games/<game>/share.png`) with Play, Same idea in other games and Mark as done, and loads only studio.css, concept.css and lesson.css. Add `concepts/<id>/writeup.html` and `page.js` for a write-up and playground; without them Read links to the game's How it works. A lesson may instead bring `concepts/<id>/stage.html`, shown inside `#play` in place of the banner and wired by its `page.js`
- Reinforcement learning lessons 1 to 26 run on the temple stage and Physical AI lessons 1 to 29 on the outpost stage. docs/internals.md has a section for each lesson (its room or station, scenes, seeds, numbers and what its `sim.js` holds): read it before changing a lesson and update it in the same commit
- Lesson links are generated, never hand-written: `linkLessons` (`assets/tracks/links.js`) links each "lesson N" in a write-up when pages are built and in an opening card, a scene's `tale` and `means` through the `link` that `mount` hands `mountStage`; on the last lesson of a stop, Next reads "Next room: <stop name>, lesson N" (on the outpost "Next station: <station name>, lesson N"); each opening card says which room it is and, from lesson 2 on, one thing the explorer carries from the lesson before
- The reinforcement-learning and Physical AI pages open on a 3D game screen (`worlds/<name>/map/`, mounted by the shared `mountMap` in `assets/world-map/screen.js`) and fall back to the generated rows with no WebGL 2 or when the scene fails to load; `<track>/#room-N` opens room or station N; progress is a set of done lessons (`mapState` in `assets/world-map/state.js`); the display face (Cinzel in the temple, Chakra Petch on the outpost) is for the screen's title, menu lines and place names only. docs/internals.md describes both screens
- Every lesson page has one order, written by `lessonBodyHtml` and described under Lesson page in DESIGN.md; a section a lesson lacks is absent. A lesson page has no video. A lesson with a `question` in its config (a string ending in "?") leads with it and shows `<h2>The idea</h2>` with `says` after the stage; one test in lesson-view.test.js checks the shape of every live lesson with a `question`
- A live lesson needs both `learn` and `takeaway` (model.js checks), and the takeaway keeps the `learn` line's promise. `says` is the idea in plain text, two sentences at most; it is also the track row text and the meta description
- A write-up of a lesson with a `question` runs the picture if any, the words table (`<div data-words>`, four rows at most), In numbers (on lessons 1 to 4 only; lessons 5 to 26 put sums in their paragraphs and in tables on the stage) and In code (folded; `<div data-code>`, with an optional `data-title` for what the Python shows); its tries move into the stage's step hints
- A track page row is one link with one state (Done, a Continue pill, or Coming soon for a soon lesson, which is not a link); the Continue target is `nextLesson` in progress.js (the first live lesson not done after the last done one, else the first not done), used by the track page button and the home panel alike, and the home panel looks in a track already started before an untouched one; the page is the progress card, the "In this track" outline (861px and wider only) and the rows (`track-view.js`, `track.css`)
- The eleven shell stylesheets listed under Series shell in DESIGN.md follow its rules (font sizes 14, 17, 22 and 12 px mono, radius 12 px, 999 px, 50% or 6 px and under, one breakpoint at 861px, targets 44 px, contrast 4.5 to 1); `tests/shell-rules.test.js` fails on a break. Stage controls are the temple stage's own `.st-b` and `.st-seg` from stage.css
- Sums in a write-up are plain text marked `data-math` on a `<td>` or `<span>` (`x` for times, `-` for minus, `^` for a power, `/` for a fraction); `assets/tracks/math.js` turns them into MathML in `build.js`, so no maths library loads and the typeset sum is generated, never hand-written; lesson 6's `concepts/return/sim.js` typesets its sum with `mathHtml` from the same file
- Text a learner reads (stage lines, term strips, write-ups) is plain full sentences, never clipped phrases, and says "explorer" on the maze, not "robot"; after a bulk edit of learner text, read each changed sentence on its own, since a cut can leave a question whose subject is gone
- Every page carries share/SEO tags (canonical, og:*, twitter:*) hard-coded in its HTML; a game banner is games/<name>/share.png (1280x720), copied from its video thumbnail, or its shot.jpg if it has no video; assets/share.png is the site default
- Every page links assets/studio.css; game pages add game.css and a game-only file, How it works pages add assets/story.css (and a story.css of their own if they need one); concept pages add assets/concept.css and carry share tags like any page. Adding a youtube id to assets/games.js, and copying its thumbnail to games/<name>/share.png, is all a video needs
- A game with a video also gets a `demo` block in assets/games.js (net, learns, panel, alt words) and a games/<name>/demo.js exporting `startDemo(canvas, panelEl)`, so it can be the home hero: the home page picks the newest game with a youtube id and a demo, and its stage words and recorded run come from those, with no home-page code change
- One optional narrated explainer video per game, hosted on YouTube, shown as a click-to-play facade (assets/video.js); a click opens the player in a modal dialog over the page at every width (`openVideo(id, title)`)
- How it works figures come from a seeded run recorded by story-data.js; regenerate it when the sim changes
- Lesson pages load studio.css, concept.css and lesson.css together, so a class added to lesson.css or a writeup.html takes a name neither of the other two defines, or is scoped under its own parent like `.rs-pair .rs-node` (a test in lesson-view.test.js lists the shared names)
- When a heading, term or file is renamed or removed, grep README.md, DESIGN.md, docs/internals.md and docs/layout.md for the old name in the same commit; when a lesson moves off a game, drop that game's `wild` entry on the lesson in the same commit
- When a lesson goes live, grep docs/internals.md, DESIGN.md, CLAUDE.md and docs/layout.md in the same commit for every range ending at the old last lesson number (`1 to N`, `5 to N`), the old live count (`N live`) and the old last lesson's folder id in each folder list (`tests/docs-ranges.test.js` fails on a `1 to N` or `5 to N` range one short of the last live lesson)
- A lesson's seed is chosen so the seeded run shows every event its scene text and mockup rely on, and a test checks each event on that seed; when a seed, reward or gold changes, re-check every scene's text and the docs that quote its numbers in the same commit
- One test per behaviour across all of tests/: before adding or moving a test of a function, grep tests/ for its name and drop the copy in the other file
- A test builds its expected cases itself, never from the module under test, so a lost entry fails; a test of numbers a page or write-up prints takes its inputs (a discount, rewards, a seed) from the module that holds them, so a changed input fails on the printed text
- A test that calls `vi.stubGlobal` undoes it with `afterEach(() => vi.unstubAllGlobals())`, and every line in a test can fail
- docs/ is git-ignored except docs/layout.md and docs/internals.md
