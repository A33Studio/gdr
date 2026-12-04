# Portfolio development

Use Bun 1.4.5 at the repository root. Run `bun install --frozen-lockfile` and `bun run verify` to install dependencies and check the portfolio. Run `bun run dev` for a local preview.

Edit the portfolio text in `content/`. The project order is in `src/data/case-studies.ts`. See `content/README.md` for the project fields and the link conventions. Keep public file paths and section IDs stable for existing links.

`native/build.ts` renders the pages with Effect UI and writes the static export to `out/`. `native/client.ts` starts browser interactions, and `src/app/globals.css` defines the site styles. The build copies the public files listed in `native/public-files.txt`.
