# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: founders and small teams evaluating whether Hammad Khan can take an early-stage product from idea to deploy. Secondary: hiring managers and technical peers checking range, judgment, and follow-through. Most arrive from a link on a laptop, decide quickly, and need both a reason to trust the craft and a clear way to start a conversation.

## Product Purpose

DEAIDEV Lab is the experience layer for DEAIDEV. It turns a conventional written portfolio into a navigable galaxy, then hands the visitor a complete reading layer with seven project case studies, provenance, and contact. Success means a founder understands the offer, sees credible evidence, and can start a conversation without fighting the interface.

## Positioning

The front door is a live photoelastic field, not a grid of screenshots. The written portfolio is still the product: every world has a real case study behind it. The galaxy demonstrates interaction craft; the reading layer proves the work and makes the ask.

## Operating Context

Visitors use a pointer, trackpad, touch screen, or keyboard. The page must hold up on a laptop, an ultrawide display, and a narrow mobile viewport, in a dark studio or a bright office, with reduced motion enabled. The project set is seven builds: five from the live DEAIDEV portfolio and two new case studies.

## Capabilities and Constraints

- Zero runtime dependencies; raw TypeScript and WebGL2/GLSL ES 3.00.
- Strict TypeScript; `bun run check` must pass typecheck and tests.
- Two brands: DEAIDEV is the professional identity; Lab is the interactive galaxy.
- The reading layer uses hash routes and plain HTML so it works without WebGL.
- Seven projects, with explicit provenance: personal, team, or client. Two client systems are confidential and named only as such.
- No CMS, database, auth, analytics, or server-side contact form. Contact opens a pre-filled email draft.
- Links open only `http:`, `https:`, or `mailto:` targets.
- The galaxy pauses while a reading route is active.

## Brand Commitments

- Name: DEAIDEV / Lab.
- Voice: direct, calm, technically literate, honest about trade-offs; no startup hype, no invented logos, no fake metrics, no borrowed testimonials.
- Galaxy visual language: tar black, slate, silver, chalk; photoelastic fringes; calm architectural grid.
- Reading visual language: rigging-loft paper, tar ink, hi-vis orange, editorial serif headlines, mono metadata, square corners.
- The page is an experience surface first and an operate surface second: enter the galaxy, then read the work.

## Evidence on Hand

- Seven project records with real titles, roles, summaries, stacks, outcomes, links, and case-study copy.
- Provenance is explicit: personal builds, one team build (MoRent with CODEMIGOS-6), and two confidential client systems (Computer-Lot, Cloud Kitchen ERP).
- Policy Q&A and Resume Builder are newly written case studies added for this experience layer.
- Contact details: `mhammadkhan740@gmail.com`, GitHub `Mhammadkhan17`, LinkedIn `hammad-khan-32b7972b7`.
- The live written portfolio remains the canonical long-form source at `https://de-ai-dev-portfolio.vercel.app/`.

## Product Principles

1. The material is the interface. The galaxy should make the work more legible, not compete with it.
2. Reading is a first-class task. Every project must be reachable and readable without WebGL, motion, or hidden gestures.
3. Provenance is part of the design. Say what is personal, team, or client work; never imply a client relationship that cannot be named.
4. Craft is shown, not claimed. Prefer real interaction, real type, and real states over badges and self-praise.
5. Leave the system honest. Label personal, team, and confidential client work; handle missing links; keep accessibility in the build.

## Accessibility & Inclusion

- Full keyboard access to the project index, specimen markers, detail panel, reading routes, and contact form.
- Hover previews do not steal focus; pinned panels move focus deliberately and return it on close.
- Visible focus states on both the dark galaxy and the paper reading layer.
- Reduced-motion mode removes decorative transitions and pauses the field.
- Screen-reader project list, instructions, and live announcements for selection.
- Content remains available in HTML when the WebGL field is unavailable.
