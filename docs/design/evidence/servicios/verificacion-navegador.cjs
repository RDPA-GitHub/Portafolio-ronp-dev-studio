/*
 * Verificación en navegador real de «Servicios» (Chromium + playwright-core, fuera del repo).
 * Uso: PLAYWRIGHT_CORE=<ruta a playwright-core> CHROMIUM=<binario> BASE_URL=<vista previa> OUT_DIR=<salida> \
 *      node verificacion-navegador.cjs
 * Comprueba: sin desbordes de la página ni del encabezado (9 secciones) en 10 anchos × 2 idiomas,
 * enlaces del menú en una sola línea, sin errores de consola, anclas de los servicios y capturas.
 */
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const fs = require("node:fs");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8323";
const OUT = process.env.OUT_DIR ?? "evidencia";

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const results = [];
  for (const w of [1024, 1180, 1300, 1379, 1380, 1440, 1499, 1500, 1600, 1920])
    for (const path of ["/servicios", "/en/servicios"]) {
      const p = await browser.newPage({ viewport: { width: w, height: 800 } });
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      const m = await p.evaluate(() => {
        const header = document.querySelector("header");
        const inner = header.firstElementChild;
        const parts = [...inner.children]
          .filter((e) => getComputedStyle(e).display !== "none")
          .map((e) => e.getBoundingClientRect());
        let overlap = 0;
        for (let i = 1; i < parts.length; i++)
          overlap = Math.max(overlap, parts[i - 1].right - parts[i].left);
        const nav = header.querySelector("nav");
        const links = nav && getComputedStyle(nav).display !== "none" ? [...nav.querySelectorAll("a")] : [];
        const heights = links.map((a) => Math.round(a.getBoundingClientRect().height));
        return {
          page: document.documentElement.scrollWidth,
          inner: inner.scrollWidth - inner.clientWidth,
          overlap: Math.round(overlap),
          navVisible: links.length,
          oneLine: heights.every((h) => h === heights[0]),
        };
      });
      results.push({
        check: "sin desborde (página y encabezado)",
        w,
        path,
        ...m,
        ok: m.page <= w && m.inner <= 0 && m.overlap <= 0 && m.oneLine,
      });
      await p.close();
    }
  for (const [w, h, scheme, path, name, full] of [
    [1440, 900, "dark", "/servicios", "servicios-oscuro", false],
    [1440, 900, "light", "/servicios", "servicios-claro", false],
    [1440, 1100, "dark", "/servicios#sistemas-a-medida", "servicios-niveles-oscuro", false],
    [1440, 900, "light", "/servicios", "servicios-completa-claro", true],
    [390, 844, "dark", "/servicios#aplicaciones-moviles", "servicios-movil", false],
    [1440, 900, "dark", "/en/servicios", "servicios-en", false],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
    await p.goto(BASE + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    if (path.includes("#")) {
      const id = path.split("#")[1];
      results.push({
        check: "el ancla lleva al servicio",
        name,
        ok: await p.evaluate(
          (i) => Math.abs(document.getElementById(i).getBoundingClientRect().top) < 200,
          id,
        ),
      });
    }
    await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
    results.push({ check: "sin errores de consola", name, ok: errors.length === 0, errors });
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(`${OUT}/resultados-navegador.json`, JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} comprobaciones correctas`);
  for (const f of failed) console.log("FALLA", JSON.stringify(f));
})();
