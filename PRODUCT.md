# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Tanzir (inferred from the three source banners) — a maker publishing free,
offline-first tools (Digital Note, writewell, Mr.Robot). Primary situation:
he needs GitHub/social-preview banners for each release and currently builds
them as flattened raster images. Secondary users: anyone who wants a free,
no-account way to turn a raster image into editable SVG, or to make a clean
1200×630 product banner.

## Product Purpose

SVG Studio does three jobs in one offline page:
1. **Banner Studio** — regenerate the three existing banners as editable
   1200×630 SVG from one corrected template system (real `<text>`, not pixels).
2. **Trace-On** — convert any raster image into layered, editable SVG paths
   locally (inspired by baidu/Unlimited-SVG's "redraw any image as structured
   SVG"), with no model download, API key or server.
3. **Audit & Critique** — computed WCAG contrast checks for the current banner
   plus a written critique of the three original images and their fixes.

Success: the three `output/*-fixed.svg` files replace the raster originals,
pass every audit check, and a future banner takes minutes, not a raster-editor
rebuild.

## Positioning

Every other banner workflow either needs a paid design tool/account or ships
flattened pixels. This tool is free forever, works 100% offline in the browser,
and outputs real editable SVG that a coding agent can also generate and audit
from the command line (`node scripts/export-banners.js`).

## Operating Context

Desktop browser for banner editing; phone browser (~390px) must remain usable
(controls stack above preview). Exports are consumed on GitHub READMEs and
social-share cards, where images render at ~1200px down to ~600px thumbnails —
so thumbnail legibility is a shipping-size requirement, not an extra.

## Capabilities and Constraints

- Static site: `index.html` + `styles.css` + `js/banners.js` + `js/trace.js` +
  `js/app.js`. No build step, no dependencies, no network calls at runtime.
- `js/banners.js` is dual-environment (browser + Node) so banners can be
  generated/audited headlessly; `scripts/export-banners.js` writes
  `output/*.svg` and exits non-zero if any audit check fails.
- Trace-On caps input at 640px trace width and 16 colours for browser
  performance; output text becomes outlines (documented limitation).
- Banner copy constraints learned from the audit: card numbers must sum to the
  headline metric; badge carries one claim, CTA one action; no contradictory
  offline/online claims.

## Brand Commitments

- Family identity of the three source banners is preserved: deep-tinted
  backgrounds (navy-purple, deep green, near-black), one accent per product
  (cyan, lime, cyan), white stat card, heavy two-line headline with the second
  line in accent, `by Tanzir` signature, GitHub URL + platform footer.
- Bilingual UI voice: English labels with Bangla hints (user's working mix).

## Evidence on Hand

- Source images: the user-attached `image.png` (Digital Note),
  `image-2.png` (writewell), `image-3.png` (Mr.Robot) — critiqued in the
  Audit tab and in `skills/svg-graphics-design/reference/three-banner-critique.md`.
- Generated fixes: `output/digital-note-fixed.svg`,
  `output/writewell-fixed.svg`, `output/mr-robot-fixed.svg` — each passes
  `scripts/export-banners.js` audit (11/11 checks) and was visually verified
  rendered at full size.
- References: https://github.com/baidu/Unlimited-SVG (Trace-On concept),
  https://github.com/pbakaus/impeccable + https://impeccable.style/ (design workflow).

## Product Principles

1. Editable output beats pretty pixels — if copy can't be edited, it isn't done.
2. Claims must be internally consistent (numbers sum, one claim per slot).
3. Free means free: no account, no key, no server, no tracking — offline-capable.
4. Verify at shipping sizes and in the audit, never from one look.
5. One template system per product family; variation lives in tokens, not layout.

## Accessibility & Inclusion

- Banner templates target WCAG contrast: body text ≥ 4.5:1, large/bold ≥ 3:1,
  computed and enforced by the in-app audit (fail = fix before export).
- Exported SVGs carry `<title>`/`<desc>`; colour dots never carry meaning alone
  (every row has a text label and value).
- Tool chrome: visible focus ring, ≥44px targets, keyboard-operable tabs and
  dropzone, `prefers-reduced-motion` respected.
