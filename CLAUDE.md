# CLAUDE.md

Night Shift: a Cookie-Clicker-style idle game (owner's request), themed as an office cleaning robot. Plain ES modules, no build step, no dependencies; GitHub Pages serves the repo root from `main` (`.nojekyll`). It must stay an original game: own names, numbers, art and twists (day/night clock, office chat, sticky-note passwords), never copy Cookie Clicker's content.

## Layout
- `js/data.js`: all content and numbers: `BUILDINGS` (cost ×1.15 each), generated `UPGRADES` (Mk 2..10 per building at `MK_AT` counts, click, Overtime, day/night, sticky-note, intern synergy), `NOTE_EFFECTS`, `PERKS` (prestige), `COMPANIES`, generated `ACHIEVEMENTS` (+1% each), `CHAT` (office chat lines, `when` gates).
- `js/game.js`: state `S`, `mods()` (rebuilt on demand from upgrades, perks, achievements, unspent firmware +2% each, buffs, time of day), `cps()`, `clickValue()`, `tick()`, purchases, `clickNote()`, `reboot()` (firmware = floor((earned/1e9)^0.33)), `catchUp()` (offline: base cps × time × 0.5, max 8 h), save/sanitize. No DOM. `S` is a live export: read `G.S`, never cache it (reboot/import/wipe replace it).
- `js/ui.js`: panels rebuilt only when their signature changes; values and button states update through bindings (`V`, `EN`, `CL`). Also How to play text, toasts, the sticky note element.
- `js/scene.js`: the clickable pixel-art scene (owner asked for detailed side-view pixel art like a lakeside farm idle game, with purchases changing the scene). Drawn at 384×168 and scaled with crisp pixels; static layers (mountains, forest, meadow, bank, tree) are pre-rendered once; per frame: banded sky by hour (`KEYS` palette, redrawn only when it changes), clouds, props, a `source-atop` darkness/warm tint for the time of day, then `light()` rects that glow through the dark, then a rippling lake reflection. Each building type adds something in `drawProps`/`drawGround`/`drawSkyThings` (office floors grow with total buildings). Own art only: never trace or copy the reference game.
- HUD boards (credits, day bar, per click) are DOM overlays on the scene (`.hud`, Pixelify Sans font from Google Fonts).
- `js/boss.js`: boss-key spreadsheet (Esc / backtick). `js/main.js`: boot, 100 ms dt-based sim (gaps > 5 min go through `catchUp`), render every ~80 ms, click delegation on `data-a`/`data-v`.

## Rules
- Save key `night-shift-save-1`; new fields go in `fresh()` (sanitize merges onto it). Plain words in the UI, no jargon (the owner dropped the previous game, Mycelium, for being confusing).
- Pacing (`node tools/sim.mjs 12 5 0.6`): new buildings at ~0:39, 2m, 11m, 23m, 41m, 1h, 1.5h, 3h, 5.7h, 11h; 1T earned ~7h (≈10 firmware); a second company with a few perks is ~30% faster. Re-run after changing numbers.
- Tests: `python3 -m http.server 8766` then `node tools/browser-test.cjs`. Reloads save on `pagehide`, so offline tests use a fresh browser context. The sticky note wobbles, so Playwright clicks it with `force: true`.
