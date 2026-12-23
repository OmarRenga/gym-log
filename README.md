# Gym log

A small workout log for the phone. It runs entirely in the browser and keeps everything on the phone (no account, no server, no tracking).
"Send to PC" shares a JSON file that the owner's own desktop app reads.

Open it, then add it to the home screen (iPhone: Share > Add to Home Screen; Android: Chrome menu > Add to Home screen).

One page since 24/12/2026 (`index.html`, `style.css`): the front page shows the day as one list with Start; the session is one list of sets, each ticked with one tap; History, Settings, and at most one question at a time at the end.
- `engine.js`: the session and what is saved. Its first lines hold the three rules of the saved data. `view.js`: what the pages look like. `ui.js`: the presses. `sync.js`: finished sessions go to the PC by themselves.
- `days.js`: his own days, exercises and times (v20). Nothing saved = the programme of 16/12/2026. Every change can be taken back, also after the app was closed; a session that is done keeps the plan of its own day. `edit.js`: the pages for it ("My days", "Change this day", choosing, making one).
- `exercises.js`: the exercises to choose from, made by `node tools/make-exercises.js` from `tools/exercise-list.txt` (change that file; the rule for the lower-back mark is at its top). Names from the Free Exercise DB, public domain; no pictures.
- A day of the programme on another weekday gets the programme's numbers for its own weekday of that week (`fillFor` in `engine.js`). His own exercises are saved with a key that starts with `x-`, so they never move the programme's weights.
- `gym-plan.js` (the same file the PC app uses, built by its `tools/gym-plan.js` from the programme) and `gym-fill.js` (every number arrives filled in).
- `gym-session.html` is only the old address: the PC's calendar, its Gym page and the one-time links (`?d=`, `#sync=`, `#start=`) use it, and it opens that day in the app.

Saved on the phone: `ttc-gym-session-v1` (sessions, equipment; the shape is unchanged since 17/12/2026, so the version before this one, commit b4b43d4, can be put back at any time and reads it), `gym.v1` (the old plan, read only but for its "sent" marks), `ttc-gym-sync-v1` (sending), `gym-day-v1` (what is typed but not ticked), `gym-copy-before-v19` (everything as it was before version 19 first wrote), `gym-plan-mine-v1` (his days, his exercises, the changes that can be taken back).

Tests, all with made-up sessions: `node tests/record.test.js` (sessions saved by the version before open unchanged, and the same numbers are filled in), `node tests/app.test.js` (every day in a hidden phone-sized browser, sending, no signal, the update), `node tests/fill.test.js` (the rules of the numbers), `node tests/kept.test.js` (old sessions saved under the three names of a day, corrected one set at a time; the faults the fresh check of 24/12/2026 found). `node tests/days.test.js` (his days without a browser: twelve weeks on other weekdays give the programme's numbers, 2,000 random changes, updates, damage), `node tests/edit.test.js` (the same by pressing, light, dark, small phone). They need puppeteer-core and Chrome, see `tests/kit.js`. No personal record is kept in this repository.

Release gate: before a push counts as "on the phone", run `node tools/gym-update-check.js` and again with `--old b4b43d4`. It installs that old copy in a hidden Chrome, swaps in these files, and fails loudly unless the installed copy shows the new version on its first open. A new sw.js takes over, reloads open pages and fetches pages network first; keep that when changing sw.js. With every release change the cache name (gym-log-vN) and the version number in `engine.js`, `view.js` and `ui.js` (a test compares them): when only half of a new version has arrived, the app says so and touches nothing.
