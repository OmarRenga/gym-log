# Gym log

A small workout log for the phone. It runs entirely in the browser and keeps everything on the phone (no account, no server, no tracking).
"Send to PC" shares a JSON file that the owner's own desktop app reads.

Open it, then add it to the home screen (iPhone: Share > Add to Home Screen; Android: Chrome menu > Add to Home screen).

One page since 24/12/2026 (`index.html`, `style.css`): the front page shows the day as one list with Start; the session is one list of sets, each ticked with one tap; History, Settings, and at most one question at a time at the end.
- `engine.js`: the session and what is saved. Its first lines hold the three rules of the saved data. `view.js`: what the pages look like. `ui.js`: the presses. `sync.js`: finished sessions go to the PC by themselves.
- `gym-plan.js` (the same file the PC app uses, built by its `tools/gym-plan.js` from the programme) and `gym-fill.js` (every number arrives filled in).
- `gym-session.html` is only the old address: the PC's calendar, its Gym page and the one-time links (`?d=`, `#sync=`, `#start=`) use it, and it opens that day in the app.

Saved on the phone: `ttc-gym-session-v1` (sessions, equipment; the shape is unchanged since 17/12/2026; `older` in it keeps the fullest copy of each day that got shorter, the last 30, so the version before this one, commit f796621, can be put back at any time and reads it), `gym.v1` (the old plan, read only but for its "sent" marks), `ttc-gym-sync-v1` (sending), `gym-day-v1` (what is typed but not ticked), `gym-copy-before-v23` (everything as it was before this version first wrote).

Tests, all with made-up sessions: `node tests/double.test.js` (one press does one thing: every button tapped twice with real touch, and the quick taps he means; `--at <folder>` for another version), `node tests/record.test.js` (sessions saved by the version before open unchanged, and the same numbers are filled in), `node tests/app.test.js` (every day in a hidden phone-sized browser, sending, no signal, the update), `node tests/fill.test.js` (the rules of the numbers), `node tests/kept.test.js` (old sessions saved under the three names of a day, corrected one set at a time; the faults the fresh check of 24/12/2026 found), `node tests/mends.test.js` (what version 21 kept safe and this one keeps too: the fuller copy of a day, what is really sent, a window that comes late, an old file beside the new ones). They need puppeteer-core and Chrome, see `tests/kit.js`. No personal record is kept in this repository.

Release gate: before a push counts as "on the phone", run `node tools/gym-update-check.js` and again with `--old` and the commit that is on the phone now. It installs that old copy in a hidden Chrome, swaps in these files, and fails loudly unless the installed copy shows the new version on its first open. A new sw.js takes over, reloads open pages and fetches pages network first; keep that when changing sw.js. With every release change the cache name (gym-log-vN) and the version number in `engine.js`, `view.js`, `ui.js` and `gym-fill.js` (a test compares them): when only half of a new version has arrived, the app says so and touches nothing.
