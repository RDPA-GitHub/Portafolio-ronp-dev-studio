// P008 · grafos sintéticos (SOLO desarrollo: ?bench=N en el servidor de desarrollo temporal).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
  const out = [];
  for (const n of [10, 25, 50, 100, 200]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(`' + (process.env.DEV_BASE || 'http://localhost:8329') + '/proyectos/ronp-dev-studio?bench=${n}`);
    await p.waitForFunction((n) => document.querySelector('#arquitectura')?.textContent.includes(`Demo`) , n, { timeout: 60000 });
    await p.evaluate(() => document.getElementById('arquitectura').scrollIntoView());
    await p.waitForTimeout(500);
    const r = await p.evaluate(async () => {
      const raf = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const btn = (t) => [...document.querySelectorAll('#arquitectura button')].find((x) => x.textContent.trim() === t);
      let t0 = performance.now(); btn('Componentes').click(); await raf(); const levelMs = Math.round(performance.now() - t0);
      const nodes = document.querySelectorAll('#arquitectura button[data-tone]').length;
      const sel = []; const list = [...document.querySelectorAll('#arquitectura button[data-tone]')];
      for (let k = 0; k < 6; k++) { t0 = performance.now(); list[(k * 7) % list.length].click(); await raf(); sel.push(Math.round(performance.now() - t0)); }
      t0 = performance.now(); document.querySelector('#arquitectura button[aria-label="Acercar"]').click(); await raf(); const zoomMs = Math.round(performance.now() - t0);
      t0 = performance.now(); btn('Texto').click(); await raf(); const textMs = Math.round(performance.now() - t0);
      return { nodes, levelToPaintMs: levelMs, selectToPaintMs: sel, zoomToPaintMs: zoomMs, textViewToPaintMs: textMs };
    });
    out.push({ n, ...r }); console.log(JSON.stringify({ n, ...r }));
    await ctx.close();
  }
  fs.writeFileSync((process.env.OUT || 'docs/design/evidence/P008') + '/grafos-sinteticos.json', JSON.stringify({ date: new Date().toISOString(), mode: 'servidor de desarrollo (React en modo desarrollo, sin minificar): los tiempos son peores que en producción', cpu: 'sin limitación', results: out }, null, 2));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
