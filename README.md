# <img src="output/logos/svg-studio-logo.svg?v=9" width="36" alt="SVG Studio logo"> SVG Studio — ফ্রি গ্রাফিক্স ডিজাইন টুল

<p align="center">
  <img src="output/svg-studio-banner.svg" alt="SVG Studio banner">
</p>

<p align="center">
  <img src="output/platforms/android.svg" width="36" alt="Android">
  <img src="output/platforms/apple.svg" width="36" alt="iOS / macOS">
  <img src="output/platforms/windows.svg" width="36" alt="Windows">
  <img src="output/platforms/linux.svg" width="36" alt="Linux">
  <img src="output/platforms/web.svg" width="36" alt="Web">
</p>

> ছবি → **editable SVG** · ফ্রি, offline, no account, no key
> Unlimited-SVG-এর "Trace On" আইডিয়া + Impeccable design workflow

একটা static web app (কোনো server/build/dependency ছাড়া) যাতে:

1. **Banner Studio** — আগের ৩টি ব্যানারের (Digital Note, writewell, Mr.Robot)
   corrected editable SVG template + **Custom (blank)** preset যেকোনো নতুন
   product-এর জন্য। সব টেক্সট আসল `<text>` — pixel না, তাই যেকোনো সময় edit
   করা যায়। Download SVG / PNG 2× / Copy code। Markup inspector-এ syntax
   highlight, line number, find/replace, format, optimize, validate, zoom ও
   device preview। Templates tab-এ ready-made gallery (search/category) থেকে
   যেকোনো design Banner Studio-তে নিয়ে edit করা যায়। এখন ২৪টি template (food/travel/fitness সহ) — প্রতিটার নিজস্ব colour code, font, layout, background motif, badge ও copy, কোনোটার সাথে কোনোটার মিল নেই।
   **Move mode (Canva/Figma-style)** — preview-এ যেকোনো element মাউস/আঙুলে ধরে free-style সরানো, multi-select (Shift), front/forward/backward/back, lock, snap 8px, overlap highlight, undo ও reset। Selection-এর জন্য **element inspector**: text, fill colour, font family, size, opacity, rotate বদলানো, symbol যোগ (star/heart/check/arrow/dot/spark), duplicate ও delete। সব edit cfg-এর সাথে save হয় এবং SVG/PNG export-এ যায়।
   **Session restore** — page refresh করলে আগের tab, scroll position, zoom, background এবং move mode-ই ফিরে আসে; banner, Draw Studio-র drawing আর language-ও persist করে।
   **Logo Maker** tab — initials/wordmark/shape/রঙ দিয়ে 1024×1024 logo,
   SVG + PNG export। Logo template gallery (category/search, click to load),
   colour palettes, PNG 256–2048 sizes আর transparent background যোগ হয়েছে। **Real 3D glass 360° view** — drag করে পূর্ণ 360°
   orbit, auto-spin turntable, frosted-glass gloss সহ perspective slab;
   current angle-ই SVG/PNG export-এ যায়, পাশাপাশি animated spin SVG। কোণ square/round/rounded user-এর পছন্দমতো (radius slider + presets), পেছনেও logo দেখায়, আর side angle-এ layered glass edge — পূর্ণ 360°-তে কখনো ফাঁকা নয়।
2. **Trace-On** — যেকোনো raster ছবি (PNG/JPG/WebP) drop করলে সেটা layered
   editable SVG path-এ পরিণত হয়, সম্পূর্ণ browser-এর ভিতরেই।
3. **Draw Studio** — নিজের SVG আঁকার free canvas editor: Pencil/Pen/Blob
   brush, shape library, Text, Eraser, node edit, multi-select + box select,
   resize handles, Layers, Undo/Redo, Arrange, boolean Combine (union/
   intersect/subtract/exclude), Import SVG, grid/snap, rulers + guides,
   command palette, local gallery, SVG/PNG export। Per-layer 3D transform
   (cube toggle, Rotate X/Y/Z, Z depth, shared scene, cube demo), keyframe
   timeline (fade/scale/move/rotate/draw/camera + easing, audio sync, VTT
   captions), SVG→3D extrude (STL/OBJ export), icon library ও icon editor
   (recolor/padding/stroke/background/text) যোগ হয়েছে। Trace-এ background
   remover, 2×/4× upscale আর Iconize (square mono PNG/SVG) আছে।
4. **Audit** — প্রতিটা রঙের contrast ratio হিসাব করে PASS/FAIL।

## চালানোর নিয়ম

সবচেয়ে সহজ: `index.html` ফাইলটা সরাসরি browser-এ খুলুন (internet লাগে না)।

অথবা local server দিয়ে:

```bash
npm run serve        # python -m http.server 8000
```

Headless export + audit (AI agent / CI-এর জন্য):

```bash
npm run export       # output/*.svg লিখে সব contrast check প্রিন্ট করে
npm test             # শুধু audit; কোনো check fail হলে exit code 1
```

## Trace-On কীভাবে কাজ করে

Inspired by Unlimited-SVG
(“redraws any image as a structured, editable SVG”)। কোনো model download বা
API key ছাড়া classic tracing pipeline browser-এই চলে:

1. **Colour quantization** — 5-bit histogram → farthest-point seeding →
   weighted k-means refinement (2–16টি রঙ)
2. **Marching squares** — প্রতিটা রঙের contour loop বের করা হয়
3. **Loop assembly + simplification** — collinear point সরিয়ে path ছোট করা
4. **Layered SVG** — প্রতি রঙে একটা editable `<path>` (`fill-rule="evenodd"`)

সীমাবদ্ধতা: traced ছবির টেক্সট outline হয়ে যায় (live text থাকে না) — editable
লেখা চাইলে Banner Studio template ব্যবহার করুন।

## Apps — Web / PC / Mobile

Eki app shell tinti vabe use kora jay — jaigamoto eki kaj, eki data:

- **Web / PWA:** `index.html` browser-e khulun; PWA manifest + offline
  service worker ache, tai phone/PC browser theke **install** kore
  home screen/desktop app-er moto use kora jabe (offline-o cholbe)।
- **PC app (Windows):** `desktop/` folder-e Electron wrapper ache —
  `cd desktop && npm install && npm run build` korle `desktop/release/`-এ
  portable `.exe` + installer hobe, nijer icon soho।
- **Mobile app (Android):** `mobile/` folder-e Capacitor config ache —
  JDK 21 + Android SDK 35 thakle `cd mobile && npm install && npm run android:apk`
  korle APK hobe। SDK chara PWA install-i mobile-er jonno ready solution।
- **Icons:** `scripts/make-icons.py` (resvg-py + Pillow) master logo theke
  sob size-er icon banay (192/512/maskable/touch/.ico)।

## Impeccable সেটআপ (official)

- Impeccable (open-source design workflow)
- Install: `npx impeccable install` (project root-এ)
- তারপর tool reload করে: `/impeccable init`, `/impeccable critique`,
  `/impeccable audit`, `/impeccable live`

এই প্রজেক্টের `PRODUCT.md` / `DESIGN.md` Impeccable workflow অনুযায়ী তৈরি।

## Project structure

```
svg-banner-studio/
├── index.html              # UI (5 tabs: Banner / Trace-On / Logo / Draw / Audit)
├── styles.css              # studio chrome-এর design tokens
├── js/banners.js           # banner template + presets + audit (browser+Node)
├── js/trace.js             # Trace-On: image → layered SVG (browser+Node)
├── js/app.js               # UI wiring
├── js/draw.js              # Draw Studio: canvas vector editor
├── scripts/export-banners.js  # headless export + audit (--check)
├── output/                 # *-fixed.svg (generated)
├── PRODUCT.md / DESIGN.md  # Impeccable docs
└── README.md
```

License: **GNU AGPL v3** (এই টুলের কোড — পুরো text `LICENSE` ফাইলে)। Banner artwork Tanzir-এর নিজের product-এর।
