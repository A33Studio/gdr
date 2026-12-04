import { SITE } from "../src/data/site";
import type { CaseStudy } from "../src/data/case-studies";
import { icon } from "./icons";
import { type H, external, image } from "./views";

export function workCard(h: H, p: CaseStudy) {
  const media = p.media[0];
  return h.a
    .class("directory-link")
    .attr("href", "#" + p.slug)
    .children(
      h.div
        .class(media ? "directory-image" : "directory-image image-type")
        .children(media ? image(h, media, "") : h.span(p.coverValue)),
      h.div
        .class("directory-caption")
        .children(
          h.div
            .class("directory-copy")
            .children(
              h.span.class("directory-category").children(p.category),
              h.h3(p.title),
              p.directoryNote && h.p.class("directory-note").children(p.directoryNote),
            ),
          icon(h, "arrow-up-right", 22),
        ),
    );
}

function cover(h: H, p: CaseStudy) {
  const media = p.media[0];
  const credit = media?.credit;
  return h.figure
    .class("opening-figure")
    .children(
      h.div
        .class("work-cover")
        .children(
          h.div.class("cover-top").children(p.coverLabel),
          h.div
            .class("cover-media")
            .children(
              media
                ? image(h, media)
                : h.div
                    .class("cover-value")
                    .children(p.coverValue, p.coverUnit && h.small(p.coverUnit)),
            ),
          h.div.class("cover-bottom").children(p.coverFoot),
        ),
      media &&
        h.figcaption(
          media.caption + " ",
          credit && [
            external(h, credit.href).children(credit.label),
            " · ",
            external(h, credit.licenseHref).children(credit.license),
            ". ",
          ],
          external(h, media.src).children(SITE.projectLabels.fullImage + " ↗"),
        ),
    );
}

function chapter(h: H, project: CaseStudy, ch: CaseStudy["chapters"][number]) {
  const media = project.media.filter((m) => m.section === ch.id);
  return h.section
    .class("case-section")
    .attr("id", project.slug + "-" + ch.id)
    .children(
      h.div.class("chapter-heading").children(h.h3(ch.title)),
      ch.paragraphs.map((p) => h.p(p)),
      ch.points && h.ul(ch.points.map((p) => h.li(p))),
      h.div
        .class(media.length > 1 ? "chapter-gallery gallery-pair" : "chapter-gallery")
        .children(
          media.map((m) =>
            h.figure
              .class("inline-project-figure")
              .children(
                external(h, m.src).children(image(h, m)),
                h.figcaption(
                  m.caption + " ",
                  external(h, m.src).children(SITE.projectLabels.fullImage + " ↗"),
                ),
              ),
          ),
        ),
    );
}

export function projectSection(h: H, p: CaseStudy) {
  const labels = SITE.projectLabels;
  return h.article
    .class("project-section")
    .attrs({ id: p.slug, "data-nav-section": "" })
    .children(
      h.header
        .class("project-heading")
        .children(
          h.p.class("eyebrow").children(p.category),
          h.h2(p.title),
          h.p.class("project-deck").children(p.description),
        ),
      h.div.class("project-opening").children(
        h.div.class("project-summary").children(
          h.dl
            .class("case-meta")
            .children(
              h.div(h.dt(labels.role), h.dd(p.role)),
              h.div(h.dt(labels.timeline), h.dd(p.dates)),
            ),
          h.p.class("overview").children(p.overview),
          h.div.class("work-tags").children(p.tags.map((t) => h.span(t))),
          p.links.length > 0 &&
            h.div.class("project-links").children(
              p.links.map((l) =>
                external(h, l.href)
                  .class("text-link")
                  .children(l.label, icon(h, "arrow-up-right", 15)),
              ),
            ),
        ),
        cover(h, p),
      ),
      h.dl.class("facts").children(p.facts.map((f) => h.div(h.dt(f.label), h.dd(f.value)))),
      h.div.class("project-story").children(
        h.div
          .class("decision")
          .children(
            h.p.class("eyebrow").children(labels.decision),
            h.h3(p.decision.title),
            h.p(p.decision.body),
          ),
        p.chapters.map((ch) => chapter(h, p, ch)),
        h.section
          .class("outcome")
          .children(h.p.class("eyebrow").children(labels.outcome), h.p(p.outcome)),
      ),
      h.a
        .class("back-index text-link")
        .attr("href", "#work")
        .children(icon(h, "arrow-up", 15), SITE.work.backToIndex),
    );
}
