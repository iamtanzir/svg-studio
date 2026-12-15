---
name: SVG Studio
description: Offline SVG banner studio + image-to-SVG tracer — 3D glassmorphism chrome over an aurora scene, three fixed 1200x630 banner templates
colors:
  studio-bg: "#070b14"
  studio-panel: "rgba(255,255,255,0.07)"
  studio-panel2: "rgba(255,255,255,0.055)"
  studio-panel-solid: "#111a2b"
  studio-line: "rgba(255,255,255,0.14)"
  studio-line-hover: "rgba(255,255,255,0.28)"
  studio-checker: "#2a3446"
  studio-accent-hover: "brightness(1.07) + cyan glow"
  studio-accent2: "#a78bfa"
  studio-shadow: "rgba(0,0,0,0.35)"
  studio-text: "#f2f6fc"
  studio-muted: "#b9c7dd"
  studio-faint: "#93a7c4"
  studio-focus: "#7dd3fc"
  studio-accent: "#22d3ee"
  studio-accent-ink: "#05222b"
  studio-ok: "#4ade80"
  studio-bad: "#f87171"
  banner-digitalnote-bg: "#171233"
  banner-digitalnote-accent: "#22c8e5"
  banner-writewell-bg: "#05231b"
  banner-writewell-accent: "#b8e62e"
  banner-mrrobot-bg: "#05080f"
  banner-mrrobot-accent: "#22d3ee"
  banner-card: "#ffffff"
  banner-card-label: "#1c2330"
  banner-card-value: "#505a6a"
typography:
  display:
    fontFamily: "Archivo, 'Arial Black', Arial, Helvetica, sans-serif"
    fontSize: "72px-84px"
    fontWeight: 900
    lineHeight: 1.12
  body:
    fontFamily: "Archivo, Arial, Helvetica, sans-serif"
    fontSize: "27px"
    fontWeight: 400
    lineHeight: 1.33
  studio:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  studio-title:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 800
  studio-lg:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 800
  studio-label:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 700
  studio-body-sm:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 400
  studio-hint:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 400
  studio-xs:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 700
  studio-caption:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
  studio-micro:
    fontFamily: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 700
  studio-mono:
    fontFamily: "ui-monospace, 'Cascadia Mono', Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  studio-panel: "20px"
  studio-dialog: "18px"
  studio-field: "10px"
  studio-field-lg: "12px"
  studio-field-xl: "14px"
  studio-focus: "6px"
  studio-chip: "5px"
  studio-pill: "999px"
  banner-tile: "22px"
  banner-card: "28px"
  banner-cta: "26px"
  banner-badge: "24px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  banner-safe-margin: "72px"
  banner-card-pad: "28px"
components:
  button-primary:
    backgroundColor: "linear-gradient(135deg, #22d3ee, #60a5fa, #a78bfa)"
    textColor: "{colors.studio-accent-ink}"
    rounded: "{rounded.studio-pill}"
    padding: "11px 18px"
  button-default:
    backgroundColor: "rgba(255,255,255,0.09)"
    textColor: "{colors.studio-text}"
    rounded: "{rounded.studio-pill}"
    padding: "11px 18px"
  banner-stat-card:
    backgroundColor: "{colors.banner-card}"
    textColor: "{colors.banner-card-label}"
    rounded: "{rounded.banner-card}"
  banner-cta:
    backgroundColor: "{colors.banner-digitalnote-accent}"
    rounded: "{rounded.banner-cta}"
---

# Design System

> Frontmatter above is normative. Prose below must never contradict it.
> Two surfaces share this file: the **studio chrome** (the tool UI) and the
> **banner templates** (the artwork the tool exports). Tokens are extracted
> from `styles.css` (chrome) and `js/banners.js` (banners).

## Overview

Creative North Star: **"The Glass Prism"** — frosted-glass panels float
over a slow aurora of the brand hues (cyan → violet on deep navy); the
chrome is something you look *through* at the artwork, with real
backdrop blur, inner top-light and deep soft shadows giving the 3D lift.
Committed by explicit user brief (2026-12-13): glassmorphism is the
studio chrome's world; the exported banner templates keep their own
established identity below.

> **LOCKED IDENTITY — user-pinned 2026-12-15.** Glass panels, the aurora
> scene, the cyan→violet brand gradient, soft glow shadows and pill chrome
> are this project's committed look (user: "pls lock it for this project").
> Generic design-lint passes may flag them as decoration; that is expected
> and must be ignored here. The user brief always wins: do not remove,
> flatten or "neutralise" these in any future design pass. Only an
> explicit redesign request from the user may replace them.

Aesthetic philosophy: Operate-mode restraint for the tool (scan, edit, export);
Persuade-mode commitment for the banners (one product, one claim, one action).
The banners deliberately preserve the user's existing family identity (refinement,
not redesign): deep tinted ground, heavy two-line headline, white stat card.

Visual anti-references: gradient-text headlines, purple-blue gradient defaults
(on the banners), nested cards, hero-metric templates with a giant number doing
all the talking, pale grey small text, decorative blobs behind banner content.
(Studio-chrome blobs are the committed glass scene, not banner decoration.)

## Colors

Studio chrome (3D glassmorphism, committed 2026-12-13 by explicit brief):
frosted panels `rgba(255,255,255,0.07)` / nested `0.055` over an animated
aurora scene on `#070b14`, backdrop blur 18px saturate(160%), hairline
`rgba(255,255,255,0.14)` → hover `0.28`, text `#f2f6fc`, muted `#b9c7dd`
(≈7.5:1 on glass-over-navy), accent `#22d3ee`, accent-2 `#a78bfa`, pass
`#4ade80`, fail `#f87171`. Primary actions use the brand gradient
(cyan → blue → violet) with dark ink `#05222b` (≥4.5:1 at both ends).
Where backdrop-filter is unavailable, panels fall back to solid
`rgba(15,23,38,0.94)`.

Banner templates (per product token set; card always white):
- Digital Note: bg `#171233`, accent `#22c8e5`, tile `#6c5ce7`.
- writewell: bg `#05231b`, accent `#b8e62e`, tile `#087f5f`.
- Mr.Robot: bg `#05080f`, accent `#22d3ee`, tile `#0d1424` with the original
  cyan→violet gradient stroke kept as a pinned brand detail (tile border only).
- Card text: label `#1c2330`, value/subtitle `#505a6a` (6.97:1 on white —
  replaces the originals' pale grey ~3:1).
- Contrast rules (enforced by `auditConfig` in `js/banners.js`): body text
  ≥ 4.5:1 on its ground; large/bold ≥ 3:1. Secondary text is tinted from the
  surface hue at a lightness that passes — never neutral pale grey.

## Typography

Banners: Archivo/`Arial Black` fallback at weight 900 for headline and product
name (the family's voice), letter-spacing −2 on headlines; Archivo/Arial body
for subtitle (27px), rows (21px), footer (22–24px). Headline is exactly two
lines; line 2 is accent solid colour — never gradient text, no dangling comma.

Studio chrome: Avenir Next/Segoe UI/system stack, 800 headings with −0.01/−0.02em
tracking, tabular numerals in trace/audit readouts.

## Layout

Studio: two-column workbench (390px sticky controls + flexible preview),
stacking to one column under 1080px; audit view is two panels side by side,
stacking under 1080px; phone (~390px) verified — no page-level horizontal
scroll, audit table drops its "Needs" column under 560px instead of clipping.

Banners: one 1200×630 grid for all three products. 72px safe margin on every
side. Logo row and stat card share the same top baseline (y=64). Stat card is
right-aligned (x=752, w=376); its height is computed from its rows
(28 pad + 84 header + divider + 46/row + CTA 52 + 28 pad) — dead space is
structurally impossible. Footer divider at y=566, footer text baseline y=604.

## Elevation & Depth

Studio: layered glass depth — diagonal glass gradient + backdrop blur +
inner top highlight (`inset 0 1px 0 white 14%`) + deep soft drop shadow
(0 24px 48px, black 45%); a subtle sheen sweeps panels on hover (the one
authored motion moment, killed under reduced-motion). Buttons lift 1px
and deepen shadow on hover; primary actions glow cyan. Banners: white card floats via a single drop shadow
(`feDropShadow` dy 16, blur 18, 0.38 black). Decorative corner arcs are flat,
≤8% accent opacity, behind everything, clipped by the canvas edge on purpose.

## Shapes

Studio: 16px panels, 12px fields, pill buttons/tabs. Banners: 22px icon tile,
28px card, 24px badge pill, 26px CTA pill, metric ring = circle r42 stroke 6.
Icon glyphs are authored SVG paths at ≥6px stroke (1200-scale) so they survive
thumbnail size — the original hairline robot failed this.

## Components

- Tabs: floating glass pill bar, active = brand-gradient pill/dark ink with
  cyan glow; `role=tablist` with `aria-selected`, roving tabindex.
- Buttons: glass pills (48px min height), hover lift + border brighten,
  active 1px press, primary = brand gradient with dark ink + glow, visible
  `:focus-visible` outline (3px `#7dd3fc`), disabled at 45% opacity. Colour
  inputs 52×44px with hex readout.
- Inputs: inset glass wells (44px), hairline border → brighter on hover,
  sky border on focus.
- Banner components: badge (dot + one claim), stat card (metric ring + title/
  sub + divider + rows + CTA), footer (URL accent left, platforms muted right).

## Do's and Don'ts

- Do: one claim per badge, one action per CTA; rows that sum to the metric;
  contrast computed and green before export; render-check at 1200px and ~600px.
- Do: leave font-fit buffers (metric-in-ring, CTA-in-pill, card title) — fonts
  vary by renderer; the 305+ ring overflow was found exactly this way.
- Don't: ship flattened raster text when editable SVG is possible.
- Don't: pale grey values on white, hairline icons, dangling punctuation,
  duplicated claims, contradictory offline/online badges.
- Don't: nest cards, add gradient text, or let decorative shapes sit behind
  content by accident.
- Don't: stack interactive elements without an explicit `gap` (flex/grid),
  and never ship without an overlap check at phone (~390px) and desktop
  widths — caught twice on 2026-12-13: the Pause/Restart pills touched
  (zero-gap flex column), and the active tab crowded the tab-bar corner
  when tabs wrapped. Measure rects, don't eyeball.
