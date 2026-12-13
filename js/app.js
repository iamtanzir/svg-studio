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
      drawTools: 'টুলস', drawEdit: 'Edit', drawArrange: 'সাজান', drawCombine: 'Combine', drawCombineBn: '২+ shape একসাথে',
      draw3dTitle: '3D Transform', draw3dBn: 'layer-based · cube icon', drawExtrudeTitle: 'SVG → 3D Extrude',
      drawIconsTitle: 'আইকন', drawIconsBn: 'click করলে insert · Shift+click SVG copy',
      drawIconEditorTitle: 'Icon editor', drawIconEditorBn: 'selected layer',
      drawGalleryTitle: 'গ্যালারি', drawGalleryBn: 'local only', drawLayersTitle: 'লেয়ার', timelineTitle: 'টাইমলাইন',
      btnTrace: 'ছবি trace করুন', btnTraceDl: 'Traced SVG download করুন', btnDrawSvg: 'SVG download করুন', btnDrawPng: 'PNG download করুন'
    },
    ba: {
      skip: 'Tool-e jan', tagline: 'Chobi → editable SVG · free, offline, kono key nei — Trace-On + Impeccable audit', language: 'Language',
      tabBanner: 'Banner Studio', tabBannerBn: 'banner banaw', tabTemplates: 'Templates', tabTemplatesBn: 'ready design', tabTrace: 'Trace-On', tabTraceBn: 'chobi → SVG',
      tabLogo: 'Logo Maker', tabLogoBn: 'logo banaw', tabDraw: 'Draw Studio', tabDrawBn: 'free draw', tabAudit: 'Audit', tabAuditBn: 'contrast check',
      bannerTitle: 'Template', bannerTitleBn: '— ager 3ti banner er fixed version', identity: 'Identity',
      tplTitle: 'Templates', tplTitleBn: '— ready-made design, Banner Studio-te edit korte click korun',
      drawTitle: 'Draw Studio', drawTitleBn: '— pen/pencil/shape diye nijer SVG akun',
      auditTitle: 'Live audit — bortoman banner', auditTitleBn: 'prottek rong er contrast test',
      drawTools: 'Tools', drawEdit: 'Edit', drawArrange: 'Arrange', drawCombine: 'Combine', drawCombineBn: '2+ shape eksathe',
      draw3dTitle: '3D Transform', draw3dBn: 'layer-based · cube icon', drawExtrudeTitle: 'SVG → 3D Extrude',
      drawIconsTitle: 'Icons', drawIconsBn: 'click korle insert · Shift+click SVG copy',
      drawIconEditorTitle: 'Icon editor', drawIconEditorBn: 'selected layer',
      drawGalleryTitle: 'Gallery', drawGalleryBn: 'local only', drawLayersTitle: 'Layers', timelineTitle: 'Timeline',
      btnTrace: 'Chobi trace korun', btnTraceDl: 'Traced SVG download korun', btnDrawSvg: 'SVG download korun', btnDrawPng: 'PNG download korun'
    },
    es: {
      skip: 'Saltar a la herramienta', tagline: 'Imagen → SVG editable · gratis, sin conexión, sin clave — Trace-On + auditoría Impeccable', language: 'Idioma',
      tabBanner: 'Estudio de banners', tabBannerBn: 'crea banners', tabTemplates: 'Plantillas', tabTemplatesBn: 'listas para usar', tabTrace: 'Trazar', tabTraceBn: 'imagen → SVG',
      tabLogo: 'Creador de logos', tabLogoBn: 'crea tu logo', tabDraw: 'Estudio de dibujo', tabDrawBn: 'dibujo gratis', tabAudit: 'Auditoría', tabAuditBn: 'contraste',
      bannerTitle: 'Plantilla', bannerTitleBn: '— versiones corregidas de los 3 banners anteriores', identity: 'Identidad',
      tplTitle: 'Plantillas', tplTitleBn: '— diseños listos, clic para editar en Banner Studio',
      drawTitle: 'Estudio de dibujo', drawTitleBn: '— dibuja tu propio SVG con pluma, lápiz y formas',
      auditTitle: 'Auditoría en vivo — banner actual', auditTitleBn: 'prueba de contraste de cada par de colores',
      drawTools: 'Herramientas', drawEdit: 'Editar', drawArrange: 'Organizar', drawCombine: 'Combinar', drawCombineBn: '2+ formas juntas',
      draw3dTitle: 'Transformación 3D', draw3dBn: 'por capas · icono cubo', drawExtrudeTitle: 'Extruir SVG a 3D',
      drawIconsTitle: 'Iconos', drawIconsBn: 'clic para insertar · Shift+clic copia el SVG',
      drawIconEditorTitle: 'Editor de iconos', drawIconEditorBn: 'capa seleccionada',
      drawGalleryTitle: 'Galería', drawGalleryBn: 'solo local', drawLayersTitle: 'Capas', timelineTitle: 'Línea de tiempo',
      btnTrace: 'Trazar imagen', btnTraceDl: 'Descargar SVG trazado', btnDrawSvg: 'Descargar SVG', btnDrawPng: 'Descargar PNG'
    }
  };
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
      if (document.activeElement !== el) el.value = val;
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
    var view = $('svgCodeView');
    if (view && document.activeElement !== view) view.value = svg;
    var sizeEl = $('svgSize');
    if (sizeEl) sizeEl.textContent = (new Blob([svg]).size / 1024).toFixed(2) + ' kb';
    if (view) syncHighlight();
    renderAudit();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem('svgStudioCfgV1', JSON.stringify(cfg)); } catch (e) {}
    }, 300);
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
  }
  $('zoomInBtn').addEventListener('click', function () { if (zoomIdx < zoomLevels.length - 1) { zoomIdx++; applyZoom(); } });
  $('zoomOutBtn').addEventListener('click', function () { if (zoomIdx > 0) { zoomIdx--; applyZoom(); } });
  var bgModes = [['Dark', ''], ['Checker', 'bg-checker'], ['White', 'bg-white']], bgIdx = 0;
  $('bgToggleBtn').addEventListener('click', function () {
    bgIdx = (bgIdx + 1) % bgModes.length;
    var p = $('bannerPreview');
    p.classList.remove('bg-checker', 'bg-white');
    if (bgModes[bgIdx][1]) p.classList.add(bgModes[bgIdx][1]);
    $('bgToggleBtn').textContent = 'Background: ' + bgModes[bgIdx][0];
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
  function currentSvg() { return B.buildBannerSVG(cfg); }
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
      c.name = 'Design Night'; c.bg = '#12081f'; c.accent = '#a78bfa'; c.tile = '#4c1d95'; c.icon = 'bolt';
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
        { dot: '#f59e0b', label: 'Writing', value: '1 app' },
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
      c.name = 'SVG Studio'; c.badge = { text: 'Windows · macOS · Linux · Android · iOS', width: 520, bg: '#0b2f3a', fg: '#7fe7f7', dot: '#34d399' };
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
    })
  ];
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
    return B.buildLogoSVG(logoCfg);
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
    return B.buildLogoSVG(logoCfg).replace(/<style[\s\S]*?<\/style>/g, '');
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
  $('lgDlSvgBtn').addEventListener('click', function () {
    if (view3d.on) {
      downloadBlob(new Blob([B.buildSlabSVG(flatLogoSvg(), slabOpts())], { type: 'image/svg+xml' }), 'logo-3d.svg');
    } else {
      downloadBlob(new Blob([logoSvgOut()], { type: 'image/svg+xml' }), 'logo.svg');
    }
  });
  function exportSlabPng() {
    var tex = document.createElement('canvas');
    tex.width = tex.height = 1024;
    var url = URL.createObjectURL(new Blob([svgSized(flatLogoSvg(), 1024, 1024)], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      tex.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
      URL.revokeObjectURL(url);
      var cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 1024;
      drawSlabCanvas(cv.getContext('2d'), 1024, 1024, tex);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'logo-3d-1024.png'); }, 'image/png');
    };
    img.onerror = function () { URL.revokeObjectURL(url); };
    img.src = url;
  }
  $('lgDlPngBtn').addEventListener('click', function () {
    if (view3d.on) { exportSlabPng(); return; }
    var url = URL.createObjectURL(new Blob([svgSized(logoSvgOut(), 1024, 1024)], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 1024;
      cv.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
      URL.revokeObjectURL(url);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'logo-1024.png'); }, 'image/png');
    };
    img.src = url;
  });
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
  showTab('banner');
})();
