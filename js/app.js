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
        /* Layered edge: at side angles (90/270) the slab is edge-on, so
           the rim carries the view — draw it as stacked glass sheets with
           bright seams instead of one flat bar. */
        var fp0 = f.pts[0], fp1 = f.pts[1], bp1 = f.pts[2], bp0 = f.pts[3];
        function mixP(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
        if (view3d.glass) {
          var layers = [[0, 0.38, 0.30], [0.38, 0.68, 0.18], [0.68, 1, 0.34]];
          layers.forEach(function (ly) {
            tracePath([mixP(fp0, bp0, ly[0]), mixP(fp1, bp1, ly[0]), mixP(fp1, bp1, ly[1]), mixP(fp0, bp0, ly[1])]);
            ctx.fillStyle = 'rgba(235,246,255,' + (ly[2] * (0.55 + 0.45 * f.shade)).toFixed(2) + ')';
            ctx.fill();
          });
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = Math.max(1, scale * 0.003);
          [0.38, 0.68].forEach(function (t) {
            var a = mixP(fp0, bp0, t), b = mixP(fp1, bp1, t);
            ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(b[0]), Y(b[1])); ctx.stroke();
          });
        } else {
          tracePath(f.pts);
          ctx.fillStyle = B.shadeColor(logoCfg.bg || '#101828', f.shade);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.32)';
          ctx.lineWidth = Math.max(1, scale * 0.003);
          [0.34, 0.67].forEach(function (t) {
            var a = mixP(fp0, bp0, t), b = mixP(fp1, bp1, t);
            ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(b[0]), Y(b[1])); ctx.stroke();
          });
        }
        tracePath(f.pts);
        ctx.strokeStyle = view3d.glass ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.25)';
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
