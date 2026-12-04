# Gabriel Duarte Rengifo · Engineering & Design

A continuous-page portfolio built with Bun, TypeScript, and the native HTML renderer in `effect/ui`. Vercel serves the static export from `out/`.

## Edit the text

Start with [content/README.md](content/README.md).

- `content/site.json`: introduction, navigation, headings, buttons, identity and footer.
- `content/resume.json`: experience, education, skills, aviation and contact details.
- `content/projects/`: one clearly named file per project, including stories and image captions.
- `public/resume.pdf`: the original downloadable résumé.

Text files are separate from layout code. Changes appear in the local development
preview when saved; publishing updates the hosted site separately.

## Run locally

Use Bun 1.4.5 from the repository root. Run `bun install --frozen-lockfile` to install the locked dependencies.

- `bun run dev` starts the local development preview.
- `bun run build` writes the production site to `out/`.
- `bun run start` serves the completed export on the loopback interface.
- `bun run typecheck` checks the native source.
- `bun run test:browser` tests the export in Chromium. Install the matching browser with `bunx playwright install chromium` if needed.
- `bun run lint` checks the TypeScript source.
- `bun run verify` type-checks, lints, builds, and tests the export.

The native build reads the JSON content, the project order in `src/data/case-studies.ts`, and the CSS in `src/app/globals.css`. It copies the public files listed in `native/public-files.txt`. Add a path to this list when adding a public asset.

## Navigation and appearance

The home page includes the introduction, all seven detailed projects, the extended
résumé, and contact details. Internal links jump to section anchors. Previous
portfolio and résumé URLs redirect to their matching home-page sections, with
fallback links when JavaScript is disabled.

The theme button switches between light and dark modes, initially following the
system setting. The chosen theme persists in the browser. The header and project
index provide direct section links. There are no progress indicators or floating
navigation panels.
Hanken Grotesk fonts are served locally. Phosphor Light icons, action links, and the theme switch use subtle
interaction feedback that respects reduced-motion preferences.

## Content sources

Project stories draw from the original portfolio, the supplied résumé, project
photos and CAD views in the Desktop Portfolio Assets folder, and the supplied
PlayAR and Drip pitch decks. Captions distinguish personal contributions from team
context. Pitch pricing, feature plans, and proposed outcomes are labeled as such.
Grief Lift has been removed from the collection.

Original working files were backed up before the redesign. This iteration lives on
`codex/portfolio-revamp`. Vercel build settings are in `vercel.json`. The static output path is also recorded in `.openai/hosting.json`.
