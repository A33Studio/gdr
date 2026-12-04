import { Effect, Schema } from "effect";
import { Command, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { icon } from "./icons";

// Also runs in the document head, before the stylesheet paints.
export function applyTheme() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem("theme");
  } catch {
    /* Storage is optional. */
  }
  const dark =
    saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  return dark;
}

const Msg = UiSchema.TaggedEnum({ Toggle: {}, Changed: { dark: Schema.Boolean } });
const followTheme = Subscription.direct<undefined, typeof Msg.Type>(
  "Gdr.theme",
  undefined,
  undefined,
  (_, controls) => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => controls.emit(Msg.Changed({ dark: applyTheme() }));
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return {
      start: sync,
      close() {
        media.removeEventListener("change", sync);
        window.removeEventListener("storage", sync);
      },
    };
  },
);

const saveTheme = Command.make("Gdr.saveTheme", { args: { dark: Schema.Boolean } }, ({ dark }) =>
  Effect.sync(() => {
    const theme = dark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* The current page still uses the choice. */
    }
  }),
);

export const Header = Html.component({
  name: "GdrHeader",
  props: Schema.Struct({
    name: Schema.String,
    logo: Schema.String,
    logoAlt: Schema.String,
    email: Schema.String,
    home: Schema.String,
    work: Schema.String,
    resume: Schema.String,
    contact: Schema.String,
    themeLight: Schema.String,
    themeDark: Schema.String,
  }),
  model: Schema.Struct({ dark: Schema.Boolean }),
  message: Msg,
}).make({
  init: () => ({ dark: false }),
  update: {
    Changed: ($, { dark }) => $.evolve({ dark }),
    Toggle: ($) => {
      const dark = !$.model.dark;
      return $.evolve({ dark }).run(saveTheme.make({ dark }).pipe(Command.asNoop));
    },
  },
  subscriptions: () => [followTheme],
  view(h, { dark }) {
    const p = h.props;
    const label = dark ? p.themeLight : p.themeDark;
    return h.div.class("header-inner wrap").children(
      h.a
        .class("wordmark")
        .attr("href", "/#intro")
        .children(
          h.img
            .class("brand-logo")
            .attrs({ src: p.logo, alt: p.logoAlt, width: "36", height: "42" }),
          h.span(p.name),
        ),
      h.nav
        .class("nav")
        .attr("aria-label", "Main navigation")
        .children(
          h.a.attr("href", "/#intro").children(p.home),
          h.a.attr("href", "/#work").children(p.work),
          h.a.attr("href", "/#resume").children(p.resume),
          h.a
            .class("contact-nav")
            .attr("href", "mailto:" + p.email)
            .children(p.contact, icon(h, "arrow-up-right", 16)),
        ),
      h.button
        .class("theme-toggle")
        .attrs({
          type: "button",
          "data-dark": String(dark),
          "aria-label": label,
          title: label,
        })
        .on("click", Msg.Toggle())
        .children(
          h.span.class("theme-thumb").attr("aria-hidden", "true"),
          icon(h, "sun-horizon", 15),
          icon(h, "moon-stars", 15),
        ),
    );
  },
});
