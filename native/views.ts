import type { Html } from "effect/ui/html";
import { icon } from "./icons";

export type H = Html.H<never>;

export function actionLink(
  h: H,
  text: string,
  href: string,
  direction: "down" | "external" | "download",
) {
  const icons = {
    down: "arrow-down",
    external: "arrow-up-right",
    download: "download-simple",
  } as const;
  const variant = direction === "external" ? "secondary" : "primary";
  return h.a
    .class("action-link action-" + variant)
    .attrs({
      href,
      "data-direction": direction,
      download: direction === "download" ? "Gabriel-Duarte-Rengifo-Resume.pdf" : undefined,
    })
    .children(
      h.span.class("action-label").children(text),
      h.span
        .class("action-direction")
        .attr("aria-hidden", "true")
        .children(icon(h, icons[direction], 17)),
    );
}

export function external(h: H, href: string) {
  return h.a.attrs({ href, target: "_blank", rel: "noreferrer" });
}

export function image(
  h: H,
  media: { src: string; width?: number; height?: number; alt: string },
  alt = media.alt,
) {
  return h.img.attrs({
    src: media.src,
    alt,
    width: media.width?.toString(),
    height: media.height?.toString(),
    loading: "lazy",
  });
}
