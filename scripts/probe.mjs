import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage();
await p.goto('https://stuartdrew.github.io/swim-temps/');
for (const u of ['364/EXT','STHWOLDWN/INT']) console.log('CORS', u, await p.evaluate(async u => { try { const r = await fetch('https://wavenet-api.cefas.co.uk/api/Detail/Results/'+u+'?showForecast=false'); const j = await r.json(); return 'OK '+j.length+' '+j[0].timestamp } catch (e) { return 'BLOCKED '+e.message } }, u));
await b.close();
