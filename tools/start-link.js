// Makes the one-time link that puts a first saved record on the phone: node tools/start-link.js <gym-log json file> [date]
// The record travels after the "#" of the link, which the website never receives; nothing is published. The page adds it once and cleans the address.
'use strict';
const fs = require('fs'), f = process.argv[2], date = process.argv[3] || '';
if (!f) { console.error('Usage: node tools/start-link.js <gym-log json file> [YYYY-MM-DD of the session to open]'); process.exit(2); }
const j = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
if (j.app !== 'gym-log' || !Array.isArray(j.sessions)) { console.error('Not a Gym log file: ' + f); process.exit(1); }
const b = Buffer.from(JSON.stringify(j), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
console.log('https://omarrenga.github.io/gym-log/gym-session.html' + (date ? '?d=' + date : '') + '#start=' + b);
