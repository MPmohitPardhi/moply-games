# WOODLOCK test report (5 Dec 2026)

Environment: headless Chromium (Playwright) on Linux, served over local HTTP. Phone and tablet sizes were emulated.

## Passed
- `node tools/validate.js`: 180/180 puzzles pass structure checks, replay their stored solution and have no exact or mirrored duplicate
  (100 classic, 20 challenge, 60 daily).
- `python3 tools/e2e.py`: 46/46 checks. Names below follow the brief's test list.
  - Gameplay: selection, movement, occupied and covered holes, release, hidden holes, undo, hint, extra hole, hammer, restart.
  - Levels: all load and validate; levels 1, 12, 30, 65 and 100 were completed by clicking; the others were verified by replay in the rules engine.
  - Progression: stars, coins, best moves, unlocking, refresh, resume, corrupt-save recovery, daily, challenge (move and time limit), endless (stages 1-30 generate).
  - Audio: no start before a click, all effects and the music scheduler run without errors, volume and mute settings persist.
  - Detail page: limited preview, Play Now, fullscreen button, exit button, no reload.
  - Layouts: 1920x1080, 1366x768, 820x1180, 360x640, 320x568, 740x360, 326x436.

## Not tested
- Your homepage card, routing, back link and suggested-game navigation (site not available).
- Listening to the sound and music (checked only for errors).
- Escape key leaving fullscreen (the browser handles it; headless tests cannot press it meaningfully).
- Safari, Firefox, real phones and tablets, haptics, the iPhone fullscreen fallback.
- Frame rate on real hardware (60 fps was measured in headless Chromium only).
- Falling-plank motion was not judged by eye frame by frame.

## Known differences from the brief
- Levels are produced by a seeded generator, filtered by a solver and ranked automatically. They are not handcrafted or play-tested by a person.
- Move targets are the best solution the search found, not proven minimums.
- A plank with one screw left stays still; it does not swing. Falling planks bounce at the board edge but do not collide with each other.
- Textures are drawn in code, so there is no separate assets folder.
- "Suggested Games" lists Super Hop only, the one other game known from your catalogue entry.
- The visual reference screenshot was not received; the look follows the written colours and description.

## Difficulty update
Classic, Challenge and Daily levels were rebuilt on a rising curve. "Unplanned-play failure" is how often a simulated
player who never plans ahead gets stuck: 0% (levels 1-2), 15% (3-10), 24% (11-20), 31% (21-35), 49% (36-50),
68% (51-70), 91% (71-90), 100% (91-100). This is a simulation, not testing with people.
Beginner levels 3-10 now use 3 or more planks, which is more than the original brief's 1-2.
Endless mode also ramps faster; its boards are not tuned by this measure.
