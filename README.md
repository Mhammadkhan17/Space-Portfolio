# DEAIDEV Lab

The interactive front door to Hammad Khan's work. A scroll-driven WebGL galaxy leads into a written portfolio with seven project case studies, explicit provenance, and a direct contact path.

The live written portfolio is [de-ai-dev-portfolio.vercel.app](https://de-ai-dev-portfolio.vercel.app/). This project is the experience layer around it, not a replacement.

## What ships

- **Galaxy home** — a WebGL2 photoelastic field with one navigable world per project.
- **Reading layer** — `#/work`, `#/work/:id`, `#/about`, and `#/contact` pages rendered as accessible HTML.
- **Seven projects** — MoRent, Policy Q&A, Cloud Kitchen ERP, TodoFlow, Computer-Lot, Physical AI & Humanoid Robotics, and Resume Builder.
- **Provenance, not decoration** — every project is labeled as a personal, open-source build. No project copy implies client or team work.
- **Fallback** — if WebGL2 fails, the written project list and contact links still render.
- **No runtime dependencies** — TypeScript and hand-written GLSL only.

## Commands

```sh
bun install
bun run build      # bundle to dist/ and copy static assets
bun run typecheck  # tsc --noEmit, strict mode
bun run test       # manifest and route tests
bun run check      # typecheck + tests
```

Deploy the `dist/` directory. The build rewrites `./dist/main.js` to `./main.js` so the output can be served as a static root.

## Architecture

```text
src/
  main.ts                 boot, reading-layer install, fallback
  content/
    schema.ts             manifest types + runtime validation
    projects.ts           seven project records and case studies
    profile.ts            identity, positioning, principles, contact
  app/
    boot.ts               WebGL lifecycle, frame loop, pause/resume
    corridor.ts           project stations and body placement
    a11y.ts               screen-reader project list and announcements
    fallback.ts           static HTML fallback
    links.ts              safe http/https/mailto resolution
  ui/
    interface.ts          galaxy masthead, markers, detail panel
    reading.ts            hash-routed written portfolio
  render/, physics/       photoelastic shaders and simulation
```

The galaxy pauses while a reading route is active and resumes when the visitor returns to `#/`.

## Project data

`src/content/projects.ts` is the source of truth. Every record includes:

- title, subtitle, role, summary, outcome, stack, year
- `provenanceKind`: `personal`, `team`, or `client` (all current projects are `personal`)
- `status`: `live`, `shipped`, `complete`, or `in-progress` (all current projects are `complete`)
- industry, scope, links
- a structured case study: problem, approach, result, context, trade-offs, reflection
- material, shape, state-machine, telemetry, and placement data for the galaxy

`validateManifest` enforces lengths, enums, duplicate IDs, and case-study completeness. Tests run against the shipped manifest.

## Design

- **Galaxy**: tar black, slate, silver, and chalk; photoelastic fringes as the navigation surface.
- **Reading**: rigging-loft paper (`#F2EFE6`), tar ink (`#121314`), hi-vis orange (`#F15A24`), editorial serif headlines, mono metadata, square corners.
- Long-form reading never depends on 3D or motion. The galaxy is the front door; the case studies are the portfolio.

## Scope

This is a solo portfolio, not a product platform. There is no CMS, database, analytics, or auth. Contact opens a pre-filled email draft; nothing is submitted to a server.
