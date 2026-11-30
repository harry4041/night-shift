# Lantern Lake

A cosy idle clicker. You take over the old fishing hut on a mountain lake and grow it into the cosiest village in the valley.

**Play:** https://harry4041.github.io/night-shift/ (the repo still has its old name)

- Click the lake to cast your line and earn coins. Buy buildings (Fishing rods, Rowboats, a Jetty, Smokehouse, Bakery, Inn, Market, Watermill, Lighthouse, Ferry, Lantern festival, Town hall, Railway, Castle) that earn coins every second. Every one appears in the cel-shaded pixel-art scene.
- Upgrades double things. A golden fish jumps out of the lake now and then: click it for a bonus.
- A full day passes every 10 minutes: busy days ×1.2, quiet nights ×0.8, lit windows, lanterns and fireflies after dark.
- Found a new village further down the valley for heritage: a permanent bonus and perks.

## Playing at work
- **Boss key:** `Esc` or `` ` `` (or Hide) covers the game with a budget spreadsheet and renames the tab. Press again to come back; you keep earning.
- **Options → Office theme** (plain light page) and **Always disguise the tab**.
- Saves every 10 s in the browser; **Export/Import** moves a save between computers. Earns at half speed for up to 8 h while closed.

## Development
Plain ES modules, no build step. `npm run serve` (http://localhost:8766), `npm run sim` (a bot plays 12 simulated hours and prints when each building first appears), `npm test` (Playwright browser checks; needs the server running).
