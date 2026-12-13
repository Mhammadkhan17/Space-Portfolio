# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Hiring managers, design-engineering leads, creative directors, and technically literate peers evaluating a frontend/creative-engineering portfolio. They usually arrive from a link, on a laptop or desktop, in a focused review session, and decide quickly whether the craft, judgment, and follow-through are credible.

## Product Purpose

RESIDUAL is a portfolio for a design engineer. It presents selected work as specimens inside a live photoelastic continuum, letting a visitor feel material response while inspecting project context and opening the live work. Success means a visitor understands the range and quality of the work within seconds, can inspect any project without fighting the interface, and leaves with a concrete next action.

## Positioning

The portfolio does not use cards or a conventional grid of screenshots. The navigation and inspection surface is the work: a real-time, physically grounded photoelastic field whose response changes per specimen. The mechanism is a live material interface, not a decorative background.

## Operating Context

Visitors use a pointer, trackpad, touch screen, or keyboard. The page is expected to hold up on a laptop, an ultrawide display, and a narrow mobile viewport. The experience should remain usable in a dark studio, a bright office, and with reduced motion enabled. The project set is intentionally small: three specimens, each inspectable, each with a live URL.

## Capabilities and Constraints

- Zero runtime dependencies; raw TypeScript and WebGL2/GLSL ES 3.00.
- Strict TypeScript; build must pass `bun run typecheck` and `bun run build`.
- No audio subsystem, no AudioWorklet, no PBO readback.
- Three sample projects are synthetic placeholders: Lattice Cache, Signal Mesh, and Thermal Budget.
- Project copy, roles, case-study details, and live URLs are authored placeholders until real portfolio material is supplied.
- The continuum remains the primary visual artifact; interface chrome must not turn the page into a dashboard.
- WebGL2 is required for the continuum; project content remains available through accessible HTML if rendering fails.
- Links open only `http:`, `https:`, or `mailto:` targets.

## Brand Commitments

- Name: RESIDUAL.
- Voice: precise, calm, material-literate, confident; no startup hype, no fake metrics, no generic “passionate developer” copy.
- Visual commitments from the user: calm architectural dark-field glass/grid field; crisp editorial typography; subtle monochrome/slate hairline photoelastic contours; no orange fractal pinch artifacts; ultrawide safe.
- The page is an experience surface first and an operate surface second: inspect the material, then inspect the work.

## Evidence on Hand

- Three sample project records with titles, years, summaries, materials, and simulation parameters.
- Synthetic roles, details, and placeholder live URLs are permitted and must be labeled as sample content where a visitor could mistake them for real work.
- No real testimonials, customers, benchmarks, or production URLs exist in the repository. Do not invent commercial claims.

## Product Principles

1. The material is the interface. Every visual decision should make the continuum more legible, not compete with it.
2. Craft is shown, not claimed. Prefer real interaction, real type, and real states over badges and self-praise.
3. Calm over spectacle. The field can be alive, but the page must remain readable and composed.
4. Inspection is a first-class task. A visitor should reach project context and the live link without discovering hidden gestures.
5. Leave the system honest. Synthetic work is labeled; missing links are handled; accessibility is part of the build.

## Accessibility & Inclusion

- Full keyboard access to project index, specimen markers, detail panel, and live links.
- Visible focus states on the dark field.
- Reduced-motion mode removes decorative transitions and keeps the field usable.
- Screen-reader project list and announcements for selection/link opening.
- Content remains available in HTML even when the WebGL field is unavailable.
