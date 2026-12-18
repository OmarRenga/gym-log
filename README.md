# Gym log

A small workout log for the phone. It runs entirely in the browser and keeps everything on the phone (no account, no server, no tracking).
"Send to PC" shares a JSON file that the owner's own desktop app reads.

Open it, then add it to the home screen (iPhone: Share > Add to Home Screen; Android: Chrome menu > Add to Home screen).

Front page (`index.html`, `app.js`): opens today's session of the training programme; History lists every workout, old and new.
Session page (`gym-session.html`) with the programme (`gym-plan.js`) and the pre-fill (`gym-fill.js`): every number arrives filled, one press confirms an exercise, any number can be edited.

Tests: `node tests/fold.test.js` (the version card folds to one line after a pick, 390x844), `node tests/top.test.js` (iPhone size with a 47 px notch inset: pinned line and Gym log home), `node tests/fill.test.js` (the rules) and `node tests/page.test.js` (headless browser; needs puppeteer-core and Chrome, see the top of the file).

Programme details (17/12/2026): incline dumbbell press and split squats (12 kg slam ball, then one dumbbell) follow the programme's section 13.5; the dumbbell step (5 kg per dumbbell) is a setting on the session page; Mondays ask body weight, waist and resting heart rate once (blank, last values shown, never change a weight); "Done" on a blank weight is refused with a visible line. `gym-plan.js` is the same file the PC app uses (built by the PC app's `tools/gym-plan.js` from the programme). No personal record is kept in this repository: the first saved record travels in a one-time link made by `tools/start-link.js`.

Release gate (18/12/2026): before a push counts as "on the phone", run `node tools/gym-update-check.js`. It installs the November copy (commit c379dde) in a hidden Chrome, swaps in these files, and fails loudly (exit 1) unless that installed copy shows the new version on its first open. A new sw.js takes over, reloads open pages, and fetches pages network-first; keep that when changing sw.js, and change the cache name (gym-log-vN) with every release.
