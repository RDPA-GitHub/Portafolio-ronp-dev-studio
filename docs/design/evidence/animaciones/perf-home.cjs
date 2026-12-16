const { chromium } = require('playwright-core');
(async () => {
  const base = process.argv[2]; const runs = 5; const out = [];
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  for (const cpu of [1, 4]) for (let i = 0; i < runs; i++) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await p.addInitScript(() => { window.__lcp = 0; window.__long = 0; window.__frames = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long += e.duration; }).observe({ type: 'longtask', buffered: true }); });
    await p.goto(base + '/'); await p.waitForTimeout(4000);
    // cuadros por segundo durante 3 s con la escena en marcha
    const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(Math.round(n / 3)); }; requestAnimationFrame(f); }));
    const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), longTasksMs: Math.round(window.__long) }));
    out.push({ cpu, ...m, fps }); await ctx.close();
  }
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  for (const cpu of [1, 4]) { const r = out.filter((x) => x.cpu === cpu);
    console.log(JSON.stringify({ base, cpu, lcpMed: med(r.map((x) => x.lcp)), longMed: med(r.map((x) => x.longTasksMs)), fpsMed: med(r.map((x) => x.fps)) })); }
  await b.close();
})();
