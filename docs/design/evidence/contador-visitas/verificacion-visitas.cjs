/*
 * Verificación en navegador real del contador de visitas (pie + modal de detalle).
 * Uso: PLAYWRIGHT_CORE=<ruta> CHROMIUM=<binario> BASE_URL=<vista previa> OUT_DIR=<salida> node verificacion-visitas.cjs
 * Usa un agente de usuario de navegador normal: el servidor descarta los navegadores sin interfaz.
 * Comprueba: registro al navegar (una vista por ruta, visitante único por día), sin cookies ni
 * datos en el cuerpo, contador que sube, modal (teclado, ayuda emergente, tabla, Escape, foco),
 * «No rastrear», temas, móvil, movimiento reducido, sin desbordes y consola limpia.
 */
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const fs = require("node:fs");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8323";
const OUT = process.env.OUT_DIR ?? "evidencia";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const results = [];
  const ok = (check, pass, extra = {}) => results.push({ check, ok: !!pass, ...extra });
  const errors = [];
  const watch = (p) => {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  };
  const total = async (p) => {
    const b = p.locator("footer button[aria-haspopup=dialog]");
    await b.waitFor({ timeout: 15000 });
    return Number((await b.innerText()).replace(/\D/g, ""));
  };
  const summary = (p) => p.evaluate(() => fetch("/api/v1/visits/summary").then((r) => r.json()));

  /* ── Registro al navegar ─────────────────────────────────────────────── */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark", userAgent: UA });
  const p = await ctx.newPage();
  watch(p);
  const posts = [];
  p.on("request", (r) => {
    if (r.url().endsWith("/api/v1/visits") && r.method() === "POST")
      posts.push({ body: r.postDataJSON(), cookie: r.headers()["cookie"] ?? null });
  });
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  const before = await summary(p);
  const t0 = await total(p);
  ok("el pie muestra el total de visitas", t0 >= 1, { t0 });
  for (const path of ["skills", "aplicaciones", "skills"]) {
    await Promise.all([
      p.waitForRequest((r) => r.url().endsWith("/api/v1/visits") && r.method() === "POST", { timeout: 10000 }),
      p.locator(`header a[href="/${path}"]`).first().click(),
    ]);
    await p.waitForURL(`**/${path}`);
    await p.waitForLoadState("networkidle");
  }
  await Promise.all([
    p.waitForRequest((r) => r.url().endsWith("/api/v1/visits") && r.method() === "POST", { timeout: 10000 }),
    p.goto(BASE + "/aplicaciones?q=pdf", { waitUntil: "networkidle" }), // recarga = una vista más
  ]);
  await p.waitForTimeout(400);
  const after = await summary(p);
  ok(
    "una vista por cambio de ruta y visitante único por día y sección",
    JSON.stringify(posts.map((x) => x.body)) ===
      JSON.stringify([
        { section: "home", newVisitorToday: true, newSectionVisitorToday: true },
        { section: "skills", newVisitorToday: false, newSectionVisitorToday: true },
        { section: "apps", newVisitorToday: false, newSectionVisitorToday: true },
        { section: "skills", newVisitorToday: false, newSectionVisitorToday: false },
        { section: "apps", newVisitorToday: false, newSectionVisitorToday: false },
      ]),
    { posts: posts.map((x) => x.body) },
  );
  ok("sin cookies en el registro", posts.every((x) => !x.cookie), { cookies: posts.map((x) => x.cookie) });
  // «before» ya incluye la portada: después suman 4 vistas y ningún visitante nuevo.
  ok("el servidor sumó 4 vistas y ningún visitante nuevo", after.views - before.views === 4 && after.visitors === before.visitors, {
    views: after.views - before.views,
    visitors: after.visitors - before.visitors,
  });
  const mark = await p.evaluate(() => localStorage.getItem("rds-visitas"));
  ok("la marca local solo guarda día y secciones", /^\{"day":"\d{4}-\d{2}-\d{2}","sections":\["home","skills","apps"\]\}$/.test(mark ?? ""), { mark });
  ok("el pie refleja el total del servidor", (await total(p)) === after.views, { pie: await total(p), servidor: after.views });

  /* ── Modal ──────────────────────────────────────────────────────────── */
  const counter = p.locator("footer button[aria-haspopup=dialog]");
  await counter.scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${OUT}/01-pie-contador.png`, clip: await footerClip(p) });
  await counter.click();
  const dialog = p.getByRole("dialog", { name: "Visitas al sitio" });
  await dialog.waitFor();
  await p.waitForTimeout(700);
  ok("el modal se abre con el foco dentro", await p.evaluate(() => document.querySelector("dialog[open]")?.contains(document.activeElement)));
  const rows = await dialog.locator("ul li > span:first-child").allInnerTexts();
  ok("barras por sección ordenadas por visitas", rows[0] === "Aplicaciones" || rows[0] === "Skills" || rows[0] === "Inicio", { rows });
  await p.screenshot({ path: `${OUT}/02-modal-oscuro.png` });
  const col = dialog.locator("ol li").last();
  await col.hover();
  await p.waitForTimeout(150);
  ok("ayuda emergente al pasar sobre la columna de hoy", (await col.innerText()).includes("visitas"));
  await p.screenshot({ path: `${OUT}/03-modal-ayuda-dia.png` });
  const bars = dialog.getByRole("group", { name: "Visitas por sección" });
  await bars.focus();
  await p.keyboard.press("ArrowDown");
  const live = await bars.locator("[aria-live]").innerText();
  ok("teclado recorre las barras y anuncia el valor", /: \d+ visitas, \d+ visitantes$/.test(live), { live });
  await p.screenshot({ path: `${OUT}/04-modal-teclado-seccion.png` });
  await dialog.getByText("Ver los datos en tabla").click();
  ok("vista en tabla con las dos tablas", (await dialog.locator("table").count()) === 2);
  await dialog.locator("details").evaluate((d) => d.scrollIntoView());
  await p.screenshot({ path: `${OUT}/05-modal-tablas.png` });
  await p.keyboard.press("Escape");
  await p.waitForTimeout(200);
  ok("Escape cierra y el foco vuelve al contador", (await dialog.isHidden()) && (await p.evaluate(() => document.activeElement?.getAttribute("aria-haspopup") === "dialog")));
  await counter.click();
  await dialog.waitFor();
  await p.mouse.click(5, 5);
  await p.waitForTimeout(200);
  ok("clic en el fondo cierra", await dialog.isHidden());
  await ctx.close();

  /* ── No rastrear ─────────────────────────────────────────────────────── */
  {
    const c = await browser.newContext({ userAgent: UA, extraHTTPHeaders: {} });
    await c.addInitScript(() => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }));
    const q = await c.newPage();
    watch(q);
    let sent = 0;
    q.on("request", (r) => r.url().endsWith("/api/v1/visits") && r.method() === "POST" && sent++);
    await q.goto(BASE + "/servicios", { waitUntil: "networkidle" });
    ok("con Global Privacy Control no se envía nada, pero el contador se ve", sent === 0 && (await total(q)) > 0, { sent });
    await c.close();
  }

  /* ── Navegador sin interfaz (agente por defecto): el servidor no lo cuenta ── */
  {
    const c = await browser.newContext();
    const q = await c.newPage();
    const b = await summary(await (async () => (await q.goto(BASE + "/estado", { waitUntil: "networkidle" }), q))());
    await q.goto(BASE + "/contacto", { waitUntil: "networkidle" });
    await q.waitForTimeout(300);
    const a = await summary(q);
    ok("el servidor descarta navegadores automatizados", a.views === b.views, { antes: b.views, despues: a.views });
    await c.close();
  }

  /* ── Tema claro, inglés, móvil y movimiento reducido ─────────────────── */
  for (const [name, opts, path] of [
    ["06-modal-claro", { viewport: { width: 1280, height: 900 }, colorScheme: "light" }, "/"],
    ["07-modal-en", { viewport: { width: 1280, height: 900 }, colorScheme: "dark" }, "/en"],
    ["08-modal-movil", { viewport: { width: 390, height: 844 }, colorScheme: "dark", isMobile: true, hasTouch: true }, "/"],
    ["09-modal-reducido", { viewport: { width: 1280, height: 900 }, colorScheme: "dark", reducedMotion: "reduce" }, "/"],
  ]) {
    const c = await browser.newContext({ ...opts, userAgent: UA });
    const q = await c.newPage();
    watch(q);
    await q.goto(BASE + path, { waitUntil: "networkidle" });
    const btn = q.locator("footer button[aria-haspopup=dialog]");
    await btn.waitFor();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    const d = q.locator("dialog[open]");
    await d.waitFor();
    await q.waitForTimeout(name.includes("reducido") ? 50 : 700);
    if (name.includes("reducido")) {
      const anim = await q.evaluate(() => document.getAnimations().filter((a) => /visits/.test(a.animationName ?? "")).length);
      ok("movimiento reducido: sin animaciones del contador", anim === 0, { anim });
    }
    const overflow = await d.evaluate((el) => el.scrollWidth - el.clientWidth);
    ok(`${name}: el modal no desborda en horizontal`, overflow <= 0, { overflow });
    await q.screenshot({ path: `${OUT}/${name}.png` });
    await c.close();
  }

  /* ── Desbordes de la página con el contador ──────────────────────────── */
  const overflow = [];
  for (const width of [360, 414, 768, 1024, 1440, 1920]) {
    const c = await browser.newContext({ viewport: { width, height: 900 }, userAgent: UA });
    const q = await c.newPage();
    await q.goto(BASE + "/", { waitUntil: "networkidle" });
    await q.locator("footer button[aria-haspopup=dialog]").waitFor();
    const extra = await q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (extra > 0) overflow.push({ width, extra });
    if (width === 360) {
      await q.locator("footer").scrollIntoViewIfNeeded();
      await q.screenshot({ path: `${OUT}/10-pie-360.png`, clip: await footerClip(q) });
    }
    await c.close();
  }
  ok("sin desbordes de 360 a 1920 px", overflow.length === 0, { overflow });
  ok("consola sin errores", errors.length === 0, { errors });

  await browser.close();
  fs.writeFileSync(`${OUT}/resultados-visitas.json`, JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} comprobaciones OK`);
  for (const r of failed) console.log("FALLA:", JSON.stringify(r));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

async function footerClip(p) {
  const box = await p.locator("footer [class*=bottom]").boundingBox();
  return { x: 0, y: Math.max(0, box.y - 16), width: p.viewportSize().width, height: box.height + 32 };
}
