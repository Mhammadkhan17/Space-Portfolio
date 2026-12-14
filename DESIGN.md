---
name: DEAIDEV Lab
description: An interactive portfolio where a photoelastic galaxy leads into a written, provenance-aware case-study layer.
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
  reading-tar: "#121314"
  reading-chalk: "#f2efe6"
  reading-orange: "#f15a24"
  reading-orange-deep: "#c84212"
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

# Design System: DEAIDEV Lab

## Overview

**Creative North Star: "The Optical Bench Meets The Rigging Loft"**

DEAIDEV Lab has two surfaces with one job: move a visitor from curiosity to trust to contact. The **galaxy** is the optical bench: a live photoelastic continuum carries the work, while small instruments around its edge let a visitor inspect one world at a time. The **reading layer** is the rigging loft: paper, tar ink, hi-vis orange, editorial serif headlines, and plain HTML case studies.

The galaxy pairs an editorial serif with a technical sans and monospace measurements. Surfaces are square, thin, and glassy only where inspection happens. Color is almost entirely achromatic, with slate-blue contours and silver hairlines carrying state. The reading layer deliberately leaves the dark field for warm paper so long-form work is comfortable to read. The page should feel engineered, not decorated.

**Key Characteristics:**
- Full-bleed obsidian field with a faint surveyed grid and live photoelastic contours.
- A quiet brand lockup and scroll cue during the opening; specimen markers, a lower-left project index, and a right-side inspection panel appear once the field settles into spheres.
- Newsreader for work, Archivo for explanation, system mono for measurement.
- Square geometry, hairline borders, no cards and no rounded corners.
- Galaxy palette is accentless: paper, silver, slate, and near-black.
- Reading palette is warm and editorial: chalk paper, tar ink, hi-vis orange.
- Motion is restrained: panel fades, marker lifts, and the field responds physically.
- Reading routes are plain HTML, hash-routed, and independent of WebGL or motion.

## Colors

The galaxy palette is an optical instrument: near-black ground, silver text, slate contours, and paper for the active state. The reading layer swaps that instrument palette for rigging-loft paper, tar ink, and hi-vis orange.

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

### Reading Palette
- **Rigging Chalk** (#f2efe6): The reading-layer ground and the primary light surface.
- **Tar Ink** (#121314): Reading-layer text, structural rules, and dark callout blocks.
- **Hi-Vis Orange** (#f15a24): Reading-layer accent for links, eyebrows, primary actions, and provenance signals.
- **Hi-Vis Deep** (#c84212): Hover and small-text orange where the brighter value would vibrate.

### Named Rules
**The No Warm Accent Rule (Galaxy).** There is no orange, red, amber, or rainbow accent inside the photoelastic galaxy. Photoelastic color is expressed as monochrome slate contours, never as a decorative gradient story.

**The Paper Is The Signal Rule.** In the galaxy, paper is reserved for the active state, the primary button, and the most important line of text. If paper appears everywhere, the state has no meaning.

**The Reading Is Paper Rule.** Once a visitor enters `#/work`, `#/about`, or `#/contact`, the ground becomes chalk and the accent becomes hi-vis orange. Never render long-form reading on the dark field.

## Typography

**Display Font:** Newsreader (with Iowan Old Style, Palatino, Georgia)
**Body Font:** Archivo (with system sans fallbacks)
**Label/Mono Font:** system monospace (SFMono-Regular, Menlo, Consolas)

**Character:** The serif gives the work editorial weight; the sans explains it plainly; the mono makes measurements feel taken rather than styled.

### Hierarchy
- **Display** (400, clamp(30px, 2.6vw, 44px), 0.96): Project titles in the inspection panel. Tight, quiet, and large enough to anchor the panel.
- **Headline** (400, clamp(20px, 1.8vw, 28px), 1.0, 0.14em uppercase): The DEAIDEV / Lab masthead. It reads as a stamped instrument label, not a marketing hero.
- **Title** (400, 15px, 1.05): Specimen marker titles and project-index titles. Compact enough to sit over the field.
- **Body** (400, 13px, 1.6): Summaries and detail text, capped near 52ch inside the panel.
- **Metric** (400, clamp(20px, 1.8vw, 28px), 1.0, -0.02em): Live signal values. Tabular numerals keep the panel from twitching.
- **Label** (400, 8px, 1.4, 0.12em uppercase): Roles, units, captions, chart labels, and control text.
- **Micro** (400, 9px, 1.4, 0.12em): Marker indices, years, units, and other instrument-scale numerals.
- **Caption** (400, 11px, 1.4): State labels, signal titles, and quiet explanatory notes.
- **Detail** (400, 12px, 1.5): Project detail bullets and fallback detail copy.
- **Index Title** (400, 14px, 1.1): Lower-left project-index rows.
- **Fallback Title** (400, clamp(24px, 2.4vw, 36px), 1.0): Project names on the fallback page.
- **Fallback Display** (400, clamp(34px, 5vw, 72px), 1.0, 0.14em uppercase): The fallback page's DEAIDEV / Lab masthead.
- **Mobile Display** (400, clamp(26px, 7vw, 34px), 0.96): Project titles inside the mobile bottom sheet.

### Reading Layer Type
- **Reading Display** (400, clamp(42px, 7vw, 88px), 0.94, -0.035em): Page titles on `/work`, `/about`, and `/contact`.
- **Reading Lede** (300, clamp(19px, 2vw, 25px), 1.45): The one-paragraph argument under a page title.
- **Reading Body** (300, clamp(18px, 1.7vw, 21px), 1.65): Case-study prose, capped near 68ch.
- **Reading Meta** (400, 9px, 0.12em uppercase mono): Provenance chips, industry, scope, breadcrumbs, and section labels.

### Named Rules
**The Two-Voice Rule.** Newsreader names the work; Archivo explains it; monospace measures it. Do not set body paragraphs in the serif or data in the sans.

**The No Eyebrow Rule (Galaxy).** No kicker or eyebrow sits above a major heading in the galaxy. The detail panel opens directly on the project title. The reading layer may use a mono eyebrow above a page title because it carries route, provenance, or section context.

## Layout

The page is a fixed full-viewport field with a two-row shell: brand lockup at the top, stage below. The stage holds anchored specimen markers, a lower-left project index, and a detail panel at the right. The field is never boxed; the interface floats over it.

The opening field is deliberately quiet: the brand lockup and a centered “Scroll to view” cue are the only persistent chrome. Once the field transitions into the sphere corridor, the project index and specimen markers appear. Scrolling back into the opening field hides them again.

Desktop uses `clamp(18px, 2.4vw, 42px)` page padding, a `clamp(190px, 18vw, 260px)` index, and a `clamp(320px, 27vw, 430px)` detail panel. The panel runs from `clamp(92px, 14vh, 160px)` to `clamp(52px, 8vh, 96px)`. Markers are projected from the specimen domain with cover-fit math, so they stay attached to their inclusions across aspect ratios.

At `980px`, the detail panel narrows. At `760px`, the index becomes a fixed bottom strip, the detail panel becomes a bottom sheet, and marker metrics hide. At `460px`, signal charts stack and chart height is capped. The fallback page uses the same tokens in a scrolling single-column or auto-fit grid.

### Reading Layout
The reading layer is a fixed, independently scrolling paper surface. A sticky header holds the DEAIDEV / Lab mark, Work / About / Contact navigation, and a dark contact CTA. The main column is max `1120px` (articles `900px`, contact `780px`) with generous page padding.

Case studies use a header block, a two-column key-decisions/stack grid, then full-width sections for problem, approach, result, context, trade-offs, and reflection. The article ends with a dark callout, three related projects, and a shared footer. At `760px`, the header wraps to two rows, the decision grid and footer stack, and the tools table becomes single-column.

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
- **Mobile:** Becomes a fixed bottom strip with horizontally scrolling project rows and no year.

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

### Reading Components
- **Reading button:** Square, 40px minimum height, 1px tar border, mono uppercase label. Primary is hi-vis orange with tar text.
- **Provenance chip:** 1px tar border, mono 8px label. Values are Personal, Team, or Client; never a logo wall.
- **Work card:** Index number in orange, industry in mono, serif title, status/provenance chips, outcome line, then case-study and live/source actions.
- **Case-study section:** Mono orange section label, serif prose at 68ch, hairline rules between sections.
- **Contact form:** Transparent paper fields with tar rules; submit creates a pre-filled mailto draft and states that nothing is sent by the page.
- **Footer:** Two columns on desktop, stacked on mobile, with the identity summary, connect links, and a fine-print line explaining the Lab/portfolio relationship.

### Fallback Page
- **Style:** Scrolling obsidian page with the masthead, identity, a plain note, navigation, and an auto-fit project list.
- **Behavior:** Replaces the field when WebGL2 or `EXT_color_buffer_float` is unavailable. Case-study links, provenance, and contact links remain available in HTML.
- **Reason:** The continuum is the primary artifact, but it is not a gate on the work.

## Do's and Don'ts

### Do:
- **Do** keep the field readable under text: use glass only on overlays and keep the canvas free of blur.
- **Do** use paper for the active state and silver for secondary emphasis; let slate carry the contours.
- **Do** move long-form reading onto chalk paper with tar ink; keep the galaxy for entry and inspection.
- **Do** keep corners square and borders at 1px. The system's precision comes from the hairline.
- **Do** label provenance explicitly. All current projects are personal, open-source builds; do not imply client or team work.
- **Do** handle missing links and preserve the HTML fallback and screen-reader project list when WebGL fails.
- **Do** honor reduced motion by removing decorative transitions while keeping the field usable.

### Don't:
- **Don't** introduce orange, red, amber, or rainbow photoelastic color inside the galaxy; the field is monochrome slate.
- **Don't** put long-form case studies on the dark galaxy surface.
- **Don't** add dashboard chrome, card grids, pill buttons, or rounded panels.
- **Don't** use a bright accent for decoration; paper and silver are state, and orange is a reading action/provenance signal.
- **Don't** invent metrics, customers, logos, or production claims that are not in the content record.
- **Don't** let hover-only inspection be the only path; keyboard, index, and fallback must all work.
