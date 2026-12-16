# SVG Studio — Roadmap

How this project is planned: **risk first, features last.** SVG Studio is one
large, dependency-free vanilla app (app.js alone wires dozens of editors), so
the cheapest way to keep shipping is to make every existing function
machine-checkable before adding anything new. A feature that has no smoke
assertion is treated as a feature that is already broken.

## Phase 0 — Protect what works (now)

- [x] Headless audit of banners, logos, shapes and the Trace-On pipeline
      (`npm test`, no browser needed).
- [x] Real-app smoke suite in Chromium/Electron (`npm run test:smoke`):
      boot, all 24 templates (render + own contrast audit + uniqueness),
      SVG/PNG export, free-move drag/lock/undo, duplicate/delete,
      inspector text/fill edits, every tab, language round-trip,
      session restore across a reload, phone-width layout.
- [x] A quality gate on every push / pull request, and the same gate
      required before any release build starts.

## Phase 1 — Harden

- [ ] Performance budgets (template switch, drag frame, trace on a large
      image) asserted in the smoke suite.
- [ ] Accessibility pass: keyboard-only walkthrough, focus order, names
      for icon-only controls, dialog focus trap.
- [ ] One user-visible error surface: uncaught errors show a dismissible
      notice instead of failing silently in a `catch (e) {}`.
- [ ] Save reliability: corruption-tolerant config restore (bad JSON
      currently falls back, partial legacy configs are not validated).

## Phase 2 — Grow (only on top of Phase 1)

- [ ] Workspace import/export (banner config + draw gallery as one file).
- [ ] Template search: keyboard navigation and "recently used".
- [ ] Split app.js into modules **after** the smoke suite covers the split
      surface (pure move, no behaviour change, asserted by the same suite).

## Standing rules

1. No feature ships without at least one smoke assertion.
2. Never mix a test-only change with an app-code change in one commit.
3. Every release artifact is verified after upload (APK contains the new
   assets, icons have correct shapes) instead of trusting "build success".
4. `sw.js` cache is bumped whenever a shipped asset changes.
5. The locked identity in DESIGN.md wins over any generic design-lint
   finding: glass, aurora, brand gradient, glow and pill chrome stay.
6. The AI-tool landscape and the offline/online boundary are recorded in
   `docs/ai-tool-map.md`; check it before adding any AI-powered feature.
