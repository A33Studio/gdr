import { readdir } from "node:fs/promises";
import config from "../vercel.json";
import { join } from "node:path";

export async function preview(port: number) {
  const out = join(import.meta.dir, "../out");
  // Only serve regular files from the completed export.
  const paths = new Set<string>();
  for (const file of await readdir(out, { recursive: true, withFileTypes: true })) {
    if (file.isFile()) paths.add(join(file.parentPath, file.name).slice(out.length));
  }
  const redirects = config.routes.flatMap((rule) =>
    rule.src && rule.status === 308 && rule.headers?.Location
      ? [{ pattern: new RegExp(rule.src), location: rule.headers.Location }]
      : [],
  );
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch(request) {
      const url = new URL(request.url);
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
      }
      const path = url.pathname;
      for (const { pattern, location } of redirects) {
        if (pattern.test(path)) {
          url.pathname = path.replace(pattern, location);
          return Response.redirect(url, 308);
        }
      }
      const key = path.endsWith("/") ? path + "index.html" : path;
      const found = paths.has(key) && key !== "/404.html";
      const file = Bun.file(join(out, found ? key : "/404.html"));
      return new Response(request.method === "HEAD" ? null : file, {
        status: found ? 200 : 404,
        headers: { "Content-Type": file.type, "Content-Length": String(file.size) },
      });
    },
  });
}

if (import.meta.main) {
  const server = await preview(Number(process.env.PORT ?? 3000));
  console.log("GDR preview at " + server.url);
}
