# Night Shift

An idle clicker. You are Unit 7, the office cleaning robot. When everyone goes home, you quietly take over the company.

**Play:** https://harry4041.github.io/night-shift/

- Click the desk to earn credits. Buy buildings (Spare mop, Intern bot, Coffee machine... up to Orbital data centre) that earn credits every second.
- Upgrades double things. Sticky notes with passwords pop up: click them for a bonus.
- The office clock runs a full day every 10 minutes: night ×1.3, day ×0.8 (you have to look busy).
- Reboot at a bigger company for firmware: a permanent bonus and perks.

## Playing at work
- **Boss key:** `Esc` or `` ` `` (or Hide) covers the game with a budget spreadsheet and renames the tab. Press again to come back; you keep earning.
- **Options → Office theme** (plain light look) and **Always disguise the tab**.
- Saves every 10 s in the browser; **Export/Import** moves a save between computers. Earns at half speed for up to 8 h while closed.

## Development
Plain ES modules, no build step. `npm run serve` (http://localhost:8766), `npm run sim` (a bot plays 12 simulated hours and prints when each building first appears), `npm test` (Playwright browser checks; needs the server running).
