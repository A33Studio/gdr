import { inject, pageview } from "@vercel/analytics";
import { Effect, Layer, Schema } from "effect";
import { HtmlHydrate } from "effect/ui/html";
import { Header } from "./theme";

const redirect = document.querySelector<HTMLAnchorElement>("main[data-redirect] a");

const app = Effect.gen(function* () {
  const root = document.getElementById("gdr-header");
  const state = yield* Schema.decodeEffect(Schema.fromJsonString(Schema.JsonObject))(
    document.getElementById("state")?.textContent ?? "",
  );
  const props = yield* HtmlHydrate.decodeProps(Header, state);
  if (root) return yield* Layer.launch(HtmlHydrate.hydrate(Header, props, root, state));
});

const fiber = Effect.runFork(app);
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) fiber.interruptUnsafe();
});
if (process.env.VERCEL === "1") {
  inject(
    { mode: "production", disableAutoTrack: true },
    process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG,
  );
  const path = location.pathname.replace(/\/$/, "") || "/";
  const route = document.body.dataset.route ?? path;
  pageview({ route, path });
}
if (redirect) location.replace(redirect.href);
