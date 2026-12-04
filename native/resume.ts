import { Markdown, MarkdownParser } from "effect/ui/html";
import data from "../content/resume.json";
import { SITE } from "../src/data/site";
import { type Icon, icon } from "./icons";
import { type H, actionLink, image } from "./views";

const labels = SITE.resume;
const projectLinks: Record<string, string> = {
  "Gulfstream Aerospace": "gulfstream-aerospace",
  "Humanoid Robot Club": "humanoid-robot-club",
  "Purdue Space Program": "purdue-space-program",
  PlayAR: "playar",
};
const navigation = [
  ["education", labels.education],
  ["experience", labels.experience],
  ["leadership", labels.leadership],
  ["coursework", labels.coursework],
  ["skills", labels.skills],
  ["aviation", labels.aviation],
];

function experience(h: H, item: (typeof data.extracurriculars)[number]) {
  const slug = projectLinks[item.org];
  return h.div.class("experience-row").children(
    h.div
      .class("experience-period mono")
      .children(item.start + " – " + (item.end ?? labels.present), h.span(item.typeLabel)),
    h.div(
      h.h4(item.org),
      h.p.class("experience-role").children(item.role),
      h.p.class("experience-location").children(item.location),
      h.div
        .class("experience-copy")
        .children(Markdown.viewBlocks(h, MarkdownParser.parseMarkdown(item.description))),
      slug &&
        h.a
          .class("text-link")
          .attr("href", "#" + slug)
          .children(labels.projectLink, icon(h, "arrow-up-right", 15)),
    ),
  );
}

function resumeSection(h: H, id?: string) {
  return h.section.class("resume-section").attr("id", id && "resume-" + id);
}

function heading(h: H, title: string, name: Icon, size = 20) {
  return h.div.class("resume-section-heading").children(icon(h, name, size), h.h3(title));
}

function aviation(h: H) {
  const a = data.aviation;
  return resumeSection(h, "aviation").children(
    heading(h, labels.aviation, "airplane-tilt"),
    h.div
      .class("aviation-panel")
      .children(
        h.div(
          h.p.class("eyebrow").children(icon(h, "airplane-tilt", 17), a.heading),
          h.h4(a.progress),
          h.p(a.rating),
        ),
        h.div.class("flight-hours").children(h.strong(a.hours), h.span(a.hoursLabel)),
      ),
    h.div.class("language-row").children(h.span(a.languagesLabel), h.p(a.languages)),
    h.figure.class("aviation-photo").children(image(h, a.image), h.figcaption(a.image.caption)),
  );
}

export function resume(h: H) {
  const { identity } = SITE;
  const leadership = (item: (typeof data.extracurriculars)[number]) =>
    item.org === "Humanoid Robot Club" || item.org === "Purdue Space Program";
  return h.section
    .class("resume-block")
    .attrs({ id: "resume", "data-nav-section": "" })
    .children(
      h.header
        .class("section-heading")
        .children(
          h.div(
            h.p.class("eyebrow").children(icon(h, "graduation-cap", 18), labels.eyebrow),
            h.h2(labels.title),
            h.p.class("section-description").children(labels.intro),
          ),
          actionLink(h, labels.download, data.resumeUrl, "download"),
        ),
      h.div.class("resume-layout").children(
        h.aside
          .class("resume-aside")
          .children(
            h.img
              .class("resume-portrait")
              .attrs({
                src: identity.portrait,
                alt: identity.portraitAlt,
                width: "76",
                height: "76",
                loading: "lazy",
              }),
            h.h3(identity.name),
            h.p(icon(h, "map-pin-line", 14), data.location),
            h.nav
              .attr("aria-label", labels.eyebrow)
              .children(
                navigation.map(([id, label]) => h.a.attr("href", "#resume-" + id).children(label)),
              ),
          ),
        h.div.class("resume-content").children(
          resumeSection(h, "education").children(
            heading(h, labels.education, "graduation-cap", 21),
            data.education.map((e) =>
              h.div
                .class("education-entry")
                .children(
                  h.div
                    .class("education-title")
                    .children(
                      h.h4(e.school),
                      h.span.class("mono").children(e.start + " – " + e.end),
                    ),
                  h.p(e.degree),
                  h.p.class("education-note").children(e.description),
                ),
            ),
          ),
          resumeSection(h, "experience").children(
            heading(h, labels.experience, "briefcase-metal"),
            data.extracurriculars.filter((i) => i.type !== "club").map((i) => experience(h, i)),
          ),
          resumeSection(h, "leadership").children(
            heading(h, labels.leadership, "users-three"),
            data.extracurriculars.filter(leadership).map((i) => experience(h, i)),
          ),
          resumeSection(h).children(
            heading(h, labels.earlier, "users-three"),
            data.extracurriculars
              .filter((i) => i.type === "club" && !leadership(i))
              .map((i) => experience(h, i)),
          ),
          resumeSection(h, "coursework").children(
            heading(h, labels.coursework, "book-open-text"),
            data.coursework.map((c) =>
              h.div
                .class("course-row")
                .children(
                  h.span.class("mono").children(c.code),
                  h.div(h.h4(c.title), h.p(c.description)),
                ),
            ),
          ),
          resumeSection(h, "skills").children(
            heading(h, labels.skills, "compass-tool"),
            data.skills.map((g) =>
              h.div
                .class("skill-row")
                .children(
                  h.h4(g.category),
                  h.div.class("work-tags").children(g.items.map((t) => h.span(t))),
                ),
            ),
          ),
          aviation(h),
        ),
      ),
    );
}
