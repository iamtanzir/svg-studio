# SVG Studio — ফ্রি গ্রাফিক্স ডিজাইন টুল

> **সরাসরি খুলুন (PC, offline):** `file:///C:/Users/User/.config/opencode/svg-banner-studio/index.html`
> Folder-এর নাম একই থাকবে — শুধু app-এর নাম **SVG Studio**।

> ছবি → **editable SVG** · ফ্রি, offline, no account, no key
> baidu/Unlimited-SVG-এর "Trace On" আইডিয়া + Impeccable design workflow

একটা static web app (কোনো server/build/dependency ছাড়া) যাতে:

1. **Banner Studio** — আগের ৩টি ব্যানারের (Digital Note, writewell, Mr.Robot)
   corrected editable SVG template + **Custom (blank)** preset যেকোনো নতুন
   product-এর জন্য। সব টেক্সট আসল `<text>` — pixel না, তাই যেকোনো সময় edit
   করা যায়। Download SVG / PNG 2× / Copy code।
   **Logo Maker** tab — initials/wordmark/shape/রঙ দিয়ে 1024×1024 logo,
   SVG + PNG export।
2. **Trace-On** — যেকোনো raster ছবি (PNG/JPG/WebP) drop করলে সেটা layered
   editable SVG path-এ পরিণত হয়, সম্পূর্ণ browser-এর ভিতরেই।
3. **Audit & Critique** — প্রতিটা রঙের contrast ratio হিসাব করে PASS/FAIL।

## চালানোর নিয়ম

সবচেয়ে সহজ: `index.html` ফাইলটা সরাসরি browser-এ খুলুন (internet লাগে না)।

অথবা local server দিয়ে:

```bash
npm run serve        # python -m http.server 8000 → http://localhost:8000
```

Headless export + audit (AI agent / CI-এর জন্য):

```bash
npm run export       # output/*.svg লিখে সব contrast check প্রিন্ট করে
npm test             # শুধু audit; কোনো check fail হলে exit code 1
```

## Trace-On কীভাবে কাজ করে

Inspired by [baidu/Unlimited-SVG](https://github.com/baidu/Unlimited-SVG)
(“redraws any image as a structured, editable SVG”)। কোনো model download বা
API key ছাড়া classic tracing pipeline browser-এই চলে:

1. **Colour quantization** — 5-bit histogram → farthest-point seeding →
   weighted k-means refinement (2–16টি রঙ)
2. **Marching squares** — প্রতিটা রঙের contour loop বের করা হয়
3. **Loop assembly + simplification** — collinear point সরিয়ে path ছোট করা
4. **Layered SVG** — প্রতি রঙে একটা editable `<path>` (`fill-rule="evenodd"`)

সীমাবদ্ধতা: traced ছবির টেক্সট outline হয়ে যায় (live text থাকে না) — editable
লেখা চাইলে Banner Studio template ব্যবহার করুন।

## Impeccable সেটআপ (official)

- Repo: https://github.com/pbakaus/impeccable · Docs: https://impeccable.style/
- Install: `npx impeccable install` (project root-এ)
- তারপর tool reload করে: `/impeccable init`, `/impeccable critique`,
  `/impeccable audit`, `/impeccable live`

এই প্রজেক্টের `PRODUCT.md` / `DESIGN.md` Impeccable workflow অনুযায়ী তৈরি।

## AI agent-এর জন্য skill

`~/.config/opencode/skills/svg-graphics-design/` — পরবর্তীতে যেকোনো agent
এই নিয়ম অনুযায়ী banner বানাতে/সংশোধন করতে পারবে:
- `SKILL.md` — workflow + hard rules
- `reference/three-banner-critique.md` — ৩টি ছবির পুরো flaw/fix নথি
- `reference/trace-on-algorithm.md` — tracing pipeline-এর বিবরণ

## Project structure

```
svg-banner-studio/
├── index.html              # UI (3 tabs: Banner / Trace-On / Audit)
├── styles.css              # studio chrome-এর design tokens
├── js/banners.js           # banner template + presets + critique + audit (browser+Node)
├── js/trace.js             # Trace-On: image → layered SVG (browser+Node)
├── js/app.js               # UI wiring
├── scripts/export-banners.js  # headless export + audit (--check)
├── output/                 # *-fixed.svg (generated)
├── PRODUCT.md / DESIGN.md  # Impeccable docs
└── README.md
```

License: MIT (এই টুলের কোড)। Banner artwork Tanzir-এর নিজের product-এর।
