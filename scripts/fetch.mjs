// Reads recent sea temperatures and writes site/readings.json.
// Each buoy has its newest reading (t, at) and four days of history (h).
// A buoy that can't be read keeps what it had.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const FILE = new URL('../site/readings.json', import.meta.url);
const WAVENET = 'https://wavenet.cefas.co.uk';
const FELIXSTOWE = 'https://coastalmonitoring.org/realtimedata/?chart=125&tab=waves';
const BUOYS = {
  north: '/details/359/EXT', blak: '/details/362/EXT', happ: '/details/365/EXT', lowe: '/details/364/EXT',
  sout: '/details/STHWOLDWN/INT', size: '/details/SIZEWELDWR/INT',
};
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec';

const number = s => { const m = /(-?\d+(?:\.\d+)?)\s*$/.exec((s ?? '').trim()); return m ? +m[1] : null; };
function time(s) {
  let m = /(\d\d)-([A-Z][a-z]{2})-(\d\d)\s+(\d\d):(\d\d)/.exec(s ?? '');          // 22-Dec-26 17:02
  if (m) return `20${m[3]}-${String(MONTHS.indexOf(m[2]) / 3 + 1).padStart(2, '0')}-${m[1]}T${m[4]}:${m[5]}Z`;
  m = /(\d\d)-(\d\d)-(\d{4})\s+(\d\d):(\d\d)/.exec(s ?? '');                       // 22-12-2026 17:30
  return m ? `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}Z` : null;
}
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

const data = JSON.parse(await readFile(FILE, 'utf8'));
const problems = [];

function merge(key, rows) {
  const now = Date.now(), old = data[key];
  const seen = new Map((old.h ?? [[old.at, old.t]]).map(r => [r[0], r[1]]));
  let good = 0;
  for (const [timeText, tempText] of rows) {
    const at = time(timeText), t = number(tempText);
    if (at && t !== null && t >= -2 && t <= 28 && new Date(at) - now < 6e5) { seen.set(at, t); good++; }
  }
  if (!good) return problems.push(`${key}: no usable readings`);
  let h = [...seen].filter(r => now - new Date(r[0]) < 4 * 864e5).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  // Drop spikes: anything more than 2.5 degrees from the readings around it.
  h = h.filter((r, i) => Math.abs(r[1] - median(h.slice(Math.max(0, i - 4), i + 5).map(x => x[1]))) <= 2.5);
  if (!h.length) return problems.push(`${key}: nothing recent`);
  data[key] = { t: h[0][1], at: h[0][0], h };
  console.log(key, h[0][1], h[0][0], `${h.length} readings`);
}

// Every row of the biggest table that has a sea temperature column, as [time, temperature] text.
const readTable = () => {
  let best = [];
  for (const table of document.querySelectorAll('table')) {
    const i = [...(table.rows[0]?.cells ?? [])].findIndex(c => /Sea temp/i.test(c.textContent));
    if (i < 0) continue;
    const rows = [...table.rows].slice(1).map(r => [r.cells[0]?.textContent, r.cells[i]?.textContent]);
    if (rows.length > best.length) best = rows;
  }
  return best;
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
let wavenet = 0;
try {
  for (const [key, path] of [...Object.entries(BUOYS), ['feli', '']]) {
    const page = await browser.newPage();
    try {
      await page.goto(path ? WAVENET + path : FELIXSTOWE, { waitUntil: 'domcontentloaded', timeout: 60000 });
      if (path) await page.waitForFunction(() => /\d\d-[A-Z][a-z]{2}-\d\d\s+\d\d:\d\d/.test(document.querySelector('[role=tabpanel] table, .tab-pane table')?.textContent ?? ''), null, { timeout: 25000 }).catch(() => {});
      const before = problems.length;
      merge(key, await page.evaluate(readTable));
      if (path && problems.length === before) wavenet++;
    } catch (e) { problems.push(`${key}: ${e.message.split('\n')[0]}`); }
    await page.close();
  }
} finally { await browser.close(); }

await writeFile(FILE, '{\n' + Object.entries(data).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n');
problems.forEach(p => console.log('::warning::' + p));
// Only fail (GitHub then emails you) when every WaveNet buoy came back empty.
if (!wavenet) process.exitCode = 1;
