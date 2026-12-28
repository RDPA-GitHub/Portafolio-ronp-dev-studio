/*
 * Verificación en navegador real de la demostración del proceso (Servicios · «Tu proyecto, en vivo»).
 * Uso: PLAYWRIGHT_CORE=<ruta> CHROMIUM=<binario> BASE_URL=<vista previa> OUT_DIR=<salida> node verificacion-demo.cjs
 * Comprueba: avance automático, pausa (botón, cursor encima, fuera de pantalla), las 7 escenas con
 * captura, movimiento reducido sin animaciones, sin desbordes 360–1920 px y consola limpia.
 */
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const fs = require("node:fs");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8323";
const OUT = process.env.OUT_DIR ?? "evidencia";
const current = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('#como-trabajamos ol button')].findIndex((b) => b.getAttribute("aria-current") === "step"),
  );

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const results = [];
  const ok = (check, pass, extra = {}) => results.push({ check, ok: !!pass, ...extra });

  for (const scheme of ["dark", "light"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: scheme });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(BASE + "/servicios", { waitUntil: "networkidle" });
    const section = p.locator("#como-trabajamos");
    await section.scrollIntoViewIfNeeded();
    await p.mouse.move(5, 5);
    if (scheme === "dark") {
      ok("empieza en la etapa 1", (await current(p)) === 0);
      await p.waitForTimeout(7200);
      ok("avanza sola a la etapa 2", (await current(p)) === 1, { got: await current(p) });
      // Cursor sobre el teléfono: no avanza.
      const phone = section.locator("figure > div").first();
      await phone.hover({ position: { x: 160, y: 40 } });
      const before = await current(p);
      await p.waitForTimeout(7200);
      ok("con el cursor encima se detiene", (await current(p)) === before);
      await p.mouse.move(5, 5);
      await section.getByRole("button", { name: "Pausar demostración" }).click();
      const paused = await current(p);
      await p.waitForTimeout(7200);
      ok("pausada no avanza", (await current(p)) === paused);
      // Fuera de pantalla: data-paused.
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await p.waitForTimeout(400);
      ok("fuera de pantalla se pausa", await p.evaluate(() => document.querySelector("#como-trabajamos figure > div").hasAttribute("data-paused")));
      await p.evaluate(() => document.getElementById("como-trabajamos").scrollIntoView());
      await p.waitForTimeout(400);
      ok("vuelve a animarse al volver", !(await p.evaluate(() => document.querySelector("#como-trabajamos figure > div").hasAttribute("data-paused"))));
    } else {
      await section.getByRole("button", { name: "Pausar demostración" }).click();
    }
    const names = ["conversamos", "propuesta", "diseno", "desarrollo", "pruebas", "lanzamiento", "acompanamiento"];
    for (let i = 0; i < names.length; i++) {
      if (scheme === "light" && i !== 2 && i !== 5) continue;
      await section.locator("ol button").nth(i).click();
      await p.mouse.move(5, 5);
      await p.evaluate(() => {
        document.activeElement?.blur();
        document.querySelector("#como-trabajamos figure").scrollIntoView({ block: "center" });
      });
      await p.waitForTimeout(5600);
      const pausedAttr = await p.evaluate(() => document.querySelector("#como-trabajamos figure > div").hasAttribute("data-paused"));
      ok(`etapa ${i + 1} seleccionada y animándose`, (await current(p)) === i && !pausedAttr, { pausedAttr });
      await p.screenshot({ path: `${OUT}/demo-${String(i + 1).padStart(2, "0")}-${names[i]}-${scheme === "dark" ? "oscuro" : "claro"}.png` });
    }
    ok(`sin errores de consola (${scheme})`, errors.length === 0, { errors });
    await ctx.close();
  }

  // Movimiento reducido.
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    await p.goto(BASE + "/servicios", { waitUntil: "networkidle" });
    await p.locator("#como-trabajamos").scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    const running = await p.evaluate(() =>
      document.getAnimations().filter((a) => document.getElementById("como-trabajamos").contains(a.effect?.target ?? null)).length,
    );
    ok("movimiento reducido: 0 animaciones en la demo", running === 0, { running });
    ok("movimiento reducido: sin botón de reproducir", (await p.locator("#como-trabajamos").getByRole("button", { name: /Pausar|Reproducir/ }).count()) === 0);
    await p.waitForTimeout(7000);
    ok("movimiento reducido: no avanza sola", (await current(p)) === 0);
    await ctx.close();
  }

  // Desbordes y móvil.
  for (const w of [360, 390, 768, 1024, 1280, 1440, 1920]) {
    const p = await browser.newPage({ viewport: { width: w, height: 900 } });
    await p.goto(BASE + "/servicios", { waitUntil: "networkidle" });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok("sin desborde", sw <= w, { w, sw });
    if (w === 390) {
      await p.locator("#como-trabajamos").scrollIntoViewIfNeeded();
      await p.waitForTimeout(4500);
      await p.locator("#como-trabajamos figure").screenshot({ path: `${OUT}/demo-movil.png` });
    }
    await p.close();
  }

  await browser.close();
  fs.writeFileSync(`${OUT}/resultados-demo.json`, JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} comprobaciones correctas`);
  for (const f of failed) console.log("FALLA", JSON.stringify(f));
})();
