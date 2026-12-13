/*
 * draw.js - Draw Studio for SVG Studio.
 * Free canvas vector editor: pencil / pen / blob brush, shape library,
 * node editing, multi-select, resize handles, boolean combine, layers,
 * rulers + guides, snapshot history, gallery and SVG / PNG export.
 * Runs fully offline in the browser - no server, no upload, no key.
 */
(function () {
  'use strict';

  var elCanvas = document.getElementById('drawCanvas');
  if (!elCanvas) return;

  var $ = function (id) { return document.getElementById(id); };
  var FONT = 'Archivo,Arial,Helvetica,sans-serif';

  /* ---------------- state ---------------- */
  var DW = 960, DH = 640, GRID = 40;
  var els = [], seq = 0, tool = 'select', selIds = [], editId = null;
  var hist = [], histIdx = -1, drag = null;
  var penPts = null, penHover = null, temp = null;
  var guides = [], spaceHeld = false, zoom = 100;
  var clipboard = null, toastTimer = null;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function svgSized(svg, w, h) {
    return svg.replace(/width="\d+"/, 'width="' + w + '"').replace(/height="\d+"/, 'height="' + h + '"');
  }
  function toast(msg) {
    var t = $('drawToast');
    if (!t) return;
    t.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.textContent = ''; }, 2800);
  }
  function activeDraw() {
    var b = $('tabbtn-draw');
    return !!b && b.getAttribute('aria-selected') === 'true';
  }

  /* ---------------- element model ---------------- */
  function newId() { return 'el' + (++seq); }
  function getEl(id) {
    for (var i = 0; i < els.length; i++) if (els[i].id === id) return els[i];
    return null;
  }
  function defaults() {
    return {
      stroke: $('draw-stroke').value,
      fill: $('draw-fill').value,
      sw: +$('draw-width').value || 6,
      visible: true
    };
  }
  function sides() { return clamp(+$('draw-sides').value || 6, 3, 24); }

  function smoothPath(pts) {
    if (pts.length < 2) return '';
    if (pts.length === 2) return 'M' + pts[0][0] + ' ' + pts[0][1] + ' L' + pts[1][0] + ' ' + pts[1][1];
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      d += ' Q' + pts[i][0] + ' ' + pts[i][1] + ' ' +
        Math.round((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + Math.round((pts[i][1] + pts[i + 1][1]) / 2);
    }
    return d + ' L' + pts[pts.length - 1][0] + ' ' + pts[pts.length - 1][1];
  }
  function pathD(el) {
    if (el.loops) {
      return el.loops.map(function (loop) {
        return 'M' + loop.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L ') + ' Z';
      }).join(' ');
    }
    if (el.closed) {
      return 'M' + el.points.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L ') + ' Z';
    }
    return smoothPath(el.points);
  }
  function elToSvg(el, forExport) {
    var common = 'data-id="' + el.id + '"';
    if (el.type === 'path') {
      var cls = (forExport && $('draw-anim').checked && !el.closed) ? ' class="draw" pathLength="100"' : '';
      var fill = el.closed ? el.fill : 'none';
      return '<path' + cls + ' ' + common + ' d="' + pathD(el) + '" fill="' + fill + '" fill-rule="evenodd" stroke="' +
        el.stroke + '" stroke-width="' + el.sw + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    if (el.type === 'rect') {
      return '<rect ' + common + ' x="' + el.x + '" y="' + el.y + '" width="' + el.w + '" height="' + el.h +
        '" rx="' + (el.rx || 0) + '" fill="' + el.fill + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '"/>';
    }
    if (el.type === 'ellipse') {
      return '<ellipse ' + common + ' cx="' + el.cx + '" cy="' + el.cy + '" rx="' + el.rx + '" ry="' + el.ry +
        '" fill="' + el.fill + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '"/>';
    }
    if (el.type === 'polygon') {
      return '<polygon ' + common + ' points="' + el.pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') +
        '" fill="' + el.fill + '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '" stroke-linejoin="round"/>';
    }
    if (el.type === 'line') {
      return '<line ' + common + ' x1="' + el.x1 + '" y1="' + el.y1 + '" x2="' + el.x2 + '" y2="' + el.y2 +
        '" stroke="' + el.stroke + '" stroke-width="' + el.sw + '" stroke-linecap="round"/>';
    }
    if (el.type === 'text') {
      return '<text ' + common + ' x="' + el.x + '" y="' + el.y + '" font-family="' + FONT + '" font-size="' +
        (el.fs || 44) + '" font-weight="700" fill="' + el.stroke + '">' + escapeXml(el.text) + '</text>';
    }
    if (el.type === 'import') {
      return '<g ' + common + ' transform="translate(' + el.dx + ' ' + el.dy + ') scale(' + (el.sc || 1) + ')">' + el.markup + '</g>';
    }
    return '';
  }
  function escapeXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function bboxOf(el) {
    if (el.type === 'path') {
      var pts = el.loops ? [].concat.apply([], el.loops) : el.points;
      if (!pts.length) return [0, 0, 0, 0];
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var hw = (el.sw || 1) / 2;
      return [Math.min.apply(null, xs) - hw, Math.min.apply(null, ys) - hw,
        Math.max.apply(null, xs) + hw, Math.max.apply(null, ys) + hw];
    }
    if (el.type === 'rect') return [el.x, el.y, el.x + el.w, el.y + el.h];
    if (el.type === 'ellipse') return [el.cx - el.rx, el.cy - el.ry, el.cx + el.rx, el.cy + el.ry];
    if (el.type === 'polygon') {
      var px = el.pts.map(function (p) { return p[0]; }), py = el.pts.map(function (p) { return p[1]; });
      return [Math.min.apply(null, px), Math.min.apply(null, py), Math.max.apply(null, px), Math.max.apply(null, py)];
    }
    if (el.type === 'line') {
      return [Math.min(el.x1, el.x2), Math.min(el.y1, el.y2), Math.max(el.x1, el.x2), Math.max(el.y1, el.y2)];
    }
    if (el.type === 'text') {
      var fs = el.fs || 44;
      return [el.x, el.y - fs * 0.8, el.x + el.text.length * fs * 0.55, el.y + fs * 0.25];
    }
    if (el.type === 'import') {
      var sc = el.sc || 1;
      return [el.dx, el.dy, el.dx + 240 * sc, el.dy + 180 * sc];
    }
    return [0, 0, 0, 0];
  }
  function selBBox() {
    var b = null;
    selIds.forEach(function (id) {
      var el = getEl(id);
      if (!el) return;
      var e = bboxOf(el);
      b = b ? [Math.min(b[0], e[0]), Math.min(b[1], e[1]), Math.max(b[2], e[2]), Math.max(b[3], e[3])] : e;
    });
    return b;
  }
  function layerName(el) {
    if (el.type === 'text') return 'Text: ' + el.text.slice(0, 14);
    if (el.type === 'import') return 'Imported SVG';
    if (el.type === 'path') return (el.name || 'Path') + ' #' + el.id.slice(2);
    return el.type.charAt(0).toUpperCase() + el.type.slice(1) + ' #' + el.id.slice(2);
  }

  /* ---------------- history ---------------- */
  function pushHist() {
    hist = hist.slice(0, histIdx + 1);
    hist.push(JSON.stringify(els));
    if (hist.length > 60) hist.shift();
    histIdx = hist.length - 1;
  }
  function restoreHist() {
    els = JSON.parse(hist[histIdx] || '[]');
    selIds = []; editId = null; temp = null; penPts = null; penHover = null;
    render();
  }
  function undo() { if (histIdx > 0) { histIdx--; restoreHist(); } }
  function redo() { if (histIdx < hist.length - 1) { histIdx++; restoreHist(); } }

  /* ---------------- selection ---------------- */
  function selectOnly(id) { selIds = id ? [id] : []; }
  function toggleSel(id) {
    var i = selIds.indexOf(id);
    if (i >= 0) selIds.splice(i, 1); else selIds.push(id);
  }
  function removeSel(id) {
    var i = selIds.indexOf(id);
    if (i >= 0) selIds.splice(i, 1);
  }
  function clearSel() { selIds = []; editId = null; }

  /* ---------------- render ---------------- */
  function gridDefs() {
    return '<defs><pattern id="drawGrid" width="' + GRID + '" height="' + GRID +
      '" patternUnits="userSpaceOnUse"><path d="M' + GRID + ' 0H0V' + GRID +
      '" fill="none" stroke="#2a3446" stroke-width="1"/></pattern></defs>';
  }
  function render() {
    var inner = '';
    if ($('draw-grid').checked) inner += gridDefs() + '<rect width="' + DW + '" height="' + DH + '" fill="url(#drawGrid)"/>';
    inner += els.filter(function (e) { return e.visible !== false; }).map(function (e) { return elToSvg(e, false); }).join('');
    if (temp) inner += elToSvg(temp, false);
    selIds.forEach(function (id) {
      var el = getEl(id);
      if (!el || el.visible === false) return;
      var b = bboxOf(el), pad = 6;
      inner += '<rect x="' + (b[0] - pad) + '" y="' + (b[1] - pad) + '" width="' + (b[2] - b[0] + pad * 2) +
        '" height="' + (b[3] - b[1] + pad * 2) + '" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="7 5" pointer-events="none"/>';
    });
    if (selIds.length) {
      var u = selBBox();
      if (u) {
        inner += '<rect x="' + u[0] + '" y="' + u[1] + '" width="' + (u[2] - u[0]) + '" height="' + (u[3] - u[1]) +
          '" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="10 4" pointer-events="none"/>';
        var hs = 13;
        [['nw', u[0], u[1]], ['ne', u[2], u[1]], ['sw', u[0], u[3]], ['se', u[2], u[3]]].forEach(function (h) {
          var cur = (h[0] === 'nw' || h[0] === 'se') ? 'nwse-resize' : 'nesw-resize';
          inner += '<rect data-handle="' + h[0] + '" x="' + (h[1] - hs / 2) + '" y="' + (h[2] - hs / 2) +
            '" width="' + hs + '" height="' + hs + '" fill="#22d3ee" stroke="#0b1120" stroke-width="1.5" style="cursor:' + cur + '"/>';
        });
      }
    }
    if (editId) {
      var ep = getEl(editId);
      if (ep && ep.points) {
        ep.points.forEach(function (p, i) {
          inner += '<circle data-pt="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#ffffff" stroke="#22d3ee" stroke-width="3"/>';
        });
      }
    }
    if (drag && drag.mode === 'marquee') {
      var x1 = Math.min(drag.start[0], drag.cur[0]), y1 = Math.min(drag.start[1], drag.cur[1]);
      inner += '<rect x="' + x1 + '" y="' + y1 + '" width="' + Math.abs(drag.cur[0] - drag.start[0]) +
        '" height="' + Math.abs(drag.cur[1] - drag.start[1]) + '" fill="rgba(34,211,238,.12)" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="6 4" pointer-events="none"/>';
    }
    elCanvas.innerHTML = inner;
    renderLayers();
    $('drawCount').textContent = els.length + ' shapes';
  }
  function renderLayers() {
    var wrap = $('drawLayers');
    if (!els.length) {
      wrap.innerHTML = '<p class="hint">Kono shape nai — Pencil ba Pen diye aka shuru korun।</p>';
      return;
    }
    wrap.innerHTML = '';
    els.slice().reverse().forEach(function (el) {
      var row = document.createElement('div');
      row.className = 'layer-row' + (selIds.indexOf(el.id) >= 0 ? ' is-selected' : '');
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
    var idx = els.indexOf(el);
    if (act === 'del') {
      els.splice(idx, 1); removeSel(id); if (editId === id) editId = null; pushHist();
    } else if (act === 'eye') {
      el.visible = el.visible === false; pushHist();
    } else if (act === 'up' && idx < els.length - 1) {
      els.splice(idx, 1); els.splice(idx + 1, 0, el); pushHist();
    } else if (act === 'down' && idx > 0) {
      els.splice(idx, 1); els.splice(idx - 1, 0, el); pushHist();
    } else if (e.shiftKey) {
      toggleSel(id);
    } else {
      selectOnly(id);
    }
    render();
  });

  /* ---------------- coordinates ---------------- */
  function snapValue(v, axis) {
    var best = v, bd = 8;
    var g = Math.round(v / GRID) * GRID;
    if (Math.abs(g - v) < bd) { best = g; bd = Math.abs(g - v); }
    guides.forEach(function (gd) {
      if ((axis === 'v' && gd.axis === 'v') || (axis === 'h' && gd.axis === 'h')) {
        if (Math.abs(gd.pos - v) < bd) { best = gd.pos; bd = Math.abs(gd.pos - v); }
      }
    });
    return best;
  }
  function canvasPos(e) {
    var r = elCanvas.getBoundingClientRect();
    var x = (e.clientX - r.left) * DW / r.width;
    var y = (e.clientY - r.top) * DH / r.height;
    if ($('draw-snap').checked) { x = snapValue(x, 'v'); y = snapValue(y, 'h'); }
    return [Math.round(x), Math.round(y)];
  }

  /* ---------------- shape factory ---------------- */
  function regularPoly(cx, cy, r, n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / n;
      pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
    }
    return pts;
  }
  function starPoints(cx, cy, r, n, innerRatio) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) {
      var rad = i % 2 === 0 ? r : r * innerRatio;
      var a = -Math.PI / 2 + i * Math.PI / n;
      pts.push([Math.round(cx + rad * Math.cos(a)), Math.round(cy + rad * Math.sin(a))]);
    }
    return pts;
  }
  function makeShape(kind, a, b, shiftKey) {
    var d = defaults(), id = newId();
    var bx = b[0], by = b[1];
    if (shiftKey) {
      if (kind === 'line') {
        var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        var snap = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        bx = a[0] + Math.cos(snap) * len;
        by = a[1] + Math.sin(snap) * len;
      } else {
        var dx = b[0] - a[0], dy = b[1] - a[1];
        var s = Math.max(Math.abs(dx), Math.abs(dy));
        bx = a[0] + (dx < 0 ? -s : s);
        by = a[1] + (dy < 0 ? -s : s);
      }
    }
    var x1 = Math.min(a[0], bx), x2 = Math.max(a[0], bx);
    var y1 = Math.min(a[1], by), y2 = Math.max(a[1], by);
    var w = Math.max(2, x2 - x1), h = Math.max(2, y2 - y1), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    if (kind === 'rect' || kind === 'rrect') {
      return Object.assign({ id: id, type: 'rect', x: x1, y: y1, w: w, h: h, rx: kind === 'rrect' ? Math.min(24, Math.min(w, h) / 3) : 0 }, d);
    }
    if (kind === 'ellipse') return Object.assign({ id: id, type: 'ellipse', cx: cx, cy: cy, rx: Math.max(1, w / 2), ry: Math.max(1, h / 2) }, d);
    if (kind === 'circle') {
      var r = Math.min(w, h) / 2;
      return Object.assign({ id: id, type: 'ellipse', cx: cx, cy: cy, rx: r, ry: r }, d);
    }
    if (kind === 'line') return Object.assign({ id: id, type: 'line', x1: a[0], y1: a[1], x2: bx, y2: by }, d);
    if (kind === 'triangle') return Object.assign({ id: id, type: 'polygon', pts: [[cx, y1], [x2, y2], [x1, y2]] }, d);
    if (kind === 'star') return Object.assign({ id: id, type: 'polygon', pts: starPoints(cx, cy, Math.min(w, h) / 2, sides(), 0.45) }, d);
    return Object.assign({ id: id, type: 'polygon', pts: regularPoly(cx, cy, Math.min(w, h) / 2, sides()) }, d);
  }
  function moveEl(el, dx, dy) {
    if (el.type === 'path') {
      if (el.loops) el.loops = el.loops.map(function (loop) { return loop.map(function (p) { return [p[0] + dx, p[1] + dy]; }); });
      else el.points = el.points.map(function (p) { return [p[0] + dx, p[1] + dy]; });
    } else if (el.type === 'rect') { el.x += dx; el.y += dy; }
    else if (el.type === 'ellipse') { el.cx += dx; el.cy += dy; }
    else if (el.type === 'polygon') el.pts = el.pts.map(function (p) { return [p[0] + dx, p[1] + dy]; });
    else if (el.type === 'line') { el.x1 += dx; el.y1 += dy; el.x2 += dx; el.y2 += dy; }
    else if (el.type === 'text') { el.x += dx; el.y += dy; }
    else if (el.type === 'import') { el.dx += dx; el.dy += dy; }
  }
  function scaleEl(el, sx, sy, ox, oy) {
    var X = function (v) { return ox + (v - ox) * sx; };
    var Y = function (v) { return oy + (v - oy) * sy; };
    if (el.type === 'path') {
      if (el.loops) el.loops = el.loops.map(function (loop) { return loop.map(function (p) { return [X(p[0]), Y(p[1])]; }); });
      else el.points = el.points.map(function (p) { return [X(p[0]), Y(p[1])]; });
    } else if (el.type === 'rect') {
      var rx1 = X(el.x), rx2 = X(el.x + el.w), ry1 = Y(el.y), ry2 = Y(el.y + el.h);
      el.x = Math.min(rx1, rx2); el.w = Math.abs(rx2 - rx1);
      el.y = Math.min(ry1, ry2); el.h = Math.abs(ry2 - ry1);
      el.rx = (el.rx || 0) * Math.min(Math.abs(sx), Math.abs(sy));
    } else if (el.type === 'ellipse') {
      el.cx = X(el.cx); el.cy = Y(el.cy);
      el.rx = Math.abs(el.rx * sx); el.ry = Math.abs(el.ry * sy);
    } else if (el.type === 'polygon') {
      el.pts = el.pts.map(function (p) { return [X(p[0]), Y(p[1])]; });
    } else if (el.type === 'line') {
      el.x1 = X(el.x1); el.y1 = Y(el.y1); el.x2 = X(el.x2); el.y2 = Y(el.y2);
    } else if (el.type === 'text') {
      el.x = X(el.x); el.y = Y(el.y);
      el.fs = Math.max(8, (el.fs || 44) * Math.min(Math.abs(sx), Math.abs(sy)));
    } else if (el.type === 'import') {
      el.dx = X(el.dx); el.dy = Y(el.dy);
      el.sc = Math.max(0.05, (el.sc || 1) * Math.min(Math.abs(sx), Math.abs(sy)));
    }
  }

  /* ---------------- selection actions ---------------- */
  function delSel() {
    if (!selIds.length) return;
    els = els.filter(function (el) { return selIds.indexOf(el.id) < 0; });
    clearSel(); pushHist(); render();
  }
  function duplicate() {
    if (!selIds.length) return;
    var copies = [];
    els.forEach(function (el) {
      if (selIds.indexOf(el.id) < 0) return;
      var c = clone(el);
      c.id = newId();
      moveEl(c, 20, 20);
      copies.push(c);
    });
    els = els.concat(copies);
    selIds = copies.map(function (c) { return c.id; });
    pushHist(); render();
  }
  function arrange(kind) {
    if (!selIds.length) return;
    var selected = els.filter(function (el) { return selIds.indexOf(el.id) >= 0; });
    if (kind === 'front') {
      els = els.filter(function (el) { return selIds.indexOf(el.id) < 0; }).concat(selected);
    } else if (kind === 'back') {
      els = selected.concat(els.filter(function (el) { return selIds.indexOf(el.id) < 0; }));
    } else {
      selected.forEach(function (el) {
        var i = els.indexOf(el);
        if (kind === 'forward' && i < els.length - 1) { els.splice(i, 1); els.splice(i + 1, 0, el); }
        if (kind === 'backward' && i > 0) { els.splice(i, 1); els.splice(i - 1, 0, el); }
      });
    }
    pushHist(); render();
  }

  /* ---------------- tools ---------------- */
  function setTool(name) {
    if (name !== 'pen' && penPts) finishPen();
    tool = name;
    document.querySelectorAll('.tool-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.tool === name);
    });
    elCanvas.style.cursor = name === 'hand' ? 'grab' : (name === 'select' || name === 'edit') ? 'default' : 'crosshair';
    if (name !== 'edit') editId = null;
    render();
  }
  document.querySelectorAll('.tool-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setTool(btn.dataset.tool); });
  });

  function finishPen() {
    if (!penPts || penPts.length < 2) { penPts = null; penHover = null; temp = null; render(); return; }
    var pts = penPts.slice();
    var closed = false;
    if (pts.length > 3 && dist(pts[0], pts[pts.length - 1]) < 15) {
      pts.pop();
      closed = true;
    }
    var el = Object.assign({ id: newId(), type: 'path', name: closed ? 'Pen shape' : 'Pen path', points: pts, closed: closed, smooth: true }, defaults());
    els.push(el);
    selectOnly(el.id);
    penPts = null; penHover = null; temp = null;
    pushHist(); render();
  }

  /* ---------------- pointer events ---------------- */
  elCanvas.addEventListener('pointerdown', function (e) {
    var p = canvasPos(e);
    try { elCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var t = e.target;

    if (t.dataset && t.dataset.handle && tool === 'select') {
      drag = {
        mode: 'resize', handle: t.dataset.handle, box: selBBox(),
        orig: selIds.map(function (id) {
          var el = getEl(id);
          return el ? { id: id, idx: els.indexOf(el), el: clone(el) } : null;
        }).filter(Boolean)
      };
      return;
    }
    if (tool === 'hand' || spaceHeld) {
      drag = { mode: 'pan', x: e.clientX, y: e.clientY, sl: $('drawFrame').scrollLeft, st: $('drawFrame').scrollTop };
      return;
    }
    if (tool === 'edit' && editId && t.dataset && t.dataset.pt !== undefined) {
      drag = { mode: 'point', idx: +t.dataset.pt, id: editId };
      return;
    }
    var target = t.closest && t.closest('[data-id]');

    if (tool === 'pencil') {
      drag = { mode: 'draw', points: [p] };
      temp = Object.assign({ id: 'temp', type: 'path', name: 'Pencil', points: drag.points, smooth: true }, defaults());
      render();
      return;
    }
    if (tool === 'blob') {
      drag = { mode: 'blob', points: [p] };
      temp = Object.assign({ id: 'temp', type: 'path', name: 'Blob', points: drag.points, smooth: true }, defaults());
      render();
      return;
    }
    if (tool === 'pen') {
      if (!penPts) penPts = [];
      var last = penPts[penPts.length - 1];
      if (!last || dist(last, p) > 2) penPts.push(p);
      penHover = p;
      updatePenPreview();
      return;
    }
    if (tool === 'text') {
      var td = defaults();
      var tel = Object.assign({ id: newId(), type: 'text', x: p[0], y: p[1], text: $('draw-text').value || 'Text', fs: 44 }, td);
      els.push(tel); selectOnly(tel.id); pushHist(); render();
      return;
    }
    if (tool === 'eraser') {
      drag = { mode: 'erase' };
      eraseAt(e);
      return;
    }
    if (['rect', 'rrect', 'ellipse', 'circle', 'polygon', 'star', 'triangle', 'line'].indexOf(tool) >= 0) {
      drag = { mode: 'shape', kind: tool, start: p };
      temp = makeShape(tool, p, p);
      render();
      return;
    }

    /* select / edit */
    if (target) {
      var id = target.dataset.id;
      var hit = getEl(id);
      if (!hit) return;
      if (e.shiftKey && tool === 'select') toggleSel(id);
      else if (selIds.indexOf(id) < 0) selectOnly(id);
      if (selIds.indexOf(id) < 0) { render(); return; }
      if (tool === 'edit' && hit.type === 'path' && hit.points) {
        editId = id;
        var best = -1, bd = 1e9;
        hit.points.forEach(function (pt, i) {
          var dd = dist(pt, p);
          if (dd < bd) { bd = dd; best = i; }
        });
        if (best >= 0 && bd < 22) { drag = { mode: 'point', idx: best, id: id }; render(); return; }
      }
      drag = {
        mode: 'move', ids: selIds.slice(), start: p,
        orig: selIds.map(function (sid) {
          var el = getEl(sid);
          return el ? { id: sid, idx: els.indexOf(el), el: clone(el) } : null;
        }).filter(Boolean)
      };
      render();
      return;
    }
    if (!e.shiftKey) clearSel();
    drag = { mode: 'marquee', start: p, cur: p, add: e.shiftKey };
    render();
  });

  function updatePenPreview() {
    var pts = penPts ? penPts.slice() : [];
    if (penHover) pts.push(penHover);
    if (pts.length < 2) { temp = null; render(); return; }
    temp = Object.assign({ id: 'temp', type: 'path', name: 'Pen', points: pts, smooth: true }, defaults());
    render();
  }

  function eraseAt(e) {
    var node = document.elementFromPoint(e.clientX, e.clientY);
    var target = node && node.closest && node.closest('[data-id]');
    if (!target) return;
    var el = getEl(target.dataset.id);
    if (!el) return;
    els.splice(els.indexOf(el), 1);
    removeSel(el.id);
    if (editId === el.id) editId = null;
    render();
  }

  elCanvas.addEventListener('pointermove', function (e) {
    var p = canvasPos(e);
    $('drawCursor').textContent = 'x: ' + p[0] + ', y: ' + p[1];
    if (penPts && tool === 'pen') { penHover = p; updatePenPreview(); }
    if (!drag) return;
    if (drag.mode === 'draw' || drag.mode === 'blob') {
      var last = drag.points[drag.points.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) >= 2) {
        drag.points.push(p);
        temp.points = drag.points;
        render();
      }
    } else if (drag.mode === 'shape') {
      temp = makeShape(drag.kind, drag.start, p, e.shiftKey);
      render();
    } else if (drag.mode === 'point') {
      var pel = getEl(drag.id);
      if (pel && pel.points) { pel.points[drag.idx] = p; render(); }
    } else if (drag.mode === 'move') {
      var dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0;
      }
      drag.orig.forEach(function (o) {
        var m = clone(o.el);
        moveEl(m, dx, dy);
        els[o.idx] = m;
      });
      render();
    } else if (drag.mode === 'resize') {
      var b = drag.box;
      if (!b) return;
      var oldW = Math.max(1, b[2] - b[0]), oldH = Math.max(1, b[3] - b[1]);
      var h = drag.handle;
      var ax = h.indexOf('w') >= 0 ? b[2] : b[0];
      var ay = h.indexOf('n') >= 0 ? b[3] : b[1];
      var sx = (h.indexOf('w') >= 0 ? ax - p[0] : p[0] - ax) / oldW;
      var sy = (h.indexOf('n') >= 0 ? ay - p[1] : p[1] - ay) / oldH;
      sx = clamp(sx, 8 / oldW, 50);
      sy = clamp(sy, 8 / oldH, 50);
      drag.orig.forEach(function (o) {
        var m = clone(o.el);
        scaleEl(m, sx, sy, ax, ay);
        els[o.idx] = m;
      });
      render();
    } else if (drag.mode === 'marquee') {
      drag.cur = p;
      render();
    } else if (drag.mode === 'pan') {
      $('drawFrame').scrollLeft = drag.sl - (e.clientX - drag.x);
      $('drawFrame').scrollTop = drag.st - (e.clientY - drag.y);
    } else if (drag.mode === 'erase') {
      eraseAt(e);
    }
  });

  function endDrag() {
    if (!drag) return;
    if (drag.mode === 'draw' || drag.mode === 'blob') {
      if (drag.points.length >= 1) {
        var el;
        if (drag.mode === 'blob') {
          el = makeBlob(drag.points, +$('draw-width').value || 6, $('draw-fill').value);
        } else {
          el = Object.assign({ id: newId(), type: 'path', name: 'Pencil path', points: drag.points, smooth: true }, defaults());
        }
        if (el) {
          els.push(el);
          selectOnly(el.id);
          pushHist();
        } else {
          toast('Blob brush: কিছু আঁকা হয়নি');
        }
      }
      temp = null;
    } else if (drag.mode === 'shape') {
      if (temp) {
        var bb = bboxOf(temp);
        if (bb[2] - bb[0] < 6 && bb[3] - bb[1] < 6) {
          var end = drag.kind === 'line' ? [drag.start[0] + 140, drag.start[1]] : [drag.start[0] + 140, drag.start[1] + 110];
          temp = makeShape(drag.kind, drag.start, end);
        }
        temp.id = newId();
        els.push(temp);
        selectOnly(temp.id);
        pushHist();
      }
      temp = null;
    } else if (drag.mode === 'point' || drag.mode === 'move' || drag.mode === 'resize' || drag.mode === 'erase') {
      pushHist();
    } else if (drag.mode === 'marquee') {
      var mx1 = Math.min(drag.start[0], drag.cur[0]), my1 = Math.min(drag.start[1], drag.cur[1]);
      var mx2 = Math.max(drag.start[0], drag.cur[0]), my2 = Math.max(drag.start[1], drag.cur[1]);
      if (mx2 - mx1 > 3 || my2 - my1 > 3) {
        if (!drag.add) selIds = [];
        els.forEach(function (el) {
          if (el.visible === false) return;
          var b = bboxOf(el);
          if (b[0] <= mx2 && b[2] >= mx1 && b[1] <= my2 && b[3] >= my1 && selIds.indexOf(el.id) < 0) selIds.push(el.id);
        });
      }
    }
    drag = null;
    render();
  }
  elCanvas.addEventListener('pointerup', endDrag);
  elCanvas.addEventListener('pointercancel', endDrag);
  elCanvas.addEventListener('dblclick', function (e) {
    if (tool === 'pen') { finishPen(); return; }
    var t = e.target.closest && e.target.closest('[data-id]');
    if (!t) return;
    var el = getEl(t.dataset.id);
    if (el && el.type === 'text' && tool === 'select') {
      var v = window.prompt('Text', el.text);
      if (v !== null && v.trim()) { el.text = v; pushHist(); render(); }
    }
  });

  /* ---------------- raster mask -> path (blob brush + boolean combine) ---------------- */
  var MS = {
    1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]],
    6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]],
    11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]]
  };
  function keyPt(p) { return Math.round(p[0] * 1000) + '_' + Math.round(p[1] * 1000); }
  function traceMask(mask, w, h, scale, ox, oy) {
    var segs = [];
    function edgePt(edge, x, y, v0, v1, v2, v3) {
      var t;
      if (edge === 0) { t = (0.5 - v0) / ((v1 - v0) || 1e-9); return [x + t, y]; }
      if (edge === 1) { t = (0.5 - v1) / ((v2 - v1) || 1e-9); return [x + 1, y + t]; }
      if (edge === 2) { t = (0.5 - v3) / ((v2 - v3) || 1e-9); return [x + t, y + 1]; }
      t = (0.5 - v0) / ((v3 - v0) || 1e-9); return [x, y + t];
    }
    for (var y = 0; y < h - 1; y++) {
      for (var x = 0; x < w - 1; x++) {
        var v0 = mask[y * w + x], v1 = mask[y * w + x + 1];
        var v2 = mask[(y + 1) * w + x + 1], v3 = mask[(y + 1) * w + x];
        var c = (v0 > 0.5 ? 1 : 0) | (v1 > 0.5 ? 2 : 0) | (v2 > 0.5 ? 4 : 0) | (v3 > 0.5 ? 8 : 0);
        if (!c || c === 15) continue;
        var pairs;
        if (c === 5) {
          pairs = (v0 + v1 + v2 + v3) / 4 > 0.5 ? [[2, 3], [0, 1]] : [[3, 0], [1, 2]];
        } else if (c === 10) {
          pairs = (v0 + v1 + v2 + v3) / 4 > 0.5 ? [[0, 3], [2, 1]] : [[0, 1], [2, 3]];
        } else {
          pairs = MS[c];
        }
        pairs.forEach(function (pair) {
          segs.push([edgePt(pair[0], x, y, v0, v1, v2, v3), edgePt(pair[1], x, y, v0, v1, v2, v3)]);
        });
      }
    }
    var byStart = {};
    segs.forEach(function (s, i) {
      var k = keyPt(s[0]);
      (byStart[k] = byStart[k] || []).push(i);
    });
    var used = {}, loops = [];
    for (var i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      var startKey = keyPt(segs[i][0]);
      var loop = [segs[i][0]];
      var cur = segs[i][1];
      var guard = 0;
      while (guard++ < segs.length + 4) {
        loop.push(cur);
        if (keyPt(cur) === startKey) break;
        var cands = byStart[keyPt(cur)];
        var next = -1;
        if (cands) {
          for (var j = 0; j < cands.length; j++) if (!used[cands[j]]) { next = cands[j]; break; }
        }
        if (next < 0) break;
        used[next] = true;
        cur = segs[next][1];
      }
      if (loop.length >= 4) {
        loops.push(loop.map(function (p) { return [ox + p[0] / scale, oy + p[1] / scale]; }));
      }
    }
    return loops;
  }
  function segDist(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var len2 = dx * dx + dy * dy;
    if (!len2) return Math.hypot(p[0] - a[0], p[1] - a[1]);
    var t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2, 0, 1);
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }
  function dp(pts, eps) {
    if (pts.length < 3) return pts;
    var dmax = 0, idx = 0;
    var a = pts[0], b = pts[pts.length - 1];
    for (var i = 1; i < pts.length - 1; i++) {
      var d = segDist(pts[i], a, b);
      if (d > dmax) { dmax = d; idx = i; }
    }
    if (dmax > eps) {
      var left = dp(pts.slice(0, idx + 1), eps);
      var right = dp(pts.slice(idx), eps);
      return left.slice(0, -1).concat(right);
    }
    return [a, b];
  }
  function simplifyLoop(loop, eps) {
    var pts = loop.slice();
    if (pts.length > 2 && dist(pts[0], pts[pts.length - 1]) < 0.5) pts.pop();
    if (pts.length < 4) return pts;
    var far = 0, fd = -1;
    for (var i = 1; i < pts.length; i++) {
      var d = (pts[i][0] - pts[0][0]) * (pts[i][0] - pts[0][0]) + (pts[i][1] - pts[0][1]) * (pts[i][1] - pts[0][1]);
      if (d > fd) { fd = d; far = i; }
    }
    var a = dp(pts.slice(0, far + 1), eps);
    var b = dp(pts.slice(far).concat([pts[0]]), eps);
    return a.slice(0, -1).concat(b.slice(0, -1)).map(function (p) {
      return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
    });
  }
  function loopArea(loop) {
    var s = 0;
    for (var i = 0; i < loop.length; i++) {
      var j = (i + 1) % loop.length;
      s += loop[i][0] * loop[j][1] - loop[j][0] * loop[i][1];
    }
    return Math.abs(s) / 2;
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawElMask(ctx, el) {
    if (el.type === 'path') {
      var p2 = new Path2D(pathD(el));
      if (el.closed) ctx.fill(p2);
      else { ctx.lineWidth = el.sw; ctx.stroke(p2); }
    } else if (el.type === 'rect') {
      roundRectPath(ctx, el.x, el.y, el.w, el.h, el.rx || 0);
      ctx.fill();
    } else if (el.type === 'ellipse') {
      ctx.beginPath(); ctx.ellipse(el.cx, el.cy, el.rx, el.ry, 0, 0, Math.PI * 2); ctx.fill();
    } else if (el.type === 'polygon') {
      ctx.beginPath();
      el.pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath(); ctx.fill();
    } else if (el.type === 'line') {
      ctx.lineWidth = el.sw;
      ctx.beginPath(); ctx.moveTo(el.x1, el.y1); ctx.lineTo(el.x2, el.y2); ctx.stroke();
    } else if (el.type === 'text') {
      ctx.font = '700 ' + (el.fs || 44) + 'px ' + FONT;
      ctx.fillText(el.text, el.x, el.y);
    }
  }
  function maskCanvas(rx, ry, rw, rh, S) {
    var w = Math.max(1, Math.ceil(rw * S)), h = Math.max(1, Math.ceil(rh * S));
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.scale(S, S);
    ctx.translate(-rx, -ry);
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    return { cv: cv, ctx: ctx, w: w, h: h };
  }
  function readMask(cv) {
    var img = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    var data = new Float32Array(cv.width * cv.height);
    for (var i = 0; i < data.length; i++) data[i] = img[i * 4 + 3] / 255;
    return data;
  }
  function makeBlob(points, sw, fill) {
    var xs = points.map(function (p) { return p[0]; }), ys = points.map(function (p) { return p[1]; });
    var pad = sw / 2 + 6;
    var rx = Math.min.apply(null, xs) - pad, ry = Math.min.apply(null, ys) - pad;
    var rw = Math.max.apply(null, xs) - Math.min.apply(null, xs) + pad * 2;
    var rh = Math.max.apply(null, ys) - Math.min.apply(null, ys) + pad * 2;
    var S = 2;
    if (rw * rh * S * S > 24e6) S = 1;
    var mc = maskCanvas(rx, ry, rw, rh, S);
    mc.ctx.lineWidth = sw;
    mc.ctx.lineCap = 'round';
    mc.ctx.lineJoin = 'round';
    if (points.length === 1) {
      mc.ctx.beginPath();
      mc.ctx.arc(points[0][0], points[0][1], sw / 2, 0, Math.PI * 2);
      mc.ctx.fill();
    } else {
      mc.ctx.beginPath();
      points.forEach(function (p, i) { if (i) mc.ctx.lineTo(p[0], p[1]); else mc.ctx.moveTo(p[0], p[1]); });
      mc.ctx.stroke();
    }
    var mask = readMask(mc.cv);
    var loops = traceMask(mask, mc.w, mc.h, S, rx, ry)
      .map(function (loop) { return simplifyLoop(loop, 0.9); })
      .filter(function (loop) { return loop.length >= 3 && loopArea(loop) > 3; });
    if (!loops.length) return null;
    return { id: newId(), type: 'path', name: 'Blob', loops: loops, closed: true, smooth: false, fill: fill, stroke: 'none', sw: 1, visible: true };
  }
  function combine(op) {
    var selected = selIds.map(getEl).filter(Boolean);
    if (selected.length < 2) { toast('Shift+click দিয়ে ২+ shape select করুন'); return; }
    var drawable = selected.filter(function (el) { return el.type !== 'import'; });
    if (drawable.length < 2) { toast('Imported SVG combine করা যায় না'); return; }
    var b = null;
    drawable.forEach(function (el) {
      var e = bboxOf(el);
      b = b ? [Math.min(b[0], e[0]), Math.min(b[1], e[1]), Math.max(b[2], e[2]), Math.max(b[3], e[3])] : e;
    });
    var pad = 10;
    var rx = Math.floor(b[0] - pad), ry = Math.floor(b[1] - pad);
    var rw = Math.ceil(b[2] - b[0] + pad * 2), rh = Math.ceil(b[3] - b[1] + pad * 2);
    if (rw <= 0 || rh <= 0) return;
    var S = 2;
    if (rw * rh * S * S * drawable.length > 200e6) S = 1;
    var masks = drawable.map(function (el) {
      var mc = maskCanvas(rx, ry, rw, rh, S);
      drawElMask(mc.ctx, el);
      return { data: readMask(mc.cv), w: mc.w, h: mc.h };
    });
    var w = masks[0].w, h = masks[0].h;
    var res = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) {
      var a = masks[0].data[i];
      for (var m = 1; m < masks.length; m++) {
        var c = masks[m].data[i];
        if (op === 'union') a = Math.max(a, c);
        else if (op === 'intersect') a = Math.min(a, c);
        else if (op === 'subtract') a = Math.max(0, a - c);
        else a = Math.abs(a - c);
      }
      res[i] = a;
    }
    var loops = traceMask(res, w, h, S, rx, ry)
      .map(function (loop) { return simplifyLoop(loop, 0.9); })
      .filter(function (loop) { return loop.length >= 3 && loopArea(loop) > 4; });
    if (!loops.length) { toast('Result empty — কিছুই বাকি নাই'); return; }
    var color = drawable[0].fill && drawable[0].fill !== 'none' ? drawable[0].fill : drawable[0].stroke;
    var topIdx = -1, removeIds = {};
    drawable.forEach(function (el) {
      var idx = els.indexOf(el);
      topIdx = Math.max(topIdx, idx);
      removeIds[el.id] = true;
    });
    var before = 0;
    for (var k = 0; k < topIdx; k++) if (removeIds[els[k].id]) before++;
    els = els.filter(function (el) { return !removeIds[el.id]; });
    var insertAt = clamp(topIdx - before, 0, els.length);
    var newEl = {
      id: newId(), type: 'path', name: 'Combined', loops: loops, closed: true, smooth: false,
      fill: color, stroke: 'none', sw: 1, visible: true
    };
    els.splice(insertAt, 0, newEl);
    selectOnly(newEl.id);
    pushHist(); render();
    toast(op + ' → ' + loops.length + ' contour(s)');
  }

  /* ---------------- controls ---------------- */
  ['draw-grid', 'draw-snap'].forEach(function (id) {
    $(id).addEventListener('change', function () { render(); });
  });
  $('draw-width').addEventListener('input', function (e) {
    $('draw-width-out').textContent = e.target.value;
    selIds.forEach(function (id) { var el = getEl(id); if (el) el.sw = +e.target.value; });
    if (selIds.length) render();
  });
  $('draw-width').addEventListener('change', function () { if (selIds.length) pushHist(); });
  [['draw-stroke', 'stroke'], ['draw-fill', 'fill']].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function (e) {
      selIds.forEach(function (id) { var el = getEl(id); if (el) el[pair[1]] = e.target.value; });
      if (selIds.length) render();
    });
    $(pair[0]).addEventListener('change', function () { if (selIds.length) pushHist(); });
  });
  $('drawUndoBtn').addEventListener('click', undo);
  $('drawRedoBtn').addEventListener('click', redo);
  $('drawDupBtn').addEventListener('click', duplicate);
  $('drawDelBtn').addEventListener('click', delSel);
  $('drawClearBtn').addEventListener('click', function () {
    if (!els.length) return;
    els = []; clearSel(); pushHist(); render();
  });
  [['drawFrontBtn', 'front'], ['drawForwardBtn', 'forward'], ['drawBackwardBtn', 'backward'], ['drawBackBtn', 'back']].forEach(function (p) {
    $(p[0]).addEventListener('click', function () { arrange(p[1]); });
  });
  [['drawUnionBtn', 'union'], ['drawIntersectBtn', 'intersect'], ['drawSubtractBtn', 'subtract'], ['drawExcludeBtn', 'exclude']].forEach(function (p) {
    $(p[0]).addEventListener('click', function () { combine(p[1]); });
  });
  $('drawTraceBtn').addEventListener('click', function () { $('tabbtn-trace').click(); });
  $('drawImportBtn').addEventListener('click', function () { $('drawImportFile').click(); });
  $('drawImportFile').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (txt) {
      try {
        var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
        var root = doc.documentElement;
        if (root.tagName.toLowerCase() !== 'svg') throw new Error('not svg');
        var vb = (root.getAttribute('viewBox') || '').split(/\s+/).map(Number);
        var markup = Array.prototype.map.call(root.childNodes, function (n) { return new XMLSerializer().serializeToString(n); }).join('');
        var el = { id: newId(), type: 'import', name: 'Imported SVG', markup: markup, dx: 60, dy: 60, sc: 1, visible: true, stroke: '#000000', fill: '#000000', sw: 1 };
        els.push(el);
        selectOnly(el.id);
        pushHist(); render();
        if (vb.length === 4) toast('Imported SVG (viewBox ' + vb[2] + '×' + vb[3] + ')');
      } catch (err) {
        toast('Invalid SVG file');
      }
    });
    e.target.value = '';
  });

  /* zoom */
  function applyZoom() {
    $('drawFrame').style.width = zoom + '%';
    $('drawZoomLabel').textContent = zoom + '%';
  }
  $('drawZoomIn').addEventListener('click', function () { zoom = Math.min(300, zoom + 25); applyZoom(); });
  $('drawZoomOut').addEventListener('click', function () { zoom = Math.max(25, zoom - 25); applyZoom(); });
  $('drawFitBtn').addEventListener('click', function () { zoom = 100; applyZoom(); });

  /* ---------------- export ---------------- */
  function exportSvg() {
    var inner = '';
    if ($('draw-bg').checked) inner += '<rect width="' + DW + '" height="' + DH + '" fill="#101828"/>';
    if ($('draw-anim').checked) {
      inner += '<style>.draw{stroke-dasharray:100;stroke-dashoffset:100;animation:drawIn 1.8s ease forwards}@keyframes drawIn{to{stroke-dashoffset:0}}</style>';
    }
    inner += els.filter(function (e) { return e.visible !== false; }).map(function (e) { return elToSvg(e, true); }).join('');
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + DW + '" height="' + DH +
      '" viewBox="0 0 ' + DW + ' ' + DH + '" role="img"><title>SVG Studio drawing</title>' + inner + '</svg>';
  }
  $('drawDlSvgBtn').addEventListener('click', function () {
    downloadBlob(new Blob([exportSvg()], { type: 'image/svg+xml' }), 'drawing.svg');
  });
  $('drawDlPngBtn').addEventListener('click', function () {
    var outW = DW * 2, outH = DH * 2;
    var url = URL.createObjectURL(new Blob([svgSized(exportSvg(), outW, outH)], { type: 'image/svg+xml;charset=utf-8' }));
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = outW; cv.height = outH;
      cv.getContext('2d').drawImage(img, 0, 0, outW, outH);
      URL.revokeObjectURL(url);
      cv.toBlob(function (png) { if (png) downloadBlob(png, 'drawing.png'); }, 'image/png');
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast('PNG export failed'); };
    img.src = url;
  });
  function copyText(txt, msg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(msg); } catch (e) { toast('Copy failed'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(msg); }, fallback);
    } else fallback();
  }
  $('drawShareBtn').addEventListener('click', function () { copyText(exportSvg(), 'SVG code copied'); });
  $('drawCopyBtn').addEventListener('click', function () {
    if (!selIds.length) { toast('আগে shape select করুন'); return; }
    var inner = els.filter(function (el) { return selIds.indexOf(el.id) >= 0; }).map(function (el) { return elToSvg(el, false); }).join('');
    copyText('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + DW + ' ' + DH + '">' + inner + '</svg>', 'Selection copied as SVG');
    clipboard = selIds.map(function (id) { var el = getEl(id); return el ? clone(el) : null; }).filter(Boolean);
  });

  /* ---------------- gallery ---------------- */
  var GKEY = 'svgStudioGalleryV1';
  function loadGallery() {
    try { return JSON.parse(localStorage.getItem(GKEY)) || []; } catch (e) { return []; }
  }
  function thumbSvg(entry) {
    var inner = entry.els.filter(function (e) { return e.visible !== false; }).map(function (e) { return elToSvg(e, false); }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 ' + (entry.dw || 960) + ' ' + (entry.dh || 640) + '"><rect width="100%" height="100%" fill="#0b1120"/>' + inner + '</svg>';
  }
  function renderGallery() {
    var wrap = $('drawGallery');
    var items = loadGallery();
    wrap.innerHTML = '';
    if (!items.length) { wrap.innerHTML = '<p class="hint">Kono saved drawing nai।</p>'; return; }
    items.forEach(function (entry, i) {
      var row = document.createElement('div');
      row.className = 'gallery-item';
      var img = document.createElement('img');
      img.alt = '';
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(thumbSvg(entry));
      var name = document.createElement('span');
      name.className = 'g-name';
      name.textContent = entry.name;
      var load = document.createElement('button');
      load.type = 'button'; load.textContent = 'Load'; load.dataset.act = 'load'; load.dataset.i = i;
      var del = document.createElement('button');
      del.type = 'button'; del.textContent = '×'; del.dataset.act = 'del'; del.dataset.i = i;
      row.appendChild(img); row.appendChild(name); row.appendChild(load); row.appendChild(del);
      wrap.appendChild(row);
    });
  }
  $('drawSaveGalleryBtn').addEventListener('click', function () {
    if (!els.length) { toast('আগে কিছু আঁকুন'); return; }
    var name = $('drawGalleryName').value.trim() || 'Drawing ' + new Date().toLocaleDateString();
    var items = loadGallery();
    items.unshift({ name: name, els: clone(els), dw: DW, dh: DH, date: Date.now() });
    if (items.length > 20) items.pop();
    try { localStorage.setItem(GKEY, JSON.stringify(items)); } catch (e) { toast('Storage full'); return; }
    $('drawGalleryName').value = '';
    renderGallery();
    toast('Saved to gallery');
  });
  $('drawGallery').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var items = loadGallery();
    var i = +b.dataset.i;
    var entry = items[i];
    if (!entry) return;
    if (b.dataset.act === 'load') {
      els = clone(entry.els);
      DW = entry.dw || DW; DH = entry.dh || DH;
      $('draw-art-w').value = DW; $('draw-art-h').value = DH;
      els.forEach(function (el) { el.id = newId(); });
      selIds = []; editId = null;
      hist = []; histIdx = -1; pushHist();
      updateViewBox(); renderRulers(); render();
      toast('Loaded: ' + entry.name);
    } else if (b.dataset.act === 'del') {
      items.splice(i, 1);
      localStorage.setItem(GKEY, JSON.stringify(items));
      renderGallery();
    }
  });

  /* ---------------- rulers + guides ---------------- */
  function renderRulers() {
    var h = $('drawRulerH'), v = $('drawRulerV');
    var step = DW > 2000 ? 200 : 100;
    h.innerHTML = ''; v.innerHTML = '';
    for (var x = 0; x <= DW; x += step) {
      var t = document.createElement('span');
      t.className = 'tick';
      t.style.left = (x / DW * 100) + '%';
      t.textContent = x;
      h.appendChild(t);
    }
    for (var y = 0; y <= DH; y += step) {
      var t2 = document.createElement('span');
      t2.className = 'tick';
      t2.style.top = (y / DH * 100) + '%';
      t2.textContent = y;
      v.appendChild(t2);
    }
  }
  function renderGuides() {
    var wrap = $('drawGuides');
    wrap.innerHTML = '';
    guides.forEach(function (g) {
      var d = document.createElement('div');
      d.className = g.axis === 'h' ? 'draw-guide-h' : 'draw-guide-v';
      if (g.axis === 'h') d.style.top = (g.pos / DH * 100) + '%';
      else d.style.left = (g.pos / DW * 100) + '%';
      d.title = 'Drag to move · double-click to delete';
      d.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var board = $('drawBoard').getBoundingClientRect();
        function move(ev) {
          if (g.axis === 'h') {
            g.pos = clamp((ev.clientY - board.top) / board.height * DH, 0, DH);
            d.style.top = (g.pos / DH * 100) + '%';
          } else {
            g.pos = clamp((ev.clientX - board.left) / board.width * DW, 0, DW);
            d.style.left = (g.pos / DW * 100) + '%';
          }
        }
        function up() {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          if (g.pos < 1 || g.pos > (g.axis === 'h' ? DH : DW) - 1) {
            guides.splice(guides.indexOf(g), 1);
            renderGuides();
          }
        }
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
      });
      d.addEventListener('dblclick', function (e) {
        e.preventDefault();
        guides.splice(guides.indexOf(g), 1);
        renderGuides();
      });
      wrap.appendChild(d);
    });
  }
  function bindRuler(el, axis) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var board = $('drawBoard').getBoundingClientRect();
      var g = { axis: axis, pos: 0 };
      function posFrom(ev) {
        return axis === 'h'
          ? clamp((ev.clientY - board.top) / board.height * DH, 0, DH)
          : clamp((ev.clientX - board.left) / board.width * DW, 0, DW);
      }
      g.pos = posFrom(e);
      guides.push(g);
      renderGuides();
      function move(ev) { g.pos = posFrom(ev); renderGuides(); }
      function up() {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
      }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
  }
  bindRuler($('drawRulerH'), 'h');
  bindRuler($('drawRulerV'), 'v');

  /* ---------------- artboard + grid ---------------- */
  function updateViewBox() {
    elCanvas.setAttribute('viewBox', '0 0 ' + DW + ' ' + DH);
  }
  $('draw-art-w').addEventListener('change', function () {
    DW = clamp(+this.value || 960, 100, 4000);
    this.value = DW;
    updateViewBox(); renderRulers(); renderGuides(); render();
  });
  $('draw-art-h').addEventListener('change', function () {
    DH = clamp(+this.value || 640, 100, 4000);
    this.value = DH;
    updateViewBox(); renderRulers(); renderGuides(); render();
  });
  $('draw-grid-size').addEventListener('change', function () {
    GRID = clamp(+this.value || 40, 5, 200);
    this.value = GRID;
    render();
  });

  /* ---------------- command palette ---------------- */
  var COMMANDS = [], filtered = [], cmdIndex = 0;
  function drawCmd(name, hint, fn) {
    return {
      name: name, hint: hint || '',
      run: function () {
        var t = $('tabbtn-draw');
        if (t && t.getAttribute('aria-selected') !== 'true') t.click();
        fn();
      }
    };
  }
  function buildCommands() {
    COMMANDS = [
      drawCmd('Select tool', 'V', function () { setTool('select'); }),
      drawCmd('Edit points tool', 'A', function () { setTool('edit'); }),
      drawCmd('Pencil tool', 'B', function () { setTool('pencil'); }),
      drawCmd('Blob brush', 'Shift+B', function () { setTool('blob'); }),
      drawCmd('Pen tool', 'P', function () { setTool('pen'); }),
      drawCmd('Rectangle', 'R', function () { setTool('rect'); }),
      drawCmd('Rounded rectangle', '', function () { setTool('rrect'); }),
      drawCmd('Circle', 'C', function () { setTool('circle'); }),
      drawCmd('Ellipse', 'O', function () { setTool('ellipse'); }),
      drawCmd('Polygon', 'G', function () { setTool('polygon'); }),
      drawCmd('Star', 'S', function () { setTool('star'); }),
      drawCmd('Triangle', 'Y', function () { setTool('triangle'); }),
      drawCmd('Line', 'L', function () { setTool('line'); }),
      drawCmd('Text', 'T', function () { setTool('text'); }),
      drawCmd('Eraser', 'E', function () { setTool('eraser'); }),
      drawCmd('Hand (pan)', 'H', function () { setTool('hand'); }),
      drawCmd('Undo', 'Ctrl+Z', undo),
      drawCmd('Redo', 'Ctrl+Y', redo),
      drawCmd('Duplicate selection', 'Ctrl+D', duplicate),
      drawCmd('Delete selection', 'Del', delSel),
      drawCmd('Union', '', function () { combine('union'); }),
      drawCmd('Intersect', '', function () { combine('intersect'); }),
      drawCmd('Subtract', '', function () { combine('subtract'); }),
      drawCmd('Exclude', '', function () { combine('exclude'); }),
      drawCmd('Bring to front', '', function () { arrange('front'); }),
      drawCmd('Bring forward', '', function () { arrange('forward'); }),
      drawCmd('Send backward', '', function () { arrange('backward'); }),
      drawCmd('Send to back', '', function () { arrange('back'); }),
      drawCmd('Download SVG', 'Ctrl+S', function () { $('drawDlSvgBtn').click(); }),
      drawCmd('Download PNG', '', function () { $('drawDlPngBtn').click(); }),
      drawCmd('Save drawing to gallery', '', function () { $('drawSaveGalleryBtn').click(); }),
      drawCmd('Toggle grid', '', function () { $('draw-grid').checked = !$('draw-grid').checked; render(); }),
      drawCmd('Toggle snap', '', function () { $('draw-snap').checked = !$('draw-snap').checked; }),
      { name: 'Go to Banner Studio', hint: '', run: function () { $('tabbtn-banner').click(); } },
      { name: 'Go to Trace-On', hint: '', run: function () { $('tabbtn-trace').click(); } },
      { name: 'Go to Logo Maker', hint: '', run: function () { $('tabbtn-logo').click(); } },
      { name: 'Go to Draw Studio', hint: '', run: function () { $('tabbtn-draw').click(); } },
      { name: 'Go to Audit', hint: '', run: function () { $('tabbtn-audit').click(); } }
    ];
  }
  function markActive() {
    Array.prototype.forEach.call($('cmdList').children, function (li, i) {
      li.classList.toggle('is-active', i === cmdIndex);
    });
  }
  function filterCommands() {
    var q = $('cmdInput').value.toLowerCase().trim();
    filtered = COMMANDS.filter(function (c) {
      return !q || c.name.toLowerCase().indexOf(q) >= 0 || (c.hint && c.hint.toLowerCase().indexOf(q) >= 0);
    });
    cmdIndex = 0;
    var list = $('cmdList');
    list.innerHTML = '';
    filtered.forEach(function (c, i) {
      var li = document.createElement('li');
      var n = document.createElement('span');
      n.textContent = c.name;
      var h = document.createElement('span');
      h.className = 'cmd-hint';
      h.textContent = c.hint || '';
      li.appendChild(n); li.appendChild(h);
      if (i === 0) li.className = 'is-active';
      li.addEventListener('mouseenter', function () { cmdIndex = i; markActive(); });
      li.addEventListener('click', function () { runCommand(i); });
      list.appendChild(li);
    });
  }
  function runCommand(i) {
    var c = filtered[i];
    if (!c) return;
    closePalette();
    c.run();
  }
  function openPalette() {
    $('cmdPalette').hidden = false;
    $('cmdInput').value = '';
    filterCommands();
    $('cmdInput').focus();
  }
  function closePalette() { $('cmdPalette').hidden = true; }
  $('cmdInput').addEventListener('input', filterCommands);
  $('cmdInput').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cmdIndex = Math.min(filtered.length - 1, cmdIndex + 1);
      markActive();
      var active = $('cmdList').children[cmdIndex];
      if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      cmdIndex = Math.max(0, cmdIndex - 1);
      markActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(cmdIndex);
    } else if (e.key === 'Escape') {
      closePalette();
    }
  });
  $('cmdPalette').addEventListener('pointerdown', function (e) {
    if (e.target === $('cmdPalette')) closePalette();
  });

  /* ---------------- keyboard ---------------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    var k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'k') {
      e.preventDefault();
      openPalette();
      return;
    }
    if (typing) return;
    if (e.key === ' ' || e.code === 'Space') {
      spaceHeld = true;
      if (activeDraw()) {
        e.preventDefault();
        elCanvas.style.cursor = 'grab';
      }
      return;
    }
    if (!activeDraw()) return;
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); duplicate(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'c') { $('drawCopyBtn').click(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'v') {
      if (clipboard && clipboard.length) {
        e.preventDefault();
        var pasted = clipboard.map(function (src) {
          var c = clone(src);
          c.id = newId();
          moveEl(c, 24, 24);
          return c;
        });
        els = els.concat(pasted);
        selIds = pasted.map(function (c) { return c.id; });
        pushHist(); render();
      }
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(); return; }
    if (e.key === 'Enter' && tool === 'pen') { finishPen(); return; }
    if (e.key === 'Escape') {
      penPts = null; penHover = null; temp = null; drag = null; clearSel();
      render();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'b') { setTool(e.shiftKey ? 'blob' : 'pencil'); return; }
    var map = {
      v: 'select', a: 'edit', p: 'pen', r: 'rect', o: 'ellipse', c: 'circle',
      t: 'text', e: 'eraser', h: 'hand', l: 'line', g: 'polygon', s: 'star', y: 'triangle'
    };
    if (map[k]) setTool(map[k]);
  });
  document.addEventListener('keyup', function (e) {
    if (e.key === ' ' || e.code === 'Space') {
      spaceHeld = false;
      elCanvas.style.cursor = tool === 'hand' ? 'grab' : (tool === 'select' || tool === 'edit') ? 'default' : 'crosshair';
    }
  });

  /* ---------------- init ---------------- */
  updateViewBox();
  renderRulers();
  renderGuides();
  renderGallery();
  buildCommands();
  $('draw-width-out').textContent = $('draw-width').value;
  applyZoom();
  pushHist();
  render();
})();
