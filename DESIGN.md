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
- **Lesson page** (`assets/lesson.css`): one order for every lesson: crumb ("Track / Part N: title"), h1, lead (the lesson's `says`; a lesson with a `question` leads with it instead, `.question`, 22px semibold `ink-2`), the learn line (`.learn`, 17px: the lesson's `learn`), the way line (`.way`: "k of N in this part" in 14px 600 `ink-2` and one 24 by 4px segment per live lesson of the part, `line` for not done, `ink` for done, `signal` for this one), the room or game banner with the finish block inside it, the own-game line, the idea (a lesson with a `question`), the video, the write-up (the picture, In numbers (a sum as a `.calc` table; absent on lessons 5 to 19, whose sums sit on the stage), Key terms, In code), "The lesson" (`.take`: the lesson's `takeaway`, 22px 600, which keeps the learn line's promise), "Same idea in other games", then the foot. The idea, The lesson and Same idea are plain text under a 2px `ink` rule with a 14px 600 `ink-2` label; only the stage and the video thumbnail are boxes. A phone is one column in that order (`.side` is `display: contents` and CSS `order` puts the video after the idea and Same idea after The lesson); at 861px and wider the page is a main column plus a 360px side column holding the video and Same idea, with the head, the stage, the own-game line and the foot across both. A section a lesson lacks is absent.
  - **Finish block** (`.finish`, inside `#play` of a lesson with its own stage, `hidden` until shown): a 2px `ink` rule, the label "Lesson complete", the takeaway and a primary link to the next lesson (absent on the last live lesson), reading "Next lesson" below 861px and "Next: Lesson N: title" at 861px and wider. It fades in over .3s. A stage shows it by dispatching the bubbling `lesson-finish` event on its root (`assets/finish.js`); `assets/lesson-page.js` then saves the lesson as done, shows the block and presses Done. A stage that never dispatches leaves Done manual; a lesson with a game banner has no finish block.
  - **Foot** (`.foot`): Previous (quiet pill), Done (a toggle: "Mark as done", then "Done" with a check, `ink` fill) and Next (primary; "Back to all lessons" on the last live lesson), 48px tall. Desktop order is Previous, Done pushed right, Next. On a phone Previous sits above the foot (`.prev-up`) and, once the lesson is done, Done and Next become a sticky bar at the bottom of the screen.
- **Game page** (`assets/game.css`; `games/runner` is the reference): crumb and h1 with the lesson as lead, with a Play / Watch / How it works switch on the right; the brief (setup, rule, watch for) in three columns between hairlines; the play row (dark stage beside a 360px controls panel); two cards (brain, chart); the lesson band with a "Why it happens" button; (Coin Runner) a Play it yourself button with an (i) in the stage head, a start card (key caps in a two-column grid, none on touch screens), an icon-only full screen button at the level's top right while you play (hidden where the browser has no element fullscreen), 3-2-1 countdown, score/coins/time readout and end card as HTML overlays inside the level (dialog, token colours on the stage), and a left, right and jump touch pad over the level on touch screens while you play; a watch-and-read pair; "Lessons this game appears in" as chips, each "Lesson N: Title" linking to its lesson page; "More games" (games sharing its track, topped up with the newest others) as up to three tiles; the art credit.
- **How it works:** one 680px reading column of numbered steps; figures sit in plates, some up to 1040px wide.

Breakpoints (site pages; the lesson and track pages use only 861px, see Series shell): 1000px stacks the game page's play row, cards and watch/read pair; 900px stacks the home hero row and stage and folds browse rows; 760px puts the header nav on its own row under the logo and lamp; 640px stacks the brief and lesson, makes the switch full width and stacks the home track rows and Play / Read / Watch line.

### Series shell

The rules every series follows, written in the three shell stylesheets (`assets/lesson.css`, `assets/track.css`, `assets/concept.css`) and enforced by `tests/shell-rules.test.js`, which names the file, line and rule that breaks:
- **Text sizes:** 14, 17 and 22 px, plus the h1 clamp. 12 px only beside the mono font (chips, tile numbers, curve labels).
- **Corner radius:** 12 px for boxes, 999 px for pills, 50% for circles, 6 px or less for small marks (segments, badges, the code block).
- **Spacing:** multiples of 4 px (written rule, not tested).
- **One breakpoint:** `min-width: 861px` or `max-width: 860px`, nothing else. Below 861 px one column; at 861 px and wider the lesson page has a 360 px side column and the track page a sticky card.
- **Targets:** every button, link row and summary is at least 44 px high.
- **Contrast:** text on its ground at least 4.5 to 1 in light and dark (`ink` and `ink-2` on `bg` and `surface`, `signal-text` on `bg`, `signal-ink` on `signal-fill`, `stage-ink` on `stage`).
- **Control kit** (lesson.css): `.seg` (a trough of two to four buttons, the pressed one filled; stage `.btn` inside it wear it), `.sw` (a label whose checkbox is drawn as a 52 by 32 switch, text on the left), `.opts` (a two-column grid of buttons, four across at 861 px and wider). Stage `.btn` carry the `--ctl` border without a class. `--ctl` is the one control-border token. A new series adds a track config and lessons; it adds no stylesheet rule that breaks the list above.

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

### Controls panel and cards
White, hairline, 18px. The panel stacks sections split by hairlines; each has a 15px 700 heading with an (i) button, a segmented control (track trough, white raised selection), hints in 13px `ink-2`, range dials (name, mono value, orange accent) and default buttons. Cards hold one canvas each (the brain, a chart) under a heading and a one-line question, with a legend of small rounded swatches.

**Corridor (lessons 1 and 2, inside the Temple stage):** the temple stage below with the corridor in place of the room: `makeCorridor` draws it across `.st-box`, two tiles wide and nine long, under a dark shade with the door and the explorer's lantern cutting light and the pits in the dark until the explorer falls in one (lit with the pits shown on lesson 2). The chips carry an icon each: flag and `Try n` or loop and `Turn n`, then a star and the score, the number `--ember` when below zero and `--gold` when above (`.st-neg`, `.st-pos`). The tiles the explorer can step to glow gold and take a tap. Lesson 1 adds `.st-tape` under the chips (mono 12px pills, one per try, a dot in `--gold` for the door and `--ember` for a pit), `.st-pad` (four 58px square buttons, 12px radius, in the room's own angles, with the arrow keys named in a `.st-keys` line from 861px), `.st-pay` (three price cards in a row, icon over a 12px mono line, the number in `--gold` or `--ember`), `.st-tl` (the score chart: an SVG of dots and a white 2px mean line with a transparent range input laid over it, a 2px `--signal` outline on focus, and `.st-tlh` heading with `.st-lg` legend), `.st-versus` (two cards, a 22px mono score each) and `.st-name` (a 12px radius card with a 1px `--gold` border, the gold mono kicker over one sentence). Lesson 2 adds `.st-ring` (an SVG of two 12px-radius boxes joined by two arcs, a gold dot and label on the beat that is live, an ember dashed arc when the lantern is out), `.st-cells` (a strip of ten 44px cells, the shown turn gold, the turns after the lantern goes out ember with a dot) and `.st-defs` (four term cards, a gold mono 12px uppercase term over one line). Both lessons swap a done scene's control for an Again button (icon and the word Again, the stage's `.st-b`) that redoes the scene. Both lessons use the 12px mono `.st-read` line under a chart or strip. The write-up picture of lesson 1 is `.rs-flow`: three `.rs-steps` boxes with a `.rs-again` return strip. The write-up picture of lesson 2 is `.rs-pair`: two `.rs-node` boxes (Agent above, Environment below) joined by an `.rs-out` wire down (the action) and an `.rs-back` wire up (reward and the new situation). Scores keep a plus or minus sign. Motion is off with reduced motion: walks and the chart fill land at once.

**Chest stage (lessons 3 and 4, `.maze-stage`):** the step slideshow of the maze stage with a stone room of three chests in place of the maze room (`games/maze/chest-view.js`, 4:3, `stage` fill): chests labelled Left, Middle and Right on pills, a lid that opens with a glow and a rising "+N" pill in gold, the explorer in front. The two `.ms-chip` labels carry a small key or coin icon (inline SVG, `currentColor`, 14px) before the count: Opened or Keys left, and Gold. Under the room `.ch-pad` is three columns that stay side by side at 390px, each an Open button (`.ch-col .btn`, 44px) over a `.ch-info` line in 12px mono: "Not opened yet" before the first open, then every payout ("Paid 6 then 18"), and from the ten-key scene on the opens and the estimate under the strip ("3 opens, estimate 5.0"). From the ten-key scene on, `.ch-strip` draws every payout as a dot on a 0 to 18 line with the average as a marker (`.ch-avg`) and, in the last scene, the true average as a second one (`.ch-true`), and `.ch-axis` labels it in 12px mono. A tap on a chest in the room opens it like its button. Next stays off while a scene's task is open. The write-up picture is `.ch-pic` under `#writeup`. Motion is off with reduced motion: the lid and the pill land at once. Lesson 4 uses the same room and pad: its `.ch-info` line reads "Opened 3 times, estimate 5.0", the chips read "Key 40 of 100" with the key icon and "100 rooms" and "100 keys each" in the last scene, and the pad (`.ch-pad[hidden]`) is hidden there. The last scene shows `.ch-grid`, 50 columns of 1px-gapped squares (one per room, `track` fill, `signal-fill` where the explorer ended with the wild chest as its best chest, so two strips of 100 squares), and the choice under the first strip is a `.seg` (`.ch-choice`: Never, 1 in 10, 1 in 2, Always, one line at 390px, no wrapping). The write-up picture of lesson 4 is four `.ch-bar` rows (64px label, a `signal-fill` bar 16px tall with a 6px radius, a mono 12px value).

**Maze stage (lessons 13 to 17, `.maze-stage`):** the lesson's own stage inside `#play` for lessons on Treasure Maze's room, all rules under `.maze-stage` with `.ms-` names and tokens only. `.ms-setup` is the bridge sentence from the lesson before, the idea card (`.ms-idea`: a `signal-fill` 1.5px border, 12px radius, 14px padding; `.ms-head` the term in 700, `.ms-eqline` its one line in mono 17px 700, then one plain note) and one line of intent (`.ms-so`). `.ms-box` is a `surface` card with a 12px radius holding the room canvas (`.ms-view`, 4:3, `stage` fill) with two mono `.ms-chip` labels top left and top right (two per lesson, set by the lesson: walks plus the start tile in lessons 13 and 14, tile 26 plus its value or best move in lesson 15, walks plus the best move at the start in lesson 16, the learner (Q-learning or SARSA) plus its falls in lesson 17; hidden while empty), a segmented row of mode buttons (`.seg`, a `track` trough, the open one filled `ink` with `bg` text and `aria-pressed`), the ask line (`.ms-ask`, 600), the move pad (`.ms-pad`, two columns, each button 48px tall with the tile arrow drawn in `currentColor` beside its word), the `.ms-say` line in a polite live region (at least four lines high so the page does not jump). Lessons 13 to 17 are the step slideshow kit (`.ms-box.ms-steps`): `.ms-work` holds one card at a time (`.ms-card`: `ink-2` 1px border, 12px radius, a mono `.ms-kicker` such as "Step 2 of 4" in `signal-text`, `.ms-head` title, a short body, `.ms-key` for a key sum, `.ms-sum` result last, under a rule; a `<details>` "Show the sums" holds the working tables, sits just above the result, and is folded on a phone and open at 861px and wider). `.ms-nav` holds Back (`.ms-back`, an outlined pill, disabled on the first card), the dots (`.ms-dots`: one 8px dot per step, `.ms-on` in `signal-fill`, with "2 of 4" beside them) and the orange pill (`.ms-next`, `signal-fill` with `signal-ink` text) that reads Start, Next, then Start again. Under 861px the column runs room, controls, card, so the controls sit right under the room; from 861px the box is two columns (room left, card right) at a fixed 560px, the card scrolling inside it and the controls under it. `.ms-say` is empty on these lessons unless the lesson speaks (the cart's live card), and an empty line takes no space. An equation on the idea card is `.ms-eq`: a flex row of four labelled parts (small `ink-2` label over a mono 22px 700 value) joined by =, + and ×, with a 1.5px `signal-fill` border in a card and no border inside the idea card. `.ms-now` is the one polite live line, "Step 2 of 4: title", hidden from sight, so the card itself is never read out; when Back turns off while it has focus, focus moves to Next. Buttons are disabled while the explorer walks, Back and Next included. Motion is off with reduced motion: a walk lands at once.

**Temple stage (lessons 1, 2 and 5 to 12, `.st-root`):** one dark box in both themes, rules in `assets/stage.css` with `st-` names, tokens declared on `.st-root`: `--night` #07080d, `--glass` rgba(16,16,24,.78), `--hair` rgba(255,255,255,.14), `--parch` #f4ecdc, `--parch-2` #c9c0ae, `--gold` #ffcf5a (wins, the current scene), `--ember` #ff8a6b (pits, losses). Above the box, `.st-trail` shows six temple places as dots (past and here filled; names beside them from 861px, the current one always). `.st-box` is 12px radius, 620 to 720px tall on a phone and 540 to 680px from 861px, holding the room canvas, `.st-top` (`.st-segs` scene bar, two mono 12px `.st-chip` labels, the Room/Map switch `.st-vs` when the lesson has a map, and the 44px sound button `.st-snd`), the result sheet, the bottom bar and the opening card. The opening card (`.st-intro`) is a gold mono kicker, a 22px title, three rule rows with icons and a Step inside button beside Watch instead. The bottom bar (`.st-bot`) holds the scene caption (`.st-cap`: mono kicker "Scene k of N", 22px title, a 14px task), the scene controls (`.st-ctl`, `.st-b.st-act` parchment pills) and Back, Next (`.st-go`, `signal-fill`) or Watch instead (`.st-nav`). Buttons are `.st-b`: pills 48px tall, icon-only squares (`.st-sq`, label `.st-lb` hidden) under 861px. The result sheet (`.st-sheet`) is glass over the room: at the bottom with a fold button on a phone, a 372px column at the right from 861px; it holds the tale, a table (winning row `.st-win` in gold), a mono `.st-line` and a bold `.st-sum`. A switch of two or more choices is `.st-seg`, a pill group of `.st-b` buttons with `aria-pressed`; the pressed one is parchment on `--night` and the others stay glass (lesson 6's discount). Rule cards (`.st-rules`, lesson 9) are a grid of 6px gap whose cards are 12px radius with a 1px `--hair` border and 8px 10px padding; each card's label is `b` in mono 12px uppercase `--gold`. Lesson 9 also writes the odds on the tiles themselves ("8 in 10", "1 in 10") through the room view's tile labels, and lessons 10 to 12 write values on them. A tile that has an arrow and a number draws the arrow at 55% size above the number (the number sits lower, and smaller on the flat map), so both stay readable at 390px. The equation of lesson 10 is `.st-bell`: a flex row of parts (a `--hair` 1px border, 12px radius, 8px 6px padding; a mono 12px `small` label over a mono 17px 700 value, the first part bordered and valued in `--gold`) joined by `i` signs (=, +, ×) in mono 14px 700 `--parch-2`; under 861px the parts take 3px side padding and tighter label spacing so four parts and three signs fit 390px. Floating gains (`.st-fl`, gold plus, ember minus) rise over the tile; a loss shakes the box (`.st-shake`). Sound is made in code and starts muted-off until the first tap; the switch is remembered. Motion is off with reduced motion: no shake, floats appear and stay static.

**Cart stage (lessons 18 and 19, `.maze-stage.cart-stage`):** the step slideshow of the maze stage on the cart and pole, with the maze's `.ms-` rules reused for the setup, idea card, card, tables, Back and Next, dots and the `.ms-say` line, and tokens only. The rules the cart adds sit under `.cart-stage` with `.cs-` names. `.cs-seen` is the cart and its curve pinned at the top of the box (`position: sticky`, `top: 0`, `surface` fill, so the Train button and the curve are on screen together on a phone; the site header does not stick); `.cs-room` is the canvas at 16 by 9, drawn with the game's own `drawStage` and the page's colour tokens, inside `.ms-view` with the two `.ms-chip` labels. `.cs-curve` is a 300 by 96 SVG of seconds per try: the axis in `line`, the running curve `.cs-now` in `signal` 2px, earlier curves `.cs-old` in `ink-2` 1px at half strength, mono 12px labels in `ink-2`, and a 14px `ink-2` caption above it. `.cs-sw` (also `.opts`) is the two-column grid of setting buttons, four across at 861px and wider (the open one filled `ink` with `bg` text and `aria-pressed`, 14px); lesson 19 uses the same row for its two switches, whose text reads "Memory: off" and "Frozen copy: off" and flips to "on" when pressed. `.cs-note` is a 14px `ink-2` line. `.cs-scroll` holds the live card's results table (`.cs-score`, `ms-table` with a 600 column head and no-wrap cells) and scrolls sideways inside the card when it is wider. Table cells here are plain words and counts, not typeset sums. Training replays a recording and with reduced motion a try lands at once.

**Typeset sums (`math`, inside `.calc`, `.ms-table` or a paragraph):** a sum marked `data-math` in a write-up is built into MathML, so numbers use the maths font at 17px, the minus is a true minus sign and multiplication is the multiplication sign. A sum sits in the right-hand cell of a `.calc` or `.ms-table` row, after a plain-sentence row header; it never carries its own colour.

### (i) buttons
A 28px round, transparent icon button (a 40 by 44px tap area around it, so it does not cover buttons in the 8px gaps beside it) beside a heading or readout label; it toggles a short explanation in a track-coloured 8px box (stage-2 on the stage). An opened readout explanation spans the full row.

### Code block and other-games lead
- **Code block (`pre.code`, lesson write-ups):** read-only Python on the `stage` plane in `stage-ink`, 500 14px mono at 1.6, 12px radius, 14px 16px padding; long lines scroll inside the block, never the page. Colours come from `--code-*` tokens, each at 4.5:1 or better on `stage`: keywords `signal`, strings amber, numbers ice blue, calls soft green, comments `stage-dim` in italics. The generator adds the spans, no script runs.
- **Key terms (`table.terms`):** plain hairline rows with no card, two columns (term in 17px 800 weight over its 14px `ink-2` meaning, then what it is in this lesson). At 860px and below each row stacks and the second cell takes an uppercase "In this lesson" label.
- **In code fold (`details.incode`):** a surface card with a 52px summary holding the h3, a `signal-text` chevron that points down closed and up open, a 2px `signal-text` focus ring, and the code block flush below; the chevron's turn stops under reduced motion.
- **Maze stage motion and keys:** the line under the room (`.ms-say`) fades in over .25s when its text changes, the room (`.ms-view`) gets one gold ring pulse when a walk ends on the treasure, and on a stage with a `[data-a]` pad the four arrow keys press the matching pad button while focus is inside the stage, with "You can also use the arrow keys." shown at 861px and wider only. Reduced motion turns both animations off.
- **Other-games lead (`.wild-lead`):** one `ink-2` line under the "Same idea in other games" heading, before its list of game cards.

### Switch, brief, lesson
- **Switch:** a white pill holding pill links; the current one is ink-filled. Watch is hidden until the game has a video.
- **Brief:** a definition list in three columns between hairlines, uppercase labels over 15px text.
- **Lesson (`moral`):** a band between hairlines: a small "The lesson" line, the lesson in 800 headline type with its last clause in `signal-text`, and a default button to the write-up.

### Watch and read, video facade
On a lesson page the facade has a white 76px play disc with a `stage` triangle, and at 861px and wider the thumbnail opens a native `<dialog>` (Esc, a Close button or a click on the backdrop closes it, and closing removes the iframe); below 861px the player replaces the thumbnail in place. There is no duration badge. Nothing is requested from YouTube before the click.

A two-column pair: "Watch it learn" with the video, and "How it works" with a primary button. Without a video only the read column shows, full width. The facade (`assets/video.js`) is a 16:9 rounded box with the YouTube thumbnail, a 76px orange play disc and a dark pill label "Watch: how it learns"; a click swaps in the iframe.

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
