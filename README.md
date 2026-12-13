# RESIDUAL - Photoelastic Continuum Portfolio

A WebGL2-dependent photoelastic engineering portfolio with zero runtime dependencies. Built entirely with TypeScript and custom WebGL2 shaders, this portfolio visualizes photoelastic continuum mechanics as an interactive navigation and discovery medium.

## Core Technology

- **Custom WebGL2 engine** — No Three.js, Babylon, or any third-party runtime dependencies. The entire rendering pipeline is hand-written GLSL + TypeScript.
- **Photoelastic continuum** — Simulates a 2D photoelastic material under stress, rendering stress fringe patterns in real-time.
- **7 project worlds** — Each project in the portfolio is represented as a "world" in the continuum, navigable by scrolling, zooming, and clicking.
- **Zero dependencies** — `bun run build` produces a single `dist/main.js` (≈146 KB) with no npm install required.

## Architecture

### Rendering Pipeline (`src/render/polariscope.ts`)

- Framebuffer-backed GLSL shader (`FRAME_BLOCK` std140 uniform)
- FBM (fractional Brownian motion) for nebula/dust fields
- Star field layer with two brightness bands
- Spiral arm procedural generation from radial coordinates
- Reduced motion handling via `uFrame.misc.w` (GPU UBO flag)
- Body truncation at `MAX_COSMIC_BODIES = 8` with runtime warning

### Physics & Interaction (`src/app/input.ts`)

- `IndenterController` — Captures left-mouse-button press to "apply stress" to the continuum
- `pointerdown` → `targetLoad = 1` (stress applied)
- `pointerup` → stress released, continuum returns to rest
- 6px drag threshold to distinguish press from drag
- `pointerLoad` uploaded to GPU every frame, used in shader to deform the continuum

### Project Manifest (`src/content/schema.ts`)

- `ProjectSpec` — Full project metadata: title, subtitle, role, material properties (lambda, mu, yield stress, etc.), state machine parameters, telemetry, placement seed
- Three projects marked `sample: true` (morent, policy-qa, cloud-kitchen-erp) with "Sample study" badges
- All live URLs are real Vercel deployments; descriptions are synthetic case studies

### UI/Accessibility (`src/ui/interface.ts`, `styles.css`)

- Marker `:focus-visible` uses `var(--paper)` for 15.3:1 contrast compliance
- Detail panel focus management: auto-focuses close button on open, returns focus on close
- Typographic line-height reconciled to DESIGN.md tokens (`line-height: 1.4`)
- Fallback page shows "Link unavailable" when project links are null
- Sample project badges in both fallback page and detail panel

## Build & Type Verification

- `bun run typecheck` — passes with `noUnusedLocals`/`noUnusedParameters` strict mode
- `bun run build` — produces `dist/main.js` (browser entry, 146.46 KB)
- Zero runtime dependencies; `package.json` lists only `bun` as the runtime

## Interaction Metaphors

| Action | Effect |
|--------|--------|
| Scroll down | Spin into the galaxy, travel between project worlds |
| Hover a world | Preview the project in the detail panel |
| Click a world | Pin it (open detail panel permanently) |
| Hold left mouse button | Apply virtual stress — the continuum deforms, fringe patterns appear |
| Release mouse | Stress removed, continuum returns to rest state |
| Reduced motion (OS toggle or button) | Galaxy spin freezes; continuum holds still frame |

## Design System Constraints

- **No Warm Accent Rule** — Body colors use achromatic slate/silver tones (DESIGN.md:181)
- **44px minimum target size** — All interactive controls
- **CurrentColor focus rings** — 3px with 3px offset for `:focus-visible`
- **Square corners throughout** — `border-radius: 0` everywhere
- **2px structural rules** — Borders and section rules, never shadows or gradients

## What This Portfolio Is

A technical demonstration of custom WebGL2 rendering, photoelastic continuum mechanics, and TypeScript strict-mode type safety. It serves as both a functional portfolio piece and a showcase of accessible, design-system-aware web development.

## What This Portfolio Is Not

- Not a React/Vue/Svelte app — zero framework dependencies
- Not a particle system or shadertoy clone — custom photoelastic physics
- Not a general-purpose 3D viewer — 2D continuum with 7 project worlds
- Not a data dashboard — interactive exploration medium