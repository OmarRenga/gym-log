# Gym log

A small workout log for the phone. It runs entirely in the browser and keeps everything on the phone (no account, no server, no tracking).
"Send to PC" shares a JSON file that the owner's own desktop app reads.

Open it, then add it to the home screen (iPhone: Share > Add to Home Screen; Android: Chrome menu > Add to Home screen).

Front page (`index.html`, `app.js`): opens today's session of the training programme; History lists every workout, old and new.
Session page (`gym-session.html`) with the programme (`gym-plan.js`) and the pre-fill (`gym-fill.js`): every number arrives filled, one press confirms an exercise, any number can be edited.

Tests: `node tests/fill.test.js` (the rules) and `node tests/page.test.js` (headless browser; needs puppeteer-core and Chrome, see the top of the file).
