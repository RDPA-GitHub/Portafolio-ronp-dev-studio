/*
 * Verificación en navegador real de «Aplicaciones útiles» (Chromium + playwright-core, fuera del repo).
 * Uso: PLAYWRIGHT_CORE=<ruta a playwright-core> CHROMIUM=<binario> BASE_URL=<vista previa> OUT_DIR=<salida> \
 *      node verificacion-navegador.cjs
 * Comprueba: sin desbordes horizontales en 11 anchos × 2 idiomas, sin errores de consola, capturas de
 * la zona y de la aplicación, y un PDF real del ejemplo (hoja de impresión, tamaño y salto de página).
 */
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const fs = require("node:fs");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8323";
const OUT = process.env.OUT_DIR ?? "evidencia";

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  const results = [];
  for (const w of [
    1024, 1180, 1299, 1300, 1380, 1439, 1440, 1499, 1500, 1600, 1920,
  ])
    for (const path of ["/aplicaciones", "/en/aplicaciones"]) {
      const p = await browser.newPage({ viewport: { width: w, height: 800 } });
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      results.push({ check: "sin desborde", w, path, ok: sw <= w });
      await p.close();
    }
  for (const [w, h, scheme, path, name] of [
    [1440, 900, "dark", "/aplicaciones", "zona-oscuro"],
    [1440, 900, "light", "/aplicaciones", "zona-claro"],
    [1440, 1000, "dark", "/aplicaciones/markdown-a-pdf", "markdown-pdf-oscuro"],
    [1440, 1000, "light", "/aplicaciones/markdown-a-pdf", "markdown-pdf-claro"],
    [390, 844, "dark", "/aplicaciones/markdown-a-pdf", "markdown-pdf-movil"],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      colorScheme: scheme,
    });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(BASE + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${OUT}/${name}.png` });
    results.push({
      check: "sin errores de consola",
      name,
      ok: errors.length === 0,
      errors,
    });
    if (name === "markdown-pdf-claro") {
      await p.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      results.push({
        check: "título = nombre del PDF",
        ok: (await p.title()) === "Informe de ejemplo",
      });
      await p.emulateMedia({ media: "print" });
      const hidden = await p.evaluate(
        () =>
          getComputedStyle(document.getElementById("root")).display === "none",
      );
      results.push({ check: "la impresión oculta el sitio", ok: hidden });
      await p.pdf({
        path: `${OUT}/ejemplo.pdf`,
        preferCSSPageSize: true,
        printBackground: true,
      });
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(
    `${OUT}/resultados-navegador.json`,
    JSON.stringify(results, null, 2),
  );
  const failed = results.filter((r) => !r.ok);
  console.log(
    `${results.length - failed.length}/${results.length} comprobaciones correctas`,
  );
  if (failed.length) console.log(JSON.stringify(failed, null, 1));
  process.exitCode = failed.length ? 1 : 0;
})();
