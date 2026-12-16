/*
 * app.js — UI wiring for SVG Studio.
 * Banner Studio (editable templates) · Trace-On (image→SVG) · Audit & Critique.
 * Everything runs locally in the browser: no server, no key, no upload.
 */
(function () {
  'use strict';
  var B = window.BannerKit, T = window.TraceKit;
  var $ = function (id) { return document.getElementById(id); };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ---------------- tabs ---------------- */
  var tabs = ['banner', 'templates', 'trace', 'logo', 'draw', 'audit'];
  var activeTab = 'banner';
  function showTab(name) {
    activeTab = name;
    tabs.forEach(function (t) {
      var on = t === name;
      $('tab-' + t).hidden = !on;
      var btn = $('tabbtn-' + t);
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
    });
    if (saveUi) saveUi();
  }
  tabs.forEach(function (t) {
    $('tabbtn-' + t).addEventListener('click', function () { showTab(t); });
  });
  $('gotoAuditBtn').addEventListener('click', function () { showTab('audit'); });

  /* ---------------- language: English (default) · Bangla · Banglish · Español ---------------- */
  var I18N = {
    en: {
      skip: 'Skip to tool', tagline: 'Image → editable SVG · free, offline, no key — Trace-On + Impeccable audit', language: 'Language',
      tabBanner: 'Banner Studio', tabBannerBn: '', tabTemplates: 'Templates', tabTemplatesBn: '', tabTrace: 'Trace-On', tabTraceBn: '',
      tabLogo: 'Logo Maker', tabLogoBn: '', tabDraw: 'Draw Studio', tabDrawBn: '', tabAudit: 'Audit', tabAuditBn: '',
      bannerTitle: 'Template', bannerTitleBn: '— fixed versions of the previous 3 banners', identity: 'Identity',
      tplTitle: 'Templates', tplTitleBn: '— ready-made designs, click to edit in Banner Studio',
      drawTitle: 'Draw Studio', drawTitleBn: '— draw your own SVG with pen/pencil/shapes',
      auditTitle: 'Live audit — current banner', auditTitleBn: 'contrast test for every colour pair',
      logoTplTitle: 'Logo templates', logoTplTitleBn: '— click a design to load it in the maker',
      drawTools: 'Tools', drawEdit: 'Edit', drawArrange: 'Arrange', drawCombine: 'Combine', drawCombineBn: '2+ shapes together',
      draw3dTitle: '3D Transform', draw3dBn: 'layer-based · cube icon', drawExtrudeTitle: 'SVG → 3D Extrude',
      drawIconsTitle: 'Icons', drawIconsBn: 'click to insert · Shift+click copies SVG',
      drawIconEditorTitle: 'Icon editor', drawIconEditorBn: 'selected layer',
      drawGalleryTitle: 'Gallery', drawGalleryBn: 'local only', drawLayersTitle: 'Layers', timelineTitle: 'Timeline',
      btnTrace: 'Trace image', btnTraceDl: 'Download traced SVG', btnDrawSvg: 'Download SVG', btnDrawPng: 'Download PNG'
    },
    bn: {
      skip: 'টুলে যান', tagline: 'ছবি → editable SVG · ফ্রি, অফলাইন, কোনো key নেই — Trace-On + Impeccable audit', language: 'ভাষা',
      tabBanner: 'ব্যানার স্টুডিও', tabBannerBn: 'ব্যানার বানাও', tabTemplates: 'টেমপ্লেট', tabTemplatesBn: 'রেডিমেড ডিজাইন', tabTrace: 'ট্রেস-অন', tabTraceBn: 'ছবি → SVG',
      tabLogo: 'লোগো মেকার', tabLogoBn: 'লোগো বানাও', tabDraw: 'ড্র স্টুডিও', tabDrawBn: 'ফ্রি ড্র', tabAudit: 'অডিট', tabAuditBn: 'contrast check',
      bannerTitle: 'টেমপ্লেট', bannerTitleBn: '— আগের ৩টি ব্যানারের fixed version', identity: 'পরিচয়',
      tplTitle: 'টেমপ্লেট', tplTitleBn: '— ready-made design, Banner Studio-তে edit করতে click করুন',
      drawTitle: 'ড্র স্টুডিও', drawTitleBn: '— pen/pencil/shape দিয়ে নিজের SVG আঁকুন',
      auditTitle: 'Live audit — বর্তমান ব্যানার', auditTitleBn: 'প্রতি রঙের contrast টেস্ট',
      logoTplTitle: 'লোগো টেমপ্লেট', logoTplTitleBn: '— একটা design click করলেই maker-এ লোড হবে',
      drawTools: 'টুলস', drawEdit: 'Edit', drawArrange: 'সাজান', drawCombine: 'Combine', drawCombineBn: '২+ shape একসাথে',
      draw3dTitle: '3D Transform', draw3dBn: 'layer-based · cube icon', drawExtrudeTitle: 'SVG → 3D Extrude',
      drawIconsTitle: 'আইকন', drawIconsBn: 'click করলে insert · Shift+click SVG copy',
      drawIconEditorTitle: 'Icon editor', drawIconEditorBn: 'selected layer',
      drawGalleryTitle: 'গ্যালারি', drawGalleryBn: 'local only', drawLayersTitle: 'লেয়ার', timelineTitle: 'টাইমলাইন',
      btnTrace: 'ছবি trace করুন', btnTraceDl: 'Traced SVG download করুন', btnDrawSvg: 'SVG download করুন', btnDrawPng: 'PNG download করুন'
    },
    ba: {
      skip: 'Tool-এ যান', tagline: 'ছবি → editable SVG · ফ্রি, offline, no key — Trace-On + Impeccable audit', language: 'Language',
      tabBanner: 'Banner Studio', tabBannerBn: 'ব্যানার বানাও', tabTemplates: 'Templates', tabTemplatesBn: 'টেমপ্লেট', tabTrace: 'Trace-On', tabTraceBn: 'ছবি → SVG',
      tabLogo: 'Logo Maker', tabLogoBn: 'লোগো বানাও', tabDraw: 'Draw Studio', tabDrawBn: 'ফ্রি ড্র', tabAudit: 'Audit', tabAuditBn: 'contrast check',
      bannerTitle: 'Template', bannerTitleBn: '— আগের ৩টি ব্যানারের fixed version', identity: 'Identity',
      tplTitle: 'Templates', tplTitleBn: '— ready-made design, Banner Studio-তে edit করুন',
      drawTitle: 'Draw Studio', drawTitleBn: '— pen/pencil/shape দিয়ে নিজের SVG আঁকুন',
      auditTitle: 'Live audit — বর্তমান banner', auditTitleBn: 'প্রতি রঙের contrast টেস্ট',
      logoTplTitle: 'Logo templates', logoTplTitleBn: '— একটা design click করলেই maker-এ লোড হবে',
      drawTools: 'Tools', drawEdit: 'Edit', drawArrange: 'Arrange', drawCombine: 'Combine', drawCombineBn: '২+ shape একসাথে',
      draw3dTitle: '3D Transform', draw3dBn: 'layer-based · cube icon', drawExtrudeTitle: 'SVG → 3D Extrude',
      drawIconsTitle: 'Icons', drawIconsBn: 'click করলে insert · Shift+click SVG copy',
      drawIconEditorTitle: 'Icon editor', drawIconEditorBn: 'selected layer',
      drawGalleryTitle: 'Gallery', drawGalleryBn: 'local only', drawLayersTitle: 'Layers', timelineTitle: 'Timeline',
      btnTrace: 'ছবি trace করুন', btnTraceDl: 'Traced SVG download করুন', btnDrawSvg: 'SVG download করুন', btnDrawPng: 'PNG download করুন'
    },
    es: {
      skip: 'Saltar a la herramienta', tagline: 'Imagen → SVG editable · gratis, sin conexión, sin clave — Trace-On + auditoría Impeccable', language: 'Idioma',
      tabBanner: 'Estudio de banners', tabBannerBn: 'crea banners', tabTemplates: 'Plantillas', tabTemplatesBn: 'listas para usar', tabTrace: 'Trazar', tabTraceBn: 'imagen → SVG',
      tabLogo: 'Creador de logos', tabLogoBn: 'crea tu logo', tabDraw: 'Estudio de dibujo', tabDrawBn: 'dibujo gratis', tabAudit: 'Auditoría', tabAuditBn: 'contraste',
      bannerTitle: 'Plantilla', bannerTitleBn: '— versiones corregidas de los 3 banners anteriores', identity: 'Identidad',
      tplTitle: 'Plantillas', tplTitleBn: '— diseños listos, clic para editar en Banner Studio',
      drawTitle: 'Estudio de dibujo', drawTitleBn: '— dibuja tu propio SVG con pluma, lápiz y formas',
      auditTitle: 'Auditoría en vivo — banner actual', auditTitleBn: 'prueba de contraste de cada par de colores',
      logoTplTitle: 'Plantillas de logotipos', logoTplTitleBn: '— haz clic en un diseño para cargarlo en el creador',
      drawTools: 'Herramientas', drawEdit: 'Editar', drawArrange: 'Organizar', drawCombine: 'Combinar', drawCombineBn: '2+ formas juntas',
      draw3dTitle: 'Transformación 3D', draw3dBn: 'por capas · icono cubo', drawExtrudeTitle: 'Extruir SVG a 3D',
      drawIconsTitle: 'Iconos', drawIconsBn: 'clic para insertar · Shift+clic copia el SVG',
      drawIconEditorTitle: 'Editor de iconos', drawIconEditorBn: 'capa seleccionada',
      drawGalleryTitle: 'Galería', drawGalleryBn: 'solo local', drawLayersTitle: 'Capas', timelineTitle: 'Línea de tiempo',
      btnTrace: 'Trazar imagen', btnTraceDl: 'Descargar SVG trazado', btnDrawSvg: 'Descargar SVG', btnDrawPng: 'Descargar PNG'
    }
  };
  var TEXT_I18N = {
    en: {
      'Icon (tile-er vitore)': 'Icon (inside the tile)',
      'Code edit korle preview live update hobe। Form-er jekono field change korle generated code abar ashbe।': 'Editing code updates the preview live. Changing any form field regenerates the code.',
      'কোনো template মিলল না — search বা category বদলান।': 'No template matched — change the search or category.',
      '— যেকোনো ছবি → layered editable SVG': '— any image → layered editable SVG',
      'যেকোনো ছবি থেকে structured, editable SVG বানানো হয় — সম্পূর্ণ locally: colour quantization → marching-squares contours → প্রতি রঙে একটা editable <path>। No model, no key, no upload.': 'Turn any image into structured, editable SVG — fully locally: colour quantization → marching-squares contours → one editable <path> per colour. No model, no key, no upload.',
      '— যেকোনো নাম/initials দিয়ে লোগো': '— logo from any name/initials',
      '1024×1024 editable SVG logo: initials, wordmark, shape আর রঙ বদলান — download করে সরাসরি app/icon হিসেবে ব্যবহার করুন।': '1024×1024 editable SVG logo: change initials, wordmark, shape and colours — download and use directly as an app icon.',
      'Shape (style = Shape mark হলে)': 'Shape (when style = Shape mark)',
      'Glyph icon (style = Glyph in ring হলে)': 'Glyph icon (when style = Glyph in ring)',
      'Stroke letter (style = Stroke word হলে)': 'Stroke letter (when style = Stroke word)',
      'Initials (1–3 অক্ষর ভালো)': 'Initials (1–3 letters works best)',
      'Wordmark (নিচের লেখা, optional)': 'Wordmark (text below, optional)',
      'Accent bar (initials-এর নিচে)': 'Accent bar (below initials)',
      'Draw-on animation (শুধু Stroke word style-এ)': 'Draw-on animation (Stroke word style only)',
      'Perspective (কম = বেশি curved)': 'Perspective (lower = more curved)',
      'Preview টেনে ঘোরান — drag to orbit 360°। Download SVG/PNG-তে current angle-টাই যাবে। Animated spin SVG browser-এ খুললে ঘুরবে।': 'Drag the preview to orbit 360°. Download SVG/PNG uses the current angle. The animated spin SVG rotates when opened in a browser.',
      'Tip: banner-এর রঙের সাথে মিলিয়ে logo বানালে পুরো product family একরকম দেখাবে।': 'Tip: matching your logo colours to the banner keeps the whole product family consistent.',
      '1024 × 1024 · real editable <text> · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন': '1024 × 1024 · real editable <text> · use the PNG version as an app icon / GitHub avatar',
      'Logo ব্যবহারের নিয়ম': 'How to use the logo',
      '= master file, কোথাও edit/scale করতে এটাই ব্যবহার করুন।': '= master file — use this to edit/scale anywhere.',
      '= app icon, GitHub avatar, social profile-এর জন্য তৈরি।': '= made for app icon, GitHub avatar, social profile.',
      'ছোট size-এও পড়া যায় এমন 1–3 অক্ষরের initials সবচেয়ে ভালো কাজ করে।': 'Short 1–3 letter initials that stay readable at small sizes work best.',
      'Layers panel-এর cube বাটন দিয়ে কোনো layer 3D করুন।': 'Use the cube button in the Layers panel to make a layer 3D.',
      '3D layer গুলো shared scene space-এ থাকে — একাধিক layer-এ Z depth দিয়ে আসল object (cube) বানান। Export-এ transform baked থাকে, কোনো library লাগে না।': '3D layers live in a shared scene space — build real objects (a cube) with Z depth on multiple layers. Exports bake the transform; no library needed.',
      'Shape/path layer select করে Extrude করলে সেটা আসল 3D solid হবে — Scene Rotate X/Y বা Alt+drag দিয়ে orbit করুন, STL/OBJ export করুন।': 'Extruding a selected shape/path layer makes it a real 3D solid — orbit with Scene Rotate X/Y or Alt+drag, export STL/OBJ.',
      'Kono shape nai — Pencil ba Pen diye aka shuru korun।': 'No shapes yet — start drawing with Pencil or Pen.',
      'Pencil/Pen/Blob দিয়ে আঁকুন, shape টানুন, Shift+click দিয়ে একাধিক select করে Combine করুন। Corner handle টেনে resize, ruler থেকে guide নামান, Ctrl+K দিয়ে command palette।': 'Draw with Pencil/Pen/Blob, drag shapes, Shift+click to multi-select and Combine. Drag corner handles to resize, pull guides from the ruler, Ctrl+K for the command palette.',
      'কোনো keyframe নেই — layer select করে নিচে value সেট করে keyframe যোগ করুন।': 'No keyframes yet — select a layer and add a keyframe below.',
      'Layer select করুন, value সেট করুন, keyframe যোগ করুন। Diamond click = seek, right-click = delete।': 'Select a layer, set a value, add a keyframe. Diamond click = seek, right-click = delete.',
      'Play করলে audio sync-এ বাজবে আর captions দেখাবে। Export SVG-এ animation (SMIL) baked থাকে — কোনো player ছাড়াই browser-এ খুললে চলবে।': 'Pressing Play plays audio in sync and shows captions. SMIL animation is baked into the exported SVG — it plays in any browser with no player.',
      'মুছুন': 'delete'
    },
    bn: {
      'Product name': 'প্রোডাক্টের নাম', 'Icon (tile-er vitore)': 'আইকন (tile-এর ভিতরে)',
      'Note': 'নোট', 'W letter': 'W অক্ষর', 'Robot': 'রোবট', 'Bolt': 'বোল্ট', 'Shield': 'শিল্ড',
      'Star': 'স্টার', 'Leaf': 'পাতা', 'Crown': 'মুকুট', 'Heart': 'হার্ট', 'House': 'বাড়ি',
      'Badge (one proof claim only)': 'ব্যাজ (একটাই proof claim)',
      'Headline line 1': 'Headline লাইন ১', 'Headline line 2 (accent colour)': 'Headline লাইন ২ (accent রঙ)',
      'Subtitle line 1': 'Subtitle লাইন ১', 'Subtitle line 2': 'Subtitle লাইন ২',
      'Stat card': 'Stat কার্ড', 'Metric (in circle)': 'Metric (circle-এর ভিতরে)',
      'Card title': 'কার্ডের শিরোনাম', 'Card subtitle': 'কার্ডের subtitle',
      'CTA button (an action, not a repeated claim)': 'CTA বাটন (একটা action, repeated claim না)',
      'Rows': 'Rows', '+ Row': '+ Row',
      'Card height fits its rows automatically — no empty bottom.': 'কার্ডের height row অনুযায়ী auto-fit হয় — নিচে খালি জায়গা থাকে না।',
      'Footer & colours': 'Footer ও রঙ', 'URL (bottom-left)': 'URL (নিচে-বামে)', 'Platforms (bottom-right)': 'Platforms (নিচে-ডানে)',
      'Background': 'Background', 'Accent': 'Accent', 'Icon tile': 'Icon tile',
      'Contrast is re-checked live in the Audit tab — fix until every row is PASS.': 'Audit tab-এ contrast live re-check হয় — সব row PASS না হওয়া পর্যন্ত ঠিক করুন।',
      'Download PNG 2×': 'PNG download করুন (2×)', 'Copy SVG code': 'SVG code copy করুন', 'Reset saved edits': 'Saved edits reset করুন',
      '1200 × 630 · real editable <text> (not flattened pixels) · 72px safe margin · card height fits content': '1200 × 630 · আসল editable <text> (flattened pixels না) · 72px safe margin · card height content অনুযায়ী',
      'Inspect markup — SVG code edit / format / optimize': 'Markup দেখুন — SVG code edit / format / optimize',
      'Replace': 'Replace', 'Replace All': 'সব Replace', 'Format': 'Format', 'Optimize': 'Optimize',
      'Validate': 'Validate করুন', 'Open SVG file': 'SVG file খুলুন', 'Valid SVG': 'Valid SVG',
      'Live audit': 'Live audit', 'Open full audit →': 'Full audit খুলুন →',
      'What was fixed in these templates': 'এই template গুলোতে যা ঠিক করা হয়েছে',
      'No duplicated claims:': 'Duplicate claim নেই:', 'badge = one proof, CTA = one action.': 'ব্যাজ = একটাই proof, CTA = একটাই action।',
      'Numbers add up:': 'সংখ্যা মিলে যায়:',
      'Digital Note rows now sum to 604; writewell’s “7 fixes” matches its score of 100.': 'Digital Note-এর row যোগ করলে 604 হয়; writewell-এর “7 fixes” তার score 100-এর সাথে মিলে।',
      'Contradiction removed:': 'Contradiction সরানো হয়েছে:',
      'Mr.Robot is “offline-ready”, online providers explicitly optional.': 'Mr.Robot “offline-ready”, online provider গুলো স্পষ্টভাবে optional।',
      'Contrast:': 'Contrast:',
      'pale greys replaced — every text/background pair ≥ 4.5:1 (Audit tab proves it).': 'pale grey বদলে দেওয়া হয়েছে — প্রতিটা text/background pair ≥ 4.5:1 (Audit tab প্রমাণ করে)।',
      'One family system:': 'একটাই family system:',
      'same grid, margins, type scale and “by Tanzir” signature on all three.': 'তিনটাতেই একই grid, margin, type scale আর “by Tanzir” সিগনেচার।',
      'All': 'সব', 'Social': 'Social', 'Product': 'Product', 'Event': 'Event', 'Business': 'Business',
      'Drop an image here': 'এখানে ছবি ফেলুন', 'or click to choose PNG / JPG / WebP': 'বা click করে PNG / JPG / WebP বেছে নিন',
      'Colours (palette size)': 'রঙ (palette size)', 'Trace resolution (width px — detail vs file size)': 'Trace resolution (width px — detail বনাম file size)',
      'Demo: trace current banner': 'Demo: বর্তমান banner trace করুন', 'Remove background': 'Background সরান',
      'Upscale 2×': 'Upscale 2×', 'Upscale 4×': 'Upscale 4×', 'Iconize': 'Iconize করুন', 'Icon SVG': 'Icon SVG',
      'Trace report': 'Trace report',
      'No image traced yet. Try the demo button — it rasterizes the current banner and traces it back to editable paths.': 'এখনো কোনো ছবি trace হয়নি। Demo বাটন চাপুন — এটা বর্তমান banner rasterize করে আবার editable path-এ trace করবে।',
      'Palette': 'Palette', 'Original': 'আসল ছবি', 'Nothing loaded yet.': 'এখনো কিছু লোড হয়নি।',
      'Traced SVG (editable paths)': 'Traced SVG (editable paths)', 'Trace output appears here.': 'Trace output এখানে দেখাবে।',
      'How to use the traced SVG': 'Traced SVG কীভাবে ব্যবহার করবেন',
      'Open it in Figma, Illustrator, Inkscape or any code editor — every colour is a separate path you can move, recolour or delete.': 'Figma, Illustrator, Inkscape বা যেকোনো code editor-এ খুলুন — প্রতিটা রঙ আলাদা path, সরানো/রঙ বদলানো/মোছা যায়।',
      'Text in a traced banner becomes outlines, not live text. For editable copy, rebuild it with the Banner Studio templates instead.': 'Traced banner-এর text outline হয়ে যায়, live text থাকে না। Editable copy চাইলে Banner Studio template দিয়ে আবার বানান।',
      'More colours + higher resolution = closer match, bigger file. Start at 8 colours / 320px.': 'বেশি রঙ + বেশি resolution = কাছাকাছি মিল, বড়ো file। 8 রঙ / 320px দিয়ে শুরু করুন।',
      'Logo style': 'লোগো style', 'Initials logo': 'Initials logo', 'Shape (style = Shape mark হলে)': 'Shape (style = Shape mark হলে)',
      'Glyph icon (style = Glyph in ring হলে)': 'Glyph icon (style = Glyph in ring হলে)',
      'Stroke letter (style = Stroke word হলে)': 'Stroke letter (style = Stroke word হলে)',
      'Initials (1–3 অক্ষর ভালো)': 'Initials (1–3 অক্ষর ভালো)', 'Wordmark (নিচের লেখা, optional)': 'Wordmark (নিচের লেখা, optional)',
      'Shape': 'Shape', 'Rounded square': 'Rounded square', 'Circle': 'Circle', 'Plain (full bleed)': 'Plain (full bleed)',
      'Accent bar (initials-এর নিচে)': 'Accent bar (initials-এর নিচে)',
      'Draw-on animation (শুধু Stroke word style-এ)': 'Draw-on animation (শুধু Stroke word style-এ)',
      'Auto-spin preview': 'Auto-spin preview', 'Spin speed': 'Spin speed', 'Depth / thickness': 'Depth / thickness',
      'Corner radius (square ↔ round)': 'Corner radius (square ↔ round)', 'Square': 'Square', 'Rounded': 'Rounded', 'Round': 'Round',
      'Glassmorphism (frosted glass + gloss)': 'Glassmorphism (frosted glass + gloss)', 'Glass shine': 'Glass shine',
      'Reset view': 'View reset করুন', 'Animated spin SVG': 'Animated spin SVG',
      'Letters': 'Letters', 'Download PNG 1024': 'PNG download করুন (1024)',
      'Pause animation': 'Animation থামান', 'Restart animation': 'Animation আবার চালান',
      'Draw-on animation (export)': 'Draw-on animation (export)',
      'Select (V)': 'Select (V)', 'Edit points (A)': 'Edit points (A)', 'Pencil (B)': 'Pencil (B)', 'Blob brush (⇧B)': 'Blob brush (⇧B)',
      'Pen (P)': 'Pen (P)', 'Rectangle (R)': 'Rectangle (R)', 'Rounded rect': 'Rounded rect', 'Circle (C)': 'Circle (C)',
      'Ellipse (O)': 'Ellipse (O)', 'Polygon (G)': 'Polygon (G)', 'Star (S)': 'Star (S)', 'Triangle (Y)': 'Triangle (Y)',
      'Line (L)': 'Line (L)', 'Text (T)': 'Text (T)', 'Eraser (E)': 'Eraser (E)', 'Hand (H)': 'Hand (H)',
      'Stroke': 'Stroke', 'Fill': 'Fill', 'Width / Brush': 'Width / Brush', 'Text': 'Text', 'Sides / Points': 'Sides / Points',
      'Show grid': 'Grid দেখান', 'Snap to grid & guides': 'Grid ও guide-এ snap করুন', 'Export background (dark)': 'Background export করুন (dark)',
      'Artboard & grid': 'Artboard ও grid', 'Canvas width': 'Canvas width', 'Canvas height': 'Canvas height', 'Grid size': 'Grid size',
      'Undo': 'Undo', 'Redo': 'Redo', 'Duplicate': 'Duplicate', 'Delete': 'মুছুন', 'Clear all': 'সব মুছুন',
      'To front': 'To front', 'Forward': 'Forward', 'Backward': 'Backward', 'To back': 'To back',
      'Union': 'Union', 'Intersect': 'Intersect', 'Subtract': 'Subtract', 'Exclude': 'Exclude',
      'Rotate X': 'Rotate X', 'Rotate Y': 'Rotate Y', 'Rotate Z': 'Rotate Z', 'Z depth': 'Z depth',
      'Reset layer 3D': 'Layer 3D reset করুন', 'Add 3D cube demo': '3D cube demo যোগ করুন',
      'Scene Rotate X (shared 3D space)': 'Scene Rotate X (shared 3D space)', 'Scene Rotate Y': 'Scene Rotate Y',
      'Auto-spin scene': 'Scene auto-spin করুন', 'Download spinning 3D SVG': 'Spinning 3D SVG download করুন',
      'Depth': 'Depth', 'Smoothness': 'Smoothness', 'Object colour': 'Object colour', 'Material': 'Material',
      'Matte': 'Matte', 'Metal': 'Metal', 'Glass': 'Glass', 'Lighting': 'Lighting',
      'Extrude selected': 'Selected extrude করুন', 'Flatten': 'Flatten করুন', 'Load example (star)': 'Example লোড করুন (star)',
      'Export STL': 'STL export করুন', 'Export OBJ': 'OBJ export করুন', 'Reset position': 'Position reset করুন',
      'Import SVG': 'SVG import করুন', 'Import as layers': 'Layers হিসেবে import করুন', 'Paste SVG code': 'SVG code paste করুন',
      'Image → SVG (Trace-On)': 'ছবি → SVG (Trace-On)', 'Copy selection': 'Selection copy করুন', 'Save': 'Save করুন',
      'Add as subicon (corner badge)': 'Subicon হিসেবে যোগ করুন (corner badge)',
      'Recolor': 'Recolor করুন', 'Stroke width': 'Stroke width', 'Padding': 'Padding', 'None': 'None',
      'Apply stroke': 'Stroke দিন', 'Add padding': 'Padding যোগ করুন', 'Apply background': 'Background দিন',
      'Add text': 'Text যোগ করুন', 'Rotate 90°': '90° ঘোরান',
      'Duration': 'Duration', 'Loop': 'Loop', 'Property': 'Property', 'Opacity': 'Opacity', 'Scale': 'Scale',
      'Move X': 'Move X', 'Move Y': 'Move Y', 'Rotate': 'Rotate', 'Draw-on (path)': 'Draw-on (path)', 'Camera zoom': 'Camera zoom',
      'Value': 'Value', 'Ease': 'Ease', 'Linear': 'Linear', 'Ease in': 'Ease in', 'Ease out': 'Ease out', 'Ease in-out': 'Ease in-out',
      'Add keyframe at playhead': 'Playhead-এ keyframe যোগ করুন',
      'Import audio': 'Audio import করুন', 'No audio': 'কোনো audio নেই',
      'Import captions (.vtt)': 'Captions import করুন (.vtt)', 'Demo captions': 'Demo captions', 'Export .vtt': 'Export .vtt করুন',
      'Captions': 'Captions', 'Bottom': 'নিচে', 'Top': 'উপরে', 'Size': 'Size', 'Stage': 'Stage',
      'Pair': 'জোড়া', 'Colours': 'রঙ', 'Ratio': 'Ratio', 'Needs': 'লাগবে', 'Verdict': 'Verdict',
      'Developed by Tanzir': 'Developed by Tanzir', 'Cancel': 'Cancel', 'Paste SVG code': 'SVG code paste করুন',
      'Keyboard shortcuts': 'Keyboard shortcuts',
      'Colour palettes': 'রঙের প্যালেট', 'PNG size': 'PNG size', 'Transparent background': 'স্বচ্ছ ব্যাকগ্রাউন্ড',
      'Logo templates': 'লোগো টেমপ্লেট'
    },
    ba: {
      'Icon (tile-er vitore)': 'Icon (tile-er vitore)',
      'Code edit korle preview live update hobe। Form-er jekono field change korle generated code abar ashbe।': 'Code edit করলে preview live update হবে। Form-er যেকোনো field change করলে generated code আবার আসবে।',
      'Kono shape nai — Pencil ba Pen diye aka shuru korun।': 'Kono shape nai — Pencil ba Pen diye aka shuru korun।'
    },
    es: {
      'Product name': 'Nombre del producto', 'Icon (tile-er vitore)': 'Icono (dentro del azulejo)',
      'Note': 'Nota', 'W letter': 'Letra W', 'Robot': 'Robot', 'Bolt': 'Rayo', 'Shield': 'Escudo',
      'Star': 'Estrella', 'Leaf': 'Hoja', 'Crown': 'Corona', 'Heart': 'Corazón', 'House': 'Casa',
      'Badge (one proof claim only)': 'Insignia (una sola afirmación)',
      'Headline line 1': 'Titular línea 1', 'Headline line 2 (accent colour)': 'Titular línea 2 (color de acento)',
      'Subtitle line 1': 'Subtítulo línea 1', 'Subtitle line 2': 'Subtítulo línea 2',
      'Stat card': 'Tarjeta de estadísticas', 'Metric (in circle)': 'Métrica (en el círculo)',
      'Card title': 'Título de la tarjeta', 'Card subtitle': 'Subtítulo de la tarjeta',
      'CTA button (an action, not a repeated claim)': 'Botón CTA (una acción, no una afirmación repetida)',
      'Rows': 'Filas', '+ Row': '+ Fila',
      'Card height fits its rows automatically — no empty bottom.': 'La altura de la tarjeta se ajusta a sus filas automáticamente — sin hueco vacío abajo.',
      'Footer & colours': 'Pie y colores', 'URL (bottom-left)': 'URL (abajo a la izquierda)', 'Platforms (bottom-right)': 'Plataformas (abajo a la derecha)',
      'Background': 'Fondo', 'Accent': 'Acento', 'Icon tile': 'Azulejo del icono',
      'Contrast is re-checked live in the Audit tab — fix until every row is PASS.': 'El contraste se vuelve a comprobar en vivo en la pestaña Auditoría — corrige hasta que cada fila sea PASS.',
      'Download PNG 2×': 'Descargar PNG 2×', 'Copy SVG code': 'Copiar código SVG', 'Reset saved edits': 'Restablecer cambios guardados',
      '1200 × 630 · real editable <text> (not flattened pixels) · 72px safe margin · card height fits content': '1200 × 630 · <text> real editable (sin píxeles aplanados) · margen seguro de 72px · la altura se ajusta al contenido',
      'Inspect markup — SVG code edit / format / optimize': 'Inspeccionar marcado — editar/formatear/optimizar código SVG',
      'Replace': 'Reemplazar', 'Replace All': 'Reemplazar todo', 'Format': 'Formatear', 'Optimize': 'Optimizar',
      'Validate': 'Validar', 'Open SVG file': 'Abrir archivo SVG', 'Valid SVG': 'SVG válido',
      'Live audit': 'Auditoría en vivo', 'Open full audit →': 'Abrir auditoría completa →',
      'What was fixed in these templates': 'Qué se corrigió en estas plantillas',
      'No duplicated claims:': 'Sin afirmaciones duplicadas:', 'badge = one proof, CTA = one action.': 'insignia = una prueba, CTA = una acción.',
      'Numbers add up:': 'Los números cuadran:',
      'Digital Note rows now sum to 604; writewell’s “7 fixes” matches its score of 100.': 'Las filas de Digital Note ahora suman 604; las “7 correcciones” de writewell coinciden con su puntuación de 100.',
      'Contradiction removed:': 'Contradicción eliminada:',
      'Mr.Robot is “offline-ready”, online providers explicitly optional.': 'Mr.Robot está “listo sin conexión”, los proveedores en línea son opcionales explícitamente.',
      'Contrast:': 'Contraste:',
      'pale greys replaced — every text/background pair ≥ 4.5:1 (Audit tab proves it).': 'grises pálidos reemplazados — cada par texto/fondo ≥ 4.5:1 (la pestaña Auditoría lo demuestra).',
      'One family system:': 'Un solo sistema familiar:',
      'same grid, margins, type scale and “by Tanzir” signature on all three.': 'la misma cuadrícula, márgenes, escala tipográfica y firma “by Tanzir” en los tres.',
      'All': 'Todo', 'Social': 'Social', 'Product': 'Producto', 'Event': 'Evento', 'Business': 'Negocios',
      'Drop an image here': 'Suelta una imagen aquí', 'or click to choose PNG / JPG / WebP': 'o haz clic para elegir PNG / JPG / WebP',
      'Colours (palette size)': 'Colores (tamaño de paleta)', 'Trace resolution (width px — detail vs file size)': 'Resolución del trazado (ancho px — detalle vs tamaño)',
      'Demo: trace current banner': 'Demo: trazar el banner actual', 'Remove background': 'Eliminar fondo',
      'Upscale 2×': 'Escalar 2×', 'Upscale 4×': 'Escalar 4×', 'Iconize': 'Iconizar', 'Icon SVG': 'SVG del icono',
      'Trace report': 'Informe del trazado',
      'No image traced yet. Try the demo button — it rasterizes the current banner and traces it back to editable paths.': 'Aún no se ha trazado ninguna imagen. Prueba el botón de demo — rasteriza el banner actual y lo traza de nuevo a rutas editables.',
      'Palette': 'Paleta', 'Original': 'Original', 'Nothing loaded yet.': 'Nada cargado todavía.',
      'Traced SVG (editable paths)': 'SVG trazado (rutas editables)', 'Trace output appears here.': 'El resultado del trazado aparece aquí.',
      'How to use the traced SVG': 'Cómo usar el SVG trazado',
      'Open it in Figma, Illustrator, Inkscape or any code editor — every colour is a separate path you can move, recolour or delete.': 'Ábrelo en Figma, Illustrator, Inkscape o cualquier editor de código: cada color es una ruta separada que puedes mover, recolorear o eliminar.',
      'Text in a traced banner becomes outlines, not live text. For editable copy, rebuild it with the Banner Studio templates instead.': 'El texto en un banner trazado se convierte en contornos, no en texto vivo. Para texto editable, reconstrúyelo con las plantillas de Banner Studio.',
      'More colours + higher resolution = closer match, bigger file. Start at 8 colours / 320px.': 'Más colores + mayor resolución = coincidencia más cercana, archivo más grande. Empieza con 8 colores / 320px.',
      'Logo style': 'Estilo de logotipo', 'Initials logo': 'Logotipo de iniciales', 'Robot icon logo (Mr.Robot)': 'Logotipo icono robot (Mr.Robot)',
      'Stroke word logo (letter)': 'Logotipo palabra de trazo (letra)', 'App icon logo (note card)': 'Logotipo icono de app (nota)',
      'Minimal wordmark': 'Wordmark mínimo', 'Badge / emblem': 'Insignia / emblema', 'Abstract geometric': 'Geométrico abstracto',
      'Glyph in ring': 'Glifo en anillo', 'Shape mark (library)': 'Marca de forma (biblioteca)', '3D cube': 'Cubo 3D',
      'Shape (style = Shape mark হলে)': 'Forma (cuando estilo = Marca de forma)',
      'Ring': 'Anillo', 'Arc': 'Arco', 'Polygon': 'Polígono', 'Ellipse': 'Elipse', 'Triangle': 'Triángulo',
      'Glyph icon (style = Glyph in ring হলে)': 'Icono glifo (cuando estilo = Glifo en anillo)',
      'Stroke letter (style = Stroke word হলে)': 'Letra de trazo (cuando estilo = Palabra de trazo)',
      'Initials (1–3 অক্ষর ভালো)': 'Iniciales (1–3 letras funciona mejor)', 'Wordmark (নিচের লেখা, optional)': 'Wordmark (texto debajo, opcional)',
      'Shape': 'Forma', 'Rounded square': 'Cuadrado redondeado', 'Circle': 'Círculo', 'Plain (full bleed)': 'Plano (sangrado completo)',
      'Accent bar (initials-এর নিচে)': 'Barra de acento (debajo de las iniciales)',
      'Draw-on animation (শুধু Stroke word style-এ)': 'Animación de dibujo (solo estilo Palabra de trazo)',
      'Auto-spin preview': 'Giro automático', 'Spin speed': 'Velocidad de giro', 'Depth / thickness': 'Profundidad / grosor',
      'Corner radius (square ↔ round)': 'Radio de esquina (cuadrado ↔ redondo)', 'Square': 'Cuadrado', 'Rounded': 'Redondeado', 'Round': 'Redondo',
      'Glassmorphism (frosted glass + gloss)': 'Glassmorphism (cristal esmerilado + brillo)', 'Glass shine': 'Brillo del cristal',
      'Reset view': 'Restablecer vista', 'Animated spin SVG': 'SVG animado girando',
      'Letters': 'Letras', 'Download PNG 1024': 'Descargar PNG 1024',
      'Pause animation': 'Pausar animación', 'Restart animation': 'Reiniciar animación',
      'Select (V)': 'Seleccionar (V)', 'Edit points (A)': 'Editar puntos (A)', 'Pencil (B)': 'Lápiz (B)', 'Blob brush (⇧B)': 'Pincel blob (⇧B)',
      'Pen (P)': 'Pluma (P)', 'Rectangle (R)': 'Rectángulo (R)', 'Rounded rect': 'Rect. redondeado', 'Circle (C)': 'Círculo (C)',
      'Ellipse (O)': 'Elipse (O)', 'Polygon (G)': 'Polígono (G)', 'Star (S)': 'Estrella (S)', 'Triangle (Y)': 'Triángulo (Y)',
      'Line (L)': 'Línea (L)', 'Text (T)': 'Texto (T)', 'Eraser (E)': 'Borrador (E)', 'Hand (H)': 'Mano (H)',
      'Stroke': 'Trazo', 'Fill': 'Relleno', 'Width / Brush': 'Ancho / Pincel', 'Text': 'Texto', 'Sides / Points': 'Lados / Puntos',
      'Show grid': 'Mostrar cuadrícula', 'Snap to grid & guides': 'Ajustar a cuadrícula y guías', 'Draw-on animation (export)': 'Animación de dibujo (exportar)',
      'Export background (dark)': 'Exportar fondo (oscuro)', 'Artboard & grid': 'Mesa de trabajo y cuadrícula',
      'Canvas width': 'Ancho del lienzo', 'Canvas height': 'Alto del lienzo', 'Grid size': 'Tamaño de cuadrícula',
      'Post 1080×1080': 'Publicación 1080×1080', 'Story 1080×1920': 'Historia 1080×1920', 'Slides 1920×1080': 'Diapositivas 1920×1080',
      'Poster A4': 'Póster A4', 'Logo 1024×1024': 'Logotipo 1024×1024', 'Fit artwork': 'Ajustar artwork',
      'Undo': 'Deshacer', 'Redo': 'Rehacer', 'Duplicate': 'Duplicar', 'Delete': 'Eliminar', 'Clear all': 'Borrar todo',
      'To front': 'Al frente', 'Forward': 'Adelante', 'Backward': 'Atrás', 'To back': 'Al fondo',
      'Union': 'Unión', 'Intersect': 'Intersección', 'Subtract': 'Restar', 'Exclude': 'Excluir',
      'Rotate X': 'Girar X', 'Rotate Y': 'Girar Y', 'Rotate Z': 'Girar Z', 'Z depth': 'Profundidad Z',
      'Reset layer 3D': 'Restablecer 3D de la capa', 'Add 3D cube demo': 'Añadir demo de cubo 3D',
      'Scene Rotate X (shared 3D space)': 'Girar escena X (espacio 3D compartido)', 'Scene Rotate Y': 'Girar escena Y',
      'Auto-spin scene': 'Giro automático de escena', 'Download spinning 3D SVG': 'Descargar SVG 3D giratorio',
      'Depth': 'Profundidad', 'Smoothness': 'Suavidad', 'Object colour': 'Color del objeto', 'Material': 'Material',
      'Matte': 'Mate', 'Metal': 'Metal', 'Glass': 'Cristal', 'Lighting': 'Iluminación',
      'Top-left': 'Superior izquierda', 'Top-right': 'Superior derecha', 'Front': 'Frontal',
      'Extrude selected': 'Extruir selección', 'Flatten': 'Aplanar', 'Load example (star)': 'Cargar ejemplo (estrella)',
      'Export STL': 'Exportar STL', 'Export OBJ': 'Exportar OBJ', 'Reset position': 'Restablecer posición',
      'Import SVG': 'Importar SVG', 'Import as layers': 'Importar como capas', 'Paste SVG code': 'Pegar código SVG',
      'Image → SVG (Trace-On)': 'Imagen → SVG (Trazar)', 'Copy selection': 'Copiar selección', 'Save': 'Guardar',
      'Add as subicon (corner badge)': 'Añadir como subicono (insignia de esquina)',
      'Recolor': 'Recolorear', 'Stroke width': 'Ancho de trazo', 'Padding': 'Margen', 'None': 'Ninguna',
      'Apply stroke': 'Aplicar trazo', 'Add padding': 'Añadir margen', 'Apply background': 'Aplicar fondo',
      'Add text': 'Añadir texto', 'Rotate 90°': 'Girar 90°',
      'Duration': 'Duración', 'Loop': 'Bucle', 'Property': 'Propiedad', 'Opacity': 'Opacidad', 'Scale': 'Escala',
      'Move X': 'Mover X', 'Move Y': 'Mover Y', 'Rotate': 'Girar', 'Draw-on (path)': 'Dibujo (ruta)', 'Camera zoom': 'Zoom de cámara',
      'Value': 'Valor', 'Ease': 'Curva', 'Linear': 'Lineal', 'Ease in': 'Entrada suave', 'Ease out': 'Salida suave', 'Ease in-out': 'Entrada/salida suave',
      'Add keyframe at playhead': 'Añadir fotograma clave en el cursor',
      'Import audio': 'Importar audio', 'No audio': 'Sin audio',
      'Import captions (.vtt)': 'Importar subtítulos (.vtt)', 'Demo captions': 'Subtítulos de ejemplo', 'Export .vtt': 'Exportar .vtt',
      'Captions': 'Subtítulos', 'Bottom': 'Abajo', 'Top': 'Arriba', 'Size': 'Tamaño', 'Stage': 'Escenario',
      'Pair': 'Par', 'Colours': 'Colores', 'Ratio': 'Ratio', 'Needs': 'Necesita', 'Verdict': 'Veredicto',
      'Developed by Tanzir': 'Desarrollado por Tanzir', 'Cancel': 'Cancelar', 'Keyboard shortcuts': 'Atajos de teclado',
      'Kono shape nai — Pencil ba Pen diye aka shuru korun।': 'Aún no hay formas: empieza a dibujar con Lápiz o Pluma.',
      'কোনো keyframe নেই — layer select করে নিচে value সেট করে keyframe যোগ করুন।': 'Aún no hay fotogramas clave: selecciona una capa y añade uno abajo.',
      'Layer select করুন, value সেট করুন, keyframe যোগ করুন। Diamond click = seek, right-click = delete।': 'Selecciona una capa, ajusta un valor y añade un fotograma clave. Clic en el rombo = ir; clic derecho = eliminar.',
      'Play করলে audio sync-এ বাজবে আর captions দেখাবে। Export SVG-এ animation (SMIL) baked থাকে — কোনো player ছাড়াই browser-এ খুললে চলবে।': 'Al reproducir, el audio suena sincronizado y se muestran los subtítulos. La animación SMIL va incrustada en el SVG exportado: funciona en el navegador sin reproductor.',
      'Preview টেনে ঘোরান — drag to orbit 360°। Download SVG/PNG-তে current angle-টাই যাবে। Animated spin SVG browser-এ খুললে ঘুরবে।': 'Arrastra la vista previa para orbitar 360°. La descarga SVG/PNG usa el ángulo actual. El SVG animado gira al abrirlo en el navegador.',
      '3D layer গুলো shared scene space-এ থাকে — একাধিক layer-এ Z depth দিয়ে আসল object (cube) বানান। Export-এ transform baked থাকে, কোনো library লাগে না।': 'Las capas 3D viven en un espacio de escena compartido: crea objetos reales (un cubo) con profundidad Z en varias capas. La exportación incluye la transformación; no se necesita ninguna biblioteca.',
      'Shape/path layer select করে Extrude করলে সেটা আসল 3D solid হবে — Scene Rotate X/Y বা Alt+drag দিয়ে orbit করুন, STL/OBJ export করুন।': 'Al extruir una capa de forma/ruta seleccionada se convierte en un sólido 3D real: orbita con Girar escena X/Y o Alt+arrastrar y exporta STL/OBJ.',
      'Pencil/Pen/Blob দিয়ে আঁকুন, shape টানুন, Shift+click দিয়ে একাধিক select করে Combine করুন। Corner handle টেনে resize, ruler থেকে guide নামান, Ctrl+K দিয়ে command palette।': 'Dibuja con Lápiz/Pluma/Blob, arrastra formas, Shift+clic para seleccionar varias y Combinar. Arrastra las esquinas para cambiar el tamaño, baja guías desde la regla y usa Ctrl+K para la paleta de comandos.',
      'মুছুন': 'eliminar',
      'Colour palettes': 'Paletas de colores', 'PNG size': 'Tamaño PNG', 'Transparent background': 'Fondo transparente',
      'Logo templates': 'Plantillas de logotipos'
    }
  };
  function applyTextMap(map) {
    if (!map) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p || p.closest('script,style,textarea,code,pre,[data-i18n]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      if (n.__origText === undefined) n.__origText = n.nodeValue.trim();
      var rep = map[n.__origText];
      if (rep === undefined) return;
      var idx = n.nodeValue.indexOf(n.__origText);
      if (idx < 0) {
        var t = n.nodeValue.trim();
        idx = n.nodeValue.indexOf(t);
        if (idx < 0) return;
        n.nodeValue = n.nodeValue.slice(0, idx) + rep + n.nodeValue.slice(idx + t.length);
        return;
      }
      n.nodeValue = n.nodeValue.slice(0, idx) + rep + n.nodeValue.slice(idx + n.__origText.length);
    });
  }
  var lang = 'en';
  try {
    var savedLang = localStorage.getItem('svgStudioLangV1');
    if (savedLang && I18N[savedLang]) lang = savedLang;
  } catch (e) {}
  function applyLang(l) {
    if (!I18N[l]) l = 'en';
    lang = l;
    try { localStorage.setItem('svgStudioLangV1', l); } catch (e) {}
    var dict = I18N[l];
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (dict[k] !== undefined) el.textContent = dict[k];
      else if (I18N.en[k] !== undefined) el.textContent = I18N.en[k];
    });
    var textMap = {};
    Object.assign(textMap, TEXT_I18N.en || {});
    if (l === 'ba') Object.assign(textMap, TEXT_I18N.bn || {});
    Object.assign(textMap, TEXT_I18N[l] || {});
    applyTextMap(textMap);
    document.documentElement.lang = l === 'ba' ? 'bn-Latn' : l;
    var cur = $('langCurrent');
    if (cur) cur.textContent = LANG_NAMES[lang] || 'English';
    document.querySelectorAll('#langMenu button[data-lang]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.lang === lang));
    });
  }
  var LANG_NAMES = { en: 'English', bn: 'বাংলা', ba: 'Banglish', es: 'Español' };
  var langBtn = $('langBtn'), langMenu = $('langMenu');
  function closeLangMenu() {
    if (langMenu) langMenu.hidden = true;
    if (langBtn) langBtn.setAttribute('aria-expanded', 'false');
  }
  if (langBtn && langMenu) {
    langBtn.addEventListener('click', function () {
      var open = langMenu.hidden;
      langMenu.hidden = !open;
      langBtn.setAttribute('aria-expanded', String(open));
    });
    langMenu.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (!b) return;
      applyLang(b.dataset.lang);
      closeLangMenu();
    });
    document.addEventListener('pointerdown', function (e) {
      if (!langMenu.hidden && !e.target.closest('.lang-picker')) closeLangMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !langMenu.hidden) closeLangMenu();
    });
  }
  applyLang(lang);

  /* ---------------- banner state ---------------- */
  var cfg = clone(B.PRESETS[0]);
  var fieldMap = [
    ['f-name', function (v) { cfg.name = v; }],
    ['f-icon', function (v) { cfg.icon = v; }],
    ['f-badgeText', function (v) { cfg.badge.text = v; }],
    ['f-head1', function (v) { cfg.headline[0] = v; }],
    ['f-head2', function (v) { cfg.headline[1] = v; }],
    ['f-sub1', function (v) { cfg.subtitle[0] = v; }],
    ['f-sub2', function (v) { cfg.subtitle[1] = v; }],
    ['f-metric', function (v) { cfg.card.metric = v; }],
    ['f-cardTitle', function (v) { cfg.card.title = v; }],
    ['f-cardSub', function (v) { cfg.card.sub = v; }],
    ['f-cta', function (v) { cfg.card.cta = v; }],
    ['f-url', function (v) { cfg.url = v; }],
    ['f-platforms', function (v) { cfg.platforms = v; }]
  ];
  var colorMap = [
    ['c-bg', function (v) { cfg.bg = v; }],
    ['c-accent', function (v) { cfg.accent = v; }],
    ['c-tile', function (v) { cfg.tile = v; }]
  ];

  function syncForm() {
    fieldMap.forEach(function (pair) {
      var el = $(pair[0]);
      var val = {
        'f-name': cfg.name, 'f-icon': cfg.icon, 'f-badgeText': cfg.badge.text,
        'f-head1': cfg.headline[0], 'f-head2': cfg.headline[1],
        'f-sub1': cfg.subtitle[0], 'f-sub2': cfg.subtitle[1],
        'f-metric': cfg.card.metric, 'f-cardTitle': cfg.card.title,
        'f-cardSub': cfg.card.sub, 'f-cta': cfg.card.cta,
        'f-url': cfg.url, 'f-platforms': cfg.platforms
      }[pair[0]];
      if (document.activeElement !== el) el.value = val;
    });
    colorMap.forEach(function (pair) {
      var el = $(pair[0]);
      var val = { 'c-bg': cfg.bg, 'c-accent': cfg.accent, 'c-tile': cfg.tile }[pair[0]];
      if (document.activeElement !== el) el.value = /^#[0-9a-f]{6}$/i.test(val) ? val : '#000000';
      $(pair[0] + '-hex').textContent = val;
    });
    renderRows();
    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.id === cfg.id);
    });
  }

  function renderRows() {
    var wrap = $('rowsEditor');
    wrap.innerHTML = '';
    cfg.card.rows.forEach(function (row, i) {
      var div = document.createElement('div');
      div.className = 'row-editor';
      div.dataset.idx = i;
      div.innerHTML =
        '<input type="color" data-rf="dot" value="' + row.dot + '" aria-label="Row ' + (i + 1) + ' dot colour">' +
        '<input type="text" data-rf="label" value="" aria-label="Row ' + (i + 1) + ' label">' +
        '<input type="text" data-rf="value" value="" aria-label="Row ' + (i + 1) + ' value">' +
        '<button type="button" class="row-del" data-rf="del" aria-label="Remove row ' + (i + 1) + '"' +
          (cfg.card.rows.length <= 1 ? ' disabled' : '') + '>×</button>';
      div.querySelector('[data-rf="label"]').value = row.label;
      div.querySelector('[data-rf="value"]').value = row.value;
      wrap.appendChild(div);
    });
    $('addRowBtn').disabled = cfg.card.rows.length >= 6;
  }

  $('rowsEditor').addEventListener('input', function (e) {
    var div = e.target.closest('.row-editor');
    if (!div) return;
    var row = cfg.card.rows[+div.dataset.idx];
    var rf = e.target.dataset.rf;
    if (rf === 'dot') row.dot = e.target.value;
    if (rf === 'label') row.label = e.target.value;
    if (rf === 'value') row.value = e.target.value;
    renderPreview();
  });
  $('rowsEditor').addEventListener('click', function (e) {
    if (e.target.dataset.rf !== 'del') return;
    var div = e.target.closest('.row-editor');
    cfg.card.rows.splice(+div.dataset.idx, 1);
    syncForm(); renderPreview();
  });
  $('addRowBtn').addEventListener('click', function () {
    if (cfg.card.rows.length >= 6) return;
    cfg.card.rows.push({ dot: '#94a3b8', label: 'New row', value: '0' });
    syncForm(); renderPreview();
  });

  /* ---------------- presets ---------------- */
  var presetWrap = $('presetBtns');
  B.PRESETS.forEach(function (p) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.dataset.id = p.id;
    btn.innerHTML = '<span class="swatch" style="background:' + p.accent + '"></span>' +
      p.label.replace(' (fixed)', '');
    btn.addEventListener('click', function () {
      cfg = clone(p);
      syncForm(); renderPreview();
    });
    presetWrap.appendChild(btn);
  });

  /* ---------------- render + audit ---------------- */
  var saveTimer = null;
  function renderPreview() {
    var svg = B.buildBannerSVG(cfg);
    $('bannerPreview').innerHTML = svg;
    var svgEl = $('bannerPreview').querySelector('svg');
    if (svgEl) freeApply(svgEl);
    var view = $('svgCodeView');
    if (view && document.activeElement !== view) view.value = svg;
    var sizeEl = $('svgSize');
    if (sizeEl) sizeEl.textContent = (new Blob([svg]).size / 1024).toFixed(2) + ' kb';
    if (view) syncHighlight();
    renderAudit();
    clearTimeout(saveTimer);
    var saveStateEl = $('saveState');
    if (saveStateEl) saveStateEl.textContent = 'Saving…';
    saveTimer = setTimeout(function () {
      try { localStorage.setItem('svgStudioCfgV1', JSON.stringify(cfg)); } catch (e) {}
      if (saveStateEl) saveStateEl.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }, 300);
  }

  /* ---------------- free move: drag anything, z-order, lock ----------------
     Canva/Figma-style direct manipulation on the banner preview. Drag writes
     ONE transform attribute per element per pointermove (no re-render), so it
     stays at 60fps; the model is committed on pointerup and re-rendered once.
     Overrides live in cfg.free (persisted with the config):
       move: { <elementId>: [dx, dy] }   z: { <elementId>: number }
       lock: { <elementId>: true }
     Element ids are assigned in generation order, so they survive re-render. */
  var freeOn = false, freeSel = new Set(), freeUndo = [], freeDrag = null, freeSelBox = null;
  function freeState() {
    if (!cfg.free) cfg.free = {};
    var f = cfg.free;
    if (!f.move) f.move = {};
    if (!f.z) f.z = {};
    if (!f.lock) f.lock = {};
    if (!f.ov) f.ov = {}; /* resize commit writes ov.pre here — missing bucket crashed the commit (size reset on next drag) */
    return f;
  }
  function freeHasEdits() {
    var f = cfg.free;
    return !!(f && ((f.move && Object.keys(f.move).length) || (f.z && Object.keys(f.z).length) ||
      (f.ov && Object.keys(f.ov).length) || (f.added && f.added.length) || (f.del && Object.keys(f.del).length)));
  }
  function freePushUndo() {
    freeUndo.push(JSON.stringify(cfg.free || {}));
    if (freeUndo.length > 40) freeUndo.shift();
  }
  function freeDrawable(root) {
    return Array.prototype.filter.call(root.children, function (el) {
      return !/^(title|desc|defs)$/i.test(el.tagName) && !el.getAttribute('data-overlay');
    });
  }
  function isCanvasBg(el) {
    return el.tagName.toLowerCase() === 'rect' && +el.getAttribute('width') >= 1190 && +el.getAttribute('height') >= 620;
  }
  function freeOffset(el) {
    /* Our composed transforms are [resize-scale pre] + translate(move) +
       rotate: the move is the LAST translate, not the first (the first is
       the resize anchor — parsing that displaced outline/drag/resize). */
    var matches = (el.getAttribute('transform') || '').match(/translate\(([-\d.]+) ([-\d.]+)\)/g) || [];
    if (!matches.length) return [0, 0];
    var m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(matches[matches.length - 1]);
    return m ? [+m[1], +m[2]] : [0, 0];
  }
  /* Axis-aligned VISUAL box in svg units (includes scale/rotate/move).
     Local bbox + offset is wrong after resize/rotate — outline, handles,
     resize union and guides must use this. */
  function svgBoxOf(el) {
    var root = svgRootEl();
    try {
      var r = el.getBoundingClientRect();
      if (root && r.width) {
        var sr = root.getBoundingClientRect();
        if (sr.width && sr.height) {
          return {
            x: (r.left - sr.left) / sr.width * 1200,
            y: (r.top - sr.top) / sr.height * 630,
            width: r.width / sr.width * 1200,
            height: r.height / sr.height * 630
          };
        }
      }
    } catch (e) {}
    var b; try { b = el.getBBox(); } catch (e) { return null; }
    var o = freeOffset(el);
    return { x: b.x + o[0], y: b.y + o[1], width: b.width, height: b.height };
  }
  function freeSig(el) { return el.tagName.toLowerCase() + '|' + (el.textContent || '').trim().slice(0, 40); }
  /* Paint a chosen colour onto the selected subtree the way the user sees
     it: every visible fill gets it, and every solid-colour stroke gets it
     (metric rings, outlines, check marks are stroke-only — setting their
     fill does nothing visible). Gradient strokes are left alone. */
  function fiPaint(el, v) {
    var nodes = [el];
    if (el.querySelectorAll) nodes = nodes.concat(Array.prototype.slice.call(el.querySelectorAll('*')));
    nodes.forEach(function (n) {
      var tag = n.tagName.toLowerCase();
      if (tag === 'g' || tag === 'defs' || tag === 'title' || tag === 'desc') return;
      if (n.getAttribute('fill') !== 'none') n.setAttribute('fill', v);
      var s = n.getAttribute('stroke');
      if (s && s !== 'none' && !/^url\(/.test(s)) n.setAttribute('stroke', v);
    });
  }
  function freeApplyOv(el, ov) {
    if (ov.text != null) el.textContent = ov.text;
    if (ov.fill) fiPaint(el, ov.fill);
    if (ov.fs) el.setAttribute('font-size', ov.fs);
    if (ov.ff) el.setAttribute('font-family', ov.ff);
    if (ov.op != null) el.setAttribute('opacity', ov.op);
  }
  function freeApply(root, forExport) {
    var kids = freeDrawable(root);
    kids.forEach(function (el, i) { el.setAttribute('data-fid', String(i)); });
    var f = cfg.free;
    if (f) {
      /* delete */
      if (f.del) kids = kids.filter(function (el) {
        var sig = f.del[el.getAttribute('data-fid')];
        if (sig && sig === freeSig(el)) { el.remove(); return false; }
        return true;
      });
      /* added symbols (persist across re-render) */
      if (f.added) f.added.forEach(function (a) {
        var g = document.createElementNS('http://www.w3.org/2000/svg', a.tag || 'g');
        g.setAttribute('data-fid', a.id);
        g.innerHTML = a.markup;
        root.appendChild(g);
        kids.push(g);
      });
      /* z-order: higher z paints later */
      if (f.z && Object.keys(f.z).length) {
        kids.slice().sort(function (a, b) {
          var za = +(f.z[a.getAttribute('data-fid')] || 0), zb = +(f.z[b.getAttribute('data-fid')] || 0);
          return za - zb || a.getAttribute('data-fid').localeCompare(b.getAttribute('data-fid'));
        }).forEach(function (el) { root.appendChild(el); });
      }
      /* per-element overrides (text, fill, font, size, opacity) */
      kids.forEach(function (el) {
        var ov = f.ov && f.ov[el.getAttribute('data-fid')];
        /* Tag-only sig: fid is structural (generation order), so size/fill
           overrides must survive cfg text edits instead of silently
           dropping (perceived as "my edit reset"). Refresh sig each apply. */
        if (ov && (!ov.sig || ov.sig.split('|')[0] === el.tagName.toLowerCase())) {
          freeApplyOv(el, ov);
          if (!ov.text) ov.sig = freeSig(el);
        }
      });
      /* move + rotate + resize */
      kids.forEach(function (el) {
        var fid = el.getAttribute('data-fid');
        var m = (f.move && f.move[fid]) || [0, 0];
        var ov = f.ov && f.ov[fid];
        var rot = ov && ov.rot ? ov.rot : 0;
        var pre = ov && ov.pre ? ov.pre + ' ' : '';
        if (!m[0] && !m[1] && !rot && !pre) return;
        var tr = pre + 'translate(' + m[0] + ' ' + m[1] + ')';
        if (rot) {
          var b; try { b = el.getBBox(); } catch (e) { b = null; }
          if (b) tr += ' rotate(' + rot + ' ' + (b.x + b.width / 2) + ' ' + (b.y + b.height / 2) + ')';
        }
        el.setAttribute('transform', tr);
      });
    }
    if (!forExport) freeOutline(root);
  }
  function freeOutline(root) {
    if (!root) return;
    var ov = root.querySelector('[data-overlay]');
    if (!freeOn || !freeSel.size) { if (ov) ov.remove(); freeSelBox = null; freeQuickUpdate(); return; }
    if (!ov) {
      ov = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      ov.setAttribute('data-overlay', '1');
      ov.setAttribute('pointer-events', 'none');
      ov.innerHTML = '<rect class="ov-box" fill="none" stroke="#22d3ee" stroke-width="2" stroke-dasharray="7 5" rx="4"/>' +
        ['nw', 'ne', 'sw', 'se'].map(function (h) {
          return '<rect data-handle="' + h + '" width="18" height="18" fill="#22d3ee" stroke="#0b1120" stroke-width="2" pointer-events="all" style="cursor:' + ((h === 'nw' || h === 'se') ? 'nwse-resize' : 'nesw-resize') + '"/>';
        }).join('');
    }
    var box = null;
    root.querySelectorAll('[data-fid]').forEach(function (el) {
      if (!freeSel.has(el.getAttribute('data-fid'))) return;
      var r0 = svgBoxOf(el);
      if (!r0 || !r0.width || !r0.height) return;
      var r = { x: r0.x, y: r0.y, w: r0.width, h: r0.height };
      box = box
        ? { x: Math.min(box.x, r.x), y: Math.min(box.y, r.y), w: Math.max(box.x + box.w, r.x + r.w) - Math.min(box.x, r.x), h: Math.max(box.y + box.h, r.y + r.h) - Math.min(box.y, r.y) }
        : r;
    });
    if (!box) { ov.remove(); freeSelBox = null; freeQuickUpdate(); return; }
    var boxEl = ov.querySelector('.ov-box');
    boxEl.setAttribute('x', box.x - 3);
    boxEl.setAttribute('y', box.y - 3);
    boxEl.setAttribute('width', box.w + 6);
    boxEl.setAttribute('height', box.h + 6);
    [['nw', box.x - 3, box.y - 3], ['ne', box.x + box.w + 3, box.y - 3], ['sw', box.x - 3, box.y + box.h + 3], ['se', box.x + box.w + 3, box.y + box.h + 3]].forEach(function (h) {
      var el = ov.querySelector('[data-handle="' + h[0] + '"]');
      if (el) { el.setAttribute('x', h[1] - 9); el.setAttribute('y', h[2] - 9); }
    });
    root.appendChild(ov);
    freeSelBox = box;
    freeQuickUpdate();
  }
  function freeCount() {
    var f = cfg.free || {};
    var locked = freeSel.size ? [...freeSel].filter(function (id) { return f.lock && f.lock[id]; }).length : 0;
    $('freeSelCount').textContent = freeSel.size + ' selected' + (locked ? ' · ' + locked + ' locked' : '');
  }
  function svgRootEl() { return $('bannerPreview').querySelector('svg'); }
  $('freeMoveBtn').addEventListener('click', function () {
    freeOn = !freeOn;
    $('bannerPreview').classList.toggle('free-move', freeOn);
    this.textContent = 'Move: ' + (freeOn ? 'on' : 'off');
    this.classList.toggle('is-active', freeOn);
    this.setAttribute('aria-pressed', freeOn ? 'true' : 'false');
    $('freeTools').hidden = !freeOn;
    if (!freeOn) freeSel.clear();
    freeCount();
    freeOutline(svgRootEl());
    fiSync();
    saveUi();
  });
  $('bannerPreview').addEventListener('pointerdown', function (e) {
    if (!freeOn) return;
    var root = svgRootEl(); if (!root) return;
    var t = e.target;
    if (t === root) { freeSel.clear(); freeCount(); freeOutline(root); return; }
    /* Alt+click cycles through the stack at the point — elements buried
       under texts/badges otherwise conflict with the topmost selection. */
    var cycleFid = null;
    if (e.altKey && !e.shiftKey) {
      var stack = [];
      (document.elementsFromPoint(e.clientX, e.clientY) || []).forEach(function (hit) {
        var n = hit;
        while (n && n.parentNode !== root) n = n.parentNode;
        if (!n || n === root || !n.getAttribute || !n.getAttribute('data-fid') || isCanvasBg(n)) return;
        var fid2 = n.getAttribute('data-fid');
        if (stack.indexOf(fid2) < 0) stack.push(fid2);
      });
      if (stack.length) {
        var cur1 = freeSel.size === 1 ? [...freeSel][0] : null;
        cycleFid = stack[(stack.indexOf(cur1) + 1) % stack.length];
      }
    }
    var handle = !cycleFid && t.getAttribute && t.getAttribute('data-handle');
    if (handle) { freeStartResize(handle, e, root); return; }
    var el = t;
    while (el && el.parentNode !== root) el = el.parentNode;
    if (!cycleFid && (!el || !el.getAttribute('data-fid') || isCanvasBg(el))) {
      if (!e.shiftKey) { freeSel.clear(); freeCount(); freeOutline(root); }
      return;
    }
    e.preventDefault();
    var fid = cycleFid || el.getAttribute('data-fid');
    if (cycleFid) { freeSel.clear(); freeSel.add(fid); }
    else if (e.shiftKey) { if (freeSel.has(fid)) freeSel.delete(fid); else freeSel.add(fid); }
    else if (!freeSel.has(fid)) { freeSel.clear(); freeSel.add(fid); }
    freeCount();
    freeOutline(root);
    fiSync();
    var f = freeState();
    if ([...freeSel].every(function (id) { return f.lock[id]; })) { freeDrag = null; return; }
    var base = {}, boxes = {}, rots = {}, pres = {}, vboxes = {};
    root.querySelectorAll('[data-fid]').forEach(function (k) {
      var id = k.getAttribute('data-fid');
      /* move offset comes from the model, never parsed back out of the
         composed transform string (resize pre-scale breaks parsing) */
      base[id] = (f.move && f.move[id]) ? [f.move[id][0], f.move[id][1]] : freeOffset(k);
      try { boxes[id] = k.getBBox(); } catch (err) {}
      vboxes[id] = svgBoxOf(k);
      var ov = cfg.free && cfg.free.ov && cfg.free.ov[id];
      if (ov && ov.rot && boxes[id]) rots[id] = [ov.rot, boxes[id].x + boxes[id].width / 2, boxes[id].y + boxes[id].height / 2];
      pres[id] = ov && ov.pre ? ov.pre : '';
    });
    var s = root.getBoundingClientRect();
    freeDrag = { mode: 'move', root: root, x: e.clientX, y: e.clientY, base: base, boxes: boxes, vbox: vboxes, rot: rots, pre: pres, ids: [...freeSel], moved: false, scale: s.width ? 1200 / s.width : 1 };
  });
  function freeStartResize(handle, e, root) {
    e.preventDefault();
    var ids = [...freeSel], baseTr = {}, u = null;
    var lf = cfg.free && cfg.free.lock;
    if (lf && ids.length && ids.every(function (id) { return lf[id]; })) return;
    root.querySelectorAll('[data-fid]').forEach(function (k) {
      var id = k.getAttribute('data-fid');
      var b = svgBoxOf(k);
      if (!b || !b.width || !b.height) return;
      baseTr[id] = k.getAttribute('transform') || '';
      if (ids.indexOf(id) >= 0) {
        u = u ? { x: Math.min(u.x, b.x), y: Math.min(u.y, b.y), x2: Math.max(u.x2, b.x + b.width), y2: Math.max(u.y2, b.y + b.height) }
              : { x: b.x, y: b.y, x2: b.x + b.width, y2: b.y + b.height };
      }
    });
    if (!u) return;
    var hx = handle[1] === 'w' ? u.x : u.x2;
    var hy = handle[0] === 'n' ? u.y : u.y2;
    var ax = handle[1] === 'w' ? u.x2 : u.x;
    var ay = handle[0] === 'n' ? u.y2 : u.y;
    var s = root.getBoundingClientRect();
    freeDrag = { mode: 'resize', root: root, x: e.clientX, y: e.clientY, ids: ids, baseTr: baseTr, ax: ax, ay: ay, hx: hx, hy: hy, moved: false, scale: s.width ? 1200 / s.width : 1 };
  }
  window.addEventListener('pointermove', function (e) {
    if (!freeDrag) return;
    var d = freeDrag;
    if (d.mode === 'resize') {
      var rdx = (e.clientX - d.x) * d.scale, rdy = (e.clientY - d.y) * d.scale;
      var nx = d.hx + rdx, ny = d.hy + rdy;
      var sx = (nx - d.ax) / (d.hx - d.ax || 1), sy = (ny - d.ay) / (d.hy - d.ay || 1);
      if (e.shiftKey) { var mm = Math.max(Math.abs(sx), Math.abs(sy)); sx = (sx < 0 ? -1 : 1) * mm; sy = (sy < 0 ? -1 : 1) * mm; }
      if (Math.abs(sx) < 0.06) sx = (sx < 0 ? -1 : 1) * 0.06;
      if (Math.abs(sy) < 0.06) sy = (sy < 0 ? -1 : 1) * 0.06;
      d.sx = sx; d.sy = sy;
      d.moved = Math.abs(sx - 1) > 0.002 || Math.abs(sy - 1) > 0.002;
      var pre = 'translate(' + d.ax + ' ' + d.ay + ') scale(' + sx.toFixed(4) + ' ' + sy.toFixed(4) + ') translate(' + (-d.ax) + ' ' + (-d.ay) + ')';
      d.ids.forEach(function (id) {
        if (cfg.free && cfg.free.lock && cfg.free.lock[id]) return;
        var el = d.root.querySelector('[data-fid="' + id + '"]');
        if (el) el.setAttribute('transform', pre + ' ' + d.baseTr[id]);
      });
      freeOutline(d.root);
      return;
    }
    var dx = (e.clientX - d.x) * d.scale, dy = (e.clientY - d.y) * d.scale;
    if ($('freeSnap').checked) { dx = Math.round(dx / 8) * 8; dy = Math.round(dy / 8) * 8; }
    var gSnap = freeGuideSnap(d, dx, dy);
    dx = gSnap.dx; dy = gSnap.dy;
    d._guides = gSnap.lines;
    d.dx = dx; d.dy = dy;
    if (dx || dy) d.moved = true;
    var edges = [];
    d.ids.forEach(function (id) {
      if (cfg.free && cfg.free.lock && cfg.free.lock[id]) return;
      var b = d.boxes[id]; if (!b || !b.width || !b.height) return;
      var vb2 = d.vbox && d.vbox[id];
      edges.push(vb2
        ? { x: vb2.x + dx, y: vb2.y + dy, w: vb2.width, h: vb2.height }
        : { x: b.x + d.base[id][0] + dx, y: b.y + d.base[id][1] + dy, w: b.width, h: b.height });
      var el = d.root.querySelector('[data-fid="' + id + '"]');
      if (el) {
        var rot = d.rot[id] ? ' rotate(' + d.rot[id][0] + ' ' + d.rot[id][1] + ' ' + d.rot[id][2] + ')' : '';
        var p0 = d.pre[id] ? d.pre[id] + ' ' : '';
        el.setAttribute('transform', p0 + 'translate(' + (d.base[id][0] + dx) + ' ' + (d.base[id][1] + dy) + ')' + rot);
      }
    });
    freeOutline(d.root);
    freeDrawGuides(d._guides);
    if ($('freeCollide').checked && edges.length) {
      var hit = false;
      for (var oid in d.boxes) {
        if (d.ids.indexOf(oid) >= 0) continue;
        var ob = d.boxes[oid];
        if (!ob.width || !ob.height) continue;
        for (var k = 0; k < edges.length && !hit; k++) {
          var a = edges[k];
          if (Math.min(a.x + a.w, ob.x + ob.width) > Math.max(a.x, ob.x) + 1 &&
              Math.min(a.y + a.h, ob.y + ob.height) > Math.max(a.y, ob.y) + 1) hit = true;
        }
      }
      var ov = d.root.querySelector('[data-overlay]');
      if (ov) ov.setAttribute('stroke', hit ? '#f87171' : '#22d3ee');
    }
  });
  window.addEventListener('pointerup', function () {
    if (!freeDrag) return;
    var d = freeDrag; freeDrag = null;
    freeClearGuides();
    if (d.mode === 'resize') {
      if (!d.moved) { freeOutline(d.root); return; }
      freePushUndo();
      var rf = freeState();
      var pre = 'translate(' + d.ax + ' ' + d.ay + ') scale(' + d.sx.toFixed(4) + ' ' + d.sy.toFixed(4) + ') translate(' + (-d.ax) + ' ' + (-d.ay) + ')';
      d.ids.forEach(function (id) {
        if (rf.lock[id]) return;
        var el = d.root.querySelector('[data-fid="' + id + '"]');
        var ov = rf.ov[id] || (rf.ov[id] = {});
        if (!ov.sig && el) ov.sig = freeSig(el);
        ov.pre = ov.pre ? pre + ' ' + ov.pre : pre;
      });
      renderPreview();
      fiSync();
      return;
    }
    if (!d.moved || d.dx === undefined) { freeOutline(d.root); return; }
    var f = freeState();
    var live = d.ids.filter(function (id) { return !f.lock[id]; });
    if (!live.length) { renderPreview(); fiSync(); return; }
    freePushUndo();
    live.forEach(function (id) {
      f.move[id] = [Math.round(d.base[id][0] + d.dx), Math.round(d.base[id][1] + d.dy)];
    });
    renderPreview();
    fiSync();
  });
  window.addEventListener('pointercancel', function () { freeDrag = null; });
  $('freeTools').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-free]');
    if (!b) return;
    var act = b.dataset.free;
    if (act === 'undo') {
      if (freeUndo.length) { cfg.free = JSON.parse(freeUndo.pop()); renderPreview(); fiSync(); }
      return;
    }
    if (act === 'reset') {
      if (!cfg.free) return;
      freePushUndo(); cfg.free = null; freeSel.clear(); freeCount(); renderPreview(); fiSync();
      return;
    }
    if (!freeSel.size) return;
    freePushUndo();
    var f = freeState();
    var zs = Object.keys(f.z).map(function (k) { return f.z[k]; });
    var maxZ = zs.length ? Math.max.apply(null, zs) : 0;
    var minZ = zs.length ? Math.min.apply(null, zs) : 0;
    freeSel.forEach(function (id) {
      var z = f.z[id] || 0;
      if (act === 'front') f.z[id] = maxZ + 1;
      else if (act === 'back') f.z[id] = minZ - 1;
      else if (act === 'forward') f.z[id] = z + 1;
      else if (act === 'backward') f.z[id] = z - 1;
      else if (act === 'lock') f.lock[id] = !f.lock[id];
    });
    freeCount();
    renderPreview();
  });
  document.addEventListener('keydown', function (e) {
    if (!freeOn) return;
    var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
    var kk = e.key.toLowerCase();
    /* undo works even with an empty selection (delete clears it) */
    if ((e.ctrlKey || e.metaKey) && kk === 'z') {
      if (freeUndo.length) { cfg.free = JSON.parse(freeUndo.pop()); renderPreview(); fiSync(); }
      e.preventDefault(); return;
    }
    if (!freeSel.size) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); fiDelete(); return; }
    if (e.key === 'F2' || e.key === 'Enter') {
      var fel = fiEl();
      if (fel && fel.tagName.toLowerCase() === 'text') { e.preventDefault(); $('fiText').focus(); $('fiText').select(); }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && kk === 'c') { freeCopy(false); return; }
    if ((e.ctrlKey || e.metaKey) && kk === 'x') { e.preventDefault(); freeCopy(true); return; }
    if ((e.ctrlKey || e.metaKey) && kk === 'v') { e.preventDefault(); freePaste(); return; }
    if ((e.ctrlKey || e.metaKey) && kk === 'd') { e.preventDefault(); fiDuplicate(); return; }
    var step = e.shiftKey ? 10 : 1, dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else if (e.key === 'Escape') { freeSel.clear(); freeCount(); freeOutline(svgRootEl()); return; }
    else return;
    e.preventDefault();
    freePushUndo();
    var f = freeState();
    freeSel.forEach(function (id) {
      if (f.lock[id]) return;
      var m = f.move[id] || [0, 0];
      f.move[id] = [m[0] + dx, m[1] + dy];
    });
    renderPreview();
  });

  /* ---------------- element inspector (select anything, edit everything) ---------------- */
  var FONT_CHOICES = ['Segoe UI', 'Arial', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Garamond', 'Palatino Linotype', 'Comic Sans MS', 'Impact', 'Arial Black', 'Courier New', 'Consolas', 'Lucida Console', 'Rockwell', 'Cambria', 'Constantia', 'Candara', 'Corbel', 'Gill Sans MT', 'Bookman Old Style', 'Arial Narrow', 'Century Gothic'];
  var SYMBOLS = {
    star: '<polygon points="0,-22 6,-7 22,-7 9,3 14,19 0,9 -14,19 -9,3 -22,-7 -6,-7" fill="{c}"/>',
    heart: '<path d="M0 18 C-14 8 -20 0 -16 -8 C-13 -14 -4 -14 0 -8 C4 -14 13 -14 16 -8 C20 0 14 8 0 18 Z" fill="{c}"/>',
    check: '<polyline points="-16,0 -5,11 16,-11" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    arrow: '<path d="M-20 0 H16 M4 -12 L18 0 L4 12" fill="none" stroke="{c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    dot: '<circle r="12" fill="{c}"/>',
    spark: '<path d="M0 -22 L5 -5 L22 0 L5 5 L0 22 L-5 5 L-22 0 L-5 -5 Z" fill="{c}"/>'
  };
  var fiSeq = 0;
  function rgbToHex(c) {
    var m = String(c || '').match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (!m) return '#ffffff';
    return '#' + [m[1], m[2], m[3]].map(function (n) { return ('0' + (+n).toString(16)).slice(-2); }).join('');
  }
  function fiEl() {
    if (!freeSel.size) return null;
    var root = svgRootEl(); if (!root) return null;
    return root.querySelector('[data-fid="' + [...freeSel][0] + '"]');
  }
  function fiOv(el) {
    var f = freeState();
    if (!f.ov) f.ov = {};
    var fid = el.getAttribute('data-fid');
    if (!f.ov[fid]) f.ov[fid] = { sig: freeSig(el) };
    return f.ov[fid];
  }
  function fiTargets() {
    var root = svgRootEl(); if (!root) return [];
    return [...freeSel].map(function (id) { return root.querySelector('[data-fid="' + id + '"]'); }).filter(Boolean);
  }
  function fiApplyRotate(v) {
    fiTargets().forEach(function (el) {
      var fid = el.getAttribute('data-fid');
      var m = (cfg.free && cfg.free.move && cfg.free.move[fid]) || [0, 0];
      var tr = 'translate(' + m[0] + ' ' + m[1] + ')';
      if (v) {
        var b = el.getBBox();
        tr += ' rotate(' + v + ' ' + (b.x + b.width / 2) + ' ' + (b.y + b.height / 2) + ')';
      }
      el.setAttribute('transform', tr);
    });
  }
  function fiSync() {
    var el = fiEl();
    $('freeInspector').hidden = !freeOn || !el;
    if (!el) return;
    var isText = el.tagName.toLowerCase() === 'text';
    $('fiTag').textContent = el.tagName.toLowerCase() + (el.textContent ? ' · ' + el.textContent.trim().slice(0, 16) : '');
    $('fiText').disabled = !isText;
    $('fiText').value = isText ? el.textContent : '';
    var cFill = getComputedStyle(el).fill;
    var fill = rgbToHex(cFill === 'none' ? getComputedStyle(el).stroke : cFill);
    $('fiFill').value = fill;
    $('fiFillHex').value = fill;
    var fs = parseFloat(getComputedStyle(el).fontSize);
    $('fiSize').value = fs ? Math.round(fs) : '';
    $('fiSize').disabled = !isText;
    $('fiFont').value = el.getAttribute('font-family') || '';
    $('fiFont').disabled = !isText;
    $('fiOpacity').value = Math.round((parseFloat(getComputedStyle(el).opacity) || 1) * 100);
    var f = cfg.free || {}, ov = f.ov && f.ov[el.getAttribute('data-fid')];
    $('fiRotate').value = ov && ov.rot ? ov.rot : 0;
  }
  FONT_CHOICES.forEach(function (fam) {
    var op = document.createElement('option');
    op.value = fam; op.textContent = fam;
    $('fiFont').appendChild(op);
  });
  $('freeInspector').addEventListener('focusin', function () { freePushUndo(); });
  $('fiText').addEventListener('input', function () {
    var v = this.value;
    fiTargets().forEach(function (el) { fiOv(el).text = v; el.textContent = v; });
    freeOutline(svgRootEl());
    $('fiTag').textContent = 'text · ' + v.slice(0, 16);
  });
  $('fiText').addEventListener('change', function () { renderPreview(); });
  function fiColor(v) {
    if (!/^#[0-9a-f]{6}$/i.test(v)) return;
    fiTargets().forEach(function (el) { fiOv(el).fill = v; fiPaint(el, v); });
    $('fiFill').value = v; $('fiFillHex').value = v;
    fiRememberColor(v);
  }
  /* Android WebView colour pickers fire 'change' without 'input' — applying
     only on 'input' made colour changes silently vanish on phones
     (user-caught). Always apply on change too (idempotent on desktop). */
  $('fiFill').addEventListener('input', function () { fiColor(this.value); });
  $('fiFill').addEventListener('change', function () { fiColor(this.value); renderPreview(); });
  $('fiFillHex').addEventListener('change', function () { fiColor(this.value.trim()); renderPreview(); });
  $('fiFont').addEventListener('change', function () {
    var v = this.value;
    fiTargets().forEach(function (el) { fiOv(el).ff = v; el.setAttribute('font-family', v); });
    renderPreview();
  });
  function fiSizeApply(raw) {
    var v = +raw;
    if (!v) return;
    fiTargets().forEach(function (el) { fiOv(el).fs = v; el.setAttribute('font-size', v); });
    freeOutline(svgRootEl());
  }
  $('fiSize').addEventListener('input', function () { fiSizeApply(this.value); });
  $('fiSize').addEventListener('change', function () { fiSizeApply(this.value); renderPreview(); });
  function fiOpacityApply(raw) {
    var v = +raw / 100;
    fiTargets().forEach(function (el) { fiOv(el).op = v; el.setAttribute('opacity', v); });
  }
  $('fiOpacity').addEventListener('input', function () { fiOpacityApply(this.value); });
  $('fiOpacity').addEventListener('change', function () { fiOpacityApply(this.value); renderPreview(); });
  function fiRotateApply(v) {
    fiTargets().forEach(function (el) { fiOv(el).rot = v; });
    fiApplyRotate(v);
    freeOutline(svgRootEl());
  }
  $('fiRotate').addEventListener('input', function () { fiRotateApply(+this.value); });
  $('fiRotate').addEventListener('change', function () { fiRotateApply(+this.value); renderPreview(); });
  function fiDuplicate() {
    var root = svgRootEl(); if (!root || !freeSel.size) return;
    freePushUndo();
    var f = freeState();
    if (!f.added) f.added = [];
    var newIds = [];
    [...freeSel].forEach(function (id) {
      var el = root.querySelector('[data-fid="' + id + '"]');
      if (!el) return;
      var nid = 'a' + (++fiSeq) + '_' + Date.now().toString(36);
      var m = (f.move && f.move[id]) || [0, 0];
      f.move[nid] = [m[0] + 24, m[1] + 24];
      var clone = el.cloneNode(true);
      clone.removeAttribute('data-fid');
      clone.removeAttribute('transform');
      f.added.push({ id: nid, tag: 'g', markup: clone.outerHTML });
      newIds.push(nid);
    });
    freeSel.clear(); newIds.forEach(function (id) { freeSel.add(id); });
    freeCount(); renderPreview(); fiSync();
  }
  function fiDelete() {
    if (!freeSel.size) return;
    freePushUndo();
    var f = freeState(), root = svgRootEl();
    [...freeSel].forEach(function (id) {
      if (f.lock && f.lock[id]) return;
      var el = root && root.querySelector('[data-fid="' + id + '"]');
      var ai = f.added ? f.added.findIndex(function (a) { return a.id === id; }) : -1;
      if (ai >= 0) f.added.splice(ai, 1);
      else if (el) { if (!f.del) f.del = {}; f.del[id] = freeSig(el); }
    });
    freeSel.clear(); freeCount(); renderPreview(); fiSync();
  }
  function fiAddSymbol(kind) {
    if (!SYMBOLS[kind]) return;
    freePushUndo();
    var f = freeState();
    if (!f.added) f.added = [];
    var nid = 'a' + (++fiSeq) + '_' + Date.now().toString(36);
    f.added.push({ id: nid, tag: 'g', markup: '<g transform="translate(600 315)">' + SYMBOLS[kind].replace(/\{c\}/g, cfg.accent || '#22d3ee') + '</g>' });
    freeSel.clear(); freeSel.add(nid);
    freeCount(); renderPreview(); fiSync();
  }
  $('freeInspector').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-fi]');
    if (b) {
      if (b.dataset.fi === 'dup') fiDuplicate();
      else if (b.dataset.fi === 'del') fiDelete();
      return;
    }
    var s = e.target.closest('button[data-add]');
    if (s) fiAddSymbol(s.dataset.add);
  });
  /* ---------------- dynamic layer: floating quick bar, smart guides,
     recent colours, inline text edit, pinch zoom, shortcuts ---------------- */
  function freeQuickUpdate() {
    var bar = $('freeQuick'); if (!bar) return;
    if (!freeOn || !freeSel.size || !freeSelBox) { bar.hidden = true; return; }
    var stage = $('previewStage'), root = svgRootEl();
    if (!stage || !root) { bar.hidden = true; return; }
    var sr = root.getBoundingClientRect(), str = stage.getBoundingClientRect();
    if (!sr.width || !str.width) { bar.hidden = true; return; }
    var x = (sr.left - str.left) + (freeSelBox.x / 1200) * sr.width;
    var y = (sr.top - str.top) + (freeSelBox.y / 630) * sr.height;
    var w = (freeSelBox.w / 1200) * sr.width, h = (freeSelBox.h / 630) * sr.height;
    bar.hidden = false;
    var bw = bar.offsetWidth || 220, bh = bar.offsetHeight || 36;
    var left = Math.max(bw / 2 + 6, Math.min(str.width - bw / 2 - 6, x + w / 2));
    var top = y - bh - 10;
    if (top < 4) top = y + h + 10;
    top = Math.max(4, Math.min(Math.max(4, str.height - bh - 4), top));
    bar.style.left = left + 'px';
    bar.style.top = top + 'px';
  }
  var quickRaf = false;
  function freeQuickSoon() {
    if (quickRaf) return;
    quickRaf = true;
    requestAnimationFrame(function () { quickRaf = false; freeQuickUpdate(); });
  }
  window.addEventListener('scroll', freeQuickSoon, { passive: true });
  window.addEventListener('resize', freeQuickSoon);

  function freeClearGuides() {
    var root = svgRootEl(); if (!root) return;
    var g = root.querySelector('[data-guides]');
    if (g) g.remove();
  }
  function freeDrawGuides(lines) {
    var root = svgRootEl(); if (!root) return;
    var g = root.querySelector('[data-guides]');
    if (!lines || !lines.length) { if (g) g.remove(); return; }
    if (!g) {
      g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('data-guides', '1');
      g.setAttribute('pointer-events', 'none');
    }
    g.innerHTML = lines.map(function (L) {
      return '<line x1="' + L.x1 + '" y1="' + L.y1 + '" x2="' + L.x2 + '" y2="' + L.y2 + '" stroke="#f472b6" stroke-width="2" stroke-dasharray="6 4"/>';
    }).join('');
    root.appendChild(g);
  }
  function freeGuideSnap(d, dx, dy) {
    var out = { dx: dx, dy: dy, lines: [] };
    var guidesOn = $('freeGuides') && $('freeGuides').checked;
    if (!guidesOn) return out;
    var ux0 = Infinity, uy0 = Infinity, ux1 = -Infinity, uy1 = -Infinity, has = false;
    d.ids.forEach(function (id) {
      if (cfg.free && cfg.free.lock && cfg.free.lock[id]) return;
      var b = d.boxes[id];
      if (!b || !b.width || !b.height) return;
      has = true;
      var vb0 = d.vbox && d.vbox[id];
      var x = vb0 ? vb0.x + dx : b.x + d.base[id][0] + dx;
      var y = vb0 ? vb0.y + dy : b.y + d.base[id][1] + dy;
      var bw0 = vb0 ? vb0.width : b.width, bh0 = vb0 ? vb0.height : b.height;
      ux0 = Math.min(ux0, x); uy0 = Math.min(uy0, y);
      ux1 = Math.max(ux1, x + bw0); uy1 = Math.max(uy1, y + bh0);
    });
    if (!has) return out;
    var tx = [], ty = [];
    [72, 600, 1128].forEach(function (v) { tx.push({ v: v, t0: uy0, t1: uy1 }); });
    [72, 315, 558].forEach(function (v) { ty.push({ v: v, t0: ux0, t1: ux1 }); });
    d.root.querySelectorAll('[data-fid]').forEach(function (el) {
      var id = el.getAttribute('data-fid');
      if (d.ids.indexOf(id) >= 0) return;
      var bb = d.boxes[id];
      if (!bb || !bb.width || !bb.height) return;
      var vb = d.vbox && d.vbox[id];
      var bx = vb ? vb.x : bb.x + (d.base[id] ? d.base[id][0] : 0);
      var by = vb ? vb.y : bb.y + (d.base[id] ? d.base[id][1] : 0);
      var bw2 = vb ? vb.width : bb.width, bh2 = vb ? vb.height : bb.height;
      tx.push({ v: bx, t0: by, t1: by + bh2 }, { v: bx + bw2 / 2, t0: by, t1: by + bh2 }, { v: bx + bw2, t0: by, t1: by + bh2 });
      ty.push({ v: by, t0: bx, t1: bx + bw2 }, { v: by + bh2 / 2, t0: bx, t1: bx + bw2 }, { v: by + bh2, t0: bx, t1: bx + bw2 });
    });
    var featsX = [ux0, (ux0 + ux1) / 2, ux1], featsY = [uy0, (uy0 + uy1) / 2, uy1];
    var bestX = null, bestY = null;
    featsX.forEach(function (f) {
      tx.forEach(function (t) {
        var delta = t.v - f;
        if (Math.abs(delta) <= 6 && (!bestX || Math.abs(delta) < Math.abs(bestX.delta))) bestX = { delta: delta, t: t };
      });
    });
    featsY.forEach(function (f) {
      ty.forEach(function (t) {
        var delta = t.v - f;
        if (Math.abs(delta) <= 6 && (!bestY || Math.abs(delta) < Math.abs(bestY.delta))) bestY = { delta: delta, t: t };
      });
    });
    if (bestX) {
      out.dx += bestX.delta;
      out.lines.push({ x1: bestX.t.v, y1: Math.min(uy0, bestX.t.t0), x2: bestX.t.v, y2: Math.max(uy1, bestX.t.t1) });
    }
    if (bestY) {
      out.dy += bestY.delta;
      out.lines.push({ x1: Math.min(ux0, bestY.t.t0), y1: bestY.t.v, x2: Math.max(ux1, bestY.t.t1), y2: bestY.t.v });
    }
    return out;
  }

  var fiRecentsList = ['#22d3ee', '#a78bfa', '#b8e62e', '#f472b6', '#f59e0b', '#ffffff', '#111827', '#f87171'];
  try {
    var savedRecents = JSON.parse(localStorage.getItem('svgStudioRecentColorsV1') || 'null');
    if (savedRecents && savedRecents.length) fiRecentsList = savedRecents.slice(0, 8);
  } catch (e) {}
  function fiMakeSwatch(hex) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.style.background = hex;
    b.dataset.hex = hex;
    b.title = hex;
    b.setAttribute('aria-label', 'Apply colour ' + hex);
    return b;
  }
  function fiRenderSwatches() {
    ['fqSwatches', 'fiRecents'].forEach(function (id) {
      var c = $(id);
      if (!c) return;
      c.innerHTML = '';
      fiRecentsList.forEach(function (hex) { c.appendChild(fiMakeSwatch(hex)); });
    });
  }
  function fiRememberColor(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    hex = hex.toLowerCase();
    fiRecentsList = [hex].concat(fiRecentsList.filter(function (c) { return c.toLowerCase() !== hex; })).slice(0, 8);
    try { localStorage.setItem('svgStudioRecentColorsV1', JSON.stringify(fiRecentsList)); } catch (e) {}
    fiRenderSwatches();
  }
  fiRenderSwatches();

  document.addEventListener('click', function (e) {
    var sw = e.target.closest && e.target.closest('.swatch');
    if (sw && sw.dataset.hex) {
      freePushUndo();
      fiColor(sw.dataset.hex);
      renderPreview();
      freeQuickSoon();
      return;
    }
    var q = e.target.closest && e.target.closest('[data-q]');
    if (!q) return;
    var act = q.dataset.q;
    var clickBtn = function (sel) { var b = document.querySelector(sel); if (b) b.click(); };
    if (act === 'front') clickBtn('#freeTools button[data-free="front"]');
    else if (act === 'back') clickBtn('#freeTools button[data-free="back"]');
    else if (act === 'lock') clickBtn('#freeTools button[data-free="lock"]');
    else if (act === 'dup') clickBtn('#freeInspector button[data-fi="dup"]');
    else if (act === 'del') clickBtn('#freeInspector button[data-fi="del"]');
    else if (act === 'more') {
      var ins = $('freeInspector');
      if (ins) ins.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var fel = fiEl();
      if (fel && fel.tagName.toLowerCase() === 'text') { $('fiText').focus(); $('fiText').select(); }
    }
    freeQuickSoon();
  });

  $('bannerPreview').addEventListener('dblclick', function (e) {
    if (!freeOn) return;
    var tEl = e.target.closest && e.target.closest('text');
    if (!tEl) return;
    var root = svgRootEl();
    var el = tEl;
    while (el && el.parentNode !== root) el = el.parentNode;
    if (!el || !el.getAttribute('data-fid')) return;
    var fid = el.getAttribute('data-fid');
    if (!freeSel.has(fid)) { freeSel.clear(); freeSel.add(fid); }
    freeCount();
    freeOutline(root);
    fiSync();
    $('fiText').focus();
    $('fiText').select();
  });

  /* pinch + ctrl-wheel preview zoom (snaps to the zoom steps on release) */
  var pinchPtrs = new Map(), pinchState = null;
  function freeRevertDrag(d) {
    if (!d || d.mode !== 'move') return;
    d.ids.forEach(function (id) {
      var el = d.root.querySelector('[data-fid="' + id + '"]');
      if (!el || !d.base[id]) return;
      var rot = d.rot[id] ? ' rotate(' + d.rot[id][0] + ' ' + d.rot[id][1] + ' ' + d.rot[id][2] + ')' : '';
      var p0 = d.pre[id] ? d.pre[id] + ' ' : '';
      el.setAttribute('transform', p0 + 'translate(' + d.base[id][0] + ' ' + d.base[id][1] + ')' + rot);
    });
    freeOutline(d.root);
  }
  $('bannerPreview').addEventListener('pointerdown', function (e) {
    if (e.pointerType && e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    pinchPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchPtrs.size === 2) {
      if (freeDrag) { freeRevertDrag(freeDrag); freeDrag = null; freeClearGuides(); }
      var pts = [...pinchPtrs.values()];
      pinchState = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        pct: parseFloat($('bannerPreview').style.width) || 100
      };
    }
  });
  $('bannerPreview').addEventListener('pointermove', function (e) {
    if (!pinchPtrs.has(e.pointerId)) return;
    pinchPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchState && pinchPtrs.size === 2) {
      var pts = [...pinchPtrs.values()];
      var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (dist > 12 && pinchState.dist > 0) {
        var pct = Math.max(40, Math.min(300, pinchState.pct * dist / pinchState.dist));
        var p = $('bannerPreview');
        p.style.width = pct + '%';
        p.style.margin = '0 auto';
        $('zoomLabel').textContent = Math.round(pct) + '%';
        pinchState.moved = true;
      }
    }
  });
  function pinchEnd(e) {
    if (!pinchPtrs.has(e.pointerId)) return;
    pinchPtrs.delete(e.pointerId);
    if (pinchState && pinchPtrs.size < 2) {
      if (pinchState.moved) {
        var pct = parseFloat($('bannerPreview').style.width) || 100;
        var best = 0;
        zoomLevels.forEach(function (lv, i) { if (Math.abs(lv - pct) < Math.abs(zoomLevels[best] - pct)) best = i; });
        zoomIdx = best;
        applyZoom();
      }
      pinchState = null;
    }
    if (!pinchPtrs.size) pinchState = null;
  }
  $('bannerPreview').addEventListener('pointerup', pinchEnd);
  $('bannerPreview').addEventListener('pointercancel', pinchEnd);
  $('bannerPreview').addEventListener('wheel', function (e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoomIdx = Math.max(0, Math.min(zoomLevels.length - 1, zoomIdx + (e.deltaY < 0 ? 1 : -1)));
    applyZoom();
  }, { passive: false });

  $('shortcutsBtn').addEventListener('click', function () {
    var d = $('shortcutsDialog');
    if (d && !d.open) d.showModal();
  });
  $('shortcutsClose').addEventListener('click', function () {
    var d = $('shortcutsDialog');
    if (d && d.open) d.close();
  });
  document.addEventListener('keydown', function (e) {
    var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
    var dlg = $('shortcutsDialog');
    if (dlg && dlg.open) return;
    if (e.key === '?') {
      e.preventDefault();
      if (dlg && !dlg.open) dlg.showModal();
      return;
    }
    if (typeof activeTab !== 'undefined' && activeTab !== 'banner') return;
    if (e.key === '+' || e.key === '=') { zoomIdx = Math.min(zoomLevels.length - 1, zoomIdx + 1); applyZoom(); }
    else if (e.key === '-') { zoomIdx = Math.max(0, zoomIdx - 1); applyZoom(); }
    else if (e.key === '0') {
      zoomIdx = 2; applyZoom();
      var p = $('bannerPreview');
      p.scrollLeft = 0; p.scrollTop = 0;
    }
  });

  /* offline status + PWA install — trust at a glance, one-click install
     (Guaardvark-inspired: self-hosted/offline clarity in the topbar) */
  var installPromptEv = null;
  function netStateUpdate() {
    var el = $('netState'), txt = $('netStateText');
    if (!el || !txt) return;
    var offline = !navigator.onLine;
    var swReady = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    el.classList.toggle('is-offline', offline);
    txt.textContent = offline ? "You're offline — still works" : (swReady ? 'Offline ready' : 'Online — cache installing');
  }
  window.addEventListener('online', netStateUpdate);
  window.addEventListener('offline', netStateUpdate);
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('controllerchange', netStateUpdate);
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installPromptEv = e;
    var b = $('installBtn');
    if (b) b.hidden = false;
  });
  $('installBtn').addEventListener('click', function () {
    if (!installPromptEv) return;
    var ev = installPromptEv;
    installPromptEv = null;
    this.hidden = true;
    ev.prompt();
    if (ev.userChoice) ev.userChoice.then(function () {}, function () {});
  });
  window.addEventListener('appinstalled', function () {
    var b = $('installBtn');
    if (b) b.hidden = true;
    netStateUpdate();
  });
  netStateUpdate();

  /* internal clipboard for the canvas: Ctrl+C / X / V / D */
  var freeClip = [], pasteN = 0;
  function freeCopy(cut) {
    var root = svgRootEl(); if (!root) return;
    freeClip = [];
    [...freeSel].forEach(function (id) {
      var el = root.querySelector('[data-fid="' + id + '"]');
      if (!el) return;
      var cl = el.cloneNode(true);
      cl.removeAttribute('data-fid');
      freeClip.push(cl.outerHTML);
    });
    pasteN = 0;
    if (cut) fiDelete();
    if (freeClip.length) $('copyMsg').textContent = freeClip.length + ' element copied — Ctrl+V to paste.';
  }
  function freePaste() {
    if (!freeClip.length) return;
    freePushUndo();
    var f = freeState();
    if (!f.added) f.added = [];
    pasteN++;
    var ids = [];
    freeClip.forEach(function (mk) {
      var nid = 'a' + (++fiSeq) + '_' + Date.now().toString(36);
      f.move[nid] = [24 * pasteN, 24 * pasteN];
      f.added.push({ id: nid, tag: 'g', markup: mk });
      ids.push(nid);
    });
    freeSel.clear(); ids.forEach(function (i) { freeSel.add(i); });
    freeCount(); renderPreview(); fiSync();
  }


  /* ---------------- code inspector: edit / find-replace / format / optimize / open ---------------- */
  function updateFromCode() {
    syncHighlight();
    var v = $('svgCodeView').value.trim().replace(/^<\?xml[\s\S]*?\?>/, '').trim();
    var st = $('codeStatus');
    if (!v.startsWith('<svg')) { st.textContent = 'Not an <svg> yet'; st.className = 'code-status bad'; return; }
    var doc = new DOMParser().parseFromString(v, 'image/svg+xml');
    if (doc.querySelector('parsererror')) { st.textContent = 'Invalid markup'; st.className = 'code-status bad'; return; }
    $('bannerPreview').innerHTML = v;
    st.textContent = 'Valid SVG'; st.className = 'code-status ok';
    $('svgSize').textContent = (new Blob([v]).size / 1024).toFixed(2) + ' kb';
  }
  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function highlightCode(src) {
    /* Single-pass tokenize so inserted spans are never re-matched. */
    return escHtml(src).replace(
      /(&lt;!--[\s\S]*?--&gt;)|(&lt;\?[\s\S]*?\?&gt;)|(&lt;\/?)([a-zA-Z][\w-]*)|([\w:-]+)(=)("[^"]*")|(\/?&gt;)/g,
      function (m, com, decl, open, tag, attr, eq, val, close) {
        if (com) return '<span class="tk-com">' + com + '</span>';
        if (decl) return '<span class="tk-com">' + decl + '</span>';
        if (tag) return open + '<span class="tk-tag">' + tag + '</span>';
        if (attr) return '<span class="tk-attr">' + attr + '</span>' + eq + '<span class="tk-val">' + val + '</span>';
        if (close) return '<span class="tk-punct">' + close + '</span>';
        return m;
      }
    ) + '\n';
  }
  function syncHighlight() {
    var ta = $('svgCodeView'), pre = $('codeHighlight');
    if (!ta || !pre) return;
    $('codeHighlightCode').innerHTML = highlightCode(ta.value);
    pre.scrollTop = ta.scrollTop;
    pre.scrollLeft = ta.scrollLeft;
    var lines = $('codeLines');
    if (lines) {
      var count = ta.value.split('\n').length;
      lines.textContent = Array.from({ length: count }, function (_, i) { return i + 1; }).join('\n');
      lines.scrollTop = ta.scrollTop;
    }
  }
  $('svgCodeView').addEventListener('input', updateFromCode);
  $('svgCodeView').addEventListener('scroll', function () {
    var pre = $('codeHighlight');
    pre.scrollTop = this.scrollTop;
    pre.scrollLeft = this.scrollLeft;
    var lines = $('codeLines');
    if (lines) lines.scrollTop = this.scrollTop;
  });
  document.querySelectorAll('.device-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $('bannerPreview').style.maxWidth = btn.dataset.w || '';
    });
  });
  $('fsBtn').addEventListener('click', function () {
    var el = $('bannerPreview');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(function () {});
  });
  $('validateBtn').addEventListener('click', function () { updateFromCode(); });
  function codeReplace(all) {
    var f = $('codeFind').value;
    if (!f) return;
    var view = $('svgCodeView');
    view.value = all ? view.value.split(f).join($('codeReplace').value) : view.value.replace(f, $('codeReplace').value);
    updateFromCode();
  }
  $('codeReplaceBtn').addEventListener('click', function () { codeReplace(false); });
  $('codeReplaceAllBtn').addEventListener('click', function () { codeReplace(true); });
  function formatSvgCode(s) {
    var t = s.replace(/>\s*</g, '><').replace(/></g, '>\n<');
    var depth = 0;
    return t.split('\n').map(function (line) {
      var tr = line.trim();
      if (/^<\//.test(tr)) depth = Math.max(0, depth - 1);
      var out = '  '.repeat(depth) + tr;
      if (/^<(?!\?|\/)/.test(tr) && !/\/>$/.test(tr)) depth++;
      return out;
    }).join('\n');
  }
  $('formatBtn').addEventListener('click', function () {
    $('svgCodeView').value = formatSvgCode($('svgCodeView').value);
    updateFromCode();
  });
  $('optimizeBtn').addEventListener('click', function () {
    var v = $('svgCodeView').value.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/(-?\d+\.\d{2})\d+/g, '$1').trim();
    $('svgCodeView').value = v;
    updateFromCode();
  });
  $('openSvgBtn').addEventListener('click', function () { $('openSvgFile').click(); });
  $('openSvgFile').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (txt) {
      $('svgCodeView').value = txt;
      updateFromCode();
      var d = $('svgCodeView').closest('details');
      if (d) d.open = true;
    });
  });
  /* preview zoom + background */
  var zoomLevels = [50, 75, 100, 125, 150, 200], zoomIdx = 2;
  function applyZoom() {
    var p = $('bannerPreview');
    p.style.width = zoomLevels[zoomIdx] + '%';
    p.style.margin = '0 auto';
    $('zoomLabel').textContent = zoomLevels[zoomIdx] + '%';
    saveUi();
  }
  $('zoomInBtn').addEventListener('click', function () { if (zoomIdx < zoomLevels.length - 1) { zoomIdx++; applyZoom(); } });
  $('zoomOutBtn').addEventListener('click', function () { if (zoomIdx > 0) { zoomIdx--; applyZoom(); } });
  var bgModes = [['Dark', ''], ['Checker', 'bg-checker'], ['White', 'bg-white']], bgIdx = 0;
  function applyBg() {
    var p = $('bannerPreview');
    p.classList.remove('bg-checker', 'bg-white');
    if (bgModes[bgIdx][1]) p.classList.add(bgModes[bgIdx][1]);
    $('bgToggleBtn').textContent = 'Background: ' + bgModes[bgIdx][0];
  }
  $('bgToggleBtn').addEventListener('click', function () {
    bgIdx = (bgIdx + 1) % bgModes.length;
    applyBg();
    saveUi();
  });
  /* ---------------- session restore: refresh keeps your place & work ---------------- */
  var UI_KEY = 'svgStudioUiV1', uiSaveT = null;
  function uiState() {
    return {
      tab: activeTab, scrollY: window.scrollY,
      zoom: zoomIdx, bg: bgIdx, free: freeOn,
      details: Array.prototype.map.call(document.querySelectorAll('details'), function (d) { return d.open; })
    };
  }
  function saveUi() {
    clearTimeout(uiSaveT);
    uiSaveT = setTimeout(function () {
      try { localStorage.setItem(UI_KEY, JSON.stringify(uiState())); } catch (e) {}
    }, 150);
  }
  window.addEventListener('scroll', saveUi, { passive: true });
  window.addEventListener('beforeunload', function () {
    try { localStorage.setItem(UI_KEY, JSON.stringify(uiState())); } catch (e) {}
  });
  $('logoPauseBtn').addEventListener('click', function () {
    var lp = $('logoPreview');
    var paused = lp.classList.toggle('anim-paused');
    $('logoPauseBtn').textContent = paused ? 'Play animation' : 'Pause animation';
  });
  $('logoRestartBtn').addEventListener('click', function () {
    renderLogo();
  });

  function isHex(v) { return /^#[0-9a-f]{6}$/i.test(v); }
  function swatch(hex) {
    return isHex(hex) ? '<span class="sw" style="background:' + hex + '"></span>' + hex : hex;
  }
  function renderAudit() {
    var checks = B.auditConfig(cfg);
    var pass = checks.filter(function (c) { return c.pass; }).length;
    var failed = checks.filter(function (c) { return !c.pass; });
    $('auditMiniScore').textContent = '— ' + pass + '/' + checks.length + ' checks pass';
    $('auditMini').innerHTML = failed.length
      ? '<p class="mini-fail">Fix: ' + failed.map(function (c) { return c.label; }).join(', ') + ' (see Audit tab)</p>'
      : '<p class="mini-pass">All contrast checks pass for this template.</p>';
    var sum = $('auditSummary');
    sum.textContent = failed.length
      ? '⚠ ' + failed.length + ' failing check' + (failed.length > 1 ? 's' : '') + ' — adjust colours in the Banner Studio until this is green.'
      : '✓ All ' + checks.length + ' checks pass — this banner meets the contrast + margin floor.';
    sum.className = 'audit-summary ' + (failed.length ? 'bad' : 'ok');
    $('auditTableBody').innerHTML = checks.map(function (c) {
      var ratioText = c.fg === '-' ? c.ratio + 'px' : c.ratio.toFixed(2) + ':1';
      return '<tr><td><strong>' + c.label + '</strong>' +
        (c.note ? '<span class="check-note">' + c.note + '</span>' : '') + '</td>' +
        '<td>' + (isHex(c.fg) ? swatch(c.fg) + ' on ' + swatch(c.bg) : '—') + '</td>' +
        '<td>' + ratioText + '</td><td>' + (c.min != null ? c.min : '') + '</td>' +
        '<td class="verdict ' + (c.pass ? 'pass' : 'fail') + '">' + (c.pass ? 'PASS' : 'FAIL') + '</td></tr>';
    }).join('');
  }

  fieldMap.forEach(function (pair) {
    var handler = function (e) { pair[1](e.target.value); renderPreview(); };
    $(pair[0]).addEventListener('input', handler);
    $(pair[0]).addEventListener('change', handler); /* <select> fires change reliably */
  });
  colorMap.forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) {
      pair[1](e.target.value);
      $(pair[0] + '-hex').textContent = e.target.value;
      renderPreview();
    });
  });

  /* ---------------- downloads ---------------- */
  function currentSvg() {
    var s = B.buildBannerSVG(cfg);
    if (!freeHasEdits()) return s;
    try {
      var doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      var root = doc.documentElement;
      if (!root || root.querySelector('parsererror')) return s;
      freeApply(root, true);
      root.querySelectorAll('[data-fid]').forEach(function (el) { el.removeAttribute('data-fid'); });
      return new XMLSerializer().serializeToString(root);
    } catch (e) { return s; }
  }
  /* Rasterize at target size: set explicit width/height so the browser
     renders the vector at full resolution instead of upscaling a small raster. */
  function svgSized(svg, w, h) {
    return svg.replace(/width="\d+"/, 'width="' + w + '"').replace(/height="\d+"/, 'height="' + h + '"');
  }
  $('dlSvgBtn').addEventListener('click', function () {
    downloadBlob(new Blob([currentSvg()], { type: 'image/svg+xml' }), cfg.id + '-banner.svg');
  });
  $('copySvgBtn').addEventListener('click', function () {
    var msg = $('copyMsg');
    var done = function () { msg.textContent = 'SVG code copied — paste it into any .svg file or project.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(currentSvg()).then(done, function () { msg.textContent = 'Clipboard blocked by the browser — use Download SVG instead.'; });
    } else {
      msg.textContent = 'Clipboard API unavailable — use Download SVG instead.';
    }
  });
  $('dlPngBtn').addEventListener('click', function () {
    var blob = new Blob([svgSized(currentSvg(), 2400, 1260)], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = 2400; cv.height = 1260;
      var ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, 2400, 1260);
      URL.revokeObjectURL(url);
      cv.toBlob(function (png) {
        if (png) downloadBlob(png, cfg.id + '-banner-2400.png');
      }, 'image/png');
    };
    img.src = url;
  });

  /* ---------------- Trace-On ---------------- */
  var loadedImg = null, tracedSvg = null, traceTimer = null;
  function traceOpts() {
    return { colors: +$('traceColors').value, maxWidth: +$('traceRes').value };
  }
  function setLoadedImage(img, srcForOriginal) {
    loadedImg = img;
    $('traceBtn').disabled = false;
    $('traceOriginalBox').innerHTML = '';
    var copy = document.createElement('img');
    copy.src = srcForOriginal;
    copy.alt = 'Original image loaded for tracing';
    $('traceOriginalBox').appendChild(copy);
    doTrace();
  }
  function doTrace() {
    if (!loadedImg) return;
    try {
      var r = T.traceImage(loadedImg, traceOpts());
      tracedSvg = r.svg;
      $('traceResultBox').innerHTML = r.svg;
      $('traceDownloadBtn').disabled = false;
      $('traceStats').innerHTML =
        '<ul class="stats-list">' +
        '<li>Traced grid: <strong>' + r.width + ' × ' + r.height + 'px</strong></li>' +
        '<li>Palette colours used: <strong>' + r.palette.length + '</strong></li>' +
        '<li>Editable paths (layers): <strong>' + r.layers + '</strong> · contours: <strong>' + r.loops + '</strong></li>' +
        '<li>SVG file size: <strong>' + (r.bytes / 1024).toFixed(1) + ' KB</strong> (vs raster: scales forever, no pixelation)</li>' +
        '</ul>';
      $('tracePalette').innerHTML = r.palette.map(function (p) {
        return '<span class="chip" title="' + p.color + ' — ' + p.count + ' px" style="background:' + p.color + '"></span>';
      }).join('');
    } catch (err) {
      $('traceStats').innerHTML = '<p class="mini-fail">Tracing failed: ' + err.message + ' — try a smaller image or fewer colours.</p>';
    }
  }
  $('traceBtn').addEventListener('click', doTrace);

  /* Online-tool equivalents (offline): background remover + upscaler */
  function traceSourceCanvas(maxDim) {
    if (!loadedImg) return null;
    var w = loadedImg.naturalWidth || loadedImg.width, h = loadedImg.naturalHeight || loadedImg.height;
    var sc = maxDim && Math.max(w, h) > maxDim ? maxDim / Math.max(w, h) : 1;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * sc));
    cv.height = Math.max(1, Math.round(h * sc));
    cv.getContext('2d').drawImage(loadedImg, 0, 0, cv.width, cv.height);
    return cv;
  }
  function downloadCanvasPng(cv, name) {
    cv.toBlob(function (b) { if (b) downloadBlob(b, name); }, 'image/png');
  }
  $('traceBgTol').addEventListener('input', function (e) { $('traceBgTolOut').textContent = e.target.value; });
  $('traceBgBtn').addEventListener('click', function () {
    var cv = traceSourceCanvas(1600);
    if (!cv) { $('traceStats').innerHTML = '<p class="mini-fail">আগে একটি ছবি লোড করুন।</p>'; return; }
    var ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, cv.width, cv.height), d = img.data;
    function px(x, y) { var i = (y * cv.width + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }
    var corners = [px(2, 2), px(cv.width - 3, 2), px(2, cv.height - 3), px(cv.width - 3, cv.height - 3)];
    var bgc = [0, 1, 2].map(function (c) { return Math.round(corners.reduce(function (s, p) { return s + p[c]; }, 0) / 4); });
    var tol = +$('traceBgTol').value || 36;
    for (var i = 0; i < d.length; i += 4) {
      var dist = Math.sqrt(Math.pow(d[i] - bgc[0], 2) + Math.pow(d[i + 1] - bgc[1], 2) + Math.pow(d[i + 2] - bgc[2], 2));
      if (dist < tol) d[i + 3] = 0;
      else if (dist < tol + 40) d[i + 3] = Math.round(d[i + 3] * (dist - tol) / 40);
    }
    ctx.putImageData(img, 0, 0);
    downloadCanvasPng(cv, 'no-background.png');
    cv.toBlob(function (b) {
      if (!b) return;
      var u = URL.createObjectURL(b);
      var im = new Image();
      im.onload = function () {
        setLoadedImage(im, u);
        $('traceStats').innerHTML += '<p class="mini-pass">Background removed — transparent PNG download হয়েছে, traced preview আপডেট হয়েছে।</p>';
      };
      im.src = u;
    }, 'image/png');
  });
  function upscaleTrace(f) {
    var cv0 = traceSourceCanvas(0);
    if (!cv0) { $('traceStats').innerHTML = '<p class="mini-fail">আগে একটি ছবি লোড করুন।</p>'; return; }
    var cv = document.createElement('canvas');
    cv.width = Math.min(8000, cv0.width * f);
    cv.height = Math.min(8000, cv0.height * f);
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cv0, 0, 0, cv.width, cv.height);
    downloadCanvasPng(cv, 'upscaled-' + f + 'x.png');
  }
  $('traceUp2Btn').addEventListener('click', function () { upscaleTrace(2); });
  $('traceUp4Btn').addEventListener('click', function () { upscaleTrace(4); });

  /* Iconize: square-crop + monochrome icon (512 PNG + traced SVG) */
  var iconCanvas = null;
  function iconizeImage() {
    var src = traceSourceCanvas(1024);
    if (!src) return null;
    var side = Math.min(src.width, src.height);
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    ctx.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, 512, 512);
    var img = ctx.getImageData(0, 0, 512, 512), d = img.data;
    var n = parseInt(($('traceIconColor').value || '#6366f1').slice(1), 16);
    var cr = (n >> 16) & 255, cg = (n >> 8) & 255, cb = n & 255;
    for (var i = 0; i < d.length; i += 4) {
      var lum = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
      d[i] = cr; d[i + 1] = cg; d[i + 2] = cb;
      d[i + 3] = lum <= 170 ? 255 : lum >= 220 ? 0 : Math.round(255 * (220 - lum) / 50);
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  $('traceIconBtn').addEventListener('click', function () {
    var cv = iconizeImage();
    if (!cv) { $('traceStats').innerHTML = '<p class="mini-fail">আগে একটি ছবি লোড করুন।</p>'; return; }
    iconCanvas = cv;
    downloadCanvasPng(cv, 'icon-512.png');
    cv.toBlob(function (b) {
      if (!b) return;
      var u = URL.createObjectURL(b);
      var im = new Image();
      im.onload = function () { setLoadedImage(im, u); };
      im.src = u;
    }, 'image/png');
  });
  $('traceIconSvgBtn').addEventListener('click', function () {
    if (!iconCanvas) { $('traceStats').innerHTML = '<p class="mini-fail">আগে Iconize করুন।</p>'; return; }
    var im = new Image();
    im.onload = function () {
      var r = T.traceImage(im, { colors: 2, maxWidth: 256 });
      downloadBlob(new Blob([r.svg], { type: 'image/svg+xml' }), 'icon.svg');
    };
    im.src = iconCanvas.toDataURL('image/png');
  });
  $('traceDownloadBtn').addEventListener('click', function () {
    if (tracedSvg) downloadBlob(new Blob([tracedSvg], { type: 'image/svg+xml' }), 'traced.svg');
  });
  $('traceSampleBtn').addEventListener('click', function () {
    var url = URL.createObjectURL(new Blob([currentSvg()], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () { setLoadedImage(img, url); };
    img.onerror = function () { $('traceStats').innerHTML = '<p class="mini-fail">Demo rasterization failed in this browser.</p>'; };
    img.src = url;
  });
  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) {
      $('traceStats').innerHTML = '<p class="mini-fail">Please choose an image file (PNG, JPG or WebP).</p>';
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () { setLoadedImage(img, url); };
    img.src = url;
  }
  $('traceFile').addEventListener('change', function (e) { loadFile(e.target.files[0]); });
  var dz = $('dropZone');
  dz.addEventListener('click', function () { $('traceFile').click(); });
  dz.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('traceFile').click(); }
  });
  ['dragenter', 'dragover'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('is-drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('is-drag'); });
  });
  dz.addEventListener('drop', function (e) {
    if (e.dataTransfer.files.length) loadFile(e.dataTransfer.files[0]);
  });
  [['traceColors', 'traceColorsOut'], ['traceRes', 'traceResOut']].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) { $(pair[1]).textContent = e.target.value; });
    $(pair[0]).addEventListener('change', function () {
      clearTimeout(traceTimer);
      traceTimer = setTimeout(doTrace, 150);
    });
  });

  /* ---------------- Templates gallery ---------------- */
  function mkTpl(id, name, cat, desc, baseIdx, mut) {
    var c = clone(B.PRESETS[baseIdx]);
    c.id = 'tpl-' + id;
    mut(c);
    /* Headline auto-fit: longest line must end before the stat card (x≈752,
       safe margin 72) at Archivo Black widths — never hide text behind it. */
    var longest = Math.max(c.headline[0].length, c.headline[1].length);
    var maxW = c.layout === 'split' ? 470 : c.layout === 'centered' ? 980 : 660;
    var maxSize = Math.floor(maxW / (longest * 0.62));
    if (c.headlineSize > maxSize) c.headlineSize = Math.max(40, maxSize);
    return { id: id, name: name, cat: cat, desc: desc, cfg: c };
  }
  var TEMPLATES = [
    mkTpl('launch', 'Product Launch', 'social', 'Bold launch announcement for apps', 3, function (c) {
      c.name = 'Nova App'; c.bg = '#101828'; c.accent = '#22d3ee'; c.tile = '#2563eb'; c.icon = 'bolt';
      c.badge = { text: 'Just launched · free forever', width: 400, bg: '#0b2b3a', fg: '#7fe7f7', dot: '#22d3ee' };
      c.headline = ['Meet Nova App', 'fast & free.'];
      c.subtitle = ['Your everyday tool, reimagined —', 'offline, private, no sign-up.'];
      c.card.metric = '4.9'; c.card.title = 'User rating'; c.card.sub = 'from early testers';
      c.card.rows = [
        { dot: '#22d3ee', label: 'No account', value: 'needed' },
        { dot: '#8b5cf6', label: 'Works offline', value: 'always' },
        { dot: '#ec4899', label: 'Tiny download', value: 'under 5 MB' }
      ];
      c.card.cta = 'Try Nova free'; c.url = 'github.com/iamtanzir/nova-app';
    }),
    mkTpl('sale', 'Summer Sale', 'product', 'Store sale announcement', 0, function (c) {
      c.name = 'StyleStore'; c.bg = '#2b0f2e'; c.accent = '#f472b6'; c.tile = '#db2777'; c.icon = 'bolt';
      c.badge = { text: 'Summer sale · up to 50% off', width: 400, bg: '#3b1030', fg: '#f9a8d4', dot: '#f472b6' };
      c.headline = ['Summer Sale', 'up to 50% off.'];
      c.subtitle = ['All templates & icons —', 'this week only. No code needed.'];
      c.card.metric = '50%'; c.card.title = 'Flat discount'; c.card.sub = 'storewide';
      c.card.rows = [
        { dot: '#f472b6', label: 'All products', value: '-50%' },
        { dot: '#f59e0b', label: 'Today only', value: 'ends 9pm' },
        { dot: '#94a3b8', label: 'Code', value: 'SUMMER50' }
      ];
      c.card.cta = 'Shop the sale'; c.url = 'github.com/iamtanzir/style-store';
    }),
    mkTpl('event-night', 'Design Night', 'event', 'Meetup / event invite', 2, function (c) {
      c.name = 'DesignHub'; c.bg = '#12081f'; c.accent = '#a78bfa'; c.tile = '#4c1d95'; c.icon = 'star';
      c.badge = { text: 'Friday · 7 PM · Dhaka Hub', width: 380, bg: '#241144', fg: '#c4b5fd', dot: '#a78bfa' };
      c.headline = ['Design Night', 'this Friday.'];
      c.subtitle = ['Talks, live drawing and', 'pizza. Bring a laptop.'];
      c.card.metric = '300'; c.card.title = 'Seats', c.card.sub = 'first come, first served';
      c.card.rows = [
        { dot: '#a78bfa', label: 'Date', value: 'Fri 7pm' },
        { dot: '#f59e0b', label: 'Venue', value: 'Dhaka Hub' },
        { dot: '#34d399', label: 'Entry', value: 'Free' }
      ];
      c.card.cta = 'Save your seat'; c.url = 'github.com/iamtanzir/design-night';
    }),
    mkTpl('webinar', 'Free Webinar', 'business', 'Live class announcement', 3, function (c) {
      c.name = 'SVG Basics'; c.bg = '#0b1e33'; c.accent = '#60a5fa'; c.tile = '#2563eb'; c.icon = 'note';
      c.badge = { text: 'Free live session · 30 min', width: 400, bg: '#0e2c47', fg: '#93c5fd', dot: '#60a5fa' };
      c.headline = ['Learn SVG', 'in 30 minutes.'];
      c.subtitle = ['Paths, layers and export —', 'live demo + Q&A.'];
      c.card.metric = '30m'; c.card.title = 'Live class'; c.card.sub = 'beginner friendly';
      c.card.rows = [
        { dot: '#60a5fa', label: 'Level', value: 'Beginner' },
        { dot: '#f59e0b', label: 'Format', value: 'Live' },
        { dot: '#34d399', label: 'Replay', value: '7 days' }
      ];
      c.card.cta = 'Join free'; c.url = 'github.com/iamtanzir/svg-basics';
    }),
    mkTpl('portfolio', 'Portfolio', 'product', 'Maker portfolio banner', 1, function (c) {
      c.name = 'Tanzir Ahmed'; c.badge = { text: 'Maker · tools that just work', width: 400, bg: '#0d3d2c', fg: '#c6f16d', dot: '#b8e62e' };
      c.headline = ['I build tools', 'that just work.'];
      c.subtitle = ['Free offline apps for', 'notes, writing and AI.'];
      c.card.metric = '12'; c.card.title = 'Shipped'; c.card.sub = 'apps & counting';
      c.card.rows = [
        { dot: '#b8e62e', label: 'Notes', value: '1 app' },
        { dot: '#f59e0b', label: 'Writing', value: '1 tool' },
        { dot: '#22d3ee', label: 'AI tools', value: '1 app' }
      ];
      c.card.cta = 'See my work'; c.url = 'github.com/iamtanzir';
    }),
    mkTpl('birthday', 'Happy Birthday', 'event', 'Birthday greeting card', 0, function (c) {
      c.name = 'Birthday'; c.bg = '#33122b'; c.accent = '#f9a8d4'; c.tile = '#be185d'; c.icon = 'note';
      c.badge = { text: 'Make a wish · eat cake', width: 340, bg: '#451631', fg: '#fbcfe8', dot: '#f472b6' };
      c.headline = ['Happy Birthday', 'to you!'];
      c.subtitle = ['Wishing you a year of', 'small wins and big cake.'];
      c.card.metric = '1'; c.card.title = 'Special day'; c.card.sub = 'today, all day';
      c.card.rows = [
        { dot: '#f472b6', label: 'Cake', value: 'Chocolate' },
        { dot: '#f59e0b', label: 'Wishes', value: 'Coming true' },
        { dot: '#34d399', label: 'Party', value: 'Starts 7pm' }
      ];
      c.card.cta = 'Send wishes'; c.url = 'github.com/iamtanzir/birthday';
    }),
    mkTpl('course', 'Online Course', 'business', 'Course promo banner', 3, function (c) {
      c.name = 'Banner Masterclass'; c.bg = '#101828'; c.accent = '#22d3ee'; c.tile = '#2563eb'; c.icon = 'bolt';
      c.badge = { text: 'New · 12 lessons · lifetime access', width: 460, bg: '#0b2b3a', fg: '#7fe7f7', dot: '#22d3ee' };
      c.headline = ['Master banners', 'in one evening.'];
      c.subtitle = ['1200×630 that actually', 'converts — step by step.'];
      c.card.metric = '12'; c.card.title = 'Lessons'; c.card.sub = 'video + templates';
      c.card.rows = [
        { dot: '#22d3ee', label: 'Format', value: 'Video' },
        { dot: '#f59e0b', label: 'Level', value: 'Beginner+' },
        { dot: '#34d399', label: 'Price', value: 'Free intro' }
      ];
      c.card.cta = 'Start learning'; c.url = 'github.com/iamtanzir/banner-masterclass';
    }),
    mkTpl('platforms', 'All Platforms', 'social', 'Cross-platform availability', 2, function (c) {
      c.name = 'SVG Studio'; c.badge = { text: 'Win · Mac · Linux · Mobile', width: 400, bg: '#0b2f3a', fg: '#7fe7f7', dot: '#34d399' };
      c.headline = ['Every platform,', 'one app.'];
      c.subtitle = ['Your files stay on your device —', 'no account, no upload.'];
      c.card.metric = '5'; c.card.title = 'Platforms'; c.card.sub = 'one download each';
      c.card.rows = [
        { dot: '#22d3ee', label: 'Desktop', value: 'Win/Mac/Linux' },
        { dot: '#8b5cf6', label: 'Mobile', value: 'APK + PWA' },
        { dot: '#34d399', label: 'Web', value: 'offline' }
      ];
      c.card.cta = 'Download free'; c.url = 'github.com/iamtanzir/svg-studio';
    }),
    mkTpl('quote', 'Daily Quote', 'social', 'Quote of the day post', 3, function (c) {
      c.name = 'Daily Quote'; c.bg = '#141210'; c.accent = '#fbbf24'; c.tile = '#92400e'; c.icon = 'note';
      c.badge = { text: 'One line to start the day', width: 370, bg: '#2b1d07', fg: '#fcd34d', dot: '#fbbf24' };
      c.headline = ['Simple tools', 'win every day.'];
      c.subtitle = ['“Small, offline, honest” —', 'the tools I actually use.'];
      c.card.metric = '365'; c.card.title = 'Daily notes'; c.card.sub = 'one per day';
      c.card.rows = [
        { dot: '#fbbf24', label: 'Tone', value: 'Calm' },
        { dot: '#f59e0b', label: 'Length', value: 'One line' },
        { dot: '#34d399', label: 'Cost', value: 'Free' }
      ];
      c.card.cta = 'Read todays line'; c.url = 'github.com/iamtanzir/daily-quote';
    }),
    mkTpl('hiring', 'We Are Hiring', 'business', 'Jobs / recruitment banner', 1, function (c) {
      c.name = 'Writewell'; c.badge = { text: 'Remote · flexible hours', width: 340, bg: '#0d3d2c', fg: '#c6f16d', dot: '#b8e62e' };
      c.headline = ['We are hiring', 'designers.'];
      c.subtitle = ['Help people write', 'with confidence.'];
      c.card.metric = '2'; c.card.title = 'Open roles'; c.card.sub = 'remote-first';
      c.card.rows = [
        { dot: '#b8e62e', label: 'Role', value: 'Designer' },
        { dot: '#f59e0b', label: 'Type', value: 'Remote' },
        { dot: '#22d3ee', label: 'Apply', value: '5 min form' }
      ];
      c.card.cta = 'Apply now'; c.url = 'github.com/iamtanzir/writewell';
    }),
    mkTpl('workshop', 'Art Workshop', 'event', 'Workshop / class invite', 0, function (c) {
      c.name = 'Art Workshop'; c.badge = { text: 'Weekend · bring your sketchbook', width: 440, bg: '#0e3a47', fg: '#63e6f5', dot: '#22c8e5' };
      c.headline = ['Hands-on art', 'this weekend.'];
      c.subtitle = ['Paint, print and post —', 'materials included.'];
      c.card.metric = '25'; c.card.title = 'Seats only'; c.card.sub = 'small group';
      c.card.rows = [
        { dot: '#22c8e5', label: 'When', value: 'Sat 10am' },
        { dot: '#f59e0b', label: 'Where', value: 'Studio 4' },
        { dot: '#34d399', label: 'Kit', value: 'Included' }
      ];
      c.card.cta = 'Book a seat'; c.url = 'github.com/iamtanzir/art-workshop';
    }),
    mkTpl('ebook', 'New Ebook', 'product', 'Book / guide announcement', 2, function (c) {
      c.name = 'SVG Handbook'; c.badge = { text: 'New ebook · free first chapters', width: 440, bg: '#0b2f3a', fg: '#7fe7f7', dot: '#22d3ee' };
      c.headline = ['The SVG handbook', 'is out now.'];
      c.subtitle = ['Draw, animate and export —', 'from zero to shipped.'];
      c.card.metric = '120'; c.card.title = 'Pages'; c.card.sub = 'PDF + editable SVG';
      c.card.rows = [
        { dot: '#22d3ee', label: 'Format', value: 'PDF + SVG' },
        { dot: '#f59e0b', label: 'Level', value: 'Beginner' },
        { dot: '#34d399', label: 'Price', value: 'Free intro' }
      ];
      c.card.cta = 'Read free chapters'; c.url = 'github.com/iamtanzir/svg-handbook';
    }),
    mkTpl('burger-week', 'Burger Week', 'food', 'Food promo banner', 0, function (c) {
      c.name = 'Burger Barn'; c.bg = '#3b0a0a'; c.accent = '#f59e0b'; c.tile = '#b45309'; c.icon = 'bolt';
      c.badge = { text: 'This weekend · buy 1 get 1 free', width: 420, bg: '#451a03', fg: '#fcd34d', dot: '#f59e0b' };
      c.headline = ['Burger Week', 'buy 1 get 1.'];
      c.subtitle = ['Double patties, double happiness —', 'this weekend only.'];
      c.card.metric = '1+1'; c.card.title = 'Flat off'; c.card.sub = 'all combos';
      c.card.rows = [
        { dot: '#f59e0b', label: 'Fries', value: 'Complimentary' },
        { dot: '#f43f5e', label: 'Shake', value: 'On us' },
        { dot: '#4ade80', label: 'Cheese', value: 'Extra slice' }
      ];
      c.card.cta = 'Order now'; c.url = 'github.com/iamtanzir/burger-barn';
    }),
    mkTpl('beach-trip', 'Beach Trip', 'travel', 'Travel package promo', 3, function (c) {
      c.name = 'TripGo'; c.bg = '#082f49'; c.accent = '#38bdf8'; c.tile = '#0369a1'; c.icon = 'bolt';
      c.badge = { text: '3 days · beach side hotel', width: 380, bg: '#0c2d47', fg: '#bae6fd', dot: '#38bdf8' };
      c.headline = ["Cox's Bazar", 'beach trip.'];
      c.subtitle = ['Bus + hotel + guide —', 'everything arranged.'];
      c.card.metric = '3'; c.card.title = 'Days'; c.card.sub = '2 nights';
      c.card.rows = [
        { dot: '#38bdf8', label: 'Hotel', value: 'Beach side' },
        { dot: '#f59e0b', label: 'Bus', value: 'AC comfort' },
        { dot: '#4ade80', label: 'Guide', value: 'All-in' }
      ];
      c.card.cta = 'Book your seat'; c.url = 'github.com/iamtanzir/tripgo';
    }),
    mkTpl('gym', 'Strong50 Gym', 'fitness', 'Gym membership promo', 3, function (c) {
      c.name = 'Strong50'; c.bg = '#111827'; c.accent = '#4ade80'; c.tile = '#166534'; c.icon = 'bolt';
      c.badge = { text: 'Join today · no hidden fees', width: 380, bg: '#052e16', fg: '#86efac', dot: '#4ade80' };
      c.headline = ['First month', 'half price.'];
      c.subtitle = ['Coaches, plans and diet charts —', 'everything you need.'];
      c.card.metric = '½'; c.card.title = 'Half price'; c.card.sub = 'this month';
      c.card.rows = [
        { dot: '#4ade80', label: 'Coach', value: 'Certified' },
        { dot: '#f59e0b', label: 'Timing', value: '5am – 10pm' },
        { dot: '#38bdf8', label: 'Trial', value: '1 free day' }
      ];
      c.card.cta = 'Start trial'; c.url = 'github.com/iamtanzir/strong50';
    }),
    mkTpl('live-music', 'Live Music Night', 'event', 'Concert / gig invite', 2, function (c) {
      c.name = 'SoundHub'; c.bg = '#1e1b4b'; c.accent = '#e879f9'; c.tile = '#7e22ce'; c.icon = 'note';
      c.badge = { text: 'Live · local bands · free entry', width: 420, bg: '#2e1065', fg: '#f0abfc', dot: '#e879f9' };
      c.headline = ['Live music', 'this Saturday.'];
      c.subtitle = ['Three local bands, one stage —', 'doors open 6 PM.'];
      c.card.metric = '6PM'; c.card.title = 'Doors open'; c.card.sub = 'Saturday';
      c.card.rows = [
        { dot: '#e879f9', label: 'Bands', value: '3 live acts' },
        { dot: '#f59e0b', label: 'Entry', value: 'Free for students' },
        { dot: '#34d399', label: 'Venue', value: 'Open air stage' }
      ];
      c.card.cta = 'Get free pass'; c.url = 'github.com/iamtanzir/soundhub-night';
    }),
    mkTpl('fashion', 'New Collection', 'product', 'Fashion drop announcement', 3, function (c) {
      c.name = 'StyleNest'; c.bg = '#2e1065'; c.accent = '#f9a8d4'; c.tile = '#be185d'; c.icon = 'bolt';
      c.badge = { text: 'New season · up to 40% off', width: 400, bg: '#500724', fg: '#fbcfe8', dot: '#f9a8d4' };
      c.headline = ['New season', 'styles are in.'];
      c.subtitle = ['Fresh fits for the new season —', 'limited stock, grab yours.'];
      c.card.metric = '40%'; c.card.title = 'Season off'; c.card.sub = 'selected items';
      c.card.rows = [
        { dot: '#f9a8d4', label: 'New in', value: 'Just landed' },
        { dot: '#f59e0b', label: 'Sale', value: 'Up to 40%' },
        { dot: '#34d399', label: 'Shipping', value: 'Free over $50' }
      ];
      c.card.cta = 'Shop new in'; c.url = 'github.com/iamtanzir/stylenest';
    }),
    mkTpl('english-course', 'English Course', 'business', 'Course enrollment banner', 1, function (c) {
      c.name = 'TalkPro'; c.badge = { text: 'New batch · enroll today', width: 360, bg: '#0d3d2c', fg: '#c6f16d', dot: '#b8e62e' };
      c.headline = ['Speak English', 'in 90 days.'];
      c.subtitle = ['Live classes, speaking club', 'and a certificate at the end.'];
      c.card.metric = '90'; c.card.title = 'Duration'; c.card.sub = 'to fluency';
      c.card.rows = [
        { dot: '#b8e62e', label: 'Batch', value: 'Zero to hero' },
        { dot: '#f59e0b', label: 'Classes', value: 'Live weekdays' },
        { dot: '#38bdf8', label: 'Proof', value: 'On completion' }
      ];
      c.card.cta = 'Enroll now'; c.url = 'github.com/iamtanzir/talkpro';
    }),
    mkTpl('dream-flat', 'Dream Flat', 'product', 'Real estate listing banner', 3, function (c) {
      c.name = 'Dream Homes'; c.bg = '#0c1a2e'; c.accent = '#38bdf8'; c.tile = '#075985'; c.icon = 'house';
      c.badge = { text: 'Ready flat · easy loan', width: 340, bg: '#0a2a44', fg: '#bae6fd', dot: '#38bdf8' };
      c.headline = ['Your dream', 'flat awaits.'];
      c.subtitle = ['Sunny 3-bed flat near the lake —', 'visit any day this week.'];
      c.card.metric = '3'; c.card.title = 'Bedrooms'; c.card.sub = 'ready to move';
      c.card.rows = [
        { dot: '#38bdf8', label: 'Ready', value: 'This month' },
        { dot: '#f59e0b', label: 'Loan', value: 'Bank support' },
        { dot: '#34d399', label: 'Visit', value: 'Book a tour' }
      ];
      c.card.cta = 'Book a visit'; c.url = 'github.com/iamtanzir/dream-homes';
    }),
    mkTpl('tandoori', 'Tandoori Nights', 'food', 'Restaurant buffet promo', 0, function (c) {
      c.name = 'Spice Route'; c.bg = '#431407'; c.accent = '#fb923c'; c.tile = '#9a3412'; c.icon = 'bolt';
      c.badge = { text: 'Every Friday · live grill counter', width: 440, bg: '#2c0d02', fg: '#fed7aa', dot: '#fb923c' };
      c.headline = ['Tandoori', 'every Friday.'];
      c.subtitle = ['Unlimited buffet with live grill —', 'family dinner sorted.'];
      c.card.metric = '20%'; c.card.title = 'Off buffet'; c.card.sub = 'Friday only';
      c.card.rows = [
        { dot: '#fb923c', label: 'Buffet', value: 'Unlimited' },
        { dot: '#f43f5e', label: 'Grill', value: 'Live counter' },
        { dot: '#4ade80', label: 'Kids', value: 'Eat free' }
      ];
      c.card.cta = 'Reserve a table'; c.url = 'github.com/iamtanzir/spice-route';
    }),
    mkTpl('ai-workshop', 'AI Workshop', 'business', 'Hands-on AI class promo', 2, function (c) {
      c.name = 'AI Lab BD'; c.bg = '#050b1a'; c.accent = '#818cf8'; c.tile = '#4338ca'; c.icon = 'robot';
      c.badge = { text: 'Hands-on · bring a laptop', width: 380, bg: '#1e1b4b', fg: '#c7d2fe', dot: '#818cf8' };
      c.headline = ['AI tools', 'hands-on lab.'];
      c.subtitle = ['Build a real bot in one sitting —', 'free tier throughout.'];
      c.card.metric = '4h'; c.card.title = 'Workshop'; c.card.sub = 'one Saturday';
      c.card.rows = [
        { dot: '#818cf8', label: 'Tools', value: 'Free tier' },
        { dot: '#f59e0b', label: 'Project', value: 'Build a bot' },
        { dot: '#34d399', label: 'Certificate', value: 'Yes, printed' }
      ];
      c.card.cta = 'Join the lab'; c.url = 'github.com/iamtanzir/ai-lab-bd';
    }),
    mkTpl('wedding', 'Wedding Invite', 'event', 'Save-the-date banner', 0, function (c) {
      c.name = 'Ayesha & Rafi'; c.bg = '#3b0a1e'; c.accent = '#f9a8d4'; c.tile = '#9d174d'; c.icon = 'heart';
      c.badge = { text: 'Save the date · 20 Dec 2026', width: 400, bg: '#500724', fg: '#fbcfe8', dot: '#f472b6' };
      c.headline = ['Ayesha weds', 'Rafi — save the date.'];
      c.subtitle = ['Two families, one celebration —', 'dinner at 7 PM sharp.'];
      c.card.metric = '20'; c.card.title = 'Dec 2026'; c.card.sub = 'save the date';
      c.card.rows = [
        { dot: '#f9a8d4', label: 'Venue', value: 'Grand Hall' },
        { dot: '#f59e0b', label: 'Dinner', value: '7 PM sharp' },
        { dot: '#34d399', label: 'RSVP', value: 'By Dec 10' }
      ];
      c.card.cta = 'RSVP now'; c.url = 'github.com/iamtanzir/ayesha-rafi';
    }),
    mkTpl('blood', 'Blood Donation', 'social', 'Charity / donation banner', 2, function (c) {
      c.name = 'LifeLine'; c.bg = '#2b0a0a'; c.accent = '#f87171'; c.tile = '#991b1b'; c.icon = 'heart';
      c.badge = { text: 'Sunday · City Center · 9 AM', width: 400, bg: '#3b0f0f', fg: '#fecaca', dot: '#f87171' };
      c.headline = ['Donate blood', 'save a life.'];
      c.subtitle = ['One unit can save three lives —', 'walk-ins welcome.'];
      c.card.metric = '3'; c.card.title = 'Lives saved'; c.card.sub = 'per donation';
      c.card.rows = [
        { dot: '#f87171', label: 'Donor day', value: 'Sunday 9am' },
        { dot: '#f59e0b', label: 'Camp', value: 'City Center' },
        { dot: '#34d399', label: 'Register', value: 'Walk-ins welcome' }
      ];
      c.card.cta = 'Register now'; c.url = 'github.com/iamtanzir/lifeline';
    }),
    mkTpl('photo-app', 'Photo Editor App', 'social', 'App promo banner', 3, function (c) {
      c.name = 'PixelPro'; c.bg = '#101828'; c.accent = '#22d3ee'; c.tile = '#2563eb'; c.icon = 'bolt';
      c.badge = { text: 'New · AI erase in one tap', width: 380, bg: '#0b2b3a', fg: '#7fe7f7', dot: '#22d3ee' };
      c.headline = ['Edit photos', 'like a pro.'];
      c.subtitle = ['200+ filters and AI erase —', 'exports in 4K PNG.'];
      c.card.metric = '4.8'; c.card.title = 'Rating'; c.card.sub = 'from users';
      c.card.rows = [
        { dot: '#22d3ee', label: 'Filters', value: '200+' },
        { dot: '#8b5cf6', label: 'AI erase', value: 'One tap' },
        { dot: '#34d399', label: 'Export', value: '4K PNG' }
      ];
      c.card.cta = 'Try PixelPro'; c.url = 'github.com/iamtanzir/pixelpro';
    })
  ];
  [['webinar', 'centered'], ['birthday', 'centered'], ['quote', 'centered'], ['wedding', 'centered'], ['live-music', 'centered'], ['course', 'centered'],
   ['sale', 'split'], ['gym', 'split'], ['fashion', 'split'], ['platforms', 'split'], ['ai-workshop', 'split'], ['ebook', 'split']].forEach(function (p) {
    TEMPLATES.forEach(function (t) {
      if (t.id !== p[0]) return;
      t.cfg.layout = p[1];
      t.cfg.headlineSize = 84;
      var longest2 = Math.max(t.cfg.headline[0].length, t.cfg.headline[1].length);
      var maxW2 = p[1] === 'split' ? 470 : 980;
      var maxSize2 = Math.floor(maxW2 / (longest2 * 0.62));
      if (t.cfg.headlineSize > maxSize2) t.cfg.headlineSize = Math.max(40, maxSize2);
    });
  });
  /* Unique colour code per template — no shared bg/accent/tile hex across the gallery. */
  var TEMPLATE_COLORS = [
    ['launch', '#0b1220', '#22d3ee', '#2563eb'], ['sale', '#2b0f2e', '#f472b6', '#db2777'],
    ['event-night', '#12081f', '#a78bfa', '#4c1d95'], ['webinar', '#0b1e33', '#60a5fa', '#1d4ed8'],
    ['portfolio', '#05231b', '#b8e62e', '#087f5f'], ['birthday', '#33122b', '#f9a8d4', '#be185d'],
    ['course', '#0f172a', '#2dd4bf', '#0f766e'], ['platforms', '#05080f', '#38bdf8', '#0d1424'],
    ['quote', '#141210', '#fbbf24', '#92400e'], ['hiring', '#04150d', '#a3e635', '#3f6212'],
    ['workshop', '#171233', '#22c8e5', '#6c5ce7'], ['ebook', '#020617', '#818cf8', '#111827'],
    ['burger-week', '#3b0a0a', '#f59e0b', '#b45309'], ['beach-trip', '#082f49', '#7dd3fc', '#0369a1'],
    ['gym', '#141414', '#4ade80', '#166534'], ['live-music', '#1e1b4b', '#e879f9', '#7e22ce'],
    ['fashion', '#2e1065', '#fb7185', '#9d174d'], ['english-course', '#022c22', '#34d399', '#047857'],
    ['dream-flat', '#0c1a2e', '#93c5fd', '#075985'], ['tandoori', '#431407', '#fb923c', '#9a3412'],
    ['ai-workshop', '#050b1a', '#a5b4fc', '#4338ca'], ['wedding', '#3b0a1e', '#fda4af', '#831843'],
    ['blood', '#2b0a0a', '#f87171', '#991b1b'], ['photo-app', '#101828', '#67e8f9', '#1e40af']
  ];
  TEMPLATE_COLORS.forEach(function (p) {
    TEMPLATES.forEach(function (t) {
      if (t.id !== p[0]) return;
      t.cfg.bg = p[1];
      t.cfg.accent = p[2];
      t.cfg.tile = p[3];
      t.cfg.badge.bg = B.shadeColor(p[2], 0.22);
      t.cfg.badge.fg = B.shadeColor(p[2], 1.35);
      t.cfg.badge.dot = p[2];
    });
  });
  [['launch', 'classic', 'left', 'light', 22, 'pill', 'tr', 'dot', 'pill', 'ring', 3],
   ['sale', 'split', 'left', 'accent', 6, 'solid', 'tl', 'check', 'rect', 'fill', 2],
   ['event-night', 'classic', 'center', 'dark', 44, 'outline', 'center', 'ring', 'sharp', 'none', 3],
   ['webinar', 'centered', 'center', 'light', 6, 'outline', 'tl', 'bar', 'pill', 'fill', 3],
   ['portfolio', 'classic', 'right', 'light', 44, 'pill', 'tr', 'star', 'rect', 'ring', 2],
   ['birthday', 'centered', 'center', 'light', 44, 'solid', 'tr', 'star', 'pill', 'none', 3],
   ['course', 'centered', 'center', 'light', 22, 'solid', 'center', 'check', 'rect', 'ring', 3],
   ['platforms', 'split', 'center', 'dark', 22, 'pill', 'tr', 'bar', 'sharp', 'fill', 2],
   ['quote', 'centered', 'center', 'light', 6, 'pill', 'center', 'dot', 'pill', 'none', 2],
   ['hiring', 'classic', 'left', 'dark', 6, 'solid', 'tl', 'check', 'rect', 'ring', 3],
   ['workshop', 'classic', 'center', 'accent', 22, 'pill', 'tl', 'ring', 'pill', 'fill', 3],
   ['ebook', 'split', 'right', 'light', 44, 'outline', 'tr', 'dot', 'sharp', 'none', 3],
   ['burger-week', 'classic', 'left', 'accent', 44, 'solid', 'center', 'star', 'rect', 'fill', 2],
   ['beach-trip', 'split', 'center', 'light', 6, 'pill', 'center', 'ring', 'pill', 'ring', 3],
   ['gym', 'split', 'right', 'dark', 22, 'outline', 'tl', 'bar', 'sharp', 'fill', 3],
   ['live-music', 'centered', 'center', 'light', 44, 'outline', 'tr', 'star', 'pill', 'none', 3],
   ['fashion', 'split', 'left', 'outline', 44, 'pill', 'center', 'dot', 'rect', 'ring', 2],
   ['english-course', 'classic', 'right', 'accent', 6, 'outline', 'tr', 'check', 'sharp', 'none', 3],
   ['dream-flat', 'classic', 'center', 'outline', 22, 'solid', 'tl', 'ring', 'pill', 'fill', 2],
   ['tandoori', 'classic', 'left', 'dark', 44, 'pill', 'center', 'star', 'rect', 'ring', 3],
   ['ai-workshop', 'split', 'center', 'accent', 6, 'solid', 'tr', 'bar', 'pill', 'none', 3],
   ['wedding', 'centered', 'center', 'light', 22, 'pill', 'tl', 'dot', 'pill', 'fill', 2],
   ['blood', 'classic', 'right', 'outline', 6, 'pill', 'center', 'check', 'rect', 'none', 3],
   ['photo-app', 'split', 'left', 'light', 22, 'outline', 'center', 'ring', 'sharp', 'ring', 2]
  ].forEach(function (p) {
    TEMPLATES.forEach(function (t) {
      if (t.id !== p[0]) return;
      t.cfg.layout = p[1]; t.cfg.align = p[2]; t.cfg.cardTheme = p[3];
      t.cfg.tileRx = p[4]; t.cfg.badgeStyle = p[5]; t.cfg.decor = p[6];
      t.cfg.rowMarker = p[7]; t.cfg.ctaShape = p[8]; t.cfg.metricShape = p[9];
      if (t.cfg.card.rows.length > p[10]) t.cfg.card.rows = t.cfg.card.rows.slice(0, p[10]);
      t.cfg.headlineSize = 84;
      var longest4 = Math.max(t.cfg.headline[0].length, t.cfg.headline[1].length);
      var maxW4 = p[1] === 'split' ? 470 : p[1] === 'centered' ? 980 : (p[2] === 'left' ? 660 : 640);
      var maxSize4 = Math.floor(maxW4 / (longest4 * 0.62));
      if (t.cfg.headlineSize > maxSize4) t.cfg.headlineSize = Math.max(40, maxSize4);
    });
  });
  /* Per-template identity, font pair, footer line and glyphs. Every one of the
     24 templates must differ from the other 23 in colour, font, layout, card
     style and copy (user rule: nothing may match). Learned bug classes:
     - personal/event banners must not carry a product logo or a "by <author>"
       byline (birthday shows a photo place holder instead);
     - never print "by Tanzir" next to the name "Tanzir Ahmed";
     - a fictional brand must not inherit the W glyph of the writewell preset. */
  var FONT_PAIRS = {
    launch: ['Segoe UI, Arial, sans-serif', 'Calibri, Arial, sans-serif'],
    sale: ['Impact, Arial Black, sans-serif', 'Verdana, sans-serif'],
    'event-night': ['Trebuchet MS, sans-serif', 'Tahoma, sans-serif'],
    webinar: ['Calibri, sans-serif', 'Segoe UI, sans-serif'],
    portfolio: ['Georgia, serif', 'Palatino Linotype, Georgia, serif'],
    birthday: ['Comic Sans MS, cursive', 'Trebuchet MS, sans-serif'],
    course: ['Palatino Linotype, Georgia, serif', 'Garamond, Georgia, serif'],
    platforms: ['Consolas, monospace', 'Lucida Console, monospace'],
    quote: ['Garamond, Georgia, serif', 'Georgia, serif'],
    hiring: ['Verdana, sans-serif', 'Tahoma, sans-serif'],
    workshop: ['Tahoma, sans-serif', 'Verdana, sans-serif'],
    ebook: ['Cambria, serif', 'Constantia, serif'],
    'burger-week': ['Rockwell, serif', 'Franklin Gothic Medium, sans-serif'],
    'beach-trip': ['Candara, sans-serif', 'Corbel, sans-serif'],
    gym: ['Arial Black, Arial, sans-serif', 'Arial Narrow, Arial, sans-serif'],
    'live-music': ['Franklin Gothic Medium, sans-serif', 'Gill Sans MT, sans-serif'],
    fashion: ['Gill Sans MT, sans-serif', 'Century Gothic, sans-serif'],
    'english-course': ['Corbel, sans-serif', 'Candara, sans-serif'],
    'dream-flat': ['Constantia, serif', 'Cambria, serif'],
    tandoori: ['Bookman Old Style, serif', 'Rockwell, serif'],
    'ai-workshop': ['Lucida Console, monospace', 'Consolas, monospace'],
    wedding: ['Times New Roman, serif', 'Bookman Old Style, serif'],
    blood: ['Arial Narrow, Arial, sans-serif', 'Arial Black, Arial, sans-serif'],
    'photo-app': ['Century Gothic, sans-serif', 'Arial, sans-serif']
  };
  var PLATFORM_LINES = {
    launch: 'iOS · Android · Web', sale: 'Shop online · Free delivery',
    'event-night': 'Dhaka Hub · Free entry', webinar: 'YouTube · Zoom · Replay',
    portfolio: 'Open to freelance', birthday: 'Party starts 7 PM',
    course: 'Udemy · Skillshare', platforms: 'Windows · macOS · Linux',
    quote: 'New line every day', hiring: 'Remote-first team',
    workshop: 'Studio 4 · Sat 10 AM', ebook: 'PDF · EPUB · SVG',
    'burger-week': 'Dine-in · Takeaway', 'beach-trip': 'Bus · Hotel · Guide',
    gym: 'Open 5 AM – 10 PM', 'live-music': 'Doors 6 PM · Free pass',
    fashion: 'Free shipping over $50', 'english-course': 'Weekdays · Live class',
    'dream-flat': 'Book a tour today', tandoori: 'Friday buffet · 7 PM',
    'ai-workshop': 'Saturday · 4 hours', wedding: 'RSVP by Dec 10',
    blood: 'Donors needed', 'photo-app': 'iOS · Android'
  };
  var IDENTITIES = { portfolio: 'person', birthday: 'person', wedding: 'person' };
  TEMPLATES.forEach(function (t) {
    t.cfg.byline = '';
    if (IDENTITIES[t.id]) t.cfg.identity = IDENTITIES[t.id];
    t.cfg.displayFont = FONT_PAIRS[t.id][0];
    t.cfg.bodyFont = FONT_PAIRS[t.id][1];
    t.cfg.platforms = PLATFORM_LINES[t.id];
  });
  TEMPLATES.forEach(function (t) {
    if (t.id === 'hiring') t.cfg.icon = 'crown';
    if (t.id === 'english-course') t.cfg.icon = 'star';
    if (t.id === 'portfolio') t.cfg.icon = 'star';
  });
  var DECORS = {
    launch: 'burst', sale: 'stripes', 'event-night': 'rings', webinar: 'dots',
    portfolio: 'grid', birthday: 'stars', course: 'wave', platforms: 'columns',
    quote: 'arch', hiring: 'band', workshop: 'tris', ebook: 'hexagon',
    'burger-week': 'confetti', 'beach-trip': 'corner-arc', gym: 'diag',
    'live-music': 'spark', fashion: 'tl', 'english-course': 'plus',
    'dream-flat': 'halftone', tandoori: 'center', 'ai-workshop': 'chevrons',
    wedding: 'tr', blood: 'blob', 'photo-app': 'plain'
  };
  var GRAD_FACTORS = [1.3, 0.78, 1.2, 0.82, 1.25, 0.75, 1.15, 0.85];
  TEMPLATES.forEach(function (t, i) {
    t.cfg.decor = DECORS[t.id];
    t.cfg.bgGrad = GRAD_FACTORS[i % GRAD_FACTORS.length];
  });
  var tplCat = 'all';
  function renderTemplates() {
    var q = ($('tplSearch').value || '').toLowerCase();
    var grid = $('tplGrid');
    grid.innerHTML = '';
    var shown = 0;
    TEMPLATES.forEach(function (tpl) {
      if (tplCat !== 'all' && tpl.cat !== tplCat) return;
      if (q && (tpl.name + ' ' + tpl.desc + ' ' + tpl.cat).toLowerCase().indexOf(q) < 0) return;
      shown++;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tpl-card';
      btn.dataset.id = tpl.id;
      var thumb = document.createElement('div');
      thumb.className = 'tpl-thumb';
      /* real banner preview, exactly what the template produces */
      thumb.innerHTML = B.buildBannerSVG(tpl.cfg);
      var meta = document.createElement('div');
      meta.className = 'tpl-meta';
      var nm = document.createElement('strong');
      nm.textContent = tpl.name;
      var ds = document.createElement('span');
      ds.textContent = tpl.cat + ' · ' + tpl.desc;
      meta.appendChild(nm);
      meta.appendChild(ds);
      btn.appendChild(thumb);
      btn.appendChild(meta);
      grid.appendChild(btn);
    });
    $('tplEmpty').hidden = shown > 0;
  }
  $('tplSearch').addEventListener('input', renderTemplates);
  $('tplCats').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cat]');
    if (!b) return;
    tplCat = b.dataset.cat;
    document.querySelectorAll('.tpl-cats .btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
    renderTemplates();
  });
  $('tplGrid').addEventListener('click', function (e) {
    var card = e.target.closest('.tpl-card');
    if (!card) return;
    var tpl = null;
    TEMPLATES.forEach(function (t) { if (t.id === card.dataset.id) tpl = t; });
    if (!tpl) return;
    cfg = clone(tpl.cfg);
    syncForm();
    renderPreview();
    showTab('banner');
    $('copyMsg').textContent = 'Template applied: ' + tpl.name + ' — এখন text/colors বদলান।';
  });
  renderTemplates();

  /* ---------------- Logo Maker ---------------- */
  var logoCfg = {
    initials: 'TS', wordmark: 'SVG STUDIO', shape: 'rounded', bar: true, style: 'initials', letter: 'W', glyph: 'bolt', animate: false, shapeKind: 'star',
    bg: '#101828', fg: '#ffffff', accent: '#22d3ee'
  };
  function logoSvgOut() {
    var s = B.buildLogoSVG(logoCfg);
    if ($('lg-transparent').checked && logoCfg.bg && logoCfg.bg !== 'none') {
      s = s.split('fill="' + logoCfg.bg + '"').join('fill="none"');
    }
    return s;
  }
  /* Real perspective 3D: 360° turntable with drag-orbit, auto-spin and
     glassmorphism (frosted translucent faces, sheen, specular sweep,
     glowing edges). Preview renders the same slabGeometry() that the
     SVG/PNG exports use, so what you orbit is what you download. */
  var view3d = { on: false, az: 28, el: -16, spin: true, speed: 70, depth: 90, focal: 2600, radius: 0, glass: true, gloss: 0.6, dragging: false };
  var texCanvas = document.createElement('canvas');
  texCanvas.width = texCanvas.height = 512;
  var texReady = false, texTimer = null;
  function flatLogoSvg() {
    var s = B.buildLogoSVG(logoCfg);
    if ($('lg-transparent').checked && logoCfg.bg && logoCfg.bg !== 'none') {
      s = s.split('fill="' + logoCfg.bg + '"').join('fill="none"');
    }
    return s.replace(/<style[\s\S]*?<\/style>/g, '');
  }
  function scheduleTexture() {
    if (!view3d.on) return;
    clearTimeout(texTimer);
    texTimer = setTimeout(refreshTexture, 120);
  }
  function refreshTexture() {
    texReady = false;
    var url = URL.createObjectURL(new Blob([flatLogoSvg()], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      var tctx = texCanvas.getContext('2d');
      tctx.clearRect(0, 0, 512, 512);
      tctx.drawImage(img, 0, 0, 512, 512);
      URL.revokeObjectURL(url);
      texReady = true;
    };
    img.onerror = function () { URL.revokeObjectURL(url); };
    img.src = url;
  }
  function slabOpts() {
    return { azimuth: view3d.az, elevation: view3d.el, depth: view3d.depth, focal: view3d.focal, radius: view3d.radius, cells: 10, bg: logoCfg.bg, glass: view3d.glass, gloss: view3d.gloss };
  }
  function drawSlabBackdrop(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0d1526'); g.addColorStop(0.55, '#131c33'); g.addColorStop(1, '#0a0f1e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    function blob(x, y, r, color) {
      var rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, color); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    blob(W * 0.22, H * 0.28, W * 0.42, 'rgba(34,211,238,0.30)');
    blob(W * 0.82, H * 0.72, W * 0.46, 'rgba(139,92,246,0.30)');
    blob(W * 0.65, H * 0.15, W * 0.30, 'rgba(52,211,153,0.16)');
  }
  function drawSlabCanvas(ctx, W, H, tex, sweepPhase) {
    var geo = B.slabGeometry(slabOpts());
    if (view3d.glass) drawSlabBackdrop(ctx, W, H);
    else ctx.clearRect(0, 0, W, H);
    var b = geo.bounds, bw = Math.max(1, b[2] - b[0]), bh = Math.max(1, b[3] - b[1]);
    var scale = Math.min(W / bw, H / bh) * 0.94;
    var bcx = (b[0] + b[2]) / 2, bcy = (b[1] + b[3]) / 2;
    function X(v) { return W / 2 + (v - bcx) * scale; }
    function Y(v) { return H / 2 + (v - bcy) * scale; }
    function tracePath(pts) {
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); });
      ctx.closePath();
    }
    ctx.lineJoin = 'round';
    geo.faces.forEach(function (f) {
      if (f.kind === 'front') return;
      if (f.kind === 'side' && f.pts.length === 4) {
        /* One continuous solid wall (no slice seams) — smooth per-segment
           shading from the face normal, like a real extruded edge. */
        tracePath(f.pts);
        if (view3d.glass) {
          ctx.fillStyle = 'rgba(235,246,255,' + (0.16 + 0.30 * f.shade).toFixed(2) + ')';
          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        } else {
          ctx.fillStyle = B.shadeColor(logoCfg.bg || '#101828', f.shade);
          ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        }
        ctx.fill();
        ctx.lineWidth = Math.max(1, scale * 0.004);
        ctx.stroke();
        return;
      }
      tracePath(f.pts);
      if (view3d.glass) {
        ctx.fillStyle = 'rgba(234,246,255,' + (0.14 + 0.30 * f.shade).toFixed(2) + ')';
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      } else {
        ctx.fillStyle = B.shadeColor(logoCfg.bg || '#101828', f.shade);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      }
      ctx.fill();
      ctx.lineWidth = Math.max(1, scale * 0.004);
      ctx.stroke();
    });
    var face = null;
    geo.faces.forEach(function (f) { if (f.kind === 'front' || f.kind === 'back') face = f; });
    if (view3d.glass && face) {
      tracePath(face.pts);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fill();
    }
    if (tex) {
      var ts = tex.width / 1024;
      function drawCellList(list) {
        list.forEach(function (c) {
          ctx.save();
          var pts = c.quad.map(function (p) { return [X(p[0]), Y(p[1])]; });
          var ccx = 0, ccy = 0;
          pts.forEach(function (p) { ccx += p[0]; ccy += p[1]; });
          ccx /= 4; ccy /= 4;
          var ex = pts.map(function (p) {
            var dx = p[0] - ccx, dy = p[1] - ccy;
            var len = Math.hypot(dx, dy) || 1;
            var f = (len + 2) / len;
            return [ccx + dx * f, ccy + dy * f];
          });
          ctx.beginPath();
          ex.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
          ctx.closePath();
          ctx.clip();
          var m = c.matrix;
          ctx.setTransform(m[0] * scale, m[1] * scale, m[2] * scale, m[3] * scale, W / 2 + (m[4] - bcx) * scale, H / 2 + (m[5] - bcy) * scale);
          ctx.drawImage(tex, c.sx * ts, c.sy * ts, c.sw * ts, c.sh * ts, 0, 0, 1, 1);
          ctx.restore();
        });
      }
      ctx.save();
      if (face && face.kind === 'front') { tracePath(face.pts); ctx.clip(); drawCellList(geo.cells); }
      else if (face && face.kind === 'back') {
        tracePath(face.pts); ctx.clip();
        if (view3d.glass) ctx.globalAlpha = 0.85;
        drawCellList(geo.backCells || []);
      }
      ctx.restore();
    }
    if (view3d.glass && face) {
      var q = face.pts;
      function lp(a, bb, t) { return [a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t]; }
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      q.forEach(function (p) { if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; });
      var TL = [minX, minY], TR = [maxX, minY], BR = [maxX, maxY], BL = [minX, maxY];
      var t0 = sweepPhase === undefined ? 0.18 : sweepPhase;
      var band = [lp(TL, TR, t0), lp(TL, TR, t0 + 0.24), lp(BL, BR, t0 + 0.24), lp(BL, BR, t0)];
      ctx.save();
      tracePath(q);
      ctx.clip();
      var grad = ctx.createLinearGradient(X(band[0][0]), Y(band[0][1]), X(band[1][0]), Y(band[1][1]));
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,' + (0.20 * view3d.gloss).toFixed(2) + ')');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      tracePath(band);
      ctx.fillStyle = grad;
      ctx.fill();
      var sheen = ctx.createLinearGradient(X(TL[0]), Y(TL[1]), X(BR[0]), Y(BR[1]));
      sheen.addColorStop(0, 'rgba(255,255,255,' + (0.26 * view3d.gloss).toFixed(2) + ')');
      sheen.addColorStop(0.45, 'rgba(255,255,255,' + (0.06 * view3d.gloss).toFixed(2) + ')');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      tracePath(q);
      ctx.fillStyle = sheen;
      ctx.fill();
      ctx.restore();
      tracePath(q);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(1.5, scale * 0.005);
      ctx.stroke();
    }
  }
  var rafId = null, lastFrame = 0;
  function logoTabActive() {
    var t = $('tabbtn-logo');
    return !!t && t.getAttribute('aria-selected') === 'true';
  }
  function updateReadout() {
    var az = ((Math.round(view3d.az) % 360) + 360) % 360;
    var ro = $('lg3dReadout');
    if (ro) ro.textContent = 'Azimuth ' + az + '° · Elevation ' + Math.round(view3d.el) + '°';
  }
  function drawPreview() {
    var cv = $('logo3dCanvas');
    if (!cv) return;
    var w = cv.clientWidth || 520;
    var h = Math.round(w * 0.82);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var phase = ((performance.now() / 4200) % 1.5) - 0.25;
    drawSlabCanvas(cv.getContext('2d'), W, H, texReady ? texCanvas : null, phase);
    updateReadout();
  }
  function frameLoop(ts) {
    rafId = requestAnimationFrame(frameLoop);
    if (!view3d.on || !logoTabActive() || document.hidden) { lastFrame = ts; return; }
    var dt = lastFrame ? Math.min(1.0, (ts - lastFrame) / 1000) : 0;
    lastFrame = ts;
    if (view3d.spin && !view3d.dragging) view3d.az = (view3d.az + view3d.speed * dt) % 360;
    drawPreview();
  }
  function renderLogo() {
    $('logoPreview').innerHTML = logoSvgOut();
    $('logoCaption').textContent = logoCfg.style === 'stroke'
      ? '512 viewBox · stroke letter path (vector — যেকোনো size-এ crisp) · PNG 1024 export হবে'
      : logoCfg.style === 'appicon'
        ? '512 viewBox · gradient tile + note card pictogram · PNG 1024 export হবে'
      : logoCfg.style === 'robot'
        ? '1024 × 1024 · vector robot face · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন'
        : (logoCfg.style === 'initials' || logoCfg.style === 'wordmark' || logoCfg.style === 'badge')
          ? '1024 × 1024 · real editable <text> · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন'
          : '1024 × 1024 · vector shapes · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন';
    if (view3d.on) { $('logoCaption').textContent += ' · Real 3D glass — drag করে ঘোরান'; scheduleTexture(); }
    var r = B.contrast(logoCfg.fg, logoCfg.bg);
    $('logoContrast').innerHTML = 'Letters on background: <strong style="color:' +
      (r >= 4.5 ? 'var(--ok)' : 'var(--bad)') + '">' + r.toFixed(2) + ':1 ' +
      (r >= 4.5 ? 'PASS' : 'FAIL') + '</strong>';
  }
  $('lg-initials').addEventListener('input', function (e) { logoCfg.initials = e.target.value || '?'; renderLogo(); });
  $('lg-wordmark').addEventListener('input', function (e) { logoCfg.wordmark = e.target.value; renderLogo(); });
  $('lg-shape').addEventListener('change', function (e) { logoCfg.shape = e.target.value; renderLogo(); });
  function setLogoColors(bg, fg, accent) {
    logoCfg.bg = bg; logoCfg.fg = fg; logoCfg.accent = accent;
    $('lg-bg').value = bg; $('lg-bg-hex').textContent = bg;
    $('lg-fg').value = fg; $('lg-fg-hex').textContent = fg;
    $('lg-accent').value = accent; $('lg-accent-hex').textContent = accent;
  }
  var styleFields = {
    initials: { initials: 1, wordmark: 1, bar: 1, shape: 1, letter: 0, glyph: 0 },
    robot:    { initials: 0, wordmark: 0, bar: 0, shape: 0, letter: 0, glyph: 0 },
    stroke:   { initials: 0, wordmark: 1, bar: 0, shape: 0, letter: 1, glyph: 0 },
    appicon:  { initials: 0, wordmark: 0, bar: 0, shape: 0, letter: 0, glyph: 0 },
    wordmark: { initials: 0, wordmark: 1, bar: 1, shape: 0, letter: 0, glyph: 0 },
    badge:    { initials: 1, wordmark: 1, bar: 0, shape: 0, letter: 0, glyph: 0 },
    abstract: { initials: 0, wordmark: 0, bar: 0, shape: 0, letter: 0, glyph: 0 },
    glyph:    { initials: 0, wordmark: 0, bar: 0, shape: 0, letter: 0, glyph: 1 },
    shape:    { initials: 0, wordmark: 0, bar: 0, shape: 0, letter: 0, glyph: 0 },
    cube3d:   { initials: 0, wordmark: 0, bar: 0, shape: 0, letter: 0, glyph: 0 }
  };
  $('lg-style').addEventListener('change', function (e) {
    logoCfg.style = e.target.value;
    var s = logoCfg.style, f = styleFields[s] || styleFields.initials;
    $('lg-initials').disabled = !f.initials;
    $('lg-wordmark').disabled = !f.wordmark;
    $('lg-bar').disabled = !f.bar;
    $('lg-shape').disabled = !f.shape;
    $('lg-letter').disabled = !f.letter;
    $('lg-glyph').disabled = !f.glyph;
    $('lg-anim').disabled = s !== 'stroke';
    $('lg-shapekind').disabled = s !== 'shape';
    if (s === 'robot') setLogoColors('#08131d', '#e8f6f8', '#22d3ee');
    if (s === 'stroke') setLogoColors('#036f4f', '#ffffff', '#c1f354');
    if (s === 'appicon') setLogoColors('#4338ca', '#ffffff', '#635bff');
    renderLogo();
  });
  $('lg-glyph').addEventListener('change', function (e) { logoCfg.glyph = e.target.value; renderLogo(); });
  $('lg-anim').addEventListener('change', function (e) { logoCfg.animate = e.target.checked; renderLogo(); });
  $('lg-shapekind').addEventListener('change', function (e) { logoCfg.shapeKind = e.target.value; renderLogo(); });
  $('lg3d-on').addEventListener('change', function (e) {
    view3d.on = e.target.checked;
    $('logo3dStage').hidden = !view3d.on;
    $('lg3dControls').hidden = !view3d.on;
    $('logoPreview').hidden = view3d.on;
    if (view3d.on) {
      scheduleTexture();
      if (!rafId) { lastFrame = 0; rafId = requestAnimationFrame(frameLoop); }
    }
    renderLogo();
  });
  $('lg3d-spin').addEventListener('change', function (e) { view3d.spin = e.target.checked; });
  $('lg3d-glass').addEventListener('change', function (e) { view3d.glass = e.target.checked; });
  [['lg3d-speed', 'lg3d-speed-out', 'speed', function (v) { return v + '°/s'; }],
   ['lg3d-depth', 'lg3d-depth-out', 'depth', function (v) { return v; }],
   ['lg3d-focal', 'lg3d-focal-out', 'focal', function (v) { return v; }],
   ['lg3d-radius', 'lg3d-radius-out', 'radius', function (v) { return v; }],
   ['lg3d-gloss', 'lg3d-gloss-out', 'glossPct', function (v) { return v + '%'; }]].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) {
      var v = +e.target.value;
      if (pair[2] === 'glossPct') view3d.gloss = v / 100; else view3d[pair[2]] = v;
      $(pair[1]).textContent = pair[3](v);
    });
  });
  $('lg3d-reset').addEventListener('click', function () {
    view3d.az = 28; view3d.el = -16;
    updateReadout();
  });
  document.querySelectorAll('.lg3d-corner-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var v = +btn.dataset.radius || 0;
      view3d.radius = v;
      $('lg3d-radius').value = v;
      $('lg3d-radius-out').textContent = v;
    });
  });
  var orbitDrag = null;
  var logoCv = $('logo3dCanvas');
  logoCv.addEventListener('pointerdown', function (e) {
    if (!view3d.on) return;
    orbitDrag = { x: e.clientX, y: e.clientY, az: view3d.az, el: view3d.el };
    view3d.dragging = true;
    try { logoCv.setPointerCapture(e.pointerId); } catch (err) {}
    logoCv.classList.add('is-dragging');
    e.preventDefault();
  });
  logoCv.addEventListener('pointermove', function (e) {
    if (!orbitDrag) return;
    view3d.az = orbitDrag.az + (e.clientX - orbitDrag.x) * 0.45;
    view3d.el = Math.max(-80, Math.min(80, orbitDrag.el - (e.clientY - orbitDrag.y) * 0.35));
  });
  function endOrbit() {
    orbitDrag = null;
    view3d.dragging = false;
    logoCv.classList.remove('is-dragging');
  }
  logoCv.addEventListener('pointerup', endOrbit);
  logoCv.addEventListener('pointercancel', endOrbit);
  $('lg-letter').addEventListener('change', function (e) { logoCfg.letter = e.target.value; renderLogo(); });
  $('lg-bar').addEventListener('change', function (e) { logoCfg.bar = e.target.checked; renderLogo(); });
  [['lg-bg', 'bg'], ['lg-fg', 'fg'], ['lg-accent', 'accent']].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) {
      logoCfg[pair[1]] = e.target.value;
      $(pair[0] + '-hex').textContent = e.target.value;
      renderLogo();
    });
  });
  /* ---------------- logo templates gallery + palettes ---------------- */
  function mkLogoTpl(id, name, cat, desc, over) {
    var c = clone(logoCfg);
    Object.assign(c, over);
    return { id: id, name: name, cat: cat, desc: desc, cfg: c };
  }
  var LOGO_TEMPLATES = [
    mkLogoTpl('mono', 'Mono Minimal', 'minimal', 'Black & white wordmark', { style: 'wordmark', wordmark: 'ATELIER', bg: '#111111', fg: '#ffffff', accent: '#ffffff', bar: false }),
    mkLogoTpl('neon-tech', 'Neon Tech', 'tech', 'Cyan initials on deep navy', { style: 'initials', initials: 'NX', wordmark: 'NEXA', bg: '#050b1a', fg: '#ffffff', accent: '#22d3ee', shape: 'rounded', bar: true }),
    mkLogoTpl('coffee-badge', 'Coffee Badge', 'badge', 'Emblem for cafés', { style: 'badge', initials: 'CB', wordmark: 'COFFEE BAY', bg: '#2b1608', fg: '#f5e6d3', accent: '#d97706' }),
    mkLogoTpl('gaming', 'Gaming Bolt', 'gaming', 'Neon glyph energy', { style: 'glyph', glyph: 'bolt', bg: '#0d0217', fg: '#f9a8d4', accent: '#a855f7', wordmark: 'GRAPE GAMING' }),
    mkLogoTpl('nature-leaf', 'Verdant', 'nature', 'Leaf mark for eco brands', { style: 'glyph', glyph: 'leaf', bg: '#052e1b', fg: '#dcfce7', accent: '#4ade80', wordmark: 'VERDANT' }),
    mkLogoTpl('burger', 'Burger Barn', 'food', 'Warm badge for food stands', { style: 'badge', initials: 'BB', wordmark: 'BURGER BARN', bg: '#3b0a0a', fg: '#ffedd5', accent: '#f59e0b' }),
    mkLogoTpl('beauty', 'Lumière Beauty', 'beauty', 'Soft pink wordmark', { style: 'wordmark', wordmark: 'LUMIÈRE', bg: '#fdf2f8', fg: '#831843', accent: '#ec4899', bar: true }),
    mkLogoTpl('fashion', 'Noir Fashion', 'minimal', 'Black fashion wordmark', { style: 'wordmark', wordmark: 'NOIR', bg: '#000000', fg: '#ffffff', accent: '#ffffff', bar: false }),
    mkLogoTpl('rocket', 'Orbital Rocket', 'tech', 'Startup rocket glyph', { style: 'glyph', glyph: 'rocket', bg: '#0f172a', fg: '#e2e8f0', accent: '#fb923c', wordmark: 'ORBITAL' }),
    mkLogoTpl('paw', 'Pawsome Care', 'nature', 'Pet care paw mark', { style: 'glyph', glyph: 'paw', bg: '#1f1025', fg: '#fce7f3', accent: '#f472b6', wordmark: 'PAWSOME' }),
    mkLogoTpl('summit', 'Summit Outdoor', 'nature', 'Mountain outdoor brand', { style: 'glyph', glyph: 'mountain', bg: '#082f49', fg: '#e0f2fe', accent: '#7dd3fc', wordmark: 'SUMMIT' }),
    mkLogoTpl('crown', 'Royal Crown', 'beauty', 'Luxury crown emblem', { style: 'glyph', glyph: 'crown', bg: '#171107', fg: '#fef3c7', accent: '#fbbf24', wordmark: 'ROYAL OAK' })
  ];
  var logoTplCat = 'all';
  function renderLogoTemplates() {
    var q = ($('logoTplSearch').value || '').toLowerCase();
    var grid = $('logoTplGrid');
    grid.innerHTML = '';
    var shown = 0;
    LOGO_TEMPLATES.forEach(function (tpl) {
      if (logoTplCat !== 'all' && tpl.cat !== logoTplCat) return;
      if (q && (tpl.name + ' ' + tpl.desc + ' ' + tpl.cat).toLowerCase().indexOf(q) < 0) return;
      shown++;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tpl-card';
      btn.dataset.id = tpl.id;
      var thumb = document.createElement('div');
      thumb.className = 'tpl-thumb';
      thumb.innerHTML = B.buildLogoSVG(tpl.cfg);
      var meta = document.createElement('div');
      meta.className = 'tpl-meta';
      var nm = document.createElement('strong');
      nm.textContent = tpl.name;
      var ds = document.createElement('span');
      ds.textContent = tpl.cat + ' · ' + tpl.desc;
      meta.appendChild(nm);
      meta.appendChild(ds);
      btn.appendChild(thumb);
      btn.appendChild(meta);
      grid.appendChild(btn);
    });
    $('logoTplEmpty').hidden = shown > 0;
  }
  $('logoTplSearch').addEventListener('input', renderLogoTemplates);
  $('logoTplCats').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cat]');
    if (!b) return;
    logoTplCat = b.dataset.cat;
    document.querySelectorAll('#logoTplCats .btn').forEach(function (x) { x.classList.toggle('is-active', x === b); });
    renderLogoTemplates();
  });
  function applyLogoTpl(tpl) {
    var c = tpl.cfg;
    $('lg-style').value = c.style;
    $('lg-style').dispatchEvent(new Event('change'));
    logoCfg.initials = c.initials || logoCfg.initials;
    logoCfg.wordmark = c.wordmark || logoCfg.wordmark;
    logoCfg.shape = c.shape || 'rounded';
    logoCfg.bar = c.bar !== false;
    logoCfg.letter = c.letter || 'W';
    logoCfg.glyph = c.glyph || 'bolt';
    logoCfg.shapeKind = c.shapeKind || 'star';
    logoCfg.animate = false;
    setLogoColors(c.bg, c.fg, c.accent);
    $('lg-initials').value = logoCfg.initials;
    $('lg-wordmark').value = logoCfg.wordmark;
    $('lg-shape').value = logoCfg.shape;
    $('lg-bar').checked = logoCfg.bar;
    $('lg-letter').value = logoCfg.letter;
    $('lg-glyph').value = logoCfg.glyph;
    $('lg-shapekind').value = logoCfg.shapeKind;
    $('lg-anim').checked = false;
    renderLogo();
  }
  $('logoTplGrid').addEventListener('click', function (e) {
    var card = e.target.closest('.tpl-card');
    if (!card) return;
    var tpl = null;
    LOGO_TEMPLATES.forEach(function (t) { if (t.id === card.dataset.id) tpl = t; });
    if (tpl) applyLogoTpl(tpl);
  });
  var LOGO_PALETTES = [
    { name: 'Ocean', bg: '#082f49', fg: '#ffffff', accent: '#22d3ee' },
    { name: 'Sunset', bg: '#431407', fg: '#ffedd5', accent: '#fb923c' },
    { name: 'Forest', bg: '#052e16', fg: '#dcfce7', accent: '#4ade80' },
    { name: 'Royal', bg: '#1e1b4b', fg: '#ffffff', accent: '#a78bfa' },
    { name: 'Mono', bg: '#111111', fg: '#ffffff', accent: '#ffffff' },
    { name: 'Candy', bg: '#500724', fg: '#fce7f3', accent: '#ec4899' },
    { name: 'Paper', bg: '#f8fafc', fg: '#0f172a', accent: '#2563eb' },
    { name: 'Gold', bg: '#171107', fg: '#fef3c7', accent: '#f59e0b' }
  ];
  (function buildPalettes() {
    var wrap = $('logoPalettes');
    if (!wrap) return;
    LOGO_PALETTES.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pal-btn';
      b.title = p.name;
      b.setAttribute('aria-label', 'Palette ' + p.name);
      b.style.setProperty('--pal-a', p.bg);
      b.style.setProperty('--pal-b', p.fg);
      b.style.setProperty('--pal-c', p.accent);
      b.addEventListener('click', function () {
        setLogoColors(p.bg, p.fg, p.accent);
        renderLogo();
      });
      wrap.appendChild(b);
    });
  })();
  renderLogoTemplates();

  $('lgDlSvgBtn').addEventListener('click', function () {
    if (view3d.on) {
      downloadBlob(new Blob([B.buildSlabSVG(flatLogoSvg(), slabOpts())], { type: 'image/svg+xml' }), 'logo-3d.svg');
    } else {
      downloadBlob(new Blob([logoSvgOut()], { type: 'image/svg+xml' }), 'logo.svg');
    }
  });
  function exportSlabPng() {
    var S = +$('lg-png-size').value || 1024;
    var tex = document.createElement('canvas');
    tex.width = tex.height = S;
    var url = URL.createObjectURL(new Blob([svgSized(flatLogoSvg(), S, S)], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      tex.getContext('2d').drawImage(img, 0, 0, S, S);
      URL.revokeObjectURL(url);
      var cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      drawSlabCanvas(cv.getContext('2d'), S, S, tex);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'logo-3d-' + S + '.png'); }, 'image/png');
    };
    img.onerror = function () { URL.revokeObjectURL(url); };
    img.src = url;
  }
  $('lgDlPngBtn').addEventListener('click', function () {
    if (view3d.on) { exportSlabPng(); return; }
    var S = +$('lg-png-size').value || 1024;
    var url = URL.createObjectURL(new Blob([svgSized(logoSvgOut(), S, S)], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      cv.getContext('2d').drawImage(img, 0, 0, S, S);
      URL.revokeObjectURL(url);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'logo-' + S + '.png'); }, 'image/png');
    };
    img.src = url;
  });
  $('lg-png-size').addEventListener('change', function (e) {
    $('lgDlPngBtn').textContent = 'Download PNG ' + e.target.value;
  });
  $('lg-transparent').addEventListener('change', renderLogo);
  $('lgSpinSvgBtn').addEventListener('click', function () {
    var flat = flatLogoSvg();
    var inner = flat.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    var dur = Math.max(1.5, 360 / (view3d.speed || 70));
    var svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img"><title>Spinning 3D logo</title>' +
      '<style>.spn3d{transform-box:fill-box;transform-origin:center;animation:spin3d ' + dur.toFixed(1) + 's linear infinite}@keyframes spin3d{from{transform:perspective(1400px) rotateY(0deg)}to{transform:perspective(1400px) rotateY(360deg)}}</style>' +
      '<g class="spn3d">' + inner + '</g></svg>';
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'logo-spin-3d.svg');
  });

  $('resetCfgBtn').addEventListener('click', function () {
    try { localStorage.removeItem('svgStudioCfgV1'); } catch (e) {}
    var base = B.PRESETS.filter(function (p) { return p.id === cfg.id; })[0] || B.PRESETS[0];
    cfg = clone(base);
    syncForm(); renderPreview();
    $('copyMsg').textContent = 'Saved edits cleared — preset restored.';
  });

  document.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 's') {
      e.preventDefault();
      if (activeTab === 'draw') $('drawDlSvgBtn').click();
      else if (activeTab === 'logo') $('lgDlSvgBtn').click();
      else $('dlSvgBtn').click();
    }
  });

  /* ---------------- Text → Diagram (offline) ---------------- */
  var diagSvg = '';
  var DIAG_SAMPLE = 'Launch plan\n  Research\n  Design\n  Build\n    Frontend\n    Backend\n  Ship';
  function diagRender() {
    var D = window.DiagramKit;
    if (!D || !$('diagPreview')) return;
    var opts = { text: $('diagText').value, style: $('diagStyle').value, accent: $('diagAccent').value };
    diagSvg = D.buildDiagramSVG(opts);
    $('diagPreview').innerHTML = diagSvg;
    var bad = D.auditDiagram(opts).filter(function (c) { return !c.pass; });
    $('diagStatus').textContent = bad.length
      ? '⚠ ' + bad.map(function (c) { return c.label; }).join(' · ')
      : '✓ Diagram ready — download SVG or PNG.';
  }
  $('diagText').value = DIAG_SAMPLE;
  $('diagGenerateBtn').addEventListener('click', diagRender);
  $('diagText').addEventListener('input', diagRender);
  $('diagStyle').addEventListener('change', diagRender);
  $('diagAccent').addEventListener('input', diagRender);
  $('diagSvgBtn').addEventListener('click', function () {
    if (diagSvg) downloadBlob(new Blob([diagSvg], { type: 'image/svg+xml' }), 'diagram.svg');
  });
  $('diagPngBtn').addEventListener('click', function () {
    if (!diagSvg) return;
    var blob = new Blob([svgSized(diagSvg, 2400, 1260)], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = 2400; cv.height = 1260;
      cv.getContext('2d').drawImage(img, 0, 0, 2400, 1260);
      URL.revokeObjectURL(url);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'diagram-2400.png'); }, 'image/png');
    };
    img.src = url;
  });
  diagRender();

  /* ---------------- init ---------------- */
  try {
    var savedCfg = localStorage.getItem('svgStudioCfgV1');
    if (savedCfg) {
      var parsed = JSON.parse(savedCfg);
      if (parsed && parsed.name && parsed.card) cfg = parsed;
    }
  } catch (e) {}
  syncForm();
  renderPreview();
  $('lg-letter').disabled = true;
  $('lg-glyph').disabled = true;
  $('lg-anim').disabled = true;
  $('lg-shapekind').disabled = true;
  renderLogo();
  /* restore the exact place the user left: tab, scroll, zoom, bg, move mode,
     open panels (the banner/draw work restores from its own autosave). */
  var savedUi = null;
  try { savedUi = JSON.parse(localStorage.getItem(UI_KEY) || 'null'); } catch (e) {}
  if (savedUi) {
    if (savedUi.zoom != null) { zoomIdx = Math.max(0, Math.min(zoomLevels.length - 1, savedUi.zoom)); applyZoom(); }
    if (savedUi.bg != null) { bgIdx = Math.max(0, Math.min(bgModes.length - 1, savedUi.bg)); applyBg(); }
    if (savedUi.details) {
      Array.prototype.forEach.call(document.querySelectorAll('details'), function (d, i) {
        if (savedUi.details[i] != null) d.open = !!savedUi.details[i];
      });
    }
    showTab(savedUi.tab && tabs.indexOf(savedUi.tab) >= 0 ? savedUi.tab : 'banner');
    if (savedUi.free) $('freeMoveBtn').click();
    var sy = savedUi.scrollY || 0;
    requestAnimationFrame(function () { window.scrollTo(0, sy); setTimeout(function () { window.scrollTo(0, sy); }, 90); });
  } else {
    showTab('banner');
  }
})();
