import { copyFile, mkdir, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { Effect } from "effect";
import { HtmlServer } from "effect/ui/html";
import postcss from "postcss";
import tailwind from "tailwindcss";
import plugin from "tailwindcss/plugin";
import stylesheet from "../src/app/globals.css" with { type: "text" };
import { SITE } from "../src/data/site";
import { caseStudies } from "../src/data/case-studies";
import resume from "../content/resume.json";
import { Footer, Main } from "./page";
import { Header, applyTheme } from "./theme";

const native = import.meta.dir;
const root = resolve(native, "..");
const escape = Bun.escapeHTML;

async function build(out: string) {
  const bundle = await Bun.build({
    entrypoints: [join(native, "client.ts")],
    target: "browser",
    minify: true,
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      "process.env.VERCEL": JSON.stringify(process.env.VERCEL ?? ""),
      "process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG": JSON.stringify(
        process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG ??
          process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG ??
          "",
      ),
    },
    conditions: ["production"],
    metafile: true,
  });
  if (!bundle.success) throw new AggregateError(bundle.logs, "GDR client build failed");
  const inputs = Object.keys(bundle.metafile!.inputs);
  if (
    !inputs.some((s) => s.includes("/effect/dist/ui/")) ||
    inputs.some((s) => /node_modules\/(react|react-dom|next)\//.test(s))
  ) {
    throw new Error("Expected the native Effect UI client");
  }
  const styles = join(root, "src/app/globals.css");
  const css = await postcss([
    tailwind({
      content: [{ raw: "scrollbar-none" }],
      plugins: [
        plugin(({ addUtilities }) =>
          addUtilities({
            ".scrollbar-none": {
              "scrollbar-width": "none",
              "-ms-overflow-style": "none",
              "&::-webkit-scrollbar": { display: "none" },
            },
          }),
        ),
      ],
    }),
  ]).process(stylesheet, { from: styles });
  async function asset(body: string, extension: string) {
    const hash = new Bun.CryptoHasher("sha256").update(body).digest("hex").slice(0, 16);
    const path = "/assets/gdr-" + hash + "." + extension;
    await Bun.write(join(out, path), body);
    return path;
  }
  const script = await asset(await bundle.outputs[0].text(), "js");
  const style = await asset(css.css, "css");
  const files = (await readFile(join(native, "public-files.txt"), "utf8")).trim().split("\n");
  for (const file of files) {
    const dest = join(out, file);
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(join(root, "public", file), dest);
  }

  const options = { static: true };
  const { identity, navigation, metadata } = SITE;
  const header = await Effect.runPromise(
    HtmlServer.renderToHtml(
      Header,
      {
        name: identity.name,
        logo: identity.logo,
        logoAlt: identity.logoAlt,
        email: resume.contact.email,
        home: navigation.home,
        work: navigation.work,
        resume: navigation.resume,
        contact: navigation.contact,
        themeLight: navigation.themeLight,
        themeDark: navigation.themeDark,
      },
      { ...options, includeProps: true },
    ),
  );
  const buildTime = process.env.SOURCE_DATE_EPOCH
    ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000)
    : new Date();
  const footer = await Effect.runPromise(
    HtmlServer.renderToHtml(Footer, { year: String(buildTime.getUTCFullYear()) }, options),
  );
  const title = escape(metadata.title),
    description = escape(metadata.description);
  const routes = new Map([
    ["index.html", "/"],
    ["404.html", "404"],
    ["resume/index.html", "resume"],
    ["portfolio/index.html", "work"],
    ...caseStudies.map((p) => ["portfolio/" + p.slug + "/index.html", p.slug] as const),
  ]);
  for (const [file, route] of routes) {
    const main = await Effect.runPromise(HtmlServer.renderToHtml(Main, { route }, options));
    for (const part of [main, header, footer]) {
      if (!part.html || part.failures.length)
        throw new Error("Render failed for " + file + ": " + JSON.stringify(part.failures));
    }
    const html = `<!doctype html>
<html lang="en" class="scrollbar-none" data-scroll-behavior="smooth"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${description}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:type" content="website"><meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}">
${route === "404" ? '<meta name="robots" content="noindex">' : ""}
<link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="1640x1915">
<link rel="preload" href="/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<script>(${applyTheme.toString()})();</script><link rel="stylesheet" href="${style}"></head>
<body class="scrollbar-none"${file.startsWith("portfolio/") && route !== "work" ? ' data-route="/portfolio/[slug]"' : ""}><a class="skip" href="#main">${escape(navigation.skip)}</a>
<header id="gdr-header" class="site-header">${header.html}</header>${main.html}${footer.html}
<script type="application/json" id="state">${HtmlServer.serializeState(header.state)}</script>
<script type="module" src="${script}"></script></body></html>`;
    await Bun.write(join(out, file), html);
  }
  console.log(
    `Rendered ${routes.size} pages and copied ${files.length} public assets. Client: ${inputs.length} inputs, effect/ui, 0 React or Next inputs.`,
  );
}

// Complete the export before replacing the previous output.
const staging = await mkdtemp(join(native, ".build-"));
const output = join(root, "out");
try {
  const next = join(staging, "next");
  await build(next);
  const previous = join(staging, "previous");
  let hadPrevious = false;
  try {
    await rename(output, previous);
    hadPrevious = true;
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  try {
    await rename(next, output);
  } catch (error) {
    if (hadPrevious) await rename(previous, output);
    throw error;
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
