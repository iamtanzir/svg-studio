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
  function elToSvg(el, forExport, anim) {
    var common = 'data-id="' + el.id + '"';
    if (el.type === 'path') {
      var cls = (forExport && $('draw-anim').checked && !el.closed) ? ' class="draw" pathLength="100"' : '';
      var fill = el.closed ? el.fill : 'none';
      var dattr = '';
      if (anim && anim.draw !== undefined) {
        dattr = ' pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + Math.round((1 - Math.max(0, Math.min(1, anim.draw))) * 100) + '"';
      }
      return '<path' + cls + ' ' + common + ' d="' + pathD(el) + '" fill="' + fill + '" fill-rule="evenodd" stroke="' +
        el.stroke + '" stroke-width="' + el.sw + '" stroke-linecap="round" stroke-linejoin="round"' + dattr + '/>';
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
      return [el.dx, el.dy, el.dx + (el.iw || 240) * sc, el.dy + (el.ih || 180) * sc];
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
  /* ---------------- per-layer 3D transforms (shared scene space) ----------------
     Each layer can opt into 3D (cube toggle) with its own Rotate X/Y/Z + Z
     depth; all 3D layers share one scene space (Scene Rotate X/Y), so
     off-setting layers builds real objects (cube/extrude demos). Renders as
     a baked SVG matrix per layer — export needs no library or runtime. */
  var sceneRX = 0, sceneRY = 0, sceneSpeed = 45, sceneSpin = false, sceneRaf = null, sceneLast = 0;
  function rotMat3(rx, ry, rz) {
    var ax = rx * Math.PI / 180, ay = ry * Math.PI / 180, az = rz * Math.PI / 180;
    var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    return [
      cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
      sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
      -sy, cy * sx, cy * cx
    ];
  }
  function applyMat3(m, v) {
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
    ];
  }
  function mulMat3(a, b) {
    var o = new Array(9);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
      o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    }
    return o;
  }
  function layerMatrixInfo(el) {
    if ((!el.d3 || !el.d3.on) && !el.extrude) return null;
    var d = el.d3 || {};
    var b = bboxOf(el), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var L = rotMat3(d.rx || 0, d.ry || 0, d.rz || 0);
    var S = rotMat3(sceneRX, sceneRY, 0);
    var M = mulMat3(S, L);
    var ox = DW / 2, oy = DH / 2;
    var offRel = [cx - ox + (d.ox || 0), cy - oy + (d.oy || 0), d.z || 0];
    var cw = applyMat3(S, offRel);
    var sc = 1400 / Math.max(200, 1400 - cw[2]);
    var a = M[0] * sc, bb = M[3] * sc, c = M[1] * sc, dd = M[4] * sc;
    var pcx = cw[0] * sc + ox, pcy = cw[1] * sc + oy;
    return {
      matrix: [a, bb, c, dd, pcx - (a * cx + c * cy), pcy - (bb * cx + dd * cy)],
      depthZ: cw[2], cx: cx, cy: cy
    };
  }
  function applyAffine(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function n3(v) { return Math.round(v * 1000) / 1000; }
  function wrap3d(el, markup) {
    var info = layerMatrixInfo(el);
    if (!info) return markup;
    var m = info.matrix.map(n3).join(' ');
    return '<g transform="matrix(' + m + ')">' + markup + '</g>';
  }
  function orderedEls(list) {
    var arr = (list || els).slice();
    if (!els.some(function (e) { return (e.d3 && e.d3.on) || e.extrude; })) return arr;
    return arr.map(function (e, i) {
      var info = layerMatrixInfo(e);
      return { e: e, i: i, z: info ? info.depthZ : 0 };
    }).sort(function (p, q) { return (p.z - q.z) || (p.i - q.i); }).map(function (o) { return o.e; });
  }

  /* ---------------- timeline keyframe evaluation ---------------- */
  function easeVal(name, p) {
    if (name === 'in') return p * p;
    if (name === 'out') return 1 - (1 - p) * (1 - p);
    if (name === 'inout') return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    return p;
  }
  function evalKeys(ks, t, def) {
    if (!ks || !ks.length) return def;
    var arr = ks.slice().sort(function (a, b) { return a.t - b.t; });
    if (t <= arr[0].t) return arr[0].v;
    var last = arr[arr.length - 1];
    if (t >= last.t) return last.v;
    for (var i = 0; i < arr.length - 1; i++) {
      var a = arr[i], b = arr[i + 1];
      if (t >= a.t && t <= b.t) {
        var p = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
        return a.v + (b.v - a.v) * easeVal(b.ease || 'linear', p);
      }
    }
    return last.v;
  }
  function animAt(el, t) {
    if (!el || !el.keys) return null;
    var out = {}, has = false;
    ['opacity', 'scale', 'tx', 'ty', 'rot', 'draw'].forEach(function (k) {
      var ks = el.keys[k];
      if (ks && ks.length) { out[k] = evalKeys(ks, t, undefined); has = true; }
    });
    return has ? out : null;
  }
  function wrapAnim(el, markup, av) {
    if (!av) return markup;
    var b = bboxOf(el), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var tr = '', tx = av.tx || 0, ty = av.ty || 0;
    if (tx || ty) tr += 'translate(' + n3(tx) + ' ' + n3(ty) + ') ';
    if (av.rot) tr += 'rotate(' + n3(av.rot) + ' ' + n3(cx) + ' ' + n3(cy) + ') ';
    if (av.scale !== undefined && av.scale !== 1) {
      tr += 'translate(' + n3(cx) + ' ' + n3(cy) + ') scale(' + n3(av.scale) + ') translate(' + n3(-cx) + ' ' + n3(-cy) + ') ';
    }
    tr = tr.replace(/\s+$/, '');
    var attrs = '';
    if (tr) attrs += ' transform="' + tr + '"';
    if (av.opacity !== undefined) attrs += ' opacity="' + n3(Math.max(0, Math.min(1, av.opacity))) + '"';
    if (!attrs) return markup;
    return '<g' + attrs + '>' + markup + '</g>';
  }
  function projectedShapeMarkup(el) {
    var outline = outlineOf(el);
    if (!outline) return null;
    var fill = el.fill && el.fill !== 'none' ? el.fill : 'none';
    var hasStroke = el.stroke && el.stroke !== 'none';
    if (fill === 'none' && !hasStroke) return null;
    var d3 = el.d3 || {};
    var b = bboxOf(el), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var L = rotMat3(d3.rx || 0, d3.ry || 0, d3.rz || 0);
    var S = rotMat3(sceneRX, sceneRY, 0);
    var ox = DW / 2, oy = DH / 2;
    var off = [cx - ox + (d3.ox || 0), cy - oy + (d3.oy || 0), d3.z || 0];
    var pts = outline.map(function (p) {
      var r1 = applyMat3(L, [p[0] - cx, p[1] - cy, 0]);
      var w = applyMat3(S, [r1[0] + off[0], r1[1] + off[1], r1[2] + off[2]]);
      var sc = 1400 / Math.max(200, 1400 - w[2]);
      return Math.round((w[0] * sc + ox) * 10) / 10 + ',' + Math.round((w[1] * sc + oy) * 10) / 10;
    }).join(' ');
    var stroke = hasStroke ? ' stroke="' + el.stroke + '" stroke-width="' + (el.sw || 1) + '" stroke-linejoin="round"' : '';
    return '<polygon data-id="' + el.id + '" points="' + pts + '" fill="' + fill + '"' + stroke + '/>';
  }
  function iconExtras(el, markup) {
    var out = markup;
    if (el.iconStroke) {
      out = '<g stroke="' + el.iconStroke.color + '" stroke-width="' + el.iconStroke.width + '">' + out + '</g>';
    }
    if (el.iconBg) {
      var b = bboxOf(el);
      var shp;
      if (el.iconBg.shape === 'circle') {
        shp = '<ellipse cx="' + n3((b[0] + b[2]) / 2) + '" cy="' + n3((b[1] + b[3]) / 2) + '" rx="' + n3((b[2] - b[0]) / 2) + '" ry="' + n3((b[3] - b[1]) / 2) + '" fill="' + el.iconBg.color + '"/>';
      } else {
        shp = '<rect x="' + n3(b[0]) + '" y="' + n3(b[1]) + '" width="' + n3(b[2] - b[0]) + '" height="' + n3(b[3] - b[1]) + '" rx="' + (el.iconBg.shape === 'rounded' ? n3(Math.min(b[2] - b[0], b[3] - b[1]) * 0.18) : 0) + '" fill="' + el.iconBg.color + '"/>';
      }
      out = shp + out;
    }
    if (el.iconText && el.iconText.text) {
      var b2 = bboxOf(el);
      out += '<text x="' + n3((b2[0] + b2[2]) / 2) + '" y="' + n3(b2[3] + el.iconText.size * 1.15) + '" text-anchor="middle" font-family="' + FONT + '" font-size="' + el.iconText.size + '" font-weight="700" fill="' + el.iconText.color + '" style="pointer-events:none">' + escapeXml(el.iconText.text) + '</text>';
    }
    return out;
  }
  function layerSvg(el, forExport, atTime) {
    var av = (atTime !== undefined && el.keys) ? animAt(el, atTime) : null;
    if (el.extrude) {
      var em = extrudeMarkup(el);
      if (!em) em = '<g data-id="' + el.id + '"></g>';
      return wrapAnim(el, iconExtras(el, em), av);
    }
    var markup;
    if (el.d3 && el.d3.on && (el.type === 'rect' || el.type === 'ellipse' || el.type === 'polygon')) {
      /* Per-point perspective: shared edges of assembled objects (cube
         faces) project identically, so assemblies stay watertight. */
      markup = projectedShapeMarkup(el) || elToSvg(el, forExport, av);
      return wrapAnim(el, iconExtras(el, markup), av);
    }
    markup = elToSvg(el, forExport, av);
    markup = wrapAnim(el, iconExtras(el, markup), av);
    return wrap3d(el, markup);
  }

  /* ---------------- SVG -> 3D extrude ---------------- */
  function shadeHex(hex, f) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    function cc(v) { return Math.max(0, Math.min(255, Math.round(v * f))); }
    return 'rgb(' + cc((n >> 16) & 255) + ',' + cc((n >> 8) & 255) + ',' + cc(n & 255) + ')';
  }
  function roundedRectPts(x, y, w, h, r, seg) {
    if (r <= 0.01) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    var pts = [], cd = [
      [x + w - r, y + r, -Math.PI / 2],
      [x + w - r, y + h - r, 0],
      [x + r, y + h - r, Math.PI / 2],
      [x + r, y + r, Math.PI]
    ];
    cd.forEach(function (c) {
      for (var i = 0; i <= seg; i++) {
        var a = c[2] + (Math.PI / 2) * i / seg;
        pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
      }
    });
    var out = [];
    pts.forEach(function (p) {
      var last = out[out.length - 1];
      if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.5) out.push(p);
    });
    if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 0.5) out.pop();
    return out;
  }
  function outlineOf(el) {
    var pts = null;
    if (el.type === 'rect') {
      var r = Math.min(el.rx || 0, el.w / 2, el.h / 2);
      pts = roundedRectPts(el.x, el.y, el.w, el.h, r, Math.max(2, Math.round(r / 10) || 2));
    } else if (el.type === 'ellipse') {
      var sel = $('draw-ex-smooth');
      var n = clamp(sel ? (+sel.value || 48) : 48, 12, 96), ep = [];
      for (var i = 0; i < n; i++) {
        var a = i * Math.PI * 2 / n;
        ep.push([el.cx + el.rx * Math.cos(a), el.cy + el.ry * Math.sin(a)]);
      }
      pts = ep;
    } else if (el.type === 'polygon') {
      pts = el.pts.map(function (p) { return [p[0], p[1]]; });
    } else if (el.type === 'path') {
      if (el.loops && el.loops.length) pts = el.loops[0].map(function (p) { return [p[0], p[1]]; });
      else if (el.points) pts = el.points.map(function (p) { return [p[0], p[1]]; });
    }
    if (!pts || pts.length < 3) return null;
    var area = 0;
    for (var k = 0; k < pts.length; k++) {
      var j = (k + 1) % pts.length;
      area += pts[k][0] * pts[j][1] - pts[j][0] * pts[k][1];
    }
    if (area < 0) pts.reverse();
    return pts;
  }
  function extrudeMarkup(el) {
    var outline = outlineOf(el);
    if (!outline) return '';
    var ex = el.extrude, depth = ex.depth || 120, hd = depth / 2;
    var b = bboxOf(el), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var d3 = el.d3 || {};
    var L = rotMat3(d3.rx || 0, d3.ry || 0, d3.rz || 0);
    var S = rotMat3(sceneRX, sceneRY, 0);
    var M = mulMat3(S, L);
    var ox = DW / 2, oy = DH / 2;
    var off = [cx - ox + (d3.ox || 0), cy - oy + (d3.oy || 0), d3.z || 0];
    function proj(pt) {
      var rel = [pt[0] - cx, pt[1] - cy, pt[2] || 0];
      var r1 = applyMat3(L, rel);
      var w = applyMat3(S, [r1[0] + off[0], r1[1] + off[1], r1[2] + off[2]]);
      var sc = 1400 / Math.max(200, 1400 - w[2]);
      return { x: w[0] * sc + ox, y: w[1] * sc + oy, z: w[2] };
    }
    var F = outline.map(function (p) { return proj([p[0], p[1], hd]); });
    var B = outline.map(function (p) { return proj([p[0], p[1], -hd]); });
    var fn = applyMat3(M, [0, 0, 1]);
    var lightSel = $('draw-ex-light');
    var lightMap = { tl: [-0.5, -0.7, 0.8], tr: [0.5, -0.7, 0.8], front: [0, 0, 1] };
    var lv = lightMap[lightSel ? lightSel.value : 'tl'] || lightMap.tl;
    var ll = Math.hypot(lv[0], lv[1], lv[2]) || 1;
    lv = [lv[0] / ll, lv[1] / ll, lv[2] / ll];
    var baseCol = (ex.color && /^#[0-9a-f]{6}$/i.test(ex.color)) ? ex.color
      : (el.fill && /^#[0-9a-f]{6}$/i.test(el.fill) ? el.fill : '#6366f1');
    var mat = ex.mat || 'matte';
    function fmtPts2(pts) {
      return pts.map(function (p) { return Math.round(p.x * 10) / 10 + ',' + Math.round(p.y * 10) / 10; }).join(' ');
    }
    var faces = [];
    if (fn[2] < -0.001) {
      var bz = B.reduce(function (s, p) { return s + p.z; }, 0) / B.length;
      faces.push({ kind: 'back', pts: B, depth: bz });
    }
    for (var si = 0; si < outline.length; si++) {
      var sj = (si + 1) % outline.length;
      var dx = outline[sj][0] - outline[si][0], dy = outline[sj][1] - outline[si][1];
      var len = Math.hypot(dx, dy);
      if (len < 0.5) continue;
      var nrm = applyMat3(M, [dy / len, -dx / len, 0]);
      if (nrm[2] <= 0.001) continue;
      var dot = Math.max(0, nrm[0] * lv[0] + nrm[1] * lv[1] + nrm[2] * lv[2]);
      faces.push({ kind: 'side', pts: [F[si], F[sj], B[sj], B[si]], depth: (F[si].z + F[sj].z + B[si].z + B[sj].z) / 4, dot: dot });
    }
    faces.sort(function (p, q) { return p.depth - q.depth; });
    var out = '';
    faces.forEach(function (f) {
      if (f.kind === 'back') {
        var bf = mat === 'glass' ? 'fill="rgba(235,246,255,0.30)"' : 'fill="' + shadeHex(baseCol, 0.5) + '"';
        out += '<polygon points="' + fmtPts2(f.pts) + '" ' + bf + '/>';
      } else {
        var sf;
        if (mat === 'glass') sf = 'fill="rgba(235,246,255,' + (0.16 + 0.3 * f.dot).toFixed(2) + ')" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"';
        else if (mat === 'metal') sf = 'fill="' + shadeHex(baseCol, 0.3 + 1.05 * f.dot) + '" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"';
        else sf = 'fill="' + shadeHex(baseCol, 0.5 + 0.55 * f.dot) + '"';
        out += '<polygon points="' + fmtPts2(f.pts) + '" ' + sf + '/>';
      }
    });
    if (fn[2] > 0.001) {
      out += '<polygon points="' + fmtPts2(F) + '" fill="' + baseCol + '"/>';
      var innerMarkup = elToSvg(el, true, null);
      var cellsN = 8, stepX = (b[2] - b[0]) / cellsN, stepY = (b[3] - b[1]) / cellsN;
      var clipId = 'ext' + el.id;
      var defs = '<defs><clipPath id="' + clipId + '"><polygon points="' + fmtPts2(F) + '"/></clipPath>';
      var cellGroups = '', ci = 0;
      for (var gy = 0; gy < cellsN; gy++) {
        for (var gx = 0; gx < cellsN; gx++) {
          var x0 = b[0] + gx * stepX, y0 = b[1] + gy * stepY;
          var p00 = proj([x0, y0, hd]), p10 = proj([x0 + stepX, y0, hd]);
          var p11 = proj([x0 + stepX, y0 + stepY, hd]), p01 = proj([x0, y0 + stepY, hd]);
          var ux = p10.x - p00.x, uy = p10.y - p00.y, vx = p01.x - p00.x, vy = p01.y - p00.y;
          if (Math.abs(ux * vy - uy * vx) < 0.5) continue;
          var cid = clipId + 'c' + (ci++);
          defs += '<clipPath id="' + cid + '"><polygon points="' + fmtPts2([p00, p10, p11, p01]) + '"/></clipPath>';
          var mtx = [ux, uy, vx, vy, p00.x, p00.y].map(function (v) { return Math.round(v * 100) / 100; }).join(' ');
          cellGroups += '<g clip-path="url(#' + cid + ')"><g transform="matrix(' + mtx + ')"><svg width="1" height="1" viewBox="' +
            Math.round(x0 * 10) / 10 + ' ' + Math.round(y0 * 10) / 10 + ' ' + Math.round(stepX * 10) / 10 + ' ' + Math.round(stepY * 10) / 10 +
            '" preserveAspectRatio="none">' + innerMarkup + '</svg></g></g>';
        }
      }
      defs += '</defs>';
      out += defs + '<g clip-path="url(#' + clipId + ')"' + (mat === 'glass' ? ' opacity="0.92"' : '') + '>' + cellGroups + '</g>';
      if (mat === 'glass') out += '<polygon points="' + fmtPts2(F) + '" fill="rgba(255,255,255,0.10)"/>';
      out += '<polygon data-id="' + el.id + '" points="' + fmtPts2(F) + '" fill="rgba(0,0,0,0)" stroke="none" style="pointer-events:all"/>';
    } else {
      out += '<polygon data-id="' + el.id + '" points="' + fmtPts2(B) + '" fill="rgba(0,0,0,0)" stroke="none" style="pointer-events:all"/>';
    }
    return out;
  }
  function triangulate(poly) {
    var n = poly.length;
    if (n < 3) return [];
    if (n === 3) return [[0, 1, 2]];
    function area2(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    function inside(p, a, b, c) {
      return area2(a, b, p) >= -1e-9 && area2(b, c, p) >= -1e-9 && area2(c, a, p) >= -1e-9;
    }
    var idx = poly.map(function (_, i) { return i; });
    var tris = [], guard = 0;
    while (idx.length > 3 && guard++ < n * n * 2) {
      var clipped = false;
      for (var i = 0; i < idx.length; i++) {
        var i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length];
        var a = poly[i0], b = poly[i1], c = poly[i2];
        if (area2(a, b, c) <= 0) continue;
        var ok = true;
        for (var j = 0; j < idx.length; j++) {
          var v = idx[j];
          if (v === i0 || v === i1 || v === i2) continue;
          if (inside(poly[v], a, b, c)) { ok = false; break; }
        }
        if (!ok) continue;
        tris.push([i0, i1, i2]);
        idx.splice(i, 1);
        clipped = true;
        break;
      }
      if (!clipped) break;
    }
    if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
    return tris;
  }
  function extrudeMesh(el) {
    var outline = outlineOf(el);
    if (!outline) return null;
    var depth = (el.extrude && el.extrude.depth) || 120, hd = depth / 2;
    var tris = triangulate(outline.map(function (p) { return [p[0], -p[1]]; }));
    if (!tris.length) return null;
    function V(i, z) { return [outline[i][0], -outline[i][1], z]; }
    var faces = [];
    tris.forEach(function (t) {
      faces.push([V(t[0], hd), V(t[1], hd), V(t[2], hd)]);
      faces.push([V(t[0], -hd), V(t[2], -hd), V(t[1], -hd)]);
    });
    for (var i = 0; i < outline.length; i++) {
      var j = (i + 1) % outline.length;
      faces.push([V(i, hd), V(i, -hd), V(j, -hd)]);
      faces.push([V(i, hd), V(j, -hd), V(j, hd)]);
    }
    return faces;
  }
  function facetNormal(t) {
    var u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]];
    var v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]];
    var nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    var l = Math.hypot(nn[0], nn[1], nn[2]) || 1;
    return [nn[0] / l, nn[1] / l, nn[2] / l];
  }
  function fmtN(v) { return Math.round(v * 1000) / 1000; }
  function extrudedList() {
    var list = els.filter(function (e) { return e.extrude && e.visible !== false; });
    var sel = list.filter(function (e) { return selIds.indexOf(e.id) >= 0; });
    return sel.length ? sel : list;
  }

  function layerName(el) {
    if (el.type === 'text') return 'Text: ' + el.text.slice(0, 14);
    if (el.type === 'import') return el.name && el.name !== 'Imported SVG' ? el.name : 'Imported SVG';
    if (el.type === 'path') return (el.name || 'Path') + ' #' + el.id.slice(2);
    if (el.name) return el.name + ' #' + el.id.slice(2);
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
    var layersInner = orderedEls().filter(function (e) { return e.visible !== false; }).map(function (e) { return layerSvg(e, false, tlNow); }).join('');
    if (temp) layersInner += layerSvg(temp, false, undefined);
    var camS = camScaleAt(tlNow);
    if (camS !== 1) layersInner = '<g transform="translate(' + (DW / 2) + ' ' + (DH / 2) + ') scale(' + n3(camS) + ') translate(' + (-DW / 2) + ' ' + (-DH / 2) + ')">' + layersInner + '</g>';
    inner += layersInner;
    var selInner = '';
    var any3dSel = selIds.some(function (id) { var e0 = getEl(id); return e0 && ((e0.d3 && e0.d3.on) || e0.extrude); });
    selIds.forEach(function (id) {
      var el = getEl(id);
      if (!el || el.visible === false) return;
      var info = layerMatrixInfo(el);
      if (info) {
        var bb = bboxOf(el), pd = 6;
        var corners = [[bb[0] - pd, bb[1] - pd], [bb[2] + pd, bb[1] - pd], [bb[2] + pd, bb[3] + pd], [bb[0] - pd, bb[3] + pd]]
          .map(function (p) { return applyAffine(info.matrix, p[0], p[1]); });
        selInner += '<polygon points="' + corners.map(function (p) { return Math.round(p[0]) + ',' + Math.round(p[1]); }).join(' ') +
          '" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="7 5" pointer-events="none"/>';
        return;
      }
      var b = bboxOf(el), pad = 6;
      selInner += '<rect x="' + (b[0] - pad) + '" y="' + (b[1] - pad) + '" width="' + (b[2] - b[0] + pad * 2) +
        '" height="' + (b[3] - b[1] + pad * 2) + '" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="7 5" pointer-events="none"/>';
    });
    if (selIds.length && !any3dSel) {
      var u = selBBox();
      if (u) {
        selInner += '<rect x="' + u[0] + '" y="' + u[1] + '" width="' + (u[2] - u[0]) + '" height="' + (u[3] - u[1]) +
          '" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="10 4" pointer-events="none"/>';
        var hs = 13;
        [['nw', u[0], u[1]], ['ne', u[2], u[1]], ['sw', u[0], u[3]], ['se', u[2], u[3]]].forEach(function (h) {
          var cur = (h[0] === 'nw' || h[0] === 'se') ? 'nwse-resize' : 'nesw-resize';
          selInner += '<rect data-handle="' + h[0] + '" x="' + (h[1] - hs / 2) + '" y="' + (h[2] - hs / 2) +
            '" width="' + hs + '" height="' + hs + '" fill="#22d3ee" stroke="#0b1120" stroke-width="1.5" style="cursor:' + cur + '"/>';
        });
      }
    }
    if (editId) {
      var ep = getEl(editId);
      if (ep && ep.points && !(ep.d3 && ep.d3.on) && !ep.extrude) {
        ep.points.forEach(function (p, i) {
          selInner += '<circle data-pt="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#ffffff" stroke="#22d3ee" stroke-width="3"/>';
        });
      }
    }
    if (drag && drag.mode === 'marquee') {
      var x1 = Math.min(drag.start[0], drag.cur[0]), y1 = Math.min(drag.start[1], drag.cur[1]);
      inner += '<rect x="' + x1 + '" y="' + y1 + '" width="' + Math.abs(drag.cur[0] - drag.start[0]) +
        '" height="' + Math.abs(drag.cur[1] - drag.start[1]) + '" fill="rgba(34,211,238,.12)" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="6 4" pointer-events="none"/>';
    }
    if (camS !== 1) selInner = '<g transform="translate(' + (DW / 2) + ' ' + (DH / 2) + ') scale(' + n3(camS) + ') translate(' + (-DW / 2) + ' ' + (-DH / 2) + ')">' + selInner + '</g>';
    inner += selInner;
    elCanvas.innerHTML = inner;
    renderLayers();
    sync3dPanel();
    renderTimeline(!tlPlaying);
    updateCaption();
    $('drawCount').textContent = els.length + ' shapes';
    persistDraw();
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
        '<button type="button" data-act="cube" class="layer-cube-btn' + (el.d3 && el.d3.on ? ' is-on' : '') + '" aria-label="Toggle 3D layer" title="Toggle 3D"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 21 7v10l-9 4.5L3 17V7l9-4.5Z"/><path d="M3 7l9 4.5L21 7M12 11.5V21.5"/></svg></button>' +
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
    if (act === 'cube') {
      if (!el.d3) el.d3 = { on: false, rx: 0, ry: 0, rz: 0, z: 0, ox: 0, oy: 0 };
      el.d3.on = !el.d3.on;
      selectOnly(id);
      pushHist();
    } else if (act === 'del') {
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

    if (e.altKey) {
      drag = { mode: 'orbit', x: e.clientX, y: e.clientY, rx0: sceneRX, ry0: sceneRY };
      e.preventDefault();
      return;
    }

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
    if (drag.mode === 'orbit') {
      sceneRY = drag.ry0 + (e.clientX - drag.x) * 0.4;
      sceneRX = clamp(drag.rx0 - (e.clientY - drag.y) * 0.35, -85, 85);
      syncSceneSliders();
      render();
    } else if (drag.mode === 'draw' || drag.mode === 'blob') {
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

  /* ---------------- icon library (insert as import layers) ---------------- */
  function gearPts() {
    var pts = [];
    for (var i = 0; i < 16; i++) {
      var a = i * Math.PI / 8, r = i % 2 === 0 ? 46 : 34;
      pts.push(Math.round((50 + r * Math.cos(a)) * 10) / 10 + ',' + Math.round((50 + r * Math.sin(a)) * 10) / 10);
    }
    return pts.join(' ');
  }
  var ICON_DEFS = [
    { name: 'Star', body: '<polygon points="' + starPoints(50, 50, 46, 5, 0.45).map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="FILL"/>' },
    { name: 'Heart', body: '<path d="M50 86 C18 62 6 44 6 28 C6 14 16 5 29 5 C39 5 47 12 50 21 C53 12 61 5 71 5 C84 5 94 14 94 28 C94 44 82 62 50 86 Z" fill="FILL"/>' },
    { name: 'Bolt', body: '<path d="M56 4 L20 56 L42 56 L34 96 L80 38 L54 40 Z" fill="FILL"/>' },
    { name: 'Shield', body: '<path d="M50 4 L90 18 V44 C90 68 72 87 50 96 C28 87 10 68 10 44 V18 Z" fill="FILL"/>' },
    { name: 'Home', body: '<path d="M50 6 L94 46 L83 46 V92 H63 V64 H37 V92 H17 V46 L6 46 Z" fill="FILL"/>' },
    { name: 'Leaf', body: '<path d="M14 86 C14 44 44 14 86 14 C86 56 56 86 14 86 Z" fill="FILL"/>' },
    { name: 'Crown', body: '<path d="M8 80 L15 32 L38 56 L50 20 L62 56 L85 32 L92 80 Z M8 84 H92 V94 H8 Z" fill="FILL"/>' },
    { name: 'Music', body: '<path d="M36 68 V22 L76 14 V60" fill="none" stroke="FILL" stroke-width="9" stroke-linejoin="round"/><ellipse cx="27" cy="70" rx="11" ry="9" fill="FILL"/><ellipse cx="67" cy="62" rx="11" ry="9" fill="FILL"/>' },
    { name: 'Camera', body: '<rect x="8" y="26" width="84" height="58" rx="12" fill="FILL"/><circle cx="50" cy="55" r="16" fill="rgba(255,255,255,0.85)"/><rect x="38" y="16" width="24" height="12" rx="4" fill="FILL"/>' },
    { name: 'Gear', body: '<polygon points="' + gearPts() + '" fill="FILL"/><circle cx="50" cy="50" r="13" fill="rgba(255,255,255,0.85)"/>' },
    { name: 'Check badge', body: '<circle cx="50" cy="50" r="44" fill="FILL"/><path d="M33 51 L46 64 L69 37" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' },
    { name: 'Play', body: '<polygon points="34,24 82,50 34,76" fill="FILL"/>' },
    { name: 'Pause', body: '<rect x="28" y="22" width="14" height="56" rx="4" fill="FILL"/><rect x="58" y="22" width="14" height="56" rx="4" fill="FILL"/>' },
    { name: 'Stop', body: '<rect x="28" y="28" width="44" height="44" rx="6" fill="FILL"/>' },
    { name: 'Search', body: '<circle cx="42" cy="42" r="26" fill="none" stroke="FILL" stroke-width="10"/><path d="M62 62 L86 86" stroke="FILL" stroke-width="12" stroke-linecap="round"/>' },
    { name: 'User', body: '<circle cx="50" cy="34" r="16" fill="FILL"/><path d="M22 88 C22 64 34 54 50 54 C66 54 78 64 78 88 Z" fill="FILL"/>' },
    { name: 'Lock', body: '<rect x="24" y="44" width="52" height="42" rx="9" fill="FILL"/><path d="M36 44 V33 a14 14 0 0 1 28 0 V44" fill="none" stroke="FILL" stroke-width="9"/><circle cx="50" cy="64" r="6" fill="rgba(255,255,255,0.9)"/>' },
    { name: 'Mail', body: '<rect x="10" y="28" width="80" height="48" rx="9" fill="FILL"/><path d="M18 34 L50 57 L82 34" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' },
    { name: 'Calendar', body: '<rect x="12" y="18" width="76" height="70" rx="10" fill="FILL"/><rect x="12" y="18" width="76" height="19" rx="9" fill="rgba(255,255,255,0.35)"/><rect x="30" y="10" width="8" height="17" rx="4" fill="FILL"/><rect x="62" y="10" width="8" height="17" rx="4" fill="FILL"/><circle cx="32" cy="52" r="5" fill="rgba(255,255,255,0.9)"/><circle cx="50" cy="52" r="5" fill="rgba(255,255,255,0.9)"/><circle cx="68" cy="52" r="5" fill="rgba(255,255,255,0.9)"/><circle cx="32" cy="70" r="5" fill="rgba(255,255,255,0.9)"/><circle cx="50" cy="70" r="5" fill="rgba(255,255,255,0.9)"/>' },
    { name: 'Chart', body: '<rect x="20" y="48" width="15" height="32" rx="3" fill="FILL"/><rect x="43" y="32" width="15" height="48" rx="3" fill="FILL"/><rect x="66" y="18" width="15" height="62" rx="3" fill="FILL"/><rect x="16" y="82" width="70" height="6" rx="3" fill="FILL"/>' },
    { name: 'Globe', body: '<circle cx="50" cy="50" r="40" fill="none" stroke="FILL" stroke-width="8"/><ellipse cx="50" cy="50" rx="18" ry="40" fill="none" stroke="FILL" stroke-width="6"/><path d="M12 50 H88" stroke="FILL" stroke-width="6"/>' },
    { name: 'Download', body: '<path d="M50 10 V56 M28 36 L50 58 L72 36" fill="none" stroke="FILL" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 72 H82 V88 H18 Z" fill="FILL"/>' },
    { name: 'Trash', body: '<rect x="26" y="30" width="48" height="60" rx="7" fill="FILL"/><rect x="19" y="20" width="62" height="10" rx="5" fill="FILL"/><rect x="42" y="11" width="16" height="10" rx="4" fill="FILL"/>' },
    { name: 'Image', body: '<rect x="10" y="18" width="80" height="64" rx="9" fill="FILL"/><circle cx="34" cy="37" r="8" fill="rgba(255,255,255,0.92)"/><path d="M16 78 L40 52 L56 66 L68 54 L84 74 L84 80 L16 80 Z" fill="rgba(255,255,255,0.92)"/>' },
    { name: 'Smile', body: '<circle cx="50" cy="50" r="44" fill="FILL"/><circle cx="35" cy="42" r="5" fill="rgba(10,16,28,0.55)"/><circle cx="65" cy="42" r="5" fill="rgba(10,16,28,0.55)"/><path d="M34 62 A19 19 0 0 0 66 62" fill="none" stroke="rgba(10,16,28,0.55)" stroke-width="7" stroke-linecap="round"/>' },
    { name: 'Menu', body: '<rect x="18" y="27" width="64" height="9" rx="4.5" fill="FILL"/><rect x="18" y="46" width="64" height="9" rx="4.5" fill="FILL"/><rect x="18" y="65" width="64" height="9" rx="4.5" fill="FILL"/>' }
  ];
  function insertIcon(def) {
    var sc = 1.5, px = DW / 2 - 50 * sc, py = DH / 2 - 50 * sc;
    var sub = $('draw-icon-sub') && $('draw-icon-sub').checked ? selOneEl() : null;
    if (sub) {
      var bb = bboxOf(sub);
      sc = 0.6;
      px = bb[2] - 80 * sc; py = bb[3] - 80 * sc;
    }
    var el = {
      id: newId(), type: 'import', name: 'Icon · ' + def.name,
      markup: def.body.split('FILL').join($('draw-fill').value),
      dx: px, dy: py, sc: sc, iw: 100, ih: 100,
      visible: true, stroke: '#000000', fill: '#000000', sw: 1
    };
    els.push(el);
    selectOnly(el.id);
    pushHist(); render();
    toast('Icon inserted: ' + def.name);
  }
  (function buildIconPicker() {
    var wrap = $('drawIcons');
    if (!wrap) return;
    ICON_DEFS.forEach(function (def) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'icon-btn';
      b.title = def.name;
      b.setAttribute('aria-label', 'Insert ' + def.name + ' icon');
      b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + def.body.split('FILL').join('currentColor') + '</svg>';
      b.addEventListener('click', function (e) {
        if (e.shiftKey) {
          copyText('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">' + def.body.split('FILL').join($('draw-fill').value) + '</svg>', def.name + ' SVG copied');
          return;
        }
        insertIcon(def);
      });
      wrap.appendChild(b);
    });
  })();
  $('drawIconSearch').addEventListener('input', function (e) {
    var q = e.target.value.toLowerCase();
    document.querySelectorAll('.icon-btn').forEach(function (b) {
      b.style.display = !q || b.title.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
    });
  });

  /* ---------------- icon editor (recolor/stroke/padding/background/text/rotate) ---------------- */
  function selOneOrToast() {
    var el = selOneEl();
    if (!el) toast('আগে একটি layer select করুন');
    return el;
  }
  $('draw-icon-stroke-w').addEventListener('input', function (e) { $('draw-icon-stroke-w-out').textContent = e.target.value; });
  $('draw-icon-pad').addEventListener('input', function (e) { $('draw-icon-pad-out').textContent = e.target.value; });
  $('drawIconRecolorBtn').addEventListener('click', function () {
    var el = selOneOrToast();
    if (!el) return;
    var color = $('draw-icon-recolor').value;
    if (el.type === 'import') {
      el.markup = el.markup.replace(/fill="#[0-9a-fA-F]{3,8}"/g, 'fill="' + color + '"').replace(/stroke="#[0-9a-fA-F]{3,8}"/g, 'stroke="' + color + '"');
    } else {
      if (el.fill !== undefined && el.fill !== 'none') el.fill = color;
      if (el.stroke && el.stroke !== 'none') el.stroke = color;
    }
    pushHist(); render();
    toast('Recolored: ' + layerName(el));
  });
  $('drawIconStrokeBtn').addEventListener('click', function () {
    var el = selOneOrToast();
    if (!el) return;
    var w = +$('draw-icon-stroke-w').value || 0;
    el.iconStroke = w > 0 ? { color: $('draw-stroke').value, width: w } : null;
    pushHist(); render();
  });
  $('drawIconPadBtn').addEventListener('click', function () {
    var el = selOneOrToast();
    if (!el) return;
    var pad = +$('draw-icon-pad').value || 0;
    if (pad <= 0) { toast('Padding slider বাড়ান'); return; }
    var b = bboxOf(el);
    var inner = layerSvg(el, false, undefined);
    var w = b[2] - b[0], h = b[3] - b[1];
    var nested = '<svg width="' + n3(w + pad * 2) + '" height="' + n3(h + pad * 2) + '" viewBox="' + n3(b[0] - pad) + ' ' + n3(b[1] - pad) + ' ' + n3(w + pad * 2) + ' ' + n3(h + pad * 2) + '">' + inner + '</svg>';
    var nw = {
      id: el.id, type: 'import', name: el.name || 'Icon', markup: nested,
      dx: b[0] - pad, dy: b[1] - pad, sc: 1, iw: w + pad * 2, ih: h + pad * 2,
      visible: el.visible !== false, stroke: '#000000', fill: '#000000', sw: 1
    };
    if (el.d3) nw.d3 = el.d3;
    if (el.keys) nw.keys = el.keys;
    if (el.iconBg) nw.iconBg = el.iconBg;
    if (el.iconStroke) nw.iconStroke = el.iconStroke;
    if (el.iconText) nw.iconText = el.iconText;
    els[els.indexOf(el)] = nw;
    pushHist(); render();
    toast('Padding যোগ হয়েছে');
  });
  $('drawIconBgBtn').addEventListener('click', function () {
    var el = selOneOrToast();
    if (!el) return;
    var shape = $('draw-icon-bg-shape').value;
    el.iconBg = shape ? { shape: shape, color: $('draw-icon-bg-col').value } : null;
    pushHist(); render();
  });
  $('drawIconTextBtn').addEventListener('click', function () {
    var el = selOneOrToast();
    if (!el) return;
    var txt = $('draw-icon-text').value.trim();
    if (!txt) { toast('Text input-এ label লিখুন'); return; }
    var b = bboxOf(el);
    var size = Math.max(14, Math.min(64, Math.round((b[2] - b[0]) * 0.16)));
    el.iconText = { text: txt, size: size, color: $('draw-fill').value };
    pushHist(); render();
  });
  $('drawIconRotBtn').addEventListener('click', function () {
    var el = selOneOrToast();
    if (!el) return;
    if (!el.keys) el.keys = {};
    if (!el.keys.rot) el.keys.rot = [];
    var cur = evalKeys(el.keys.rot, tlNow, 0);
    upsertKey(el.keys.rot, Math.round(tlNow * 10) / 10, cur + 90, 'linear');
    pushHist(); render();
  });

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

  /* ---------------- per-layer 3D controls ---------------- */
  function selOneEl() {
    if (selIds.length !== 1) return null;
    return getEl(selIds[0]) || null;
  }
  function selD3El() {
    var el = selOneEl();
    return el && el.d3 && el.d3.on ? el : null;
  }
  function sync3dPanel() {
    var el = selD3El();
    var on = !!el;
    ['draw-rx', 'draw-ry', 'draw-rz', 'draw-zdepth'].forEach(function (id) { $(id).disabled = !on; });
    $('draw3dResetBtn').disabled = !on;
    if (on) {
      $('draw-rx').value = el.d3.rx || 0; $('draw-rx-out').textContent = (el.d3.rx || 0) + '°';
      $('draw-ry').value = el.d3.ry || 0; $('draw-ry-out').textContent = (el.d3.ry || 0) + '°';
      $('draw-rz').value = el.d3.rz || 0; $('draw-rz-out').textContent = (el.d3.rz || 0) + '°';
      $('draw-zdepth').value = el.d3.z || 0; $('draw-zdepth-out').textContent = el.d3.z || 0;
      $('draw3dTarget').textContent = '3D layer: ' + layerName(el);
    } else {
      var s1 = selOneEl();
      $('draw3dTarget').textContent = s1
        ? layerName(s1) + ' — cube বাটন দিয়ে 3D on করুন'
        : 'Layers panel-এর cube বাটন দিয়ে কোনো layer 3D করুন।';
    }
  }
  [['draw-rx', 'draw-rx-out', 'rx', '°'], ['draw-ry', 'draw-ry-out', 'ry', '°'], ['draw-rz', 'draw-rz-out', 'rz', '°'], ['draw-zdepth', 'draw-zdepth-out', 'z', '']].forEach(function (p) {
    $(p[0]).addEventListener('input', function (e) {
      var el = selD3El();
      if (!el) return;
      el.d3[p[2]] = +e.target.value;
      $(p[1]).textContent = e.target.value + p[3];
      render();
    });
    $(p[0]).addEventListener('change', function () { if (selD3El()) pushHist(); });
  });
  $('draw3dResetBtn').addEventListener('click', function () {
    var el = selD3El();
    if (!el) return;
    el.d3.rx = 0; el.d3.ry = 0; el.d3.rz = 0; el.d3.z = 0;
    pushHist(); render();
  });
  function syncSceneSliders() {
    var dispY = Math.round(((sceneRY + 180) % 360 + 360) % 360 - 180);
    $('draw-scene-rx').value = Math.round(sceneRX);
    $('draw-scene-rx-out').textContent = Math.round(sceneRX) + '°';
    $('draw-scene-ry').value = dispY;
    $('draw-scene-ry-out').textContent = dispY + '°';
  }
  $('draw-scene-rx').addEventListener('input', function (e) {
    sceneRX = +e.target.value; $('draw-scene-rx-out').textContent = e.target.value + '°'; render();
  });
  $('draw-scene-ry').addEventListener('input', function (e) {
    sceneRY = +e.target.value; $('draw-scene-ry-out').textContent = e.target.value + '°'; render();
  });
  $('draw-scene-speed').addEventListener('input', function (e) {
    sceneSpeed = +e.target.value; $('draw-scene-speed-out').textContent = e.target.value + '°/s';
  });
  $('draw-scene-spin').addEventListener('change', function (e) {
    sceneSpin = e.target.checked;
    if (sceneSpin && !sceneRaf) { sceneLast = 0; sceneRaf = requestAnimationFrame(sceneLoop); }
  });
  function sceneLoop(ts) {
    sceneRaf = requestAnimationFrame(sceneLoop);
    if (!sceneSpin || !activeDraw() || document.hidden || drag) { sceneLast = ts; return; }
    var dt = sceneLast ? Math.min(1, (ts - sceneLast) / 1000) : 0;
    sceneLast = ts;
    sceneRY = (sceneRY + sceneSpeed * dt) % 360;
    syncSceneSliders();
    render();
  }
  function setSceneAngle(rx, ry) {
    sceneRX = rx; sceneRY = ry;
    syncSceneSliders();
  }
  $('drawCubeBtn').addEventListener('click', function () {
    var S2 = 220, H2 = S2 / 2, x = DW / 2 - H2, y = DH / 2 - H2;
    var faces = [
      { name: 'Cube front', fill: '#22d3ee', d3: { rx: 0, ry: 0, z: H2 } },
      { name: 'Cube back', fill: '#0e7490', d3: { rx: 0, ry: 180, z: -H2 } },
      { name: 'Cube right', fill: '#8b5cf6', d3: { rx: 0, ry: 90, ox: H2 } },
      { name: 'Cube left', fill: '#6d28d9', d3: { rx: 0, ry: -90, ox: -H2 } },
      { name: 'Cube top', fill: '#67e8f9', d3: { rx: 90, ry: 0, oy: -H2 } },
      { name: 'Cube bottom', fill: '#0284c7', d3: { rx: -90, ry: 0, oy: H2 } }
    ];
    var firstId = null;
    faces.forEach(function (f) {
      var el = {
        id: newId(), type: 'rect', name: f.name, x: x, y: y, w: S2, h: S2, rx: 0,
        fill: f.fill, stroke: 'none', sw: 1, visible: true,
        d3: Object.assign({ on: true, rx: 0, ry: 0, rz: 0, z: 0, ox: 0, oy: 0 }, f.d3)
      };
      els.push(el);
      if (!firstId) firstId = el.id;
    });
    setSceneAngle(-18, 28);
    selectOnly(firstId);
    pushHist(); render();
    toast('3D cube যোগ হয়েছে — Scene Rotate দিয়ে ঘোরান');
  });
  $('drawSpin3dBtn').addEventListener('click', function () {
    var dur = Math.max(1.5, 360 / (sceneSpeed || 45));
    var layers = orderedEls().filter(function (e) { return e.visible !== false; }).map(function (e) { return layerSvg(e, true, tlNow); }).join('');
    var camS3 = camScaleAt(tlNow);
    if (camS3 !== 1) layers = '<g transform="translate(' + (DW / 2) + ' ' + (DH / 2) + ') scale(' + n3(camS3) + ') translate(' + (-DW / 2) + ' ' + (-DH / 2) + ')">' + layers + '</g>';
    var inner = '';
    if ($('draw-bg').checked) inner += '<rect width="' + DW + '" height="' + DH + '" fill="#101828"/>';
    inner += '<style>.d3spin{transform-box:fill-box;transform-origin:center;animation:d3spin ' + dur.toFixed(1) + 's linear infinite}@keyframes d3spin{from{transform:perspective(1300px) rotateY(0deg)}to{transform:perspective(1300px) rotateY(360deg)}}</style>';
    inner += '<g class="d3spin">' + layers + '</g>';
    var svg = '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + DW + '" height="' + DH +
      '" viewBox="0 0 ' + DW + ' ' + DH + '" role="img"><title>SVG Studio 3D drawing</title>' + inner + '</svg>';
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'drawing-3d-spin.svg');
  });

  /* ---------------- SVG -> 3D extrude ---------------- */
  $('draw-ex-depth').addEventListener('input', function (e) {
    $('draw-ex-depth-out').textContent = e.target.value;
    var any = false;
    selIds.forEach(function (id) {
      var el = getEl(id);
      if (el && el.extrude) { el.extrude.depth = +e.target.value; any = true; }
    });
    if (any) render();
  });
  $('draw-ex-depth').addEventListener('change', function () {
    var any = selIds.some(function (id) { var el = getEl(id); return el && el.extrude; });
    if (any) pushHist();
  });
  $('draw-ex-smooth').addEventListener('input', function (e) {
    $('draw-ex-smooth-out').textContent = e.target.value;
    if (els.some(function (el) { return el.extrude; })) render();
  });
  $('drawExtrudeBtn').addEventListener('click', function () {
    var color = $('draw-ex-color').value;
    var n = 0;
    selIds.slice().forEach(function (id) {
      var el = getEl(id);
      if (!el || !outlineOf(el)) return;
      if (el.type === 'path') el.closed = true;
      if (el.fill !== undefined) el.fill = color;
      el.extrude = { depth: +$('draw-ex-depth').value || 120, mat: $('draw-ex-mat').value || 'matte', color: color };
      n++;
    });
    if (!n) { toast('Extrude করতে shape/path layer select করুন'); return; }
    pushHist(); render();
    toast(n + ' layer(s) 3D extrude হয়েছে');
  });
  $('drawFlattenBtn').addEventListener('click', function () {
    var n = 0;
    selIds.forEach(function (id) {
      var el = getEl(id);
      if (el && el.extrude) { el.extrude = null; n++; }
    });
    if (!n) { toast('Selected layer extruded নয়'); return; }
    pushHist(); render();
  });
  $('drawExStarBtn').addEventListener('click', function () {
    var el = makeShape('star', [DW / 2 - 170, DH / 2 - 170], [DW / 2 + 170, DH / 2 + 170]);
    var color = $('draw-ex-color').value;
    el.fill = color;
    el.name = 'Example star';
    el.extrude = { depth: +$('draw-ex-depth').value || 120, mat: $('draw-ex-mat').value || 'matte', color: color };
    els.push(el);
    setSceneAngle(-16, 30);
    selectOnly(el.id);
    pushHist(); render();
    toast('Example star extrude হয়েছে — Scene Rotate দিয়ে orbit করুন');
  });
  $('drawSceneResetBtn').addEventListener('click', function () {
    setSceneAngle(-16, 28);
    render();
    toast('Position reset');
  });
  $('drawStageTheme').addEventListener('change', function (e) {
    var fr = $('drawFrame');
    fr.classList.toggle('stage-light', e.target.value === 'light');
    fr.classList.toggle('stage-clear', e.target.value === 'clear');
    updateCaption();
  });
  $('drawStlBtn').addEventListener('click', function () {
    var list = extrudedList();
    if (!list.length) { toast('আগে কোনো layer extrude করুন'); return; }
    var parts = ['solid svgstudio'];
    list.forEach(function (el) {
      var mesh = extrudeMesh(el);
      if (!mesh) return;
      mesh.forEach(function (tri) {
        var nn = facetNormal(tri);
        parts.push(' facet normal ' + fmtN(nn[0]) + ' ' + fmtN(nn[1]) + ' ' + fmtN(nn[2]));
        parts.push('  outer loop');
        tri.forEach(function (v) { parts.push('   vertex ' + fmtN(v[0]) + ' ' + fmtN(v[1]) + ' ' + fmtN(v[2])); });
        parts.push('  endloop');
        parts.push(' endfacet');
      });
    });
    parts.push('endsolid svgstudio');
    downloadBlob(new Blob([parts.join('\n')], { type: 'model/stl' }), 'model.stl');
    toast('STL export হয়েছে');
  });
  $('drawObjBtn').addEventListener('click', function () {
    var list = extrudedList();
    if (!list.length) { toast('আগে কোনো layer extrude করুন'); return; }
    var lines = [], vo = 0;
    list.forEach(function (el) {
      var mesh = extrudeMesh(el);
      if (!mesh) return;
      lines.push('o ' + el.id);
      mesh.forEach(function (tri) {
        tri.forEach(function (v) { lines.push('v ' + fmtN(v[0]) + ' ' + fmtN(v[1]) + ' ' + fmtN(v[2])); });
      });
      for (var i = 0; i < mesh.length; i++) {
        lines.push('f ' + (vo + i * 3 + 1) + ' ' + (vo + i * 3 + 2) + ' ' + (vo + i * 3 + 3));
      }
      vo += mesh.length * 3;
    });
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain' }), 'model.obj');
    toast('OBJ export হয়েছে');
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

  /* import SVG as individual layers + paste */
  function importSvgAsLayers(txt) {
    try {
      var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
      var root = doc.documentElement;
      if (!root || root.tagName.toLowerCase() !== 'svg') throw new Error('not svg');
      var vb = (root.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
      var hasVb = vb.length === 4 && vb[2] > 0 && vb[3] > 0;
      var vw = hasVb ? vb[2] : 960, vh = hasVb ? vb[3] : 640;
      var sc = Math.min(520 / vw, 520 / vh, 4);
      var dx = (DW - vw * sc) / 2 - (hasVb ? vb[0] * sc : 0);
      var dy = (DH - vh * sc) / 2 - (hasVb ? vb[1] * sc : 0);
      var kids = [];
      for (var i = 0; i < root.childNodes.length; i++) {
        if (root.childNodes[i].nodeType === 1) kids.push(root.childNodes[i]);
      }
      if (!kids.length) throw new Error('empty svg');
      kids.forEach(function (n) {
        els.push({
          id: newId(), type: 'import', name: 'Imported SVG',
          markup: new XMLSerializer().serializeToString(n),
          dx: dx, dy: dy, sc: sc, iw: vw, ih: vh, visible: true, stroke: '#000000', fill: '#000000', sw: 1
        });
      });
      pushHist(); render();
      toast(kids.length + ' layer(s) import হয়েছে');
      return true;
    } catch (err) {
      toast('Invalid SVG file');
      return false;
    }
  }
  $('drawImportLayersBtn').addEventListener('click', function () { $('drawImportLayersFile').click(); });
  $('drawImportLayersFile').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (f) f.text().then(importSvgAsLayers);
    e.target.value = '';
  });
  $('drawPasteBtn').addEventListener('click', function () {
    $('pasteDialog').hidden = false;
    $('pasteSvgText').value = '';
    $('pasteSvgText').focus();
  });
  function closePaste() { $('pasteDialog').hidden = true; }
  $('pasteCancelBtn').addEventListener('click', closePaste);
  $('pasteImportBtn').addEventListener('click', function () {
    if (importSvgAsLayers($('pasteSvgText').value)) closePaste();
  });
  $('pasteDialog').addEventListener('pointerdown', function (e) {
    if (e.target === $('pasteDialog')) closePaste();
  });
  $('pasteDialog').addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closePaste();
  });

  /* zoom */
  function applyZoom() {
    $('drawFrame').style.width = zoom + '%';
    $('drawZoomLabel').textContent = zoom + '%';
  }
  $('drawZoomIn').addEventListener('click', function () { zoom = Math.min(300, zoom + 25); applyZoom(); });
  $('drawZoomOut').addEventListener('click', function () { zoom = Math.max(25, zoom - 25); applyZoom(); });
  $('drawFitBtn').addEventListener('click', function () { zoom = 100; applyZoom(); });

  /* ---------------- animation timeline ---------------- */
  var tlNow = 0, tlPlaying = false, tlTraf = null, tlLast = 0;
  var camKeys = [], captions = [];
  var tlAudio = new Audio();
  tlAudio.preload = 'auto';
  var TL_PROPS = {
    opacity: { min: 0, max: 100, fmt: function (v) { return Math.round(v) + '%'; }, def: 100, norm: function (v) { return v / 100; }, denorm: function (v) { return Math.round(v * 100); } },
    scale: { min: 10, max: 300, fmt: function (v) { return Math.round(v) + '%'; }, def: 100, norm: function (v) { return v / 100; }, denorm: function (v) { return Math.round(v * 100); } },
    tx: { min: -400, max: 400, fmt: function (v) { return Math.round(v) + 'px'; }, def: 0, norm: function (v) { return v; }, denorm: function (v) { return Math.round(v); } },
    ty: { min: -300, max: 300, fmt: function (v) { return Math.round(v) + 'px'; }, def: 0, norm: function (v) { return v; }, denorm: function (v) { return Math.round(v); } },
    rot: { min: -180, max: 180, fmt: function (v) { return Math.round(v) + '°'; }, def: 0, norm: function (v) { return v; }, denorm: function (v) { return Math.round(v); } },
    draw: { min: 0, max: 100, fmt: function (v) { return Math.round(v) + '%'; }, def: 100, norm: function (v) { return v / 100; }, denorm: function (v) { return Math.round(v * 100); } },
    camera: { min: 40, max: 300, fmt: function (v) { return Math.round(v) + '%'; }, def: 100, norm: function (v) { return v / 100; }, denorm: function (v) { return Math.round(v * 100); } }
  };
  function tlDur() {
    var d = parseFloat($('tlDur').value);
    return Math.max(1, Math.min(120, isNaN(d) ? 5 : d));
  }
  function camScaleAt(t) { return evalKeys(camKeys, t, 1); }
  function seekTl(t) {
    tlNow = Math.max(0, Math.min(tlDur(), t));
    if (tlAudio.src) { try { tlAudio.currentTime = tlNow; } catch (e) {} }
    render();
  }
  function syncTlVal() {
    var prop = $('tlProp').value, cfg = TL_PROPS[prop];
    if (!cfg) return;
    var slider = $('tlVal');
    slider.min = cfg.min; slider.max = cfg.max;
    var val = cfg.def;
    if (prop === 'camera') {
      val = cfg.denorm(evalKeys(camKeys, tlNow, 1));
    } else {
      var el = selOneEl();
      if (el && el.keys && el.keys[prop] && el.keys[prop].length) val = cfg.denorm(evalKeys(el.keys[prop], tlNow, cfg.norm(cfg.def)));
    }
    slider.value = val;
    $('tlValOut').textContent = cfg.fmt(val);
  }
  function fmtKeyVal(prop, v) {
    var cfg = TL_PROPS[prop];
    return cfg ? cfg.fmt(cfg.denorm(v)) : String(v);
  }
  function upsertKey(arr, t, v, ease) {
    for (var i = 0; i < arr.length; i++) {
      if (Math.abs(arr[i].t - t) < 0.051) { arr[i].v = v; arr[i].ease = ease; return; }
    }
    arr.push({ t: t, v: v, ease: ease });
    arr.sort(function (a, b) { return a.t - b.t; });
  }
  function findKey(arr, t) {
    if (!arr) return null;
    for (var i = 0; i < arr.length; i++) if (Math.abs(arr[i].t - t) < 0.051) return arr[i];
    return null;
  }
  function renderTimeline(full) {
    var dur = tlDur();
    if (tlNow > dur) tlNow = dur;
    var frac = dur ? tlNow / dur : 0;
    var ph = $('tlPlayhead');
    if (ph) ph.style.left = 'calc(130px + (100% - 140px) * ' + frac + ')';
    $('tlTime').textContent = tlNow.toFixed(1) + 's / ' + dur.toFixed(1) + 's';
    var scrub = $('tlScrub');
    if (scrub && document.activeElement !== scrub) scrub.value = Math.round(frac * 1000);
    if (!full) return;
    var ruler = $('tlRuler');
    ruler.innerHTML = '';
    var step = dur > 20 ? 5 : dur > 10 ? 2 : 1;
    for (var sec = 0; sec <= dur + 0.001; sec += step) {
      var sp = document.createElement('span');
      sp.className = 'tick';
      sp.style.left = (sec / dur * 100) + '%';
      sp.textContent = Math.round(sec) + 's';
      ruler.appendChild(sp);
    }
    var tracks = $('tlTracks');
    tracks.innerHTML = '';
    function addRow(name, keysByProp, layerId) {
      var rowEl = document.createElement('div');
      rowEl.className = 'tl-row';
      var nm = document.createElement('div');
      nm.className = 'tl-row-name';
      nm.textContent = name;
      nm.title = name;
      var tr = document.createElement('div');
      tr.className = 'tl-track';
      Object.keys(keysByProp).forEach(function (prop) {
        (keysByProp[prop] || []).forEach(function (k, idx) {
          var bt = document.createElement('button');
          bt.type = 'button';
          bt.className = 'tl-key';
          bt.style.left = (k.t / dur * 100) + '%';
          bt.dataset.layer = layerId;
          bt.dataset.prop = prop;
          bt.dataset.idx = idx;
          bt.dataset.t = k.t;
          bt.title = prop + ' ' + fmtKeyVal(prop, k.v) + ' @ ' + k.t.toFixed(1) + 's · click seek · right-click delete';
          bt.setAttribute('aria-label', bt.title);
          tr.appendChild(bt);
        });
      });
      rowEl.appendChild(nm);
      rowEl.appendChild(tr);
      tracks.appendChild(rowEl);
    }
    if (camKeys.length) addRow('Camera zoom', { camera: camKeys }, '__cam');
    els.forEach(function (el) {
      if (el.keys && Object.keys(el.keys).some(function (k) { return el.keys[k] && el.keys[k].length; })) addRow(layerName(el), el.keys, el.id);
    });
    if (!tracks.children.length) {
      tracks.innerHTML = '<p class="tl-empty">কোনো keyframe নেই — layer select করে নিচে value সেট করে keyframe যোগ করুন।</p>';
    }
    syncTlVal();
  }
  function tlLoop(ts) {
    tlTraf = requestAnimationFrame(tlLoop);
    if (!tlPlaying || !activeDraw() || document.hidden) { tlLast = ts; return; }
    var dt = tlLast ? Math.min(1, (ts - tlLast) / 1000) : 0;
    tlLast = ts;
    tlNow += dt;
    if (tlNow >= tlDur()) {
      if ($('tlLoop').checked) {
        tlNow = 0;
        if (tlAudio.src) { try { tlAudio.currentTime = 0; } catch (e) {} }
      } else {
        tlNow = tlDur();
        tlPause();
      }
    }
    if (tlPlaying && tlAudio.src && Math.abs(tlAudio.currentTime - tlNow) > 0.35) {
      try { tlAudio.currentTime = tlNow; } catch (e) {}
    }
    render();
  }
  function tlPlay() {
    if (tlPlaying) return;
    tlPlaying = true;
    $('tlPlayBtn').textContent = 'Pause';
    if (tlAudio.src) {
      try { tlAudio.currentTime = tlNow; } catch (e) {}
      tlAudio.play().catch(function () {});
    }
    if (!tlTraf) { tlLast = 0; tlTraf = requestAnimationFrame(tlLoop); }
  }
  function tlPause() {
    tlPlaying = false;
    $('tlPlayBtn').textContent = 'Play';
    if (tlAudio.src) tlAudio.pause();
  }
  $('tlPlayBtn').addEventListener('click', function () { if (tlPlaying) tlPause(); else tlPlay(); });
  $('tlStopBtn').addEventListener('click', function () { tlPause(); tlNow = 0; render(); });
  $('tlPrevBtn').addEventListener('click', function () { seekTl(tlNow - 1 / 30); });
  $('tlNextBtn').addEventListener('click', function () { seekTl(tlNow + 1 / 30); });
  $('tlScrub').addEventListener('input', function (e) {
    tlNow = (+e.target.value) / 1000 * tlDur();
    if (tlAudio.src) { try { tlAudio.currentTime = tlNow; } catch (err) {} }
    render();
  });
  $('tlDur').addEventListener('change', function () { render(); });
  $('tlProp').addEventListener('change', syncTlVal);
  $('tlVal').addEventListener('input', function (e) {
    var prop = $('tlProp').value, cfg = TL_PROPS[prop];
    $('tlValOut').textContent = cfg.fmt(+e.target.value);
    var v = cfg.norm(+e.target.value);
    if (prop === 'camera') {
      var ck = findKey(camKeys, tlNow);
      if (ck) { ck.v = v; render(); }
      return;
    }
    var el = selOneEl();
    if (!el || !el.keys || !el.keys[prop]) return;
    var k = findKey(el.keys[prop], tlNow);
    if (k) { k.v = v; render(); }
  });
  $('tlVal').addEventListener('change', function () {
    if ($('tlProp').value !== 'camera' && selOneEl()) pushHist();
  });
  $('tlAddKeyBtn').addEventListener('click', function () {
    var prop = $('tlProp').value, cfg = TL_PROPS[prop];
    var v = cfg.norm(+$('tlVal').value);
    var t = Math.round(tlNow * 10) / 10;
    var ease = $('tlEase').value;
    if (prop === 'camera') {
      upsertKey(camKeys, t, v, ease);
      render();
      toast('Camera keyframe @ ' + t + 's');
      return;
    }
    var el = selOneEl();
    if (!el) { toast('আগে একটি layer select করুন'); return; }
    if (!el.keys) el.keys = {};
    if (!el.keys[prop]) el.keys[prop] = [];
    upsertKey(el.keys[prop], t, v, ease);
    pushHist(); render();
    toast(layerName(el) + ' · ' + prop + ' keyframe @ ' + t + 's');
  });
  $('tlTracks').addEventListener('click', function (e) {
    var k = e.target.closest('.tl-key');
    if (!k) return;
    seekTl(+k.dataset.t);
  });
  $('tlTracks').addEventListener('contextmenu', function (e) {
    var k = e.target.closest('.tl-key');
    if (!k) return;
    e.preventDefault();
    var prop = k.dataset.prop, idx = +k.dataset.idx;
    if (k.dataset.layer === '__cam') {
      camKeys.splice(idx, 1);
    } else {
      var el = getEl(k.dataset.layer);
      if (el && el.keys && el.keys[prop]) el.keys[prop].splice(idx, 1);
      pushHist();
    }
    render();
    toast('Keyframe deleted');
  });
  $('tlRuler').addEventListener('pointerdown', function (e) {
    var r = $('tlRuler').getBoundingClientRect();
    seekTl((e.clientX - r.left) / r.width * tlDur());
  });

  /* audio sync */
  $('drawAudioBtn').addEventListener('click', function () { $('drawAudioFile').click(); });
  $('drawAudioFile').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    if (tlAudio.src && tlAudio.src.indexOf('blob:') === 0) URL.revokeObjectURL(tlAudio.src);
    tlAudio.src = URL.createObjectURL(f);
    $('drawAudioName').textContent = f.name;
    toast('Audio যোগ হয়েছে — Play চাপলে timeline-এর সাথে sync হবে');
    e.target.value = '';
  });

  /* captions (WebVTT) */
  function parseVtt(txt) {
    var out = [], lines = String(txt).replace(/\r/g, '').split('\n'), cur = null;
    function ts2(s) {
      var p = s.trim().split(':').map(Number);
      if (p.length === 3) return p[0] * 3600 + p[1] * 60 + (p[2] || 0);
      if (p.length === 2) return p[0] * 60 + (p[1] || 0);
      return parseFloat(s) || 0;
    }
    lines.forEach(function (ln) {
      var m = ln.split('-->').map(function (s) { return s.trim(); });
      if (m.length === 2 && /\d/.test(m[0].split(' ')[0])) {
        cur = { start: ts2(m[0].split(' ')[0]), end: ts2(m[1].split(' ')[0]), text: '' };
        out.push(cur);
      } else if (cur && ln.trim()) {
        cur.text += (cur.text ? '\n' : '') + ln.trim();
      } else if (!ln.trim()) {
        cur = null;
      }
    });
    return out.filter(function (c) { return c.text; });
  }
  function fmtVttTime(s) {
    s = Math.max(0, s);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60), ms = Math.round((s - Math.floor(s)) * 1000);
    function p2(v) { return (v < 10 ? '0' : '') + v; }
    return p2(h) + ':' + p2(m) + ':' + p2(sec) + '.' + ('00' + ms).slice(-3);
  }
  function updateCaption() {
    var ov = $('capOverlay');
    if (!ov) return;
    var cue = null;
    for (var i = 0; i < captions.length; i++) {
      if (tlNow >= captions[i].start && tlNow < captions[i].end) { cue = captions[i]; break; }
    }
    if (!cue) { ov.innerHTML = ''; return; }
    ov.className = 'cap-overlay ' + ($('capPos').value === 'top' ? 'cap-top' : 'cap-bottom') +
      ($('drawStageTheme').value === 'light' ? ' cap-light' : '');
    ov.innerHTML = '<span class="cap-text" style="font-size:' + ($('capSize').value || 18) + 'px">' +
      cue.text.split('\n').map(escapeXml).join('<br>') + '</span>';
  }
  $('drawVttBtn').addEventListener('click', function () { $('drawVttFile').click(); });
  $('drawVttFile').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    f.text().then(function (txt) {
      captions = parseVtt(txt);
      render();
      toast(captions.length + ' caption cue(s) যোগ হয়েছে');
    });
    e.target.value = '';
  });
  $('drawVttDemoBtn').addEventListener('click', function () {
    var d = tlDur();
    captions = [
      { start: Math.min(0.3, d * 0.1), end: Math.min(1.8, d * 0.36), text: 'Welcome to SVG Studio' },
      { start: Math.min(2.0, d * 0.4), end: Math.min(3.6, d * 0.72), text: 'Animate on the timeline —\naudio sync + captions' },
      { start: Math.min(3.8, d * 0.76), end: Math.max(d * 0.96, Math.min(3.9, d * 0.76) + 0.4), text: 'Export a tiny animated SVG' }
    ];
    seekTl(captions[0].start);
    toast('Demo captions যোগ হয়েছে');
  });
  $('drawVttExportBtn').addEventListener('click', function () {
    if (!captions.length) { toast('কোনো captions নেই'); return; }
    var txt = 'WEBVTT\n\n' + captions.map(function (c) {
      return fmtVttTime(c.start) + ' --> ' + fmtVttTime(c.end) + '\n' + c.text;
    }).join('\n\n') + '\n';
    downloadBlob(new Blob([txt], { type: 'text/vtt' }), 'captions.vtt');
  });
  $('capPos').addEventListener('change', updateCaption);
  $('capSize').addEventListener('change', updateCaption);
  function hasAnyKeys() {
    if (camKeys.length) return true;
    return els.some(function (e) { return e.keys && Object.keys(e.keys).some(function (k) { return e.keys[k] && e.keys[k].length; }); });
  }
  function smilAnim(attr, ks, fmt) {
    var dur = tlDur();
    var arr = ks.slice().sort(function (a, b) { return a.t - b.t; });
    if (arr[0].t > 0) arr.unshift({ t: 0, v: arr[0].v, ease: arr[0].ease });
    var last = arr[arr.length - 1];
    if (last.t < dur) arr.push({ t: dur, v: evalKeys(ks, dur, last.v), ease: 'linear' });
    var splMap = { linear: '0 0 1 1', in: '0.42 0 1 1', out: '0 0 0.58 1', inout: '0.42 0 0.58 1' };
    var vals = arr.map(function (k) { return fmt(k.v); }).join(';');
    var kts = arr.map(function (k) { return Math.round(k.t / dur * 1000) / 1000; }).join(';');
    var spl = arr.slice(1).map(function (k) { return splMap[k.ease || 'linear'] || splMap.linear; }).join(';');
    var rep = $('tlLoop').checked ? 'repeatCount="indefinite"' : 'repeatCount="1" fill="freeze"';
    return '<animate attributeName="' + attr + '" dur="' + dur + 's" ' + rep + ' calcMode="spline" keyTimes="' + kts + '" keySplines="' + spl + '" values="' + vals + '"/>';
  }
  function smilTrans(type, ks, fmt) {
    var dur = tlDur();
    var arr = ks.slice().sort(function (a, b) { return a.t - b.t; });
    if (arr[0].t > 0) arr.unshift({ t: 0, v: arr[0].v, ease: arr[0].ease });
    var last = arr[arr.length - 1];
    if (last.t < dur) arr.push({ t: dur, v: evalKeys(ks, dur, last.v), ease: 'linear' });
    var splMap = { linear: '0 0 1 1', in: '0.42 0 1 1', out: '0 0 0.58 1', inout: '0.42 0 0.58 1' };
    var vals = arr.map(function (k) { return fmt(k.v); }).join(';');
    var kts = arr.map(function (k) { return Math.round(k.t / dur * 1000) / 1000; }).join(';');
    var spl = arr.slice(1).map(function (k) { return splMap[k.ease || 'linear'] || splMap.linear; }).join(';');
    var rep = $('tlLoop').checked ? 'repeatCount="indefinite"' : 'repeatCount="1" fill="freeze"';
    return '<animateTransform attributeName="transform" type="' + type + '" additive="sum" dur="' + dur + 's" ' + rep + ' calcMode="spline" keyTimes="' + kts + '" keySplines="' + spl + '" values="' + vals + '"/>';
  }
  function exportAnimatedSvg() {
    var dur = tlDur();
    var layers = orderedEls().filter(function (e) { return e.visible !== false; }).map(function (el) {
      var ks = el.keys || {};
      var base;
      if (el.extrude) {
        base = extrudeMarkup(el) || '<g data-id="' + el.id + '"></g>';
      } else {
        base = elToSvg(el, true, null);
        if (el.type === 'path' && ks.draw && ks.draw.length) {
          base = base.replace(/\/>$/, ' pathLength="100">' + smilAnim('stroke-dashoffset', ks.draw, function (v) { return Math.round((1 - Math.max(0, Math.min(1, v))) * 100); }) + '</path>');
        }
        base = wrap3d(el, base);
      }
      var anims = '';
      var hasTrans = ['tx', 'ty', 'scale'].some(function (k) { return ks[k] && ks[k].length; });
      if (hasTrans) {
        var b = bboxOf(el), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
        var uniq = {};
        uniq[0] = 1; uniq[Math.round(dur * 100) / 100] = 1;
        ['tx', 'ty', 'scale'].forEach(function (pr) { (ks[pr] || []).forEach(function (k) { uniq[Math.round(k.t * 100) / 100] = 1; }); });
        var times = Object.keys(uniq).map(Number).sort(function (a, c) { return a - c; });
        var vals = times.map(function (t) {
          var tx = evalKeys(ks.tx || [], t, 0), ty = evalKeys(ks.ty || [], t, 0), s = evalKeys(ks.scale || [], t, 1);
          return Math.round((tx + cx * (1 - s)) * 10) / 10 + ' ' + Math.round((ty + cy * (1 - s)) * 10) / 10;
        }).join(';');
        var kts = times.map(function (t) { return Math.round(t / dur * 1000) / 1000; }).join(';');
        var rep = $('tlLoop').checked ? 'repeatCount="indefinite"' : 'repeatCount="1" fill="freeze"';
        anims += '<animateTransform attributeName="transform" type="translate" additive="sum" dur="' + dur + 's" ' + rep + ' calcMode="linear" values="' + vals + '" keyTimes="' + kts + '"/>';
      }
      if (ks.rot && ks.rot.length) {
        var bb2 = bboxOf(el), rcx = (bb2[0] + bb2[2]) / 2, rcy = (bb2[1] + bb2[3]) / 2;
        anims += smilTrans('rotate', ks.rot, function (v) { return Math.round(v * 10) / 10 + ' ' + Math.round(rcx * 10) / 10 + ' ' + Math.round(rcy * 10) / 10; });
      }
      if (ks.opacity && ks.opacity.length) {
        anims += smilAnim('opacity', ks.opacity, function (v) { return Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000; });
      }
      return anims ? '<g>' + anims + base + '</g>' : base;
    }).join('');
    var inner = '';
    if ($('draw-bg').checked) inner += '<rect width="' + DW + '" height="' + DH + '" fill="#101828"/>';
    if (camKeys.length) {
      var camAnim = smilTrans('scale', camKeys, function (v) { var s = Math.round(v * 1000) / 1000; return s + ' ' + s; });
      inner += '<g transform="translate(' + (DW / 2) + ' ' + (DH / 2) + ')"><g>' + camAnim + '<g transform="translate(' + (-DW / 2) + ' ' + (-DH / 2) + ')">' + layers + '</g></g></g>';
    } else {
      inner += layers;
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + DW + '" height="' + DH +
      '" viewBox="0 0 ' + DW + ' ' + DH + '" role="img"><title>SVG Studio animated drawing</title>' + inner + '</svg>';
  }

  /* ---------------- export ---------------- */
  function exportSvg() {
    var inner = '';
    if ($('draw-bg').checked) inner += '<rect width="' + DW + '" height="' + DH + '" fill="#101828"/>';
    if ($('draw-anim').checked) {
      inner += '<style>.draw{stroke-dasharray:100;stroke-dashoffset:100;animation:drawIn 1.8s ease forwards}@keyframes drawIn{to{stroke-dashoffset:0}}</style>';
    }
    var layers = orderedEls().filter(function (e) { return e.visible !== false; }).map(function (e) { return layerSvg(e, true, tlNow); }).join('');
    var camS2 = camScaleAt(tlNow);
    if (camS2 !== 1) layers = '<g transform="translate(' + (DW / 2) + ' ' + (DH / 2) + ') scale(' + n3(camS2) + ') translate(' + (-DW / 2) + ' ' + (-DH / 2) + ')">' + layers + '</g>';
    inner += layers;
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
  $('drawShareBtn').addEventListener('click', function () { copyText(hasAnyKeys() ? exportAnimatedSvg() : exportSvg(), 'SVG code copied'); });
  $('drawCopyBtn').addEventListener('click', function () {
    if (!selIds.length) { toast('আগে shape select করুন'); return; }
    var inner = els.filter(function (el) { return selIds.indexOf(el.id) >= 0; }).map(function (el) { return layerSvg(el, false, tlNow); }).join('');
    copyText('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + DW + ' ' + DH + '">' + inner + '</svg>', 'Selection copied as SVG');
    clipboard = selIds.map(function (id) { var el = getEl(id); return el ? clone(el) : null; }).filter(Boolean);
  });

  /* ---------------- gallery ---------------- */
  var GKEY = 'svgStudioGalleryV1';
  function loadGallery() {
    try { return JSON.parse(localStorage.getItem(GKEY)) || []; } catch (e) { return []; }
  }
  function thumbSvg(entry) {
    var inner = entry.els.filter(function (e) { return e.visible !== false; }).map(function (e) { return layerSvg(e, false, 0); }).join('');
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
  function applyArtSize(w, h) {
    DW = clamp(w, 100, 4000);
    DH = clamp(h, 100, 4000);
    $('draw-art-w').value = DW;
    $('draw-art-h').value = DH;
    updateViewBox(); renderRulers(); renderGuides(); render();
  }
  document.querySelectorAll('.art-preset').forEach(function (btn) {
    btn.addEventListener('click', function () { applyArtSize(+btn.dataset.w, +btn.dataset.h); });
  });
  $('drawFitArtBtn').addEventListener('click', function () {
    if (!els.length) { toast('কিছু আঁকা হয়নি'); return; }
    function unionBbox() {
      var b = null;
      els.forEach(function (el) {
        if (el.visible === false) return;
        var e = bboxOf(el);
        b = b ? [Math.min(b[0], e[0]), Math.min(b[1], e[1]), Math.max(b[2], e[2]), Math.max(b[3], e[3])] : e;
      });
      return b;
    }
    var b = unionBbox();
    if (!b) return;
    var bw = Math.max(1, b[2] - b[0]), bh = Math.max(1, b[3] - b[1]);
    var s = Math.min(Math.min(DW / bw, DH / bh) * 0.92, 4);
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    els.forEach(function (el) { scaleEl(el, s, s, cx, cy); });
    var b2 = unionBbox();
    if (b2) {
      var dx = Math.round(DW / 2 - (b2[0] + b2[2]) / 2), dy = Math.round(DH / 2 - (b2[1] + b2[3]) / 2);
      els.forEach(function (el) { moveEl(el, dx, dy); });
    }
    pushHist(); render();
    toast('Artwork artboard-এ fit হয়েছে');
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
      drawCmd('Toggle 3D on selected layer', '', function () {
        if (selIds.length !== 1) { toast('আগে একটি layer select করুন'); return; }
        var el = getEl(selIds[0]);
        if (!el) return;
        if (!el.d3) el.d3 = { on: false, rx: 0, ry: 0, rz: 0, z: 0, ox: 0, oy: 0 };
        el.d3.on = !el.d3.on;
        pushHist(); render();
      }),
      drawCmd('Add 3D cube demo', '', function () { $('drawCubeBtn').click(); }),
      drawCmd('Extrude selected to 3D', '', function () { $('drawExtrudeBtn').click(); }),
      drawCmd('Download spinning 3D SVG', '', function () { $('drawSpin3dBtn').click(); }),
      drawCmd('Play / pause timeline', '', function () { $('tlPlayBtn').click(); }),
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
  /* Autosave: a refresh keeps the drawing (localStorage, 400ms debounce). */
  var drawSaveT = null;
  function persistDraw() {
    clearTimeout(drawSaveT);
    drawSaveT = setTimeout(function () {
      try { localStorage.setItem('svgStudioDrawV1', JSON.stringify({ els: els, seq: seq })); } catch (e) {}
    }, 400);
  }
  try {
    var savedDraw = JSON.parse(localStorage.getItem('svgStudioDrawV1') || 'null');
    if (savedDraw && savedDraw.els && savedDraw.els.length) { els = savedDraw.els; seq = savedDraw.seq || els.length; }
  } catch (e) {}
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
