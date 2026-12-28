/*
 * Verificación en navegador real del portal del cliente (Servicios · «Mira tu proyecto avanzar»).
 * Uso: PLAYWRIGHT_CORE=<ruta> CHROMIUM=<binario> BASE_URL=<vista previa> OUT_DIR=<salida> node verificacion-portal.cjs
 * Comprueba: estado inicial, aprobar, pedir un cambio, simular el avance (se detiene en la revisión
 * final y termina publicado), probar la versión funcional, los tres tipos de proyecto, pausa fuera
 * de pantalla, movimiento reducido, sin desbordes 360–1920 px y consola limpia. Guarda capturas.
 */
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const fs = require("node:fs");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8323";
const OUT = process.env.OUT_DIR ?? "evidencia";

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const results = [];
  const ok = (check, pass, extra = {}) => results.push({ check, ok: !!pass, ...extra });
  const shot = async (p, name) => {
    await p.locator("#seguimiento").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${OUT}/${name}.png` });
  };

  for (const scheme of ["dark", "light"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1500 }, colorScheme: scheme });
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(BASE + "/servicios", { waitUntil: "networkidle" });
    const portal = p.locator("#seguimiento");
    const slider = portal.getByRole("slider");
    const panel = portal.getByRole("tabpanel");
    await portal.evaluate((el) => el.scrollIntoView({ block: "center" }));

    if (scheme === "dark") {
      ok("inicio: paso 7 y el diseño espera respuesta", (await slider.inputValue()) === "7" && (await panel.getByText("Aprobar el diseño").isVisible()));
      await shot(p, "portal-01-inicio");
      // Pedir un cambio.
      await panel.getByRole("button", { name: "Pedir un cambio" }).click();
      await shot(p, "portal-02-pedir-cambio");
      await panel.getByRole("button", { name: "Colores y estilo" }).click();
      ok("el cambio agrega pasos (7 de 20)", await portal.getByText(/^Paso 7 de 20/).isVisible());
      await portal.getByRole("button", { name: "Paso siguiente" }).click();
      await portal.getByRole("button", { name: "Paso siguiente" }).click();
      ok("tras el ajuste vuelve a pedir revisión", await panel.getByRole("button", { name: "Aprobar" }).isVisible());
      await panel.getByRole("button", { name: "Aprobar" }).click();
      // Simular el avance: se detiene en la revisión final.
      await portal.getByRole("tab", { name: "Actividad" }).click();
      await portal.getByRole("button", { name: "Simular avance" }).click();
      await p.waitForTimeout(3500);
      await shot(p, "portal-03-simulando");
      await p.waitForFunction(() => document.querySelector('#seguimiento input[type=range]').value === "18", null, { timeout: 15000 });
      ok("se detiene en la revisión final (paso 18 de 20)", (await portal.getByRole("tab", { name: /^Tu parte/ }).getAttribute("aria-selected")) === "true");
      // Fuera de pantalla: la simulación espera.
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(400);
      ok("fuera de pantalla se marca en pausa", await portal.evaluate((el) => el.querySelector("[data-paused]") !== null));
      await portal.evaluate((el) => el.scrollIntoView({ block: "center" }));
      // Versión funcional: tocar la vista previa.
      const preview = portal.getByRole("group", { name: /Vista previa del producto/ });
      await preview.getByRole("button", { name: "Agregar · Bufanda" }).click();
      ok("la vista previa funciona (carro 1)", (await preview.getByText(/^Carro/).textContent()).includes("1"));
      await shot(p, "portal-04-revision-final");
      await panel.getByRole("button", { name: "Aprobar" }).click();
      await p.waitForFunction(() => document.querySelector('#seguimiento input[type=range]').value === "20", null, { timeout: 8000 });
      ok("termina publicado", await portal.getByText("Proyecto publicado").isVisible());
      await shot(p, "portal-05-publicado");
      // Otros tipos de proyecto.
      for (const [name, file] of [["App móvil", "portal-06-movil"], ["Sistema a medida", "portal-07-sistema"]]) {
        await portal.getByRole("button", { name }).click();
        await panel.getByRole("button", { name: "Aprobar" }).click();
        await slider.fill("14");
        await portal.getByRole("tab", { name: "Fases" }).click();
        ok(`${name}: versión funcional en el paso 14`, await portal.getByText("Versión funcional").isVisible());
        await shot(p, file);
      }
    } else {
      await shot(p, "portal-claro-01-inicio");
      await panel.getByRole("button", { name: "Aprobar" }).click();
      await slider.fill("14");
      await portal.getByRole("tab", { name: "Lo que falta" }).click();
      await shot(p, "portal-claro-02-funcional");
    }
    ok(`consola limpia (${scheme})`, errors.length === 0, { errors });
    await ctx.close();
  }

  // Movimiento reducido: sin animaciones en el portal, todo sigue funcionando.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    await p.goto(BASE + "/servicios", { waitUntil: "networkidle" });
    const portal = p.locator("#seguimiento");
    await portal.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const running = await p.evaluate(() =>
      document.getAnimations().filter((a) => document.getElementById("seguimiento").contains(a.effect?.target ?? null)).length,
    );
    ok("movimiento reducido: sin animaciones en el portal", running === 0, { running });
    await portal.getByRole("tabpanel").getByRole("button", { name: "Aprobar" }).click();
    await portal.getByRole("button", { name: "Paso siguiente" }).click();
    ok("movimiento reducido: avanza a mano", (await portal.getByRole("slider").inputValue()) === "8");
    await ctx.close();
  }

  // Sin desbordes horizontales en todos los anchos, en ambos idiomas.
  for (const path of ["/servicios", "/en/servicios"]) {
    for (const width of [360, 390, 600, 768, 1024, 1280, 1440, 1920]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      const p = await ctx.newPage();
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      const portal = p.locator("#seguimiento");
      await portal.getByRole("tabpanel").getByRole("button", { name: /^(Aprobar|Approve)$/ }).click();
      await portal.getByRole("slider").fill("14");
      await portal.getByRole("tab", { name: /^(Fases|Phases)/ }).click();
      const m = await p.evaluate(() => {
        const s = document.getElementById("seguimiento");
        let worst = 0;
        for (const el of s.querySelectorAll("*")) {
          const r = el.getBoundingClientRect();
          if (r.width && r.right > worst) worst = r.right;
        }
        return { doc: document.documentElement.scrollWidth, view: innerWidth, worst: Math.round(worst) };
      });
      ok(`sin desborde ${path} ${width}px`, m.doc <= m.view && m.worst <= m.view + 1, m);
      if (path === "/servicios" && (width === 360 || width === 768)) {
        await portal.evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.waitForTimeout(600);
        await p.screenshot({ path: `${OUT}/portal-${width}.png`, fullPage: false });
      }
      await ctx.close();
    }
  }

  await browser.close();
  fs.writeFileSync(`${OUT}/resultados-portal.json`, JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} comprobaciones OK`);
  for (const f of failed) console.log("FALLA:", JSON.stringify(f));
  process.exit(failed.length ? 1 : 0);
})();
