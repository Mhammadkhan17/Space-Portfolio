---
name: RESIDUAL
description: A photoelastic engineering portfolio where live material response is the navigation and inspection surface.
colors:
  ink: "#07080b"
  ink-soft: "#0a0d12"
  slate: "#3b526b"
  silver: "#9aa5b1"
  paper: "#e8eaed"
  paper-soft: "rgba(232, 234, 237, 0.72)"
  paper-dim: "rgba(232, 234, 237, 0.46)"
  line: "rgba(154, 165, 177, 0.16)"
  line-strong: "rgba(154, 165, 177, 0.30)"
  glass: "rgba(9, 12, 17, 0.68)"
typography:
  display:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "clamp(30px, 2.6vw, 44px)"
    fontWeight: 400
    lineHeight: 0.96
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "clamp(20px, 1.8vw, 28px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.14em"
  title:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  metric:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "clamp(20px, 1.8vw, 28px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  label:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "8px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.12em"
  micro:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "9px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.12em"
  caption:
    fontFamily: "Archivo, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.02em"
  detail:
    fontFamily: "Archivo, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  indexTitle:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0em"
  fallbackTitle:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "clamp(24px, 2.4vw, 36px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  fallbackDisplay:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "clamp(34px, 5vw, 72px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.14em"
  mobileDisplay:
    fontFamily: "Newsreader, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "clamp(26px, 7vw, 34px)"
    fontWeight: 400
    lineHeight: 0.96
    letterSpacing: "-0.025em"
rounded:
  square: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
  page: "clamp(18px, 2.4vw, 42px)"
components:
  button-primary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.square}"
    padding: "0 14px"
    height: "38px"
  button-primary-hover:
    backgroundColor: "{colors.silver}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.square}"
    padding: "0 14px"
    height: "38px"
  marker:
    backgroundColor: "rgba(8, 11, 15, 0.62)"
    textColor: "{colors.paper}"
    typography: "{typography.title}"
    rounded: "{rounded.square}"
    padding: "9px 11px 10px"
  detail-panel:
    backgroundColor: "rgba(10, 14, 19, 0.9)"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.square}"
    padding: "clamp(20px, 2vw, 30px)"
    width: "clamp(320px, 27vw, 430px)"
  project-index-item:
    backgroundColor: "transparent"
    textColor: "{colors.paper-dim}"
    typography: "{typography.title}"
    rounded: "{rounded.square}"
    padding: "10px 0"
    width: "100%"
---

# Design System: RESIDUAL

## Overview

**Creative North Star: "The Optical Bench"**

RESIDUAL is a specimen bench, not a portfolio grid. The screen behaves like a dark optical table: a live photoelastic continuum carries the work, while small instruments around its edge let a visitor inspect one specimen at a time. The composition is calm because the field is alive; the interface stays quiet so the material can be read.

The system pairs an editorial serif with a technical sans and monospace measurements. Surfaces are square, thin, and glassy only where inspection happens. Color is almost entirely achromatic, with slate-blue contours and silver hairlines carrying state. The page should feel engineered, not decorated.

**Key Characteristics:**
- Full-bleed obsidian field with a faint surveyed grid and live photoelastic contours.
- Anchored specimen markers, a lower-left project index, and a right-side inspection panel.
- Newsreader for work, Archivo for explanation, system mono for measurement.
- Square geometry, hairline borders, no cards and no rounded corners.
- One accentless palette: paper, silver, slate, and near-black.
- Motion is restrained: panel fades, marker lifts, and the field responds physically.

## Colors

The palette is an optical instrument: near-black ground, silver text, slate contours, and paper for the active state.

### Primary
- **Instrument Paper** (#e8eaed): Primary text, active marker nodes, and the fill of the live-link button. It is the brightest signal and appears sparingly.
- **Paper Soft** (rgba(232, 234, 237, 0.72)): Long-form body copy and summaries where full paper would over-claim.
- **Paper Dim** (rgba(232, 234, 237, 0.46)): Secondary labels, metadata, inactive index items, and hint text.

### Secondary
- **Contour Slate** (#3b526b): Photoelastic contour base, list bullets, chart guides, and the quietest structural line.
- **Signal Silver** (#9aa5b1): Hover and focus reinforcement, chart strokes, unit labels, and the primary/secondary type bridge.

### Neutral
- **Obsidian Field** (#07080b): Page ground and the visual equivalent of an unlit bench.
- **Obsidian Soft** (#0a0d12): Panel gradients, marker glass, and tonal separation from the field.
- **Hairline** (rgba(154, 165, 177, 0.16)): Resting borders and dividers.
- **Hairline Strong** (rgba(154, 165, 177, 0.30)): Active borders, index top rule, and focus-adjacent seams.

### Named Rules
**The No Warm Accent Rule.** There is no orange, red, amber, or rainbow accent. Photoelastic color is expressed as monochrome slate contours, never as a decorative gradient story.

**The Paper Is The Signal Rule.** Paper is reserved for the active state, the primary button, and the most important line of text. If paper appears everywhere, the state has no meaning.

## Typography

**Display Font:** Newsreader (with Iowan Old Style, Palatino, Georgia)
**Body Font:** Archivo (with system sans fallbacks)
**Label/Mono Font:** system monospace (SFMono-Regular, Menlo, Consolas)

**Character:** The serif gives the work editorial weight; the sans explains it plainly; the mono makes measurements feel taken rather than styled.

### Hierarchy
- **Display** (400, clamp(30px, 2.6vw, 44px), 0.96): Project titles in the inspection panel. Tight, quiet, and large enough to anchor the panel.
- **Headline** (400, clamp(20px, 1.8vw, 28px), 1.0, 0.14em uppercase): The RESIDUAL masthead. It reads as a stamped instrument label, not a marketing hero.
- **Title** (400, 15px, 1.05): Specimen marker titles and project-index titles. Compact enough to sit over the field.
- **Body** (400, 13px, 1.6): Summaries and detail text, capped near 52ch inside the panel.
- **Metric** (400, clamp(20px, 1.8vw, 28px), 1.0, -0.02em): Live signal values. Tabular numerals keep the panel from twitching.
- **Label** (400, 8px, 1.4, 0.12em uppercase): Roles, units, captions, chart labels, and control text.
- **Micro** (400, 9px, 1.4, 0.12em): Marker indices, years, units, and other instrument-scale numerals.
- **Caption** (400, 11px, 1.4): State labels, signal titles, and quiet explanatory notes.
- **Detail** (400, 12px, 1.5): Project detail bullets and fallback detail copy.
- **Index Title** (400, 14px, 1.1): Lower-left project-index rows.
- **Fallback Title** (400, clamp(24px, 2.4vw, 36px), 1.0): Project names on the fallback page.
- **Fallback Display** (400, clamp(34px, 5vw, 72px), 1.0, 0.14em uppercase): The fallback page's RESIDUAL masthead.
- **Mobile Display** (400, clamp(26px, 7vw, 34px), 0.96): Project titles inside the mobile bottom sheet.

### Named Rules
**The Two-Voice Rule.** Newsreader names the work; Archivo explains it; monospace measures it. Do not set body paragraphs in the serif or data in the sans.

**The No Eyebrow Rule.** No kicker, eyebrow, or small all-caps line sits above a major heading. The detail panel opens directly on the project title. Small mono labels belong below or beside content, not as a preface to it.

## Layout

The page is a fixed full-viewport field with a two-row shell: masthead at the top, stage below. The stage holds three spatial zones: anchored specimen markers over the field, a project index at the lower left, and a detail panel at the right. The field is never boxed; the interface floats over it.

Desktop uses `clamp(18px, 2.4vw, 42px)` page padding, a `clamp(190px, 18vw, 260px)` index, and a `clamp(320px, 27vw, 430px)` detail panel. The panel runs from `clamp(92px, 14vh, 160px)` to `clamp(52px, 8vh, 96px)`. Markers are projected from the specimen domain with cover-fit math, so they stay attached to their inclusions across aspect ratios.

At `980px`, the masthead meta and stage hint disappear and the panel narrows. At `760px`, the index becomes a fixed bottom strip, the detail panel becomes a bottom sheet, and marker metrics hide. At `460px`, signal charts stack and chart height is capped. The fallback page uses the same tokens in a scrolling single-column or auto-fit grid.

Spacing follows a small instrument scale: 4, 8, 12, 18, 24, with page padding as the outer frame. Borders carry rhythm more than gaps do; the system prefers a hairline rule to a large empty gutter.

## Elevation & Depth

Depth is tonal and optical, not skeuomorphic. The field sits on obsidian; a faint grid and masked gradient add atmosphere; glass panels lift only where a visitor inspects or navigates. Shadows are soft and ambient, never hard drop shadows. The canvas itself must remain unglazed.

### Shadow Vocabulary
- **Marker lift** (`0 18px 60px rgba(0, 0, 0, 0.28)`): Anchored specimen cards at rest and on hover.
- **Panel lift** (`0 30px 90px rgba(0, 0, 0, 0.42)`): The inspection panel and mobile bottom sheet.
- **Field vignette** (`radial-gradient(90% 70% at 50% 0%, rgba(59, 82, 107, 0.18), transparent 70%)`): Fallback and error-adjacent surfaces, used to keep the page from reading as flat black.

### Named Rules
**The Glass-Is-For-Inspection Rule.** Backdrop blur belongs to markers, the index, and the detail panel. Never blur or frost the continuum itself.

**The Flat-By-Default Rule.** Panels are flat at rest. Elevation appears as a response to inspection state, not as permanent decoration.

## Shapes

The form language is a technical drawing set: square corners, one-pixel borders, thin rules, and small diamond nodes. There are no rounded cards, pills, or soft blobs. The only circles are chart geometry (Mohr circle and yield envelope); the only diamonds are marker anchors and state bullets. Photoelastic contours are hairlines, not filled shapes.

## Components

### Buttons
- **Shape:** Square (0px radius), 38px minimum height, 1px border.
- **Primary:** Paper background, ink text, mono uppercase label, 14px horizontal padding. Used for "Open live project."
- **Hover / Focus:** Primary shifts to signal silver; focus adds a 1px paper outline with 3px offset.
- **Secondary:** Transparent background, paper text, hairline-strong border. Used for "Next specimen" and fallback links.
- **Disabled / Missing:** Missing links keep the border and drop to paper-dim with `aria-disabled="true"` and `cursor: not-allowed`.

### Specimen Marker
- **Shape:** Square glass plate, 1px hairline border, 9px/11px/10px padding, anchored by a 1px stem and a 5px diamond node.
- **Default:** `rgba(8, 11, 15, 0.62)` background, paper title, mono role and live value.
- **Hover / Focus / Active:** Border strengthens, background deepens, the plate lifts 2px, and the diamond fills with paper.
- **Behavior:** Hover previews; click pins; the marker stays attached to its inclusion via cover-fit projection.

### Project Index
- **Style:** Lower-left nav with a hairline-strong top rule and square rows separated by hairlines.
- **Default:** Paper-dim text, slate numbers, serif title, mono year.
- **Hover / Focus / Active:** Text moves to paper, the active row receives `aria-current="true"` and `aria-expanded="true"`.
- **Mobile:** Becomes a fixed bottom strip with three equal columns and no year.

### Detail Panel
- **Corner Style:** Square.
- **Background:** `linear-gradient(155deg, rgba(10, 14, 19, 0.9), rgba(7, 8, 11, 0.72))` with 22px backdrop blur.
- **Border:** 1px hairline.
- **Internal Padding:** `clamp(20px, 2vw, 30px)`.
- **States:** Hidden with `opacity: 0`, `visibility: hidden`, and `inert`; open with a 14px rise and visible focus. Mobile becomes a bottom sheet.

### Live Signals
- **Style:** Two mono-labelled metrics, a Mohr circle, and a response trace, all drawn in SVG with hairline axes and silver strokes.
- **Behavior:** Primary and secondary values update at 30Hz; marker metrics at 15Hz; the trace keeps the most recent 96 points.
- **State:** At rest, the panel shows em dashes and a small neutral state diamond. Values replace them as telemetry arrives.

### Fallback Page
- **Style:** Scrolling obsidian page with the masthead, a plain note, and an auto-fit project list.
- **Behavior:** Replaces the field when WebGL2 or `EXT_color_buffer_float` is unavailable. Content and safe links remain available in HTML.
- **Reason:** The continuum is the primary artifact, but it is not a gate on the work.

## Do's and Don'ts

### Do:
- **Do** keep the field readable under text: use glass only on overlays and keep the canvas free of blur.
- **Do** use paper for the active state and silver for secondary emphasis; let slate carry the contours.
- **Do** keep corners square and borders at 1px. The system's precision comes from the hairline.
- **Do** label synthetic work as a sample study and handle missing links explicitly.
- **Do** preserve the HTML fallback and the screen-reader project list when WebGL fails.
- **Do** honor reduced motion by removing decorative transitions while keeping the field usable.

### Don't:
- **Don't** introduce orange, red, amber, or rainbow photoelastic color; the field is monochrome slate.
- **Don't** add dashboard chrome, card grids, pill buttons, or rounded panels.
- **Don't** put an eyebrow or kicker above a major heading.
- **Don't** use a bright accent for decoration; paper and silver are state, not ornament.
- **Don't** invent metrics, customers, or production claims that are not in the content record.
- **Don't** let hover-only inspection be the only path; keyboard, index, and fallback must all work.
