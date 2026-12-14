---
name: Neural Arcade
description: Small browser games where tiny neural networks learn in front of you, shown on dark stages in a cool, quiet studio.
colors:
  ground: "#F5F6F8"
  surface: "#FFFFFF"
  ink: "#0D1015"
  ink-2: "#4A515B"
  line: "#DDE1E6"
  track: "#E4E8EC"
  stage: "#0F1319"
  stage-2: "#1A2029"
  stage-ink: "#E9EDF2"
  stage-dim: "#7D8794"
  signal: "#FF5A1F"
  signal-text: "#C2410C"
  signal-ink: "#FFFFFF"
  signal-fill: "#C2410C"
  crash-red: "#E5533F"
  dark-ground: "#0B0E12"
  dark-surface: "#12161C"
  dark-ink: "#ECEFF3"
  dark-ink-2: "#A0A9B4"
  dark-line: "#232A33"
  dark-stage: "#161B23"
  dark-stage-2: "#1F2630"
typography:
  headline:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 5vw, 4.2rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.04em"
  section:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.2rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  lead:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.55
  reading:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.06em"
  numeral:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
rounded:
  pill: "999px"
  stage: "20px"
  card: "18px"
  shot: "14px"
  tile: "12px"
  thumb: "10px"
  inset: "8px"
spacing:
  gutter: "16px"
  gap: "20px"
  block: "40px"
  section: "96px"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "46px"
  button-primary:
    backgroundColor: "{colors.signal-fill}"
    textColor: "{colors.signal-ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "46px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "44px"
  chip-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
  switch-tab-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "44px"
  search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "52px"
  stage:
    backgroundColor: "{colors.stage}"
    textColor: "{colors.stage-ink}"
    rounded: "{rounded.stage}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "18px 20px"
---

# Design System: Neural Arcade

## Overview

**Creative North Star: "The Studio"**

A cool, quiet studio with a dark stage in the middle of it. The page around a game is pale grey ground, white surfaces and deep ink, set in one grotesk; the game itself always plays on a near-black stage. Everything the network does happens on that stage, so the chrome stays neutral and the stage is the only dark, lively thing on a light page.

One signal orange carries action and emphasis: the primary button, the selected move, the live dot, the lesson's last words, focus rings. Numbers the learning produces are set in a monospace with tabular figures, so they read as data, not decoration. Shapes are soft: pill controls, large-radius stages and cards, hairline dividers between rows.

The site follows the system colour scheme by default and has a sun/moon toggle in the header that stores the choice (`na-theme` in localStorage). In dark mode the ground and surfaces go near-black and the stage lifts slightly so it still reads as its own plane.

**Key Characteristics:**
- Light cool ground, white surfaces, deep ink; dark stage for every game.
- One accent: signal orange, with a darker text variant for orange words on light ground.
- Schibsted Grotesk for everything; JetBrains Mono for live numbers.
- Pill controls, 18 to 20px stages and cards, 1px hairline rules.
- Flat, apart from the home demo stage's soft drop shadow.

## Colors

A neutral cool-grey palette with one orange signal and a separate dark stage palette.

### Primary
- **Signal Orange** (`signal`): the selected move's bar and value, the live dot, the logo's output node, range-slider accents and focus outlines. On light ground, orange text uses **Burnt Signal** (`signal-text`) instead, which passes contrast; in dark mode `--signal-text` resolves to `signal` itself. Orange fills that carry white text (the primary button, the current Teach phase, text selection) use **Signal Fill** (`signal-fill`, #C2410C) so white (`signal-ink`) reaches 4.5:1.

### Neutral
- **Cool Ground** (`ground`, CSS `--bg`): page background; the sticky browse toolbar uses it too.
- **White Surface** (`surface`): buttons, chips, the switch, the search field, controls panel, cards, figure plates.
- **Deep Ink** (`ink`) and **Slate Ink** (`ink-2`): headings and body; secondary copy, nav links, hints, legends, captions.
- **Hairline** (`line`): every border and row divider. **Control grey** (`ctl`, `#7D8794` in both themes): the 1.5px border of the quiet and dialog buttons. **Track** (`track`): segmented-control trough, opened (i) explanations, figure bar troughs.
- **Stage** (`stage`), **Stage Raised** (`stage-2`), **Stage Ink** (`stage-ink`), **Stage Dim** (`stage-dim`): the game stage and the dark thumbnails behind game shots; inner dividers; text on the stage; secondary stage text and idle bars.
- Dark mode swaps ground, surface, ink, ink-2, line, track and stage to the `dark-*` values (track uses `dark-line`); stage-ink, stage-dim and signal stay.

### Canvas colours
Canvas code reads colours through `assets/theme.js`, which also reports `dark` (true in the dark theme) so a canvas can change its scene: the Coin Runner level has a night version in dark mode (navy sky, stars, dimmed hills, drawn in `games/runner/render.js`) and the day drawing in light mode. Colours use older names that alias the studio tokens: `--ground`, `--tray` (stage), `--road` (stage-2), `--edge`, `--muted`, `--rule`, `--car`, `--amber` (signal), `--amber-ink` (signal-text) and `--red` (`crash-red`, deaths and crashes in charts and legends). New CSS uses the studio names.

### Named Rules
**The One Signal Rule.** Orange is the only accent. Charts may add `crash-red` for failure; nothing else gets a hue.

**The Burnt Text Rule.** Orange words on a light surface use `--signal-text`, never `--signal`.

## Typography

**Display and Body Font:** Schibsted Grotesk, variable 400 to 900 (with Segoe UI, system-ui)
**Numeral Font:** JetBrains Mono 500 and 700 (with ui-monospace, Consolas)

**Character:** One tight, heavy grotesk does both the shouting and the reading; the mono appears only where the network produces a number.

### Hierarchy
- **Headline** (800, clamp(2.4rem, 5vw, 4.2rem), 1): page h1s, the home hero included (max 14ch); game pages cap it at 3.8rem, how it works intros at 64px. Balanced wrapping.
- **Section** (800, clamp(2rem, 4vw, 3.2rem), 1): home section headings. The game lesson line uses the same voice at clamp(1.6rem, 3.4vw, 2.6rem), max 22ch.
- **Title** (700, 20px; on lesson and track pages 17px or 22px, see Series shell): row and step titles; card and panel headings drop to 15px 700.
- **Reward City** (`games/city/city.css`) sets every font size from six `--fs-*` tokens: `--fs-xs` 13, `--fs-sm` 14, `--fs-hd` 15 (card and panel headings), `--fs-md` 16, `--fs-lg` 22 (HUD numerals) and `--fs-xl` 34 (big numerals).
- **Body** (400, 17px, 1.55): default. **Lead** (19px, max 52ch, `ink-2`): the paragraph under an h1. **Reading** (18px, 1.65, 680px column): how it works prose.
- **Label** (700, 13px, 0.06em, uppercase): brief terms and the home stage's panel heading. Used sparingly.
- **Numeral** (JetBrains Mono 700, 26px, tabular): stage readouts (20px on phones); dial outputs at 14px; percentages in move bars.

### Named Rules
**The Mono Means Data Rule.** JetBrains Mono is for live numbers only, never for headings or labels.

## Layout

Content sits in a 1200px wrap with 16px side gutters that respect safe-area insets. Sections breathe in tens of pixels: 40px between hero blocks, 56px around game-page bands, 96px at the end of a page.

- **Home:** hero row (headline and lead beside a Continue panel: the next lesson with the page's one primary button, or a link to All games once every lesson is done), the demo stage with a 300px brain column and its Play and Watch buttons, then the three tracks as ruled rows (number, title and blurb, lesson count with a progress bar, Start or Continue), then a Play / Read / Watch line in three top-aligned columns.
- **Browse (`games/`, titled All games):** headline and lead, a sticky toolbar (52px search pill, track chips, 44px sort select), then a list of rows (150px thumb, title and lesson, track titles and video note, Play button) and a pager of chips.
- **About:** headline and three paragraphs in a 680px column.
- **Track page** (`assets/track.css`): headline and lead, then a progress card (count in 600 14px sans, bar, game, needs note, then the one primary button with a chevron after its label: "Start: Lesson N, Title" with nothing done, "Continue: Lesson N, Title" after, or the line "Every lesson is done."), then each part as ruled lesson rows. At 861px and wider the card is a sticky 360px right column with an "In this track" outline under it (one link per part with "2 of 5" or "Soon", jumping to that part); on a phone the card sits under the lead and there is no outline. Continue is the first live lesson not done after the last done one, else the first not done; the home Continue panel uses the same rule, in a track already started before an untouched one. Row layout is under Rows and tiles.
- **Lesson page** (`assets/lesson.css`): one order for every lesson: a top line (`.ltop`: Back to the temple and Lessons on a temple-track lesson, and Share as a 46px icon pill, with a 14px `ink-2` "Link copied." beside it), crumb ("Track / Part N: title"), h1, lead (the lesson's `says`; a lesson with a `question` leads with it instead, `.question`, 22px semibold `ink-2`), the learn line (`.learn`, 17px: the lesson's `learn`), the way line (`.way`: "k of N in this part" in 14px 600 `ink-2` and one 24 by 4px segment per live lesson of the part, `line` for not done, `ink` for done, `signal` for this one), the room or game banner with the finish block inside it, the own-game line, the idea (a lesson with a `question`), the video, the write-up (the picture, the words table, In numbers (a sum as a `.calc` table; absent on lessons 5 to 26, whose sums sit on the stage), In code), "The lesson" (`.take`: the lesson's `takeaway`, 22px 600, which keeps the learn line's promise), "Same idea in other games", then the foot. The idea, The lesson and Same idea are plain text under a 2px `ink` rule with a 14px 600 `ink-2` label; only the stage and the video thumbnail are boxes. A phone is one column in that order (`.side` is `display: contents` and CSS `order` puts the video after the idea and Same idea after The lesson); at 861px and wider the page is a main column plus a 360px side column holding the video and Same idea, with the head, the stage, the own-game line and the foot across both. A section a lesson lacks is absent.
  - **Finish block** (`.finish`, inside `#play` of a lesson with its own stage, `hidden` until shown): a 2px `ink` rule, the label "Lesson complete", the takeaway and a primary link to the next lesson (absent on the last live lesson), reading "Next lesson" below 861px and "Next: Lesson N: title" at 861px and wider; on the last lesson of a temple stop it reads "Next room" below 861px and "Next room: <stop name>, lesson N" at 861px and wider (on the outpost "Next station" and "Next station: <station name>, lesson N"). It fades in over .3s. A stage shows it by dispatching the bubbling `lesson-finish` event on its root (`assets/finish.js`); `assets/lesson-page.js` then saves the lesson as done, shows the block and presses Done. A stage that never dispatches leaves Done manual; a lesson with a game banner has no finish block.
  - **Foot** (`.foot`): Previous (quiet pill), Done (a toggle: "Mark as done", then "Done" with a check, `ink` fill) and Next (primary; "Back to all lessons" on the last live lesson), 48px tall. Desktop order is Previous, Done pushed right, Next. On a phone Previous sits above the foot (`.prev-up`) and, once the lesson is done, Done and Next become a sticky bar at the bottom of the screen.
- **Game page** (`assets/game.css`; `games/runner` is the reference): crumb and h1 with the lesson as lead, with a Play / Watch / How it works switch on the right; the brief (setup, rule, watch for) in three columns between hairlines; the play row (dark stage beside a 360px controls panel); two cards (brain, chart); the lesson band with a "Why it happens" button; (Coin Runner) a Play it yourself button with an (i) in the stage head, a start card (key caps in a two-column grid, none on touch screens), an icon-only full screen button at the level's top right while you play (hidden where the browser has no element fullscreen), 3-2-1 countdown, score/coins/time readout and end card as HTML overlays inside the level (dialog, token colours on the stage), and a left, right and jump touch pad over the level on touch screens while you play; a watch-and-read pair; "Lessons this game appears in" as chips, each "Lesson N: Title" linking to its lesson page; "More games" (games sharing its track, topped up with the newest others) as up to three tiles; the art credit.
- **How it works:** one 680px reading column of numbered steps; figures sit in plates, some up to 1040px wide.

Breakpoints (site pages; the lesson and track pages use only 861px, see Series shell): 1000px stacks the game page's play row, cards and watch/read pair; 900px stacks the home hero row and stage and folds browse rows; 760px puts the header nav on its own row under the logo and lamp; 640px stacks the brief and lesson, makes the switch full width and stacks the home track rows and Play / Read / Watch line.

### Series shell

The rules every series follows, written in the eleven shell stylesheets (`assets/lesson.css`, `assets/track.css`, `assets/concept.css`, `assets/stage.css`, `assets/stage/loader.css`, `worlds/outpost/outpost.css`, `assets/world-map/drawer.css`, `assets/world-map/map.css`, `worlds/temple/map/theme.css`, `worlds/outpost/map/theme.css`, `worlds/outpost/map/screen.css`) and enforced by `tests/shell-rules.test.js`, which names the file, line and rule that breaks:
- **Text sizes:** 14, 17 and 22 px, plus the h1 clamp. 12 px only beside the mono font (chips, tile numbers, curve labels).
- **Corner radius:** 12 px for boxes, 999 px for pills, 50% for circles, 6 px or less for small marks (segments, badges, the code block).
- **Spacing:** multiples of 4 px (written rule, not tested).
- **One breakpoint:** `min-width: 861px` or `max-width: 860px`, nothing else. Below 861 px one column; at 861 px and wider the lesson page has a 360 px side column and the track page a sticky card.
- **Targets:** every button, link row and summary is at least 44 px high.
- **Contrast:** text on its ground at least 4.5 to 1 in light and dark (`ink` and `ink-2` on `bg` and `surface`, `signal-text` on `bg`, `signal-ink` on `signal-fill`, `stage-ink` on `stage`).

## Elevation & Depth

Flat. Depth comes from the dark stage sitting on a light ground, and from white surfaces on grey. Three shadows exist, each with one job.

### Shadow Vocabulary
- **Stage lift** (`box-shadow: 0 30px 60px -30px rgba(13, 16, 21, .45)`): the home demo stage only; game pages set it to none.
- **Pressed segment** (`box-shadow: 0 1px 3px rgba(13, 16, 21, .15)`): the selected option in a segmented control.
- **Play glow** (`box-shadow: 0 12px 30px -8px rgba(255, 90, 31, .6)`): the orange play disc on a video facade.

## Shapes

Every control is a pill (999px): buttons, chips, the switch, search, sort select. On the lesson and track pages (the shell stylesheets) boxes are 12px, pills 999px, circles 50% and small marks 6px or less, and nothing else; the sizes in the rest of this paragraph are the home, game and how it works pages. Containers get large soft corners: 20px home stage (18px on game pages), 18px panels and cards, 16px video, 14px shots, 12px tiles and segmented troughs, 10px row thumbs, 8px for captions and opened explanations. Borders are 1px `line` hairlines (1.5px on buttons and search). Figure plates on how it works pages are square-cornered.

## Components

### Header and footer
Mounted by `assets/site.js` into `<header data-site>` and `<footer data-site>`. The header is the logo mark (ink rounded square, two ground-coloured input dots, one orange output dot) with "Neural Arcade" at 800, then the three track names and About (`ink-2`; current page `ink` 700, in the track order of `assets/tracks`) and a 44px round sun/moon lamp button; on phones the lamp sits top right opposite the logo and the links wrap below, each keeping a 44px tap height. The footer is a hairline-topped row: "Built by Nadeem." on the left, and on the right an All games link beside the codewithnk.com link.

### Buttons
- **Shape:** pill, 46px tall, 0 20px, 600 15px.
- **Default:** white surface, ink text, 1.5px hairline.
- **Primary:** orange fill and border, white text. One per action group; Play and Read How it works use it.
- **Text link:** 46px tall underlined 600 text, for How it works beside buttons.
- **Disabled:** 50% opacity. **Focus:** 2px orange outline, 3px offset, on every link, button and input.

### Chips
44px pills (links and buttons; a plain label chip stays 38px), white with hairline, 500 14px. Pressed (browse filters) and current (pager) invert to ink fill with ground text. Used for tracks, lesson links, filters and pages.

### Rows and tiles
- **Row (browse):** a grid between hairlines; 4:3 dark thumb, title and lesson, track titles plus "Video explainer" in `signal-text` when a video exists, Play on the right.
- **Row (track page, `.lrow`):** part labels ("Part N") in 600 14px sans `ink-2`; one link, at least 64px high, 12px radius on hover: mono number, title in 700 17px with the lesson's `says` under it in 14px `ink-2`, and one state on the right. Done is a check and "Done"; the Continue target is a `signal-fill` pill reading Start or Continue (the same verb as the card's button); any other live lesson shows nothing; a soon lesson is not a link and reads "Coming soon" in `ink-2`. There are no Play, Read or Watch icon links and no "Also in" rows; other games stay on the lesson page.
- **Tile (More games on game pages):** 16:10 dark thumb with the game shot, title in 700 16px, "learns by" line in `ink-2`; the thumb lifts 3px on hover (0.25s, cubic-bezier(.2, .8, .2, 1)).

### Stage
The dark plane every game plays on. A head row (live orange dot, bold stage-ink label, dim details), the canvas, then on game pages a narration line (`say`, polite live region) and a row of three or two readouts: dim label with an (i) button over a mono numeral. Captions float bottom-left on the canvas in a small stage-coloured box. A button that cannot act yet is disabled and the reason shows beside it in a small `ink-2` line.

**Temple stage (lessons 1 to 26, `.st-root`):** one dark box in both themes, rules in `assets/stage.css` with `st-` names, tokens declared on `.st-root` (colours drawn on a canvas or in an inline SVG live under `worlds/temple/`, never in a lesson's script; `tests/world-rules.test.js` enforces it): `--night` #07080d, `--glass` rgba(16,16,24,.78), `--hair` rgba(255,255,255,.14), `--parch` #f4ecdc, `--parch-2` #c9c0ae, `--gold` #ffcf5a (wins, the current scene), `--ember` #ff8a6b (pits, losses). A mention of another lesson in the opening card's text or a scene's tale or result line is a link in `--gold` with a 3px underline offset (`.st-intro a`, `.st-res a`); a scene's task has none. Above the box, `.st-trail` shows ten temple places as dots (past and here filled; names beside them from 861px, the current one always). `.st-box` is 12px radius, 620 to 720px tall on a phone and 540 to 680px from 861px while no scene plays; while a scene plays (`.st-play`) it is `min(100dvh - 16px, 820px)` tall from 861px and fills the whole screen under 861px (`position: fixed`, `100dvh`, square corners, the page behind does not scroll, `env(safe-area-inset-*)` keeps the top row and bar clear of the notch and home bar; Back on scene 1 leaves it), holding the room canvas (a grid room draws the temple in 3D behind it, a transparent 2D canvas on top; the drag sideways turns it and `touch-action: pan-y` keeps the page scroll), `.st-top` (`.st-segs` scene bar, two mono 12px `.st-chip` labels, the Room/Map switch `.st-vs` when the lesson has a map, 48px high, and the 48px sound button `.st-snd` (under 861px one line that never wraps: 44px sound, 6px gaps, only the button for the other view in the switch, a chip too wide ends in an ellipsis), all icons only with `aria-label` and a `data-tip` tooltip: black, 14px, radius 6px, shown on focus-visible and, on a mouse, on hover after 0.4s, hidden by Escape), the result sheet, the bottom bar and the opening card. The opening card (`.st-intro`) is a gold mono kicker, a 22px title, three rule rows with icons and one Step inside button. The bottom bar (`.st-bot`) holds the scene caption (`.st-cap`: mono kicker "Scene k of N", 22px title, a 14px task), the scene controls (`.st-ctl`, `.st-b.st-act` parchment pills) and Back plus one main button (`.st-nav`, `.st-b.st-go`, `--gold` with `#14110b` text, one line, filling the bar; the last scene's link to the next lesson is 14px under 861px and may take two lines inside the same 48px): the scene's one action while the scene is open and has just one, then the next scene's one action (or Next, or on the last scene the link to the next lesson, whose room or station name may take two lines); a scene that asks for a choice shows Watch instead in its place; the one control left on a done scene other than the last becomes a square icon replay button beside it. Watch instead shows only on a scene that asks for a choice (taps, keys, two or more buttons, or a routine of the lesson's own); a scene whose only control is one button has none, since that button is the action. Buttons are `.st-b`: pills 48px tall, icon-only squares (`.st-sq`, label `.st-lb` hidden) under 861px. The result sheet (`.st-sheet`) is glass over the room: at the bottom with a fold button on a phone (its cap while a scene plays is the larger of 120px and the space between the top row and the bar less 158px, so 150px of the room shows above it), a 372px column at the right from 861px; it holds the tale, a table (winning row `.st-win` in gold), a mono `.st-line` and a bold `.st-sum`. A switch of two or more choices is `.st-seg`, a pill group of `.st-b` buttons with `aria-pressed`; the pressed one is parchment on `--night` and the others stay glass (lesson 6's discount). Rule cards (`.st-rules`, lesson 9) are a grid of 6px gap whose cards are 12px radius with a 1px `--hair` border and 8px 10px padding; each card's label is `b` in mono 12px uppercase `--gold`. Lesson 9 also writes the odds on the tiles themselves ("8 in 10", "1 in 10") through the room view's tile labels, and lessons 10 to 12 write values on them. A tile that has an arrow and a number draws the arrow at 55% size above the number (the number sits lower, and smaller on the flat map), so both stay readable at 390px. The equation of lesson 10 is `.st-bell`: a flex row of parts (a `--hair` 1px border, 12px radius, 8px 6px padding; a mono 12px `small` label over a mono 17px 700 value, the first part bordered and valued in `--gold`) joined by `i` signs (=, +, ×) in mono 14px 700 `--parch-2`; under 861px the parts take 3px side padding and tighter label spacing so four parts and three signs fit 390px. Floating gains (`.st-fl`, gold plus, ember minus) rise over the tile; a loss shakes the box (`.st-shake`). Sound is recorded CC0 files (`worlds/temple/sound.js`), fetched on the first tap once sound is on; the switch is remembered. On the outpost lessons the same Sound button controls recorded files (wind, a motor whirr that follows the robot's push, a thud, clicks, a chime) that load only once sound is on. Motion is off with reduced motion: no shake, floats appear and stay static. The grid room, the corridor and the chest room draw the temple in 3D behind the stage canvas, and the Room/Map switch shows whenever the view has `turn`.

**Corridor (lessons 1 and 2, inside the Temple stage):** the temple stage above with the corridor in place of the room: `makeCorridor` draws it across `.st-box`, two tiles wide and nine long, under a dark shade with the door and the explorer's lantern cutting light and the pits in the dark until the explorer falls in one (lit with the pits shown on lesson 2). The chips carry an icon each: flag and `Try n` or loop and `Turn n`, then a star and the score, the number `--ember` when below zero and `--gold` when above (`.st-neg`, `.st-pos`). The tiles the explorer can step to glow gold and take a tap. Lesson 1 adds `.st-tape` under the chips (one line of mono 12px pills that scrolls sideways with its label pinned at the left and the newest try in view, one per try, a dot in `--gold` for the door and `--ember` for a pit), `.st-pad` (four 44px square buttons in two columns, 4px gap, 12px radius, at the right of the bar beside Back and Watch instead under 861px, in the room's own angles, with the arrow keys named in a `.st-keys` line from 861px), `.st-pay` (three price cards in a row, icon over a 12px mono line, the number in `--gold` or `--ember`), `.st-tl` (the score chart: an SVG of dots and a white 2px mean line with a transparent range input laid over it, a 2px `--signal` outline on focus, and `.st-tlh` heading with `.st-lg` legend), `.st-versus` (two cards, a 22px mono score each) and `.st-name` (a 12px radius card with a 1px `--gold` border, the gold mono kicker over one sentence). Lesson 2 adds `.st-ring` (an SVG of two 12px-radius boxes joined by two arcs, a gold dot and label on the beat that is live, an ember dashed arc when the lantern is out), `.st-cells` (a strip of ten 44px cells, the shown turn gold, the turns after the lantern goes out ember with a dot) and `.st-defs` (four term cards, a gold mono 12px uppercase term over one line). Both lessons swap a done scene's control for an Again button that redoes the scene; the shell moves it into the bar as a square replay icon, except on the last scene, where Start again is the one replay. Both lessons use the 12px mono `.st-read` line under a chart or strip. The write-up picture of lesson 1 is `.rs-flow`: three `.rs-steps` boxes with a `.rs-again` return strip. The write-up picture of lesson 2 is `.rs-pair`: two `.rs-node` boxes (Agent above, Environment below) joined by an `.rs-out` wire down (the action) and an `.rs-back` wire up (reward and the new situation). Scores keep a plus or minus sign. Motion is off with reduced motion: walks and the chart fill land at once. The 3D corridor is lit by its torches, with a veil only while the explorer is cut off; the 2D corridor keeps the dark shade.

**Outpost stage (Physical AI lessons 1 to 29, `data-stage="outpost"`):** the same `.st-root` shell, buttons, chips and sheet; `worlds/outpost/outpost.css` sets only the loader's ground, palette and sans heading and the `?fps=1` counter (`.op-fps`) and the `.op-scroll` table wrapper; the scene is a red mesa at dusk (lessons 15 to 18 and 21 are in the lab instead (19 and 20 show the yard): a near-black floor `#060a14` with one blue grid `#3aa0ff`, unlit so it glows, a blue rim and a cooler sun, all in `worlds/outpost/scene.js`), with a gold flag on the strip and a dust-coloured layer over the floor on the dusty setting, and the strip tilts 3 degrees in lesson 4's last test, and from station 3 on the robot carries two small blue tilt sensors on its torso that glow while a lesson reads them, and from lesson 7 on the robot carries the range sensor's dish on its head; lesson 8 is seen from above: a flat 10 by 6 metre slab under an orthographic camera, with the robot on it, a 2D layer over it for the route, trail, guesses and beacon, and no MuJoCo; lessons 9 and 10 use the same slab, lesson 9 with the kit's packed cargo crates and lesson 10 with a path band, dashed path, trace and aim ring; lesson 11 is the two-link arm side-on behind a dark panel under an orthographic camera, with two half-transparent copies for the two answers; lessons 12 to 14 use the same slab with trails (demonstration paths, test paths, the shelf's reach ring), lesson 13 a corridor of wall and middle lines and lesson 14 a crate for the post; lessons 22 to 26 run in the lab and the yard; lesson 16's drop scene is a side view on the same slab with the robot taken off it, one gold disc over a dim floor line, its height drawn five times taller and said so in a line under it; lesson 27 is the 4 metre workshop with the camera's 8 by 8 picture beside it (`paintCamera`), and the robot wears a camera pod from lesson 27 on; lesson 28 uses the same slab with four shapes, each in one of five colours (red, blue, green, yellow and pink, drawn in `paintTable`) and, with a switch, a cart in place of the robot; lesson 29 stacks six bars, one for each layer of a robot (`paintBars`); `.op-scroll` wraps a sheet table too wide for the sheet so it scrolls inside the sheet with its first column fixed.

**Chest room (lessons 3 and 4, inside the Temple stage):** the temple stage with a stone room of three chests in place of the maze room (`worlds/temple/chest-view.js`, `makeChestRoom`): chests labelled Left, Middle and Right on pills (a lit chest reads "Open Name" when the canvas draw scale `K` is above 0.6, else the bare name), a lid that opens with a glow and a burst of coins, the explorer in front. A tap on a chest opens it like its card. The chips carry an icon (`ICON.key`, `ICON.chest`, `ICON.people` or `ICON.coin`) and a count. The three chests are `.st-cards` in the result sheet (`worlds/temple/chest-pad.js`): each `.st-col` is a button 44px or taller, side by side at 390px, with the chest name in `.st-cn` and a key icon while it can be opened, a `.st-dots` strip of every payout on a 0 to 18 line with `.st-ax` labels in 12px mono and a gold marker for the estimate, and `.st-ln` lines ("Not opened yet", "Estimate 5.0", "3 opens"). Past five of one payout the dots become `.st-bar` bars of the same counts. A dashed `.st-real` line marks what a chest really pays in the last scene of lesson 3. Lesson 4 adds `.st-squares` (one key per square, 2px gap, coloured by chest, with a dot `.st-rnd` on a key spent exploring, and the `.st-leg` legend under it), and for its last scene `.st-modes` (Never, 1 in 10, 1 in 2, Always, one line at 390px), `.st-found` for the lab's line and `.st-rooms` (25 columns, 2px gap, one square per explorer, `.st-on` in `--gold` where that explorer found the wild chest). The result sheet is `aria-live` polite while `.st-cards` is `aria-live` off, and `.st-sr` is a line only a screen reader hears ("The Left chest paid 5 gold."). On a phone the sheet is at most 64% of the box while it holds cards. Motion is off with reduced motion: the lid and the coins land at once. The write-up pictures keep `.ch-strip`, `.ch-avg`, `.ch-true`, `.ch-axis` and `.ch-bar` under `#writeup`. In 3D the lid opens, a dark glass pill with the average sits under each chest and a payout pill over an opened one, and a lit chest reads "Open Name" when `tw > 70`, else the bare name.

**Cavern (lessons 18 and 19, on the temple stage):** the same `.st-root` shell, with `.st-curve` (a block SVG, 100% wide, 420px at most) for lesson 19's curves of tiles that reach the chest, drawn in `currentColor` with earlier runs dashed at lower strength. The room view tints a tile gold in proportion to its glow (`tint`, alpha at most 0.45) under the numbers and arrows.

**Policy gradient (lesson 20, on the temple stage):** the same `.st-root` shell. `.st-pair` is two rooms side by side (a 2-column grid of figures, each an inline SVG with a caption), `.st-scroll` is a result-sheet list that scrolls past 150px, and the sheet's range slider takes the same 44px target as a button. The room view draws four arrows per tile for the odds, each as thick as its probability and cream, with the moves of the last walk in gold, and the still two-room picture of scene 5 uses the same arrow shape; the write-up's three-tile picture is `.pg-trio` in `lesson.css`, a 3-column grid of tiles on `--stage`; SVG shape fills live in `stage.css` (`.st-ground`, `.st-plank`, `.st-gold`, `.st-pitf`, `.st-floorf`, `.st-chestf`), never as colour literals in the lesson's JS.

**Actor-critic (lesson 21, on the temple stage):** the same `.st-root` shell. The room view writes a number at the left corner of each floor tile, clear of the four arrows and the explorer (`labels`, 12px mono at least, cream with the dark outline of the other tile text), and `.st-crowd` stacks two dot strips (figures of a block `.st-curve` SVG, gold dots from `.st-gold`, a dashed zero line from `.st-axis`, a mono caption) one above the other so each uses the full width of the sheet down to 390px.

**PPO (lesson 22, on the temple stage):** the same `.st-root` shell. Scene 4's bar chart is one block `.st-curve` SVG figure: bars from `.st-bar` (the cream of the sheet text at half strength) for no band beside gold bars from `.st-gold` for the band, one pair per step size, with the 12px mono size names under them and `.st-axis` as the floor; it scales with the sheet down to 390px, and the table under it carries the same numbers as text.

**Model-based (lesson 23, on the temple stage):** the same `.st-root` shell. Scene 4's curve is one block `.st-curve` SVG figure: a grey polyline (`.st-line-dim`) for no practice and a gold one (`.st-goldline`) for ten practice steps after every real step, with `.st-axis` rules at -8, 0 and 8 and 12px mono labels; it scales down to 390px and the table under it carries the same numbers as text. The room is the hall drawn flat as a stone map: a tile the rulebook has no line for is dimmed, and a gold tint marks a tile that expects gold.

**Search (lesson 24, on the temple stage):** the same `.st-root` shell, in the map room. Ghost dots are drawn on the canvas by the room view: one dot per first move on a tile, in a fixed corner of the tile, with a 2px dark outline, growing with the ghosts that stopped there. Four tokens on `.st-root` colour them and the key under the table (`.st-key`, 14px, a 10px dot before each move name): `--ghost-0` #7fb6ff for Up, `--ghost-1` #ff8a7a for Down, `--ghost-2` #c79bff for Left and `--ghost-3` #5fd3b0 for Right, each at 4.5 to 1 or more on the floor's #3a3530 and on the sheet; on the start tile and on gold-tinted tiles the 2px outline carries the contrast, and each move keeps its own corner, so colour is never the only cue. Scene 4's bars are one block `.st-curve` SVG figure of `.st-bar` rows with the short look that reads the number in `.st-gold`; the table under it carries the same numbers as text.

**Reward design (lesson 25, on the temple stage):** the same `.st-root` shell, in the mosaic room. Two tokens on `.st-root` colour the painted floor: `--mosaic` #1f5560 for the tile and `--mosaic-2` #7fd0d8 for its diamond inlay; both are read by the room view, which draws a fine on a painted tile as a mono label (parchment on `--mosaic`, 7.4 to 1) and a pillar as a stone column in both the flat and tilted views. The slider is the stage's own range input in the result sheet, labelled with its value.

**The map of reinforcement learning (lesson 26, on the temple stage):** the same `.st-root` shell, on the stairs out. `makeMapView` hides the canvas and fills `.st-map` (absolutely placed over the box, scrolling, one column under 861px and two from 861px, its padding set by the stage's `setPad` so it clears the top chips, the controls and the sheet) with room cards. A card is `.st-room`: 12px radius, a 1px `--hair` border, 10px 12px padding, a 12px mono uppercase `.st-part`, a 17px bold `.st-rname` and a `.st-chips` row of 6px gap. A lit card (`.st-lit`) and the first rooms' card (`.st-first`) take a `--gold` border and a gold wash; the edge card (`.st-edge`) has a dashed border. A lesson chip is `.st-lc`, a 999px pill with a 14px label; a lit chip (`.st-lit`) is a `--gold` fill with `#14110b` text, and while the scene lets the learner tap it it is a button at least 44px tall, the open one outlined 2px `--parch`. The three switches are `.st-qs` (a 14px question over a `.st-seg`) in the controls, stacked on a phone and three across from 861px, and the five problems are `.st-probs`, a column of 12px radius `.st-b` buttons that wrap to two lines, the picked one parchment. While it holds the map the box is 1040px tall under 861px and 780px from 861px, because three switches, the sheet and the cards need the room; the chips and the controls sit on opaque `--night` bars so the cards never show through them, and while no chip can be tapped the map scrolls to the first lit room past the first rooms.

### Controls panel and cards
White, hairline, 18px. The panel stacks sections split by hairlines; each has a 15px 700 heading with an (i) button, a segmented control (track trough, white raised selection), hints in 13px `ink-2`, range dials (name, mono value, orange accent) and default buttons. Cards hold one canvas each (the brain, a chart) under a heading and a one-line question, with a legend of small rounded swatches.

**Typeset sums (`math`, inside `.calc` or a paragraph):** a sum marked `data-math` in a write-up is built into MathML, so numbers use the maths font at 17px, the minus is a true minus sign and multiplication is the multiplication sign. A sum sits in the right-hand cell of a `.calc` row, after a plain-sentence row header; it never carries its own colour.

### (i) buttons
A 28px round, transparent icon button (a 40 by 44px tap area around it, so it does not cover buttons in the 8px gaps beside it) beside a heading or readout label; it toggles a short explanation in a track-coloured 8px box (stage-2 on the stage). An opened readout explanation spans the full row.

### Code block and other-games lead
- **Code block (`pre.code`, lesson write-ups):** read-only Python on the `stage` plane in `stage-ink`, 500 14px mono at 1.6, 12px radius, 14px 16px padding; long lines scroll inside the block, never the page. Colours come from `--code-*` tokens, each at 4.5:1 or better on `stage`: keywords `signal`, strings amber, numbers ice blue, calls soft green, comments `stage-dim` in italics. The generator adds the spans, no script runs.
- **Words table (`table.dict`, from `<div data-words>` in a write-up):** a 2px `ink` card with 12px radius and two columns: the left head (`In this room`, or `At this station` on the outpost) over what the learner did in 14px `ink-2` on `bg`, the right head (`In reinforcement learning`, or `In Physical AI`, in `signal-text`) over the field's name in 17px 800 weight with its 14px `ink-2` meaning. It follows the heading "The words for what you just did" (`id="w-words"`) and stays two columns at 390px. Written once in `assets/tracks/blocks.js`.
- **Picture legend (`ul.legend`):** one 14px row for each mark of a picture, a 14px swatch in the mark's own fill (`lg-dot`, `lg-avg`, `lg-true`) beside a sentence that opens with the mark's name in `ink`.
- **Walk strip (`.rt-walks`, lesson 6):** one `.rt-walk` for each walk: a 14px h3, an `ol` of up to six 6px-radius step boxes in a `--line` border (12px mono: the reward in `ink`, a 6px bar in `signal-fill` as wide as the step's weight rounded to two decimals, the weight, then the counted gold bold in `ink`), at most 420px wide, and a 14px return line. The group is one `role="img"` whose spoken label gives both returns at 0.9.
- **Dot grid (`.rt-pair`, `.rt-dots`, lesson 6):** two figures of at most 110px, each a grid of 100 marks, 10 across, 8px circles 3px apart; a filled mark (`.rt-fill`) is `signal-fill`, an empty one a 1px `ink-2` outline. The marks are a picture, not controls, so the 44px target rule does not apply; the grid is `role="img"` with a label that gives the count, and the caption beneath repeats it in text.
- **Rule strip (`p.rule`):** a 4px `signal-text` left rule on a `surface` card, a 12px mono uppercase "The rule" label over the formula in 12px mono; its line break stays at every width.
- **Step cards (`ol.grow`):** one 12px-radius `surface` card for each step of what comes next, the current one with a 2px `ink` border, a 12px mono `signal-text` "when" label, a 22px h3, a `dt`/`dd` list, a small table of the real numbers (`.grow-row`, 12px mono cells, the cell to notice in a `signal-text` border) and the lesson buttons (`.btn`); from 861px the words sit beside the numbers. Lessons 3 and 6 carry them under What comes next, and lesson 6 also under Why count later gold for less?.
- **In code fold (`details.incode`, from `<div data-code>`):** a surface card with a 52px summary holding the h3, a `signal-text` chevron that points down closed and up open, a 2px `signal-text` focus ring, and the code block flush below; the chevron's turn stops under reduced motion.
- **Other-games lead (`.wild-lead`):** one `ink-2` line under the "Same idea in other games" heading, before its list of game cards.

### Switch, brief, lesson
- **Switch:** a white pill holding pill links; the current one is ink-filled. Watch is hidden until the game has a video.
- **Brief:** a definition list in three columns between hairlines, uppercase labels over 15px text.
- **Lesson (`moral`):** a band between hairlines: a small "The lesson" line, the lesson in 800 headline type with its last clause in `signal-text`, and a default button to the write-up.

### Watch and read, video facade
On a lesson page, by contrast with the game page pair below, the facade has a white 76px play disc with a `stage` triangle. At every width the thumbnail opens a native `<dialog class="video-dialog">` over the whole page (`openVideo` in `assets/video.js`): a head with the video's title (15px 600) and a 44px Close pill, then the 16:9 player. Esc, Close or a click on the backdrop closes it, closing removes the iframe and returns focus. The temple map's "Play video" button opens the same dialog. There is no duration badge. Nothing is requested from YouTube before the click.

A two-column pair: "Watch it learn" with the video, and "How it works" with a primary button. Without a video only the read column shows, full width. The facade (`assets/video.js`) is a 16:9 rounded box with the YouTube thumbnail, a 76px orange play disc and a dark pill label "Watch: how it learns"; a click opens the player in the video dialog.

### Temple game screen
The reinforcement-learning page opens on a dark 3D screen (`#world`, in both themes) that fills the page edge to edge under the site header, square cornered, with the lesson rows hidden behind it. Its own tokens are set on `#world` and the drawer in `worlds/temple/map/theme.css` and used only through `tm-` rules in `assets/world-map/drawer.css` and `map.css` and the temple's `screen.css`: gold `#ffcf5a`, ember `#ff8a6b`, background `#0b0a0e`, panel `#18151c`, line `#3a3340`, text `#f1eadc`, dim text `#b3a99b`, ink on gold `#1a1408`. Cinzel (OFL, 700) is the one added face, for the title, the menu lines and room names only; labels use the site mono at 12px, everything else the site sans at 14px. Targets are 44px; one breakpoint at 861px. On a phone the temple runs down the screen, pins show only their number and a bottom strip (previous, room name, next) replaces the labels; the room card is a sheet over the lower part. A pin is a button: gold fill when its room is done, ember ring for the room the explorer is in. The bar holds Menu, a Sound icon button (the words "Sound: off" show from 861px), Lessons and the count ("5 / 26 done", "lessons" added from 861px). Lessons opens the drawer: a `<dialog class="tm-drawer">` on the right, the full width on a phone and 440px from 861px, on `--tm-panel` with a `rgba(5, 4, 8, .55)` backdrop, a 48px icon Close, the count over a 4px progress track and a gold Continue block (the same module opens it from the Lessons button in a temple lesson's top line, with a footer "Back to the temple" and the lesson's row marked "This page"), then each room as a collapsible row (a 32px number circle, a 17px Cinzel name, "N of M" in 12px mono; gold outline when done, a 2px gold ring on the explorer's room, "Your explorer is here." in gold 14px) over 44px lesson rows (a state icon, number, title, Next or This page). The room card is a gold Enter block, a row of 48px round previous-room and next-room arrows around a "Back to the map" pill, then the lesson rows; each adds the lesson's learn line in dim 14px under the title and, when the lesson has a video, a 44px "Play video" pill. The lesson finish block gains a second, quiet button after Next: "Back to the temple".

The outpost's map screen (Physical AI) uses the same shell with its own tokens in `worlds/outpost/map/theme.css`: gold `#ffcf5a`, ember `#ff8a5c`, background `#0a0712`, panel `#181220`, line `#3d2d40`, text `#fbefe2`, dim text `#c9b6b0`, ink on gold `#14110b`, and Chakra Petch (OFL, 600 and 700, in `worlds/outpost/art/` with its licence and preloaded by the track page) in `--tm-display` for the title, menu lines and station names only. The bar and the title carry the temple's Sound button (a pill with a speaker icon, "Sound: on" or "Sound: off", words in the bar from 861px, 44px target, 4.5 to 1 contrast, pressed state through `aria-pressed`); a station's card adds "The robot gains" and one job line under its beat.

The temple itself is built from the CC0 KayKit dungeon kit (`worlds/temple/art/kit/`): stone floor tiles, brick walls with corner caps, pillars, wall torches, gold chests, spike tiles for pits, and barrels and coin stacks on a few open tiles from 861px. Each room keeps the orange tint of its own point light (cool blue-white on the stairs), the lit path is a grey line that turns gold as far as the explorer has come, and the kit's materials are set to roughness 0.42 and metalness 0.05 to match the dim, warm hall look. The great hall has an open book on a stand, the hall without the rulebook the same stand empty, the map room a table with a map and the arrow chamber four gold arrows inlaid in the floor.

The intro (the "Watch the intro" menu item) draws a 9% black letterbox bar top and bottom, with Sound and "Skip the intro" buttons under the top bar and the caption above the bottom bar: the part in 12px mono gold, the room name in Cinzel (22px, 28px from 861px), the sentence in 17px sans, centred, 52 characters wide at most, over a dark text shadow, fading in 0.4s (not at all under reduced motion). The Sound button is a pill with a speaker icon and "Sound: on" or "Sound: off" (in the map bar the words show from 861px only); it sits at the end of the title's foot, beside Menu on the map bar and top left of the intro.

### Crumb and pager
Crumb: 14px `ink-2` text, links underlined at 4px offset with a 44px tap height (padding on the inline link, so the line does not grow), "Track / Game" on game pages (the first track that names the game). Pager: chips, hidden when there is one page.

### How it works page
Intro (headline, 20px lede, read time and a "Try it live" arrow link), a wide opening figure, then numbered steps: a bold `signal-text` step number, a 30px 800 heading, reading prose with bold (not italic) terms. Figures are white hairline plates with "Fig. N" captions under a rule; bar figures use track troughs with orange fills. A "deep" details box with a heavy top rule holds the practitioner notes. The shared styles live in `assets/story.css`; the Coin Runner and Teach write-ups add their own figure CSS. The finale button is `btn primary`.

## Do's and Don'ts

### Do:
- **Do** render games from `assets/games.js` and tracks, lessons and their order from `assets/tracks/`; adding a game is one entry in `games.js`, and the lessons it appears in are named in the track configs.
- **Do** show a game's video, its Watch tab and every "Watch the explainer" link only when its `youtube` field is set.
- **Do** say "track" for an ordered group of lessons, in copy and in new class names; there are no categories.
- **Do** put every game on a dark stage, with its controls in the white panel beside it.
- **Do** use `--signal-text` for orange words on light ground and JetBrains Mono for live numbers.
- **Do** give every control an (i) explanation and every game page one lesson band.

### Don't:
- **Don't** show counts of games, "Coming soon" or "Playable" labels, or tiles for unbuilt games.
- **Don't** add a second accent colour; failure in charts is the only use of `crash-red`.
- **Don't** add shadows beyond the three in Elevation & Depth.
- **Don't** reintroduce Saira or Public Sans, uppercase condensed labels or square-cornered controls; that was the previous design.
