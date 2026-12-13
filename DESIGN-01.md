---
name: DEAIDEV
description: Load-rated rigging-plan portfolio for a solo full-stack developer.
colors:
  tar: "#121314"
  tar-2: "#1b1d1e"
  tar-3: "#242728"
  steel: "#8d9599"
  steel-light: "#b7bdbf"
  chalk: "#f2efe6"
  chalk-2: "#e7e1d3"
  chalk-3: "#d6cdbb"
  orange: "#f15a24"
  orange-deep: "#b83a12"
  yellow: "#f2c230"
  ink: "#151515"
  ink-2: "#231e1a"
  ink-soft: "#3b3831"
  line-dark: "#363b3d"
  line-light: "#bdb4a3"
  danger: "#b42318"
  success: "#226b43"
  white: "#ffffff"
typography:
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(3rem, 7.6vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.038em"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 5.4vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0"
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.1em"
  data:
    fontFamily: "DM Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.01em"
rounded:
  none: "0"
  dot: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  xxl: "48px"
  section: "80px"
  section-lg: "112px"
components:
  tag:
    backgroundColor: "transparent"
    textColor: "{colors.chalk}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.1rem"
    height: "44px"
  tag-orange:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.1rem"
    height: "44px"
  tag-solid:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.1rem"
    height: "44px"
  tag-dark:
    backgroundColor: "{colors.tar}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.1rem"
    height: "44px"
  field-input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.7rem 0.8rem"
    height: "44px"
  logo:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 8px"
    height: "36px"
---

# Design System: DEAIDEV

## Overview

**Creative North Star: "The Load-Rated Rigging Plan"**

DEAIDEV is presented as a working rigging loft, not a portfolio skin. Every project is a load: it hangs from a named anchor, carries a stated outcome, and travels with a provenance tag. The page reads like an inspection board signed off in the field — hi-vis orange fields, tar-black equipment labels, galvanized steel body text, chalk paper, and webbing yellow reserved for a live state. Nothing floats. Nothing glows. The work is the weight, and the interface is the hardware holding it.

The visual world is deliberately split into two working surfaces. Orange and tar fields carry the hero board, the selected work, the pricing panel, and the final call; chalk fields carry the process, the thinking, and the form. Sections meet on hard 2px rules rather than shadows. A single committed orange does the structural work at page scale; yellow appears only as a hover fill or an active marker. Archivo's variable width axis gives display type its stencilled, engineered compression and expansion; DM Mono appears only where a number, identifier, or measurement is being reported.

Motion is physical and sparing: the work register settles into place once on entry, the process rail draws itself as it enters the viewport, and hover states shift colour and rule weight in 160ms. There is no canvas, no 3D layer, no cursor replacement, no smooth-scroll hijack, and no entrance animation on every section. Reduced-motion users receive the fully settled page.

**Key characteristics:**

- Committed hi-vis orange fields against tar and chalk, not a neutral template with an accent
- 2px rules, square corners, exposed structure; zero shadows, gradients, glass, or blur
- Archivo variable for display, reading, and labels; DM Mono only for measurements and identifiers
- Rigging-plan vocabulary: rig numbers, file numbers, load rows, inspection notes, outcome tags
- Alternating dark equipment bands and chalk paper bands with hard, unblurred edges
- 44px targets, visible currentColor focus rings, and AA contrast across every surface

## Colors

A committed industrial signal palette: orange owns whole regions, tar and chalk alternate as work surfaces, and steel carries the reading text. Yellow is a live state, never a second brand colour.

### Primary

- **Load Orange** (`{colors.orange}` — `#f15a24`): the hero board, final CTA panel, outcome plates, primary tags, and the active nav rule. `{colors.ink}` on Load Orange is 5.42:1; white is not used on it.
- **Deep Rust** (`{colors.orange-deep}` — `#b83a12`): the on-paper variant for links, list markers, field labels, and small accent text where Load Orange would be too light. 5.0:1 on `{colors.chalk}`.

### Secondary

- **Webbing Yellow** (`{colors.yellow}` — `#f2c230`): hover fills, the live status dot, and active list markers. It is a state signal, not a surface. Never body text on chalk.

### Neutral

- **Tar** (`{colors.tar}` — `#121314`): the page frame, dark work bands, header, and footer. 16.18:1 with `{colors.chalk}`.
- **Tar 2** (`{colors.tar-2}` — `#1b1d1e`): panels and hover rows inside dark bands.
- **Tar 3** (`{colors.tar-3}` — `#242728`): raised dark chips and quiet dividers. `{colors.steel}` on it is 4.94:1.
- **Galvanized Steel** (`{colors.steel}` — `#8d9599`): body and secondary text on dark. 6.10:1 on Tar, 5.55:1 on Tar 2.
- **Steel Light** (`{colors.steel-light}` — `#b7bdbf`): reserved for the brightest small metadata on dark.
- **Chalk** (`{colors.chalk}` — `#f2efe6`): paper bands and the primary light surface.
- **Chalk 2** (`{colors.chalk-2}` — `#e7e1d3`): inline code, table headers, and quiet paper fills.
- **Chalk 3** (`{colors.chalk-3}` — `#d6cdbb`): reserved paper depth and disabled fills.
- **Ink** (`{colors.ink}` — `#151515`): primary text on paper and on orange; the logo's counter.
- **Ink 2** (`{colors.ink-2}` — `#231e1a`): running prose on paper where Ink is too hard.
- **Ink Soft** (`{colors.ink-soft}` — `#3b3831`): secondary text on paper. 10.17:1 on Chalk.
- **Hairline Dark** (`{colors.line-dark}` — `#363b3d`): 1–2px rules on dark.
- **Hairline Light** (`{colors.line-light}` — `#bdb4a3`): 1px rules and table borders on paper.
- **Danger** (`{colors.danger}` — `#b42318`): field errors on paper. 5.72:1 on Chalk.
- **Success** (`{colors.success}` — `#226b43`): reserved status colour.

**The Committed Field Rule.** Orange is a field, not a highlight. It owns entire regions — the hero board, the outcome plate, the CTA card — and is never sprinkled as a decoration on a neutral layout.

**The One Signal Rule.** Yellow marks a live state (hover fill, active dot). It is never a second brand colour, never body text on paper, and never used to make a quiet surface louder.

## Typography

**Display Font:** Archivo variable (with Helvetica Neue, Arial)
**Body Font:** Archivo variable (same family, width axis at normal)
**Label/Mono Font:** DM Mono (with ui-monospace, SFMono-Regular)

**Character:** A sign-painter's grotesque with an engineering office's measurement hand. Archivo is pushed wide and heavy for the board headlines (118% width) and pulled narrow for labels (78–82%), which gives the page its stencilled, load-chart voice without a second display family. DM Mono is a tool, not a costume: it appears only where a rig number, file number, measurement, or timestamp is actually being reported.

### Hierarchy

- **Display** (800, `clamp(3rem, 7.6vw, 6rem)`, 0.88, -0.038em, 118% width): the home hero and top-level statements. Maximum one per viewport.
- **Headline** (800, `clamp(2.5rem, 5.4vw, 4.5rem)`, 0.92, -0.035em, 118%): page titles and the closing call.
- **Title** (800, `clamp(2rem, 4vw, 3.25rem)`, 0.98, -0.03em, 118%): section titles and case-study headlines.
- **Subhead** (700, `clamp(1.3rem, 2vw, 1.7rem)`, 1.15, -0.015em, 108%): row titles and panel headings.
- **Body** (400–600, 1rem, 1.65): running copy capped at 56ch; 15px is the card and list step. `{colors.steel}` on dark, `{colors.ink-soft}` on paper.
- **Label** (700, 0.6875rem, 0.1em, uppercase, 78% width): rig labels, field labels, nav items, and metadata. 11px is the floor.
- **Data** (400/500, 0.75rem, 1.4, tabular numerals): file numbers, dates, counts, outcomes, and stack strings.

**The Measurement Rule.** If a value is not an identifier, a number, a timestamp, or code, it does not get DM Mono. Mono is evidence, not atmosphere.

**The 11px Floor Rule.** Functional labels never render below 0.6875rem (11px). The small 9–10px exceptions exist only inside the hero register's already-large row hierarchy and must not spread.

**The No-Kicker Rule.** A heading carries its own weight. No small tracked label sits above a heading to announce it.

## Layout

- **Container:** `1320px` maximum with `clamp(1.25rem, 3vw, 2.5rem)` side padding for the board and work surfaces; `900px` for reading-led pages.
- **Page frame:** sticky 72px header, full-width alternating bands, footer with a 5/3/4 column split.
- **Grid:** a 12-column editorial grid on the home and index pages. The work register and project rows use narrow index, wide evidence, outcome plate, and action columns; they are lists, not a uniform card grid.
- **Section rhythm:** 80px vertical padding on standard sections and 112px on the major bands; the hero uses 40–56px internal padding. More space above a heading than below it.
- **Home hero:** a chalk rigging board with a full-width equipment label bar, a 7/5 split between the offer and the work register, and a dark inspection-note strip closing the board.
- **Bands:** chalk paper for process, thinking, form, and the closing call; tar for selected work, pricing, the header, and the footer; orange for outcome plates and the final "what happens next" card.
- **Responsive:** the hero stacks offer → register → inspection note; work rows collapse from four columns to a single column with the outcome plate inline; the header becomes a 44px disclosure menu below 768px; all grids go single-column below 480px with no horizontal scrolling.

## Elevation & Depth

Flat by construction. Depth comes from surface changes (tar → tar-2 → tar-3, chalk → chalk-2) and 2px rules, never from shadow. There are no drop shadows, no inner shadows, no glass, no blur, and no gradients as decoration.

The only patterned ground is the 80px graticule on the orange and chalk **board** surfaces. It is functional: it reads as the ruled surface of a rigging or inspection board. It never appears on ordinary paper panels, inside cards, or behind body copy.

**The Flat Board Rule.** A surface is separated by a rule or a colour change, never by elevation. If a new element needs a shadow to read, it is in the wrong container.

## Shapes

Square corners throughout (`0` radius). Borders are 2px on structural edges and 1px on quiet dividers. The recurring silhouettes are the small ring marker (the tag dot and the process node), the equipment-label rectangle, and the stamped logo block. Rounded pills are not part of the world; circles survive only as 6–9px markers and process nodes.

## Components

### Header

Sticky 72px tar bar with a 2px bottom rule. Left: stamped logo. Right: numbered nav items (01 Projects, 02 About, 03 Blog) and an orange "Let's talk" tag. Active route: yellow text with an orange 2px underline and `aria-current="page"`. Hover: yellow text with an orange rule. Mobile: 44px menu button, full-width disclosure rows, Escape closes, body scroll locked while open.

### Logo

A stamped monogram lockup: a 36px Load Orange plate with a 2px chalk border holding an ink geometric **D** whose counter is a circular shackle eye. Beside it, **DEAIDEV** in Archivo 800 at 18px with −0.04em tracking; "RIG / 01" sits below in DM Mono at large widths only. One lockup in header and favicon, OG, and apple-touch assets carry the same mark. On light surfaces the plate border becomes ink; the mark itself never inverts.

### Tags and Buttons

All actions are 44px tags with a 2px `currentColor` border, square corners, 11–12px tracked uppercase, and a leading 8px ring. Variants: `tag-orange` (orange field, ink text, used for the primary action on dark), `tag-solid` (chalk field, ink text, on paper), `tag-dark` (tar field, chalk text, on paper), `tag-ghost` (transparent, inherits the surface). Hover fills with yellow and ink text. Focus is a 3px currentColor outline with 3px offset.

### Work register (signature)

A tar panel with an orange equipment-label header ("Work register / 05 files"). Rows are full-width links with a vertical rail, a white ring marker, a file number, the project title, provenance in mono, and an outcome value in orange on the right. Rows separate with 1px dark rules. Hover moves the row to tar-2 and fills the ring with yellow. The panel closes with a full-width ghost action.

### Case-study row

A list row, not a card: file number, outcome headline, context, three `+` approach bullets, a mono tech line, an outcome plate (orange for the lead item, outlined for the rest), provenance, and an "Open job file" tag. Hover raises a 2px orange top rule across the row and shifts the headline to yellow.

### Outcome plate

A 2px-bordered plate carrying a small label, a 3xl–5xl outcome value, a one-line explanation, and a provenance line. The lead item is an orange field with ink text; the rest are outlined dark plates with orange values. It is the page's repeated proof unit.

### Process rail

A four-step horizontal rail on paper with a 2px ink line, 36px circled step numbers filled orange, and body copy below. The line may draw on entry; the content is visible without it. Steps stack vertically below 768px.

### Form fields

44px minimum, white fill, 2px ink border, square corners, 16px text. Labels are 11px tracked uppercase. Focus is a 3px orange outline with a 1px offset. Invalid fields get a danger border, a pale error fill, `aria-invalid`, and a field-level message. Submit builds a `mailto:` draft and shows a "One more step" panel that never claims a message was sent.

### Prose

17px reading size at 1.75 line height, capped near 64ch. Links are Deep Rust with a 2px underline; inline code sits on chalk-2; code blocks are tar with a 2px ink border. Blockquotes use a 2px orange top rule and a 1px bottom rule — never a coloured side tab. Lists use orange markers.

## Do's and Don'ts

### Do

- **Do** alternate tar, chalk, and orange bands with hard 2px edges.
- **Do** commit whole regions to Load Orange: hero board, outcome plate, final CTA panel.
- **Do** use Deep Rust for accent text and links on chalk; Load Orange fails contrast there.
- **Do** keep body text at Galvanized Steel on dark and Ink Soft on paper.
- **Do** use Archivo's width axis for hierarchy and reserve DM Mono for identifiers, numbers, and code.
- **Do** state provenance on every project and keep every rendered link real.
- **Do** keep every control at 44px and every focus ring visible.
- **Do** make the work itself the loudest thing on the page.

### Don't

- **Don't** add drop shadows, glass, blur, gradient text, or decorative gradients.
- **Don't** round cards, tags, inputs, or panels; circles belong only to markers and process nodes.
- **Don't** introduce a second accent hue; yellow is a live state, not a brand colour.
- **Don't** place the 80px graticule on ordinary paper panels or behind body copy.
- **Don't** use coloured left or right borders above 1px on cards, quotes, callouts, or alerts.
- **Don't** use mono for running copy, headlines, or "technical" atmosphere.
- **Don't** use a small tracked kicker above a heading.
- **Don't** publish invented metrics, client quotes, availability windows, or response-time promises.
- **Don't** reintroduce a 3D canvas, particle field, custom cursor, smooth-scroll hijack, or page-transition overlay.
- **Don't** render `#` links as if they were live demos or source.
