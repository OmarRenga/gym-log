// Draws the dumbbell icon as SVG by program and renders the PNG sizes with headless Chrome. Run: node tools/make-icons.js
// Colours are the app's own: dark purple #3B1F4D (theme colour), lilac #C4B0EA (its dark-mode accent), cream #F5F0E1 (its accent ink).
'use strict';
const fs = require('fs'), path = require('path');
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const puppeteer = require(path.join(PUP, 'puppeteer-core')), OUT = path.join(__dirname, '..');
const BG = '#3B1F4D', LILAC = '#C4B0EA', CREAM = '#F5F0E1';
function svg(scale, round) {   // 512 box; the dumbbell lies at 45 degrees; scale shrinks it for the maskable safe zone
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512"' + (round ? ' rx="104"' : '') + ' fill="' + BG + '"/>' +
    '<g transform="translate(256 256) scale(' + scale + ') rotate(-45) translate(-256 -256)">' +
    '<rect x="140" y="232" width="232" height="48" rx="10" fill="' + CREAM + '"/>' +
    '<rect x="108" y="150" width="56" height="212" rx="16" fill="' + LILAC + '"/><rect x="348" y="150" width="56" height="212" rx="16" fill="' + LILAC + '"/>' +
    '<rect x="64" y="186" width="42" height="140" rx="13" fill="' + LILAC + '"/><rect x="406" y="186" width="42" height="140" rx="13" fill="' + LILAC + '"/></g></svg>';
}
(async () => {
  const jobs = [['icon-dumbbell-180.png', 180, 1], ['icon-dumbbell-192.png', 192, 1], ['icon-dumbbell-512.png', 512, 1], ['icon-dumbbell-maskable-512.png', 512, 0.78], ['icon-dumbbell-32.png', 32, 1]];
  fs.writeFileSync(path.join(OUT, 'icon-dumbbell.svg'), svg(1, true) + '\n');
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--window-position=-32000,-32000'] });
  try { for (const [name, px, sc] of jobs) { const p = await b.newPage(); await p.setViewport({ width: px, height: px, deviceScaleFactor: 1 });
      await p.setContent('<body style="margin:0;background:' + BG + '"><div style="width:' + px + 'px;height:' + px + 'px">' + svg(sc, false).replace('width="512" height="512"', 'width="' + px + '" height="' + px + '"') + '</div></body>');
      await p.screenshot({ path: path.join(OUT, name), clip: { x: 0, y: 0, width: px, height: px } }); await p.close(); console.log('wrote ' + name); } } finally { await b.close(); }
})();
