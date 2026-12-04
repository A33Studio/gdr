import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { caseStudies } from "../src/data/case-studies";
import { SITE } from "../src/data/site";
import resume from "../content/resume.json";
import { preview } from "./preview";

const server = await preview(0);
const url = server.url.origin;
const reference = process.env.GDR_REFERENCE_URL;
const browser = await chromium.launch();
const errors: string[] = [];
const routes = new Map([
  ["/portfolio/", "work"],
  ["/resume/", "resume"],
  ...caseStudies.map((p) => ["/portfolio/" + p.slug + "/", p.slug] as const),
]);

async function snapshot(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
    const text = (element: HTMLElement) => element.innerText.replace(/\s+/g, " ").trim();
    const meta = all("meta[name],meta[property]")
      .map((m) => [m.getAttribute("name") ?? m.getAttribute("property"), m.getAttribute("content")])
      .sort();
    return {
      title: document.title,
      meta,
      text: text(document.body),
      ids: all("main[id],main [id],footer[id]").map((e) => e.id),
      links: all("a").map((a) => [
        text(a),
        a.getAttribute("href"),
        a.getAttribute("target"),
        a.getAttribute("download"),
      ]),
      images: all("img").map((i) =>
        ["src", "alt", "width", "height", "loading"].map((a) => i.getAttribute(a)),
      ),
      geometry: all(".hero,.work-index,.project-section,.resume-block,.about-strip,footer").map(
        (e) => {
          const { x, y, width, height } = e.getBoundingClientRect();
          return [x, y, width, height].map((n) => Math.round(n));
        },
      ),
    };
  });
}
try {
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      colorScheme: "light",
      serviceWorkers: "block",
    });
    try {
      await ctx.route("**/*", (route) => {
        const request = route.request();
        const resource = new URL(request.url());
        if (
          !["GET", "HEAD"].includes(request.method()) ||
          resource.pathname.startsWith("/_vercel/") ||
          ![url, reference].includes(resource.origin)
        )
          return route.abort();
        if (
          resource.origin === reference &&
          !["/", "/favicon.ico"].includes(resource.pathname) &&
          !resource.pathname.startsWith("/_next/static/") &&
          !["image", "font", "stylesheet"].includes(request.resourceType())
        )
          return route.abort();
        return route.continue();
      });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      assert.equal((await page.goto(url))?.status(), 200);
      const local = await snapshot(page);
      assert.equal(local.title, SITE.metadata.title);
      assert.deepEqual(
        await page.locator("article.project-section").evaluateAll((els) => els.map((e) => e.id)),
        caseStudies.map((p) => p.slug),
      );
      for (const [, href] of local.links) {
        if (href?.startsWith("#") || href?.startsWith("/#"))
          assert(local.ids.includes(href.split("#")[1]) || href === "#main", href);
      }
      assert.equal(
        await page.locator(".contact-nav").getAttribute("href"),
        "mailto:" + resume.contact.email,
      );
      assert.equal(await page.locator("form").count(), 0);
      const toggle = page.getByRole("button", { name: SITE.navigation.themeDark });
      await toggle.focus();
      await page.keyboard.press("Space");
      await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
      assert(
        await page
          .getByRole("button", { name: SITE.navigation.themeLight })
          .evaluate((e) => e === document.activeElement),
      );
      await page.reload();
      await page.getByRole("button", { name: SITE.navigation.themeLight }).waitFor();
      await page.getByRole("button", { name: SITE.navigation.themeLight }).press("Enter");
      await page.waitForFunction(() => localStorage.getItem("theme") === "light");
      await page.evaluate(() => localStorage.removeItem("theme"));
      await page.emulateMedia({ colorScheme: "dark" });
      await page.getByRole("button", { name: SITE.navigation.themeLight }).waitFor();
      await page.emulateMedia({ colorScheme: "light" });
      await page.getByRole("button", { name: SITE.navigation.themeDark }).waitFor();
      if (reference) {
        const live = await ctx.newPage();
        assert.equal((await live.goto(reference))?.status(), 200);
        const remote = await snapshot(live);
        for (const key of ["title", "meta", "ids", "links", "images", "text"] as const) {
          assert.deepEqual(
            local[key],
            remote[key],
            "Production mismatch: " + key + " at " + width + "px",
          );
        }
        local.geometry.forEach((rect, i) =>
          rect.forEach((n, j) => {
            assert(
              Math.abs(n - remote.geometry[i][j]) <= 1,
              "Section geometry mismatch " + [width, i, j, n, remote.geometry[i][j]].join(" "),
            );
          }),
        );
        await live.close();
      }
      console.log(
        width +
          "px: " +
          local.ids.length +
          " anchors, " +
          local.links.length +
          " links, " +
          local.images.length +
          " images, keyboard, focus, saved and system themes passed" +
          (reference ? ", live content and section geometry matched." : "."),
      );
    } finally {
      await ctx.close();
    }
  }

  const context = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === url &&
    r.request().method() === "GET" &&
    !r.request().url().includes("/_vercel/")
      ? r.continue()
      : r.abort(),
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [path, anchor] of routes) {
    const canonical = await fetch(url + path.slice(0, -1), { redirect: "manual" });
    assert.equal(canonical.status, 308);
    assert.equal(new URL(canonical.headers.get("location")!, url).pathname, path);
    await page.goto(url + path, { waitUntil: "commit" });
    await page.waitForURL(url + "/#" + anchor);
    assert(await page.locator("#" + anchor).isVisible());
  }
  for (const path of [
    "/portfolio/grief-lift/",
    "/grief.jpg",
    "/api/contact/",
    "/missing/",
    "/native/package.json",
    "/content/resume.json",
  ]) {
    assert.equal((await page.goto(url + path))?.status(), 404, path);
    assert(await page.getByRole("heading", { name: SITE.notFound.title }).isVisible());
    assert.equal(
      await page.getByRole("link", { name: SITE.notFound.link }).getAttribute("href"),
      "/#intro",
    );
  }
  await context.close();
  const fallback = await browser.newContext({ javaScriptEnabled: false });
  await fallback.route("**/*", (r) =>
    new URL(r.request().url()).origin === url ? r.continue() : r.abort(),
  );
  const plain = await fallback.newPage();
  for (const [path, anchor] of routes) {
    assert.equal((await plain.goto(url + path))?.status(), 200);
    assert.equal(
      await plain.getByRole("link", { name: SITE.redirect.link }).getAttribute("href"),
      "/#" + anchor,
    );
  }
  await plain.goto(url + "/#resume-aviation");
  assert(await plain.locator("#resume-aviation").isVisible());
  assert.equal(await plain.locator("article").count(), 7);
  await fallback.close();

  const files = (await readFile(join(import.meta.dir, "public-files.txt"), "utf8"))
    .trim()
    .split("\n");
  for (const file of files) {
    const response = await fetch(url + "/" + file);
    assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(bytes.equals(await readFile(join(import.meta.dir, "../public", file))), file);
  }
  assert.equal(
    (await fetch(url + "/resume.pdf", { method: "HEAD" })).headers.get("content-type"),
    "application/pdf",
  );
  assert.equal((await fetch(url + "/api/contact/", { method: "POST" })).status, 405);
  assert.deepEqual(errors, []);
  console.log(
    "9 legacy links with and without JavaScript, 6 missing paths, 42 asset byte checks, PDF HEAD and local POST 405 passed. Browser errors: 0.",
  );
} finally {
  await browser.close();
  await server.stop(true);
}
