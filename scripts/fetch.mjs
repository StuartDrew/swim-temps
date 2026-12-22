// Reads the latest sea temperatures and writes site/readings.json.
// A buoy that is missing or gives an odd value keeps its last good reading.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const FILE = new URL('../site/readings.json', import.meta.url);
const WAVENET = 'https://wavenet.cefas.co.uk/text-summary';
const FELIXSTOWE = 'https://coastalmonitoring.org/realtimedata/?chart=125&tab=waves';
const BUOYS = {
  north: '/details/359/EXT', blak: '/details/362/EXT', happ: '/details/365/EXT', lowe: '/details/364/EXT',
  sout: '/details/STHWOLDWN/INT', size: '/details/SIZEWELDWR/INT',
};

const number = s => { const m = /(-?\d+(?:\.\d+)?)\s*$/.exec((s ?? '').trim()); return m ? +m[1] : null; };
const time = s => { const m = /(\d\d)[/-](\d\d)[/-](\d{4})\s+(\d\d):(\d\d)/.exec(s ?? ''); return m ? `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}Z` : null; };

const old = JSON.parse(await readFile(FILE, 'utf8'));
const next = structuredClone(old);
const problems = [];

function accept(key, t, at) {
  const age = Date.now() - new Date(at), prev = old[key];
  if (t === null || at === null || !(age > -36e5)) return problems.push(`${key}: no usable reading`);
  if (t < -2 || t > 28) return problems.push(`${key}: ${t} is out of range`);
  if (new Date(at) < new Date(prev.at)) return;
  if (new Date(at) - new Date(prev.at) < 864e5 && Math.abs(t - prev.t) > 4) return problems.push(`${key}: jumped from ${prev.t} to ${t}`);
  next[key] = { t, at };
  console.log(key, t, at);
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  const page = await browser.newPage();
  try {
    await page.goto(WAVENET, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector(`a[href="${BUOYS.sout}"]`, { state: 'attached', timeout: 60000 });
    for (const [key, href] of Object.entries(BUOYS)) {
      const link = page.locator(`tr a[href="${href}"]`).first();
      const cells = await link.evaluate(a => [...a.closest('tr').cells].map(c => c.textContent), null, { timeout: 15000 }).catch(() => []);
      accept(key, number(cells.at(-1)), time(cells.join(' ')));
    }
  } catch (e) { problems.push('WaveNet: ' + e.message.split('\n')[0]); }
  try {
    await page.goto(FELIXSTOWE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const row = await page.evaluate(() => {
      for (const t of document.querySelectorAll('table')) {
        const i = [...(t.rows[0]?.cells ?? [])].findIndex(c => /Sea Temp/i.test(c.textContent));
        if (i >= 0 && t.rows[1]) return { t: t.rows[1].cells[i]?.textContent, at: t.rows[1].cells[0].textContent };
      }
      return {};
    });
    accept('feli', number(row.t), time(row.at));
  } catch (e) { problems.push('Felixstowe: ' + e.message.split('\n')[0]); }
} finally { await browser.close(); }

await writeFile(FILE, JSON.stringify(next, null, 1) + '\n');
problems.forEach(p => console.log('::warning::' + p));
// Only fail (GitHub then emails you) when a whole site gave nothing, not for one quiet buoy.
const stale = k => Date.now() - new Date(next[k].at) > 6 * 36e5;
if (Object.keys(BUOYS).every(stale)) process.exitCode = 1;
