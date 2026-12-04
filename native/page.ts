import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { SITE } from "../src/data/site";
import { caseStudies } from "../src/data/case-studies";
import data from "../content/resume.json";
import { icon } from "./icons";
import { projectSection, workCard } from "./projects";
import { resume } from "./resume";
import { type H, actionLink } from "./views";

function intro(h: H) {
  const { identity, hero } = SITE;
  return h.section
    .class("hero")
    .attrs({ id: "intro", "data-nav-section": "" })
    .children(
      h.div(
        h.p.class("hero-name").children(identity.name),
        h.p.class("eyebrow").children(hero.eyebrow),
        h.h1(hero.title, h.br, h.span.class("hero-accent").children(hero.accent)),
        h.p.class("hero-copy").children(hero.description),
        h.div
          .class("hero-links")
          .children(
            actionLink(h, hero.workLink, "#work", "down"),
            actionLink(h, hero.resumeLink, "#resume", "external"),
          ),
      ),
      h.figure
        .class("portrait")
        .children(
          h.img.attrs({
            src: identity.portrait,
            width: "552",
            height: "690",
            alt: identity.portraitAlt,
            fetchpriority: "high",
          }),
        ),
    );
}

function home(h: H) {
  const { hero, work, about } = SITE;
  return h.main
    .class("page-wrap")
    .attr("id", "main")
    .children(
      intro(h),
      h.div
        .class("credentials-line")
        .children(
          h.span(
            icon(h, "graduation-cap", 18),
            h.span(
              h.strong(hero.degree),
              h.small([hero.school, hero.graduation, hero.citizenship].join(" · ")),
            ),
          ),
          h.span(
            icon(h, "airplane-tilt", 18),
            h.span(h.strong(hero.pilot), h.small(hero.instrument)),
          ),
        ),
      h.section
        .class("work-index")
        .attrs({ id: "work", "data-nav-section": "" })
        .children(
          h.header
            .class("section-heading")
            .children(
              h.div(
                h.p.class("eyebrow").children(work.eyebrow),
                h.h2(work.title),
                h.p.class("section-description").children(work.intro),
              ),
            ),
          h.div.class("project-directory").children(caseStudies.map((p) => workCard(h, p))),
        ),
      caseStudies.map((p) => projectSection(h, p)),
      resume(h),
      h.section
        .class("about-strip")
        .attr("id", "about")
        .children(
          h.div(h.p.class("eyebrow").children(about.eyebrow), h.h2(about.title)),
          h.p(about.description),
        ),
    );
}

export const Main = Html.component({
  name: "GdrPortfolio",
  props: Schema.Struct({ route: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view(h) {
    if (h.props.route === "/") return home(h);
    const main = h.main.class("wrap legacy-page").attr("id", "main");
    if (h.props.route === "404")
      return main.children(
        h.p.class("eyebrow").children("404 / " + SITE.notFound.eyebrow),
        h.h1(SITE.notFound.title),
        h.a.class("button-link").attr("href", "/#intro").children(SITE.notFound.link),
      );
    return main.attr("data-redirect", "").children(
      h.p(SITE.redirect.message),
      h.a
        .class("button-link")
        .attr("href", "/#" + h.props.route)
        .children(SITE.redirect.link),
    );
  },
});

export const Footer = Html.component({
  name: "GdrFooter",
  props: Schema.Struct({ year: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view(h) {
    const { footer, identity } = SITE;
    return h.footer
      .class("footer")
      .attr("id", "contact")
      .children(
        h.div.class("wrap").children(
          h.div.class("footer-top").children(
            h.div(h.p.class("eyebrow").children(footer.eyebrow), h.h2(footer.title)),
            h.a
              .class("text-link")
              .attr("href", "mailto:" + data.contact.email)
              .children(data.contact.email, icon(h, "arrow-up-right", 20)),
          ),
          h.div
            .class("footer-bottom")
            .children(
              h.p("© " + h.props.year + " " + identity.name),
              h.div
                .class("footer-socials")
                .children(
                  h.span.class("location").children(icon(h, "map-pin-line", 14), footer.locations),
                  h.a
                    .attrs({
                      href: data.contact.social.LinkedIn.url,
                      target: "_blank",
                      rel: "noreferrer",
                    })
                    .children(footer.linkedin + " ↗"),
                  h.a.attr("href", data.resumeUrl).children(footer.resume + " ↗"),
                ),
            ),
        ),
      );
  },
});
