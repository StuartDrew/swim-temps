import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' });
for (const u of ['https://wavenet.cefas.co.uk/details/364/EXT','https://wavenet.cefas.co.uk/details/SIZEWELDWR/INT','https://coastalmonitoring.org/realtimedata_new/?chart=125']) {
  const p = await b.newPage();
  p.on('response', async r => { const t = r.request().resourceType(); if (t!=='xhr'&&t!=='fetch') return; const h = await r.allHeaders(); let s=''; try{s=(await r.text()).slice(0,500)}catch{} console.log('REQ', r.request().method(), r.status(), r.url(), '| ACAO', h['access-control-allow-origin'], '|', s.replace(/\s+/g,' ')); });
  await p.goto(u); await p.waitForTimeout(12000); await p.close();
}
await b.close();
