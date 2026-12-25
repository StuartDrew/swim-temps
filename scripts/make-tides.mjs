// Makes site/tides.json: high and low waters at Cromer and Lowestoft from harmonic constants.
// Run: npm install @neaps/tide-database @neaps/tide-predictor && node scripts/make-tides.mjs
import { writeFile } from 'node:fs/promises';
import { stationsById } from '@neaps/tide-database';
import { createTidePredictor } from '@neaps/tide-predictor';
const start = Date.UTC(2026, 11, 1), end = Date.UTC(2032, 0, 3), out = { start, note: 'First tide is high if h is 1, then they alternate. d is minutes between tides, base 36.' };
for (const [k, id] of [['C', 'ticon/cromer-cro-gbr-bodc'], ['L', 'ticon/lowestoft-low-gbr-bodc']]) {
  const e = createTidePredictor(stationsById.get(id).harmonic_constituents).getExtremesPrediction({ start: new Date(start), end: new Date(end) });
  let last = start; const d = [];
  e.forEach((x, i) => { if (i && x.high === e[i - 1].high) throw Error('tides do not alternate at ' + x.time); const m = Math.round((+x.time - last) / 6e4); d.push(m.toString(36)); last += m * 6e4; });
  out[k] = { h: e[0].high ? 1 : 0, d: d.join(' ') }; console.log(k, e.length, e.at(-1).time.toISOString());
}
await writeFile(new URL('../site/tides.json', import.meta.url), JSON.stringify(out));
