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
  var tabs = ['banner', 'trace', 'logo', 'draw', 'audit'];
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
    var svg = $('logoPreview').querySelector('svg');
    if (svg) svg.replaceWith(svg.cloneNode(true));
    applyTilt();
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

  /* ---------------- Logo Maker ---------------- */
  var logoCfg = {
    initials: 'TS', wordmark: 'SVG STUDIO', shape: 'rounded', bar: true, style: 'initials', letter: 'W', glyph: 'bolt', animate: false, shapeKind: 'star', tilt: false, tiltX: -14, tiltY: 24,
    bg: '#101828', fg: '#ffffff', accent: '#22d3ee'
  };
  function applyTilt() {
    var svg = $('logoPreview').querySelector('svg');
    if (!svg) return;
    svg.style.transform = logoCfg.tilt
      ? 'perspective(900px) rotateX(' + logoCfg.tiltX + 'deg) rotateY(' + logoCfg.tiltY + 'deg)'
      : '';
  }
  function logoSvgOut() {
    var s = B.buildLogoSVG(logoCfg);
    return logoCfg.tilt ? B.tiltWrap(s, logoCfg.tiltX, logoCfg.tiltY) : s;
  }
  function renderLogo() {
    $('logoPreview').innerHTML = B.buildLogoSVG(logoCfg);
    applyTilt();
    $('logoCaption').textContent = logoCfg.style === 'stroke'
      ? '512 viewBox · stroke letter path (vector — যেকোনো size-এ crisp) · PNG 1024 export হবে'
      : logoCfg.style === 'appicon'
        ? '512 viewBox · gradient tile + note card pictogram · PNG 1024 export হবে'
      : logoCfg.style === 'robot'
        ? '1024 × 1024 · vector robot face · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন'
        : (logoCfg.style === 'initials' || logoCfg.style === 'wordmark' || logoCfg.style === 'badge')
          ? '1024 × 1024 · real editable <text> · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন'
          : '1024 × 1024 · vector shapes · PNG version app icon / GitHub avatar হিসেবে ব্যবহার করুন';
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
  $('lg-tilt-on').addEventListener('change', function (e) {
    logoCfg.tilt = e.target.checked;
    $('lg-tilt-x').disabled = !logoCfg.tilt;
    $('lg-tilt-y').disabled = !logoCfg.tilt;
    applyTilt();
  });
  [['lg-tilt-x', 'lg-tilt-x-out', 'tiltX'], ['lg-tilt-y', 'lg-tilt-y-out', 'tiltY']].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) {
      logoCfg[pair[2]] = +e.target.value;
      $(pair[1]).textContent = e.target.value + '°';
      applyTilt();
    });
  });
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
    downloadBlob(new Blob([logoSvgOut()], { type: 'image/svg+xml' }), 'logo.svg');
  });
  $('lgDlPngBtn').addEventListener('click', function () {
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

  $('resetCfgBtn').addEventListener('click', function () {
    try { localStorage.removeItem('svgStudioCfgV1'); } catch (e) {}
    var base = B.PRESETS.filter(function (p) { return p.id === cfg.id; })[0] || B.PRESETS[0];
    cfg = clone(base);
    syncForm(); renderPreview();
    $('copyMsg').textContent = 'Saved edits cleared — preset restored.';
  });

  /* ---------------- Draw Studio: pencil / pen / shapes / nodes / layers ---------------- */
  var DW = 960, DH = 640;
  var drawEls = [], drawSeq = 0, drawTool = 'select', selectedId = null, editId = null;
  var drawHist = [], drawHistIdx = -1, dragState = null, penPts = null, tempEl = null;

  function drawSnapshot() { return JSON.stringify(drawEls); }
  function pushHist() {
    drawHist = drawHist.slice(0, drawHistIdx + 1);
    drawHist.push(drawSnapshot());
    drawHistIdx++;
  }
  function restoreHist() {
    drawEls = JSON.parse(drawHist[drawHistIdx] || '[]');
    selectedId = null; editId = null; tempEl = null; penPts = null;
    renderDraw();
  }
  function drawUndo() { if (drawHistIdx > 0) { drawHistIdx--; restoreHist(); } }
  function drawRedo() { if (drawHistIdx < drawHist.length - 1) { drawHistIdx++; restoreHist(); } }
  function newElId() { return 'el' + (++drawSeq); }
  function drawDefaults() {
    return {
      stroke: $('draw-stroke').value,
      fill: $('draw-fill').value,
      sw: +$('draw-width').value || 6,
      visible: true
    };
  }
  function getEl(id) {
    for (var i = 0; i < drawEls.length; i++) if (drawEls[i].id === id) return drawEls[i];
    return null;
  }
  function smoothPath(pts) {
    if (pts.length < 2) return '';
    if (pts.length === 2) return 'M' + pts[0][0] + ' ' + pts[0][1] + ' L' + pts[1][0] + ' ' + pts[1][1];
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      d += ' Q' + pts[i][0] + ' ' + pts[i][1] + ' ' + Math.round((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + Math.round((pts[i][1] + pts[i + 1][1]) / 2);
    }
    return d + ' L' + pts[pts.length - 1][0] + ' ' + pts[pts.length - 1][1];
  }
  function starPoints(cx, cy, r, n, inner0) {
    var pts = [], total = n * 2;
    for (var i = 0; i < total; i++) {
      var rad = (i % 2 === 0) ? r : r * inner0;
      var a = -Math.PI / 2 + i * (Math.PI * 2 / total);
      pts.push([Math.round(cx + rad * Math.cos(a)), Math.round(cy + rad * Math.sin(a))]);
    }
    return pts;
  }
  function elToSvg(el, forExport) {
    var common = 'data-id="' + el.id + '"';
    var anim = (forExport || !$('draw-anim').checked) ? '' : '';
    if (el.type === 'path') {
      var cls = ($('draw-anim').checked && el !== tempEl) ? ' class="draw" pathLength="100"' : '';
      return '<path' + cls + ' ' + common + ' d="' + smoothPath(el.points) + '" fill="none" stroke="' + el.stroke + '" stroke-width="' + el.sw + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    if (el.type === 'rect') return '<rect ' + common + ' x="' + el.x + '" y="' + el.y + '" width="' + el.w + '" height="' + el.h + '" rx="' + el.rx + '" fill="' + el.fill + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '"/>';
    if (el.type === 'ellipse') return '<ellipse ' + common + ' cx="' + el.cx + '" cy="' + el.cy + '" rx="' + el.rx + '" ry="' + el.ry + '" fill="' + el.fill + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '"/>';
    if (el.type === 'polygon') return '<polygon ' + common + ' points="' + el.pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="' + el.fill + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '" stroke-linejoin="round"/>';
    if (el.type === 'line') return '<line ' + common + ' x1="' + el.x1 + '" y1="' + el.y1 + '" x2="' + el.x2 + '" y2="' + el.y2 + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '" stroke-linecap="round"/>';
    if (el.type === 'text') return '<text ' + common + ' x="' + el.x + '" y="' + el.y + '" font-family="' + B_BODY + '" font-size="44" font-weight="700" fill="' + el.stroke + '">' + B.esc(el.text) + '</text>';
    if (el.type === 'import') return '<g ' + common + ' transform="translate(' + el.dx + ' ' + el.dy + ')">' + el.markup + '</g>';
    return '';
  }
  var B_BODY = 'Archivo,Arial,Helvetica,sans-serif';
  function bboxOf(el) {
    if (el.type === 'path') {
      var xs = el.points.map(function (p) { return p[0]; }), ys = el.points.map(function (p) { return p[1]; });
      return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
    }
    if (el.type === 'rect') return [el.x, el.y, el.x + el.w, el.y + el.h];
    if (el.type === 'ellipse') return [el.cx - el.rx, el.cy - el.ry, el.cx + el.rx, el.cy + el.ry];
    if (el.type === 'polygon') {
      var px = el.pts.map(function (p) { return p[0]; }), py = el.pts.map(function (p) { return p[1]; });
      return [Math.min.apply(null, px), Math.min.apply(null, py), Math.max.apply(null, px), Math.max.apply(null, py)];
    }
    if (el.type === 'line') return [Math.min(el.x1, el.x2), Math.min(el.y1, el.y2), Math.max(el.x1, el.x2), Math.max(el.y1, el.y2)];
    if (el.type === 'text') return [el.x, el.y - 44, el.x + el.text.length * 26, el.y];
    if (el.type === 'import') return [el.dx, el.dy, el.dx + 240, el.dy + 180];
    return [0, 0, 0, 0];
  }
  function gridDefs() {
    return '<defs><pattern id="drawGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#2a3446" stroke-width="1"/></pattern></defs>';
  }
  function renderDraw() {
    var svg = $('drawCanvas');
    if (!svg) return;
    var inner = '';
    if ($('draw-grid').checked) inner += gridDefs() + '<rect width="' + DW + '" height="' + DH + '" fill="url(#drawGrid)"/>';
    var all = tempEl ? drawEls.concat([tempEl]) : drawEls;
    var animOn = $('draw-anim').checked;
    inner += all.filter(function (e) { return e.visible !== false; }).map(function (e) { return elToSvg(e, false); }).join('');
    if (animOn) { /* preview animation is via exported style only; live preview is static */ }
    var sel = selectedId ? getEl(selectedId) : null;
    if (sel && sel.visible !== false) {
      var b = bboxOf(sel), padb = 8;
      inner += '<rect x="' + (b[0] - padb) + '" y="' + (b[1] - padb) + '" width="' + (b[2] - b[0] + padb * 2) + '" height="' + (b[3] - b[1] + padb * 2) + '" fill="none" stroke="#22d3ee" stroke-width="2" stroke-dasharray="7 5" pointer-events="none"/>';
    }
    if (editId) {
      var ep = getEl(editId);
      if (ep && ep.type === 'path') {
        ep.points.forEach(function (p, i) {
          inner += '<circle data-pt="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="#ffffff" stroke="#22d3ee" stroke-width="3"/>';
        });
      }
    }
    svg.innerHTML = inner;
    renderLayers();
    $('drawCount').textContent = drawEls.length + ' shapes';
  }
  function layerName(el) {
    if (el.type === 'text') return 'Text: ' + el.text.slice(0, 14);
    if (el.type === 'import') return 'Imported SVG';
    return el.type.charAt(0).toUpperCase() + el.type.slice(1) + ' #' + el.id.slice(2);
  }
  function renderLayers() {
    var wrap = $('drawLayers');
    if (!drawEls.length) { wrap.innerHTML = '<p class="hint">Kono shape nai — Pencil ba Pen diye aka shuru korun।</p>'; return; }
    wrap.innerHTML = '';
    drawEls.slice().reverse().forEach(function (el) {
      var row = document.createElement('div');
      row.className = 'layer-row' + (el.id === selectedId ? ' is-selected' : '');
      row.dataset.id = el.id;
      row.innerHTML = '<span class="layer-name"></span>' +
        '<button type="button" data-act="up" aria-label="Bring forward">▲</button>' +
        '<button type="button" data-act="down" aria-label="Send backward">▼</button>' +
        '<button type="button" data-act="eye" aria-label="Toggle visibility">' + (el.visible === false ? '◌' : '●') + '</button>' +
        '<button type="button" data-act="del" aria-label="Delete layer">×</button>';
      row.querySelector('.layer-name').textContent = layerName(el);
      wrap.appendChild(row);
    });
  }
  $('drawLayers').addEventListener('click', function (e) {
    var row = e.target.closest('.layer-row');
    if (!row) return;
    var id = row.dataset.id, el = getEl(id);
    if (!el) return;
    var act = e.target.dataset.act;
    var idx = drawEls.indexOf(el);
    if (act === 'del') { drawEls.splice(idx, 1); if (selectedId === id) selectedId = null; if (editId === id) editId = null; pushHist(); }
    else if (act === 'eye') { el.visible = el.visible === false ? true : false; pushHist(); }
    else if (act === 'up' && idx < drawEls.length - 1) { drawEls.splice(idx, 1); drawEls.splice(idx + 1, 0, el); pushHist(); }
    else if (act === 'down' && idx > 0) { drawEls.splice(idx, 1); drawEls.splice(idx - 1, 0, el); pushHist(); }
    else { selectedId = id; }
    renderDraw();
  });
  function canvasPos(e) {
    var r = $('drawCanvas').getBoundingClientRect();
    var x = (e.clientX - r.left) * DW / r.width, y = (e.clientY - r.top) * DH / r.height;
    if ($('draw-snap').checked) { x = Math.round(x / 10) * 10; y = Math.round(y / 10) * 10; }
    return [Math.round(x), Math.round(y)];
  }
  function makeShape(kind, a, b) {
    var d = drawDefaults(), id = newElId();
    var x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
    var w = Math.max(2, x2 - x1), h = Math.max(2, y2 - y1), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    if (kind === 'rect' || kind === 'rrect') return Object.assign({ id: id, type: 'rect', name: kind === 'rrect' ? 'Rounded rect' : 'Rectangle', x: x1, y: y1, w: w, h: h, rx: kind === 'rrect' ? Math.min(24, Math.min(w, h) / 3) : 0 }, d);
    if (kind === 'ellipse') return Object.assign({ id: id, type: 'ellipse', name: 'Ellipse', cx: cx, cy: cy, rx: Math.max(1, w / 2), ry: Math.max(1, h / 2) }, d);
    if (kind === 'line') return Object.assign({ id: id, type: 'line', name: 'Line', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, d);
    if (kind === 'triangle') return Object.assign({ id: id, type: 'polygon', name: 'Triangle', pts: [[cx, y1], [x2, y2], [x1, y2]] }, d);
    if (kind === 'star') return Object.assign({ id: id, type: 'polygon', name: 'Star', pts: starPoints(cx, cy, Math.min(w, h) / 2, 5, 0.45) }, d);
    return Object.assign({ id: id, type: 'polygon', name: 'Polygon', pts: starPoints(cx, cy, Math.min(w, h) / 2, 6, 1) }, d);
  }
  function moveEl(el, dx, dy) {
    if (el.type === 'path') el.points = el.points.map(function (p) { return [p[0] + dx, p[1] + dy]; });
    else if (el.type === 'rect') { el.x += dx; el.y += dy; }
    else if (el.type === 'ellipse') { el.cx += dx; el.cy += dy; }
    else if (el.type === 'polygon') el.pts = el.pts.map(function (p) { return [p[0] + dx, p[1] + dy]; });
    else if (el.type === 'line') { el.x1 += dx; el.y1 += dy; el.x2 += dx; el.y2 += dy; }
    else if (el.type === 'text') { el.x += dx; el.y += dy; }
    else if (el.type === 'import') { el.dx += dx; el.dy += dy; }
  }
  function deleteSelected() {
    var el = selectedId ? getEl(selectedId) : null;
    if (!el) return;
    drawEls.splice(drawEls.indexOf(el), 1);
    selectedId = null; if (editId === el.id) editId = null;
    pushHist(); renderDraw();
  }
  function duplicateSelected() {
    var el = selectedId ? getEl(selectedId) : null;
    if (!el) return;
    var copy = JSON.parse(JSON.stringify(el));
    copy.id = newElId();
    moveEl(copy, 24, 24);
    drawEls.push(copy);
    selectedId = copy.id;
    pushHist(); renderDraw();
  }
  function finishPen() {
    if (!penPts || penPts.length < 2) { penPts = null; tempEl = null; renderDraw(); return; }
    var el = Object.assign({ id: newElId(), type: 'path', name: 'Pen path', points: penPts }, drawDefaults());
    drawEls.push(el);
    selectedId = el.id; editId = el.id;
    penPts = null; tempEl = null;
    pushHist(); renderDraw();
  }
  function setTool(name) {
    if (name !== 'pen' && penPts) finishPen();
    drawTool = name;
    document.querySelectorAll('.tool-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.tool === name);
    });
    $('drawCanvas').style.cursor = name === 'select' ? 'default' : 'crosshair';
    if (name !== 'edit') editId = null;
    renderDraw();
  }
  document.querySelectorAll('.tool-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setTool(btn.dataset.tool); });
  });
  var drawSvg = $('drawCanvas');
  drawSvg.addEventListener('pointerdown', function (e) {
    var p = canvasPos(e);
    try { drawSvg.setPointerCapture(e.pointerId); } catch (err) {}
    var targetEl = e.target.closest && e.target.closest('[data-id]');
    if (drawTool === 'edit' && e.target.dataset && e.target.dataset.pt !== undefined) {
      dragState = { mode: 'point', idx: +e.target.dataset.pt, id: editId };
      return;
    }
    if (drawTool === 'pencil') {
      var pd = drawDefaults();
      dragState = { mode: 'draw', points: [p] };
      tempEl = Object.assign({ id: 'temp', type: 'path', name: 'Pencil path', points: dragState.points }, pd);
      renderDraw();
      return;
    }
    if (drawTool === 'pen') {
      if (!penPts) penPts = [p]; else penPts.push(p);
      tempEl = Object.assign({ id: 'temp', type: 'path', name: 'Pen path', points: penPts }, drawDefaults());
      renderDraw();
      return;
    }
    if (drawTool === 'text') {
      var td = drawDefaults();
      var el = Object.assign({ id: newElId(), type: 'text', name: 'Text', x: p[0], y: p[1], text: $('draw-text').value || 'Text' }, td);
      drawEls.push(el); selectedId = el.id; pushHist(); renderDraw();
      return;
    }
    if (drawTool === 'eraser') {
      if (targetEl) {
        var ed = getEl(targetEl.dataset.id);
        if (ed) { drawEls.splice(drawEls.indexOf(ed), 1); if (selectedId === ed.id) selectedId = null; pushHist(); renderDraw(); }
      }
      return;
    }
    if (['rect', 'rrect', 'ellipse', 'polygon', 'star', 'triangle', 'line'].indexOf(drawTool) >= 0) {
      dragState = { mode: 'shape', kind: drawTool, start: p };
      tempEl = makeShape(drawTool, p, p);
      renderDraw();
      return;
    }
    /* select / edit modes */
    if (targetEl) {
      var sel = getEl(targetEl.dataset.id);
      if (sel) {
        selectedId = sel.id;
        if (drawTool === 'edit' && sel.type === 'path') {
          editId = sel.id;
          var best = -1, bd = 1e9;
          sel.points.forEach(function (pt, i) {
            var dd = (pt[0] - p[0]) * (pt[0] - p[0]) + (pt[1] - p[1]) * (pt[1] - p[1]);
            if (dd < bd) { bd = dd; best = i; }
          });
          if (best >= 0 && bd < 30 * 30) { dragState = { mode: 'point', idx: best, id: sel.id }; return; }
        }
        dragState = { mode: 'move', id: sel.id, start: p, orig: JSON.parse(JSON.stringify(sel)) };
        renderDraw();
        return;
      }
    }
    selectedId = null; editId = null; renderDraw();
  });
  drawSvg.addEventListener('pointermove', function (e) {
    var p = canvasPos(e);
    $('drawCursor').textContent = 'x: ' + p[0] + ', y: ' + p[1];
    if (!dragState) return;
    if (dragState.mode === 'draw') {
      var last = dragState.points[dragState.points.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) >= 2) {
        dragState.points.push(p);
        tempEl.points = dragState.points;
        renderDraw();
      }
    } else if (dragState.mode === 'shape') {
      tempEl = makeShape(dragState.kind, dragState.start, p);
      renderDraw();
    } else if (dragState.mode === 'point') {
      var pel = getEl(dragState.id);
      if (pel) { pel.points[dragState.idx] = p; renderDraw(); }
    } else if (dragState.mode === 'move') {
      var mel = getEl(dragState.id);
      if (mel) {
        var restored = JSON.parse(JSON.stringify(dragState.orig));
        moveEl(restored, p[0] - dragState.start[0], p[1] - dragState.start[1]);
        drawEls[drawEls.indexOf(mel)] = restored;
        renderDraw();
      }
    }
  });
  function endDrag() {
    if (!dragState) return;
    if (dragState.mode === 'draw') {
      if (dragState.points.length >= 2) {
        var el = Object.assign({ id: newElId(), type: 'path', name: 'Pencil path', points: dragState.points }, drawDefaults());
        drawEls.push(el); selectedId = el.id; pushHist();
      }
      tempEl = null;
    } else if (dragState.mode === 'shape') {
      if (tempEl) { tempEl.id = newElId(); drawEls.push(tempEl); selectedId = tempEl.id; pushHist(); }
      tempEl = null;
    } else if (dragState.mode === 'point' || dragState.mode === 'move') {
      pushHist();
    }
    dragState = null;
    renderDraw();
  }
  drawSvg.addEventListener('pointerup', endDrag);
  drawSvg.addEventListener('pointercancel', endDrag);
  drawSvg.addEventListener('dblclick', function () { if (drawTool === 'pen') finishPen(); });
  /* controls */
  ['draw-grid', 'draw-snap'].forEach(function (id) {
    $(id).addEventListener('change', renderDraw);
  });
  $('draw-anim').addEventListener('change', renderDraw);
  $('draw-width').addEventListener('input', function (e) {
    $('draw-width-out').textContent = e.target.value;
    var sel = selectedId ? getEl(selectedId) : null;
    if (sel) { sel.sw = +e.target.value; renderDraw(); }
  });
  $('draw-width').addEventListener('change', pushHist);
  [['draw-stroke', 'stroke'], ['draw-fill', 'fill']].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) {
      var sel = selectedId ? getEl(selectedId) : null;
      if (sel) { sel[pair[1]] = e.target.value; renderDraw(); }
    });
    $(pair[0]).addEventListener('change', pushHist);
  });
  $('drawUndoBtn').addEventListener('click', drawUndo);
  $('drawRedoBtn').addEventListener('click', drawRedo);
  $('drawDupBtn').addEventListener('click', duplicateSelected);
  $('drawDelBtn').addEventListener('click', deleteSelected);
  $('drawClearBtn').addEventListener('click', function () {
    if (!drawEls.length) return;
    drawEls = []; selectedId = null; editId = null; pushHist(); renderDraw();
  });
  $('drawTraceBtn').addEventListener('click', function () { showTab('trace'); });
  $('drawImportBtn').addEventListener('click', function () { $('drawImportFile').click(); });
  $('drawImportFile').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (txt) {
      try {
        var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
        var root = doc.documentElement;
        if (root.tagName.toLowerCase() !== 'svg') throw new Error('not svg');
        var markup = Array.prototype.map.call(root.childNodes, function (n) { return new XMLSerializer().serializeToString(n); }).join('');
        var el = { id: newElId(), type: 'import', name: 'Imported SVG', markup: markup, dx: 60, dy: 60, visible: true, stroke: '#000000', fill: '#000000', sw: 1 };
        drawEls.push(el); selectedId = el.id; pushHist(); renderDraw();
      } catch (err) { /* invalid svg file ignored */ }
    });
  });
  /* zoom */
  var drawZoom = 100;
  function applyDrawZoom() {
    $('drawFrame').style.width = drawZoom + '%';
    $('drawFrame').style.margin = '0 auto';
    $('drawZoomLabel').textContent = drawZoom + '%';
  }
  $('drawZoomIn').addEventListener('click', function () { drawZoom = Math.min(300, drawZoom + 25); applyDrawZoom(); });
  $('drawZoomOut').addEventListener('click', function () { drawZoom = Math.max(25, drawZoom - 25); applyDrawZoom(); });
  $('drawFitBtn').addEventListener('click', function () { drawZoom = 100; applyDrawZoom(); });
  /* export */
  function drawExportSvg() {
    var inner = '';
    if ($('draw-bg').checked) inner += '<rect width="' + DW + '" height="' + DH + '" fill="#101828"/>';
    if ($('draw-anim').checked) {
      inner += '<style>.draw{stroke-dasharray:100;stroke-dashoffset:100;animation:drawIn 1.8s ease forwards}@keyframes drawIn{to{stroke-dashoffset:0}}</style>';
    }
    inner += drawEls.filter(function (e) { return e.visible !== false; }).map(function (e) { return elToSvg(e, true); }).join('');
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + DW + '" height="' + DH + '" viewBox="0 0 ' + DW + ' ' + DH + '" role="img"><title>SVG Studio drawing</title>' + inner + '</svg>';
  }
  $('drawDlSvgBtn').addEventListener('click', function () {
    downloadBlob(new Blob([drawExportSvg()], { type: 'image/svg+xml' }), 'drawing.svg');
  });
  $('drawDlPngBtn').addEventListener('click', function () {
    var url = URL.createObjectURL(new Blob([svgSized(drawExportSvg(), 1920, 1280)], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = 1920; cv.height = 1280;
      cv.getContext('2d').drawImage(img, 0, 0, 1920, 1280);
      URL.revokeObjectURL(url);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'drawing.png'); }, 'image/png');
    };
    img.src = url;
  });
  /* keyboard */
  document.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 's') {
      e.preventDefault();
      if (activeTab === 'draw') $('drawDlSvgBtn').click();
      else if (activeTab === 'logo') $('lgDlSvgBtn').click();
      else $('dlSvgBtn').click();
      return;
    }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (activeTab !== 'draw') return;
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) drawRedo(); else drawUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); drawRedo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); duplicateSelected(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { deleteSelected(); return; }
    if (e.key === 'Enter' && drawTool === 'pen') { finishPen(); return; }
    if (e.key === 'Escape') { penPts = null; tempEl = null; selectedId = null; editId = null; renderDraw(); return; }
    var map = { v: 'select', a: 'edit', b: 'pencil', p: 'pen', r: 'rect', t: 'text' };
    if (map[k] && !e.ctrlKey && !e.metaKey && !e.altKey) setTool(map[k]);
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
  $('lg-tilt-x').disabled = true;
  $('lg-tilt-y').disabled = true;
  renderLogo();
  pushHist();
  renderDraw();
  showTab('banner');
})();
