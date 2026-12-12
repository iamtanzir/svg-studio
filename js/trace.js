/*
 * trace.js — "Trace On": free, client-side image → layered SVG tracing.
 *
 * Redraws any image as a structured, editable SVG. No model download,
 * no API key, no server — this runs the classic tracing pipeline locally:
 *
 *   1. Median-cut colour quantization (N colours, N = 2..16)
 *   2. Per-colour marching-squares contours over the quantized field
 *   3. Collinear simplification + loop assembly (fill-rule: evenodd)
 *   4. One editable <path> per colour layer, dominant colour as base rect
 *
 * The result is unlimited-resolution vector artwork you can keep editing:
 * paths are real contours, not a grid of rectangles.
 */
(function () {
  'use strict';

  function pack(r, g, b) { return (r << 16) | (g << 8) | b; }
  function chan(p, c) { return c === 0 ? (p >> 16) & 255 : c === 1 ? (p >> 8) & 255 : p & 255; }
  function hex(p) {
    var s = p.toString(16);
    while (s.length < 6) s = '0' + s;
    return '#' + s;
  }

  /*
   * Palette: 5-bit/channel histogram → farthest-point seeding →
   * weighted Lloyd (k-means) refinement. Deterministic and robust for
   * skewed images (unlike median-cut, which blends a small colour
   * cluster into the dominant one). pixels: packed ints.
   * Returns [{color,count}] sorted by count desc (dominant first).
   */
  function quantizePalette(pixels, maxColors) {
    if (!pixels.length) return [];
    var hist = {};
    for (var i = 0; i < pixels.length; i++) {
      var p = pixels[i], k = ((chan(p, 0) >> 3) << 10) | ((chan(p, 1) >> 3) << 5) | (chan(p, 2) >> 3);
      var bin = hist[k];
      if (!bin) bin = hist[k] = { n: 0, r: 0, g: 0, b: 0 };
      bin.n++; bin.r += chan(p, 0); bin.g += chan(p, 1); bin.b += chan(p, 2);
    }
    var bins = Object.keys(hist).map(function (k) {
      var b = hist[k];
      return { n: b.n, r: b.r / b.n, g: b.g / b.n, b: b.b / b.n };
    }).sort(function (a, b) { return b.n - a.n; });
    var want = Math.min(maxColors, bins.length);
    var centers = [[bins[0].r, bins[0].g, bins[0].b]];
    function dist2(a, r, g, b) { var dr = a[0] - r, dg = a[1] - g, db = a[2] - b; return dr * dr + dg * dg + db * db; }
    while (centers.length < want) {
      var bestBin = null, bestScore = -1;
      for (var j = 0; j < bins.length; j++) {
        var bn = bins[j], md = Infinity;
        for (var c = 0; c < centers.length; c++) { var d = dist2(centers[c], bn.r, bn.g, bn.b); if (d < md) md = d; }
        var score = md * bn.n;
        if (score > bestScore) { bestScore = score; bestBin = bn; }
      }
      if (!bestBin || bestScore <= 0) break;
      centers.push([bestBin.r, bestBin.g, bestBin.b]);
    }
    /* Lloyd refinement over histogram bins (weighted by bin count). */
    for (var it = 0; it < 10; it++) {
      var sums = centers.map(function () { return { r: 0, g: 0, b: 0, n: 0 }; });
      bins.forEach(function (bn) {
        var bi = 0, bd = Infinity;
        centers.forEach(function (ct, ci) { var d = dist2(ct, bn.r, bn.g, bn.b); if (d < bd) { bd = d; bi = ci; } });
        var s = sums[bi]; s.r += bn.r * bn.n; s.g += bn.g * bn.n; s.b += bn.b * bn.n; s.n += bn.n;
      });
      var moved = 0;
      centers = centers.map(function (ct, ci) {
        var s = sums[ci];
        if (!s.n) return ct;
        var nc = [s.r / s.n, s.g / s.n, s.b / s.n];
        moved += dist2(ct, nc[0], nc[1], nc[2]);
        return nc;
      });
      if (moved < 1) break;
    }
    var counts = centers.map(function () { return 0; });
    bins.forEach(function (bn) {
      var bi = 0, bd = Infinity;
      centers.forEach(function (ct, ci) { var d = dist2(ct, bn.r, bn.g, bn.b); if (d < bd) { bd = d; bi = ci; } });
      counts[bi] += bn.n;
    });
    return centers.map(function (ct, ci) {
      return { color: pack(Math.round(ct[0]), Math.round(ct[1]), Math.round(ct[2])), count: counts[ci] };
    }).filter(function (e) { return e.count > 0; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  function nearest(palette, p) {
    var best = 0, bd = Infinity;
    var pr = chan(p, 0), pg = chan(p, 1), pb = chan(p, 2);
    for (var i = 0; i < palette.length; i++) {
      var dr = pr - chan(palette[i].color, 0), dg = pg - chan(palette[i].color, 1), db = pb - chan(palette[i].color, 2);
      var d = dr * dr + dg * dg + db * db;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /* edge ids: 0=top 1=right 2=bottom 3=left */
  var SEGMENTS = {
    1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[0, 1]],
    5: [[0, 3], [2, 1]], 6: [[0, 2]], 7: [[0, 3]],
    8: [[0, 3]], 9: [[0, 2]], 10: [[0, 1], [3, 2]],
    11: [[0, 1]], 12: [[3, 1]], 13: [[2, 1]], 14: [[3, 2]]
  };

  function key(x, y) { return (x * 2) + ',' + (y * 2); } /* coords are multiples of 0.5 */

  function loopsForColor(field, W, H, colorIdx) {
    /* field: palette indices, padded by 1 → width W+2, height H+2 */
    var PW = W + 2;
    function inside(px, py) { return field[py * PW + px] === colorIdx; }
    var segs = [];
    for (var cy = 0; cy < H + 1; cy++) {
      for (var cx = 0; cx < W + 1; cx++) {
        var tl = inside(cx, cy) ? 8 : 0, tr = inside(cx + 1, cy) ? 4 : 0;
        var br = inside(cx + 1, cy + 1) ? 2 : 0, bl = inside(cx, cy + 1) ? 1 : 0;
        var idx = tl | tr | br | bl;
        var pair = SEGMENTS[idx];
        if (!pair) continue;
        /* original-space corner coords (pad offset -1), edge midpoints */
        var E = [
          [cx - 0.5, cy - 1],        /* top */
          [cx, cy - 0.5],            /* right */
          [cx - 0.5, cy],            /* bottom */
          [cx - 1, cy - 0.5]         /* left */
        ];
        for (var s = 0; s < pair.length; s++) {
          segs.push({ a: E[pair[s][0]], b: E[pair[s][1]], used: false });
        }
      }
    }
    var atPoint = {};
    segs.forEach(function (s, i) {
      [s.a, s.b].forEach(function (p) {
        var k = key(p[0], p[1]);
        (atPoint[k] = atPoint[k] || []).push(i);
      });
    });
    function other(seg, p) { return (seg.a[0] === p[0] && seg.a[1] === p[1]) ? seg.b : seg.a; }
    var loops = [];
    segs.forEach(function (first, i) {
      if (first.used) return;
      first.used = true;
      var pts = [first.a, first.b];
      /* walk forward from b */
      var prevSeg = i, curPt = first.b, guard = 0;
      while (guard++ < segs.length + 2) {
        var cand = atPoint[key(curPt[0], curPt[1])] || [];
        var nxt = -1;
        for (var j = 0; j < cand.length; j++) {
          if (cand[j] !== prevSeg && !segs[cand[j]].used) { nxt = cand[j]; break; }
        }
        if (nxt < 0) break;
        segs[nxt].used = true;
        var np = other(segs[nxt], curPt);
        if (np[0] === pts[0][0] && np[1] === pts[0][1]) { curPt = np; break; }
        pts.push(np);
        prevSeg = nxt; curPt = np;
      }
      /* walk backward from a (open chains left by saddle ambiguity) */
      prevSeg = i; curPt = first.a; guard = 0;
      var prefix = [];
      while (guard++ < segs.length + 2) {
        var cand2 = atPoint[key(curPt[0], curPt[1])] || [];
        var nxt2 = -1;
        for (var j2 = 0; j2 < cand2.length; j2++) {
          if (cand2[j2] !== prevSeg && !segs[cand2[j2]].used) { nxt2 = cand2[j2]; break; }
        }
        if (nxt2 < 0) break;
        segs[nxt2].used = true;
        var np2 = other(segs[nxt2], curPt);
        if (np2[0] === pts[pts.length - 1][0] && np2[1] === pts[pts.length - 1][1]) break;
        prefix.unshift(np2);
        prevSeg = nxt2; curPt = np2;
      }
      pts = prefix.concat(pts);
      if (pts.length >= 3) loops.push(simplify(pts));
    });
    return loops.filter(function (l) { return l.length >= 3; });
  }

  function simplify(pts) {
    var closed = pts.length > 2 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
    var list = closed ? pts.slice(0, -1) : pts.slice();
    var changed = true, guard = 0;
    while (changed && list.length > 3 && guard++ < 4) {
      changed = false;
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var a = list[(i - 1 + list.length) % list.length], b = list[i], c = list[(i + 1) % list.length];
        var cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (Math.abs(cross) < 1e-9) { changed = true; continue; }
        out.push(b);
      }
      if (out.length >= 3) list = out;
    }
    return list;
  }

  function pathD(loops) {
    return loops.map(function (l) {
      return 'M' + l.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
    }).join('');
  }

  /*
   * tracePixels(rgba, w, h, {colors, maxWidth}) → pure, Node-testable core.
   * rgba: Uint8ClampedArray-like RGBA at (w,h). Alpha composited on white.
   */
  function tracePixels(rgba, w, h, opts) {
    opts = opts || {};
    var maxColors = Math.max(2, Math.min(16, opts.colors || 8));
    var packed = new Array(w * h);
    for (var i = 0; i < w * h; i++) {
      var o = i * 4, a = rgba[o + 3] / 255;
      packed[i] = pack(
        Math.round(rgba[o] * a + 255 * (1 - a)),
        Math.round(rgba[o + 1] * a + 255 * (1 - a)),
        Math.round(rgba[o + 2] * a + 255 * (1 - a)));
    }
    var palette = quantizePalette(packed, maxColors);
    var PW = w + 2, PH = h + 2;
    var field = new Int16Array(PW * PH).fill(-1);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        field[(y + 1) * PW + (x + 1)] = nearest(palette, packed[y * w + x]);
      }
    }
    var totalLoops = 0, layers = [];
    for (var ci = 1; ci < palette.length; ci++) {
      var loops = loopsForColor(field, w, h, ci);
      totalLoops += loops.length;
      if (loops.length) layers.push({ color: hex(palette[ci].color), d: pathD(loops), loops: loops.length });
    }
    var svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img">' +
      '<title>Traced with SVG Studio (Trace-On)</title>' +
      '<rect width="' + w + '" height="' + h + '" fill="' + hex(palette[0].color) + '"/>' +
      layers.map(function (l) {
        return '<path fill-rule="evenodd" fill="' + l.color + '" d="' + l.d + '"/>';
      }).join('') +
      '</svg>';
    return {
      svg: svg, palette: palette.map(function (p) { return { color: hex(p.color), p: p.color, count: p.count }; }),
      layers: layers.length, loops: totalLoops, width: w, height: h,
      bytes: new Blob([svg]).size
    };
  }

  /* Browser wrapper: HTMLImageElement/canvas → scaled RGBA → tracePixels. */
  function traceImage(img, opts) {
    opts = opts || {};
    var maxW = Math.max(60, Math.min(640, opts.maxWidth || 320));
    var scale = Math.min(1, maxW / img.naturalWidth);
    var w = Math.max(8, Math.round(img.naturalWidth * scale));
    var h = Math.max(8, Math.round(img.naturalHeight * scale));
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    var data = ctx.getImageData(0, 0, w, h).data;
    return tracePixels(data, w, h, opts);
  }

  var kit = { tracePixels: tracePixels, traceImage: traceImage, quantizePalette: quantizePalette, medianCut: quantizePalette };
  if (typeof module !== 'undefined' && module.exports) module.exports = kit;
  if (typeof window !== 'undefined') window.TraceKit = kit;
})();
