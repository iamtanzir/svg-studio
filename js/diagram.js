/*
 * diagram.js - text outline -> editable SVG diagram (offline, no AI service).
 * Napkin-AI-style: paste an outline, get a clean flow chart made of real
 * <rect>/<path>/<text> elements (nothing rasterised).
 * Runs in the browser (window.DiagramKit) and in Node (module.exports).
 */
(function () {
  'use strict';

  var W = 1200, H = 630, M = 48;
  var FONT = "'Avenir Next','Segoe UI',system-ui,Arial,sans-serif";
  var MAX_NODES = 40;
  var BOX_H = 50, GAP = 26, ROW = 112, FS = 19;
  var seq = 0;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function n1(v) { return Math.round(v * 10) / 10; }

  /* ---------- parse an indented outline into a tree ---------- */
  function parseOutline(text) {
    var root = { label: '', depth: -1, children: [] };
    var stack = [root];
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\t/g, '    ');
      if (!line.trim()) return;
      var indent = line.match(/^\s*/)[0].length;
      var label = line.trim()
        .replace(/^[-*+•]\s+/, '')
        .replace(/^\d+[.)]\s+/, '')
        .replace(/^#+\s*/, '').trim();
      if (!label) return;
      var depth = Math.min(4, Math.floor(indent / 2));
      while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop();
      var node = { label: label, depth: depth, children: [] };
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    });
    return root.children;
  }

  function walk(roots, fn) { roots.forEach(function visit(n) { fn(n); n.children.forEach(visit); }); }
  function countNodes(roots) { var c = 0; walk(roots, function () { c++; }); return c; }

  /* ---------- text wrapping that never overflows the box ---------- */
  function maxCharsFor(innerW) { return Math.max(6, Math.floor(innerW / (FS * 0.55))); }
  function wrapLabel(label, maxChars) {
    var words = String(label).split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    words.forEach(function (word) {
      var candidate = cur ? cur + ' ' + word : word;
      if (candidate.length <= maxChars) { cur = candidate; return; }
      if (cur) lines.push(cur);
      cur = word.length > maxChars ? word.slice(0, maxChars - 1) + '…' : word;
    });
    if (cur) lines.push(cur);
    if (lines.length > 2) {
      lines = lines.slice(0, 2);
      lines[1] = lines[1].slice(0, Math.max(1, maxChars - 1)) + '…';
    }
    return lines;
  }
  function linesFor(label, w, style) {
    return wrapLabel(label, maxCharsFor((style === 'cards' ? w - 54 : w - 22)));
  }

  /* ---------- tidy-tree layout: every subtree owns a horizontal band,
     so boxes can never overlap; long labels get wider boxes ---------- */
  function boxW(label) { return Math.max(140, Math.min(320, 34 + label.length * 8.6)); }

  function layout(roots, opts) {
    opts = opts || {};
    var gap = opts.gap || GAP, row = opts.row || ROW;
    var nodes = [], id = 0;
    function size(n) {
      n.w = boxW(n.label); n.h = BOX_H;
      if (!n.children.length) { n.sub = n.w; return n.sub; }
      var sum = 0;
      n.children.forEach(function (c, i) { sum += size(c) + (i ? gap : 0); });
      n.sub = Math.max(n.w, sum);
      return n.sub;
    }
    function place(n, left, depth, parent) {
      var myId = id++;
      var cx = left + n.sub / 2;
      nodes.push({ id: myId, label: n.label, x: cx - n.w / 2, y: depth * row, w: n.w, h: n.h, depth: depth, parent: parent });
      if (!n.children.length) return;
      var block = n.children.reduce(function (a, c, i) { return a + c.sub + (i ? gap : 0); }, 0);
      var childLeft = left + (n.sub - block) / 2;
      n.children.forEach(function (c) {
        place(c, childLeft, depth + 1, myId);
        childLeft += c.sub + gap;
      });
    }
    var total = roots.reduce(function (a, r, i) { return a + size(r) + (i ? gap : 0); }, 0);
    var left = 0;
    roots.forEach(function (r) { place(r, left, 0, null); left += r.sub + gap; });
    var maxDepth = 0;
    nodes.forEach(function (n) { if (n.depth > maxDepth) maxDepth = n.depth; });
    return { nodes: nodes, width: total, height: (maxDepth + 1) * row };
  }

  function fitBox(nodes) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(function (n) {
      minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w); maxY = Math.max(maxY, n.y + n.h);
    });
    if (!nodes.length) return { scale: 1, tx: 0, ty: 0 };
    var scale = Math.min(1, (W - M * 2) / Math.max(1, maxX - minX), (H - M * 2) / Math.max(1, maxY - minY));
    return {
      scale: scale,
      tx: (W - (maxX - minX) * scale) / 2 - minX * scale,
      ty: (H - (maxY - minY) * scale) / 2 - minY * scale
    };
  }

  /* ---------- the SVG ---------- */
  function buildDiagramSVG(opts) {
    opts = opts || {};
    var style = opts.style === 'cards' ? 'cards' : 'flow';
    var accent = /^#[0-9a-f]{6}$/i.test(opts.accent || '') ? opts.accent : '#22d3ee';
    var w = opts.width || W, h = opts.height || H;
    var roots = parseOutline(opts.text);
    var nodes = layout(roots, { gap: GAP, row: ROW }).nodes;
    var title = roots.length ? roots[0].label : 'Diagram';
    var mid = 'diagArrow' + (++seq);
    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img">');
    out.push('<title>' + esc(title) + '</title>');
    out.push('<defs><marker id="' + mid + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="' + accent + '"/></marker></defs>');
    out.push('<rect width="' + w + '" height="' + h + '" fill="#0b1220"/>');
    if (!nodes.length) {
      out.push('<text x="' + (w / 2) + '" y="' + (h / 2) + '" text-anchor="middle" font-family="' + FONT + '" font-size="26" fill="#b9c7dd">Write an outline - one line per box, indent for children.</text>');
      out.push('</svg>');
      return out.join('');
    }
    var fit = fitBox(nodes);
    out.push('<g transform="translate(' + n1(fit.tx) + ' ' + n1(fit.ty) + ') scale(' + (Math.round(fit.scale * 1000) / 1000) + ')">');
    /* connectors first, so boxes paint over their ends */
    nodes.forEach(function (n) {
      if (n.parent == null) return;
      var p = nodes[n.parent];
      var px = p.x + p.w / 2, py = p.y + p.h, cx = n.x + n.w / 2, cy = n.y;
      if (style === 'flow') {
        var midY = (py + cy) / 2;
        out.push('<path d="M' + n1(px) + ' ' + n1(py) + ' V' + n1(midY) + ' H' + n1(cx) + ' V' + n1(cy) +
          '" fill="none" stroke="' + accent + '" stroke-opacity="0.55" stroke-width="2" marker-end="url(#' + mid + ')"/>');
      } else {
        out.push('<path d="M' + n1(px) + ' ' + n1(py) + ' V' + n1(cy) +
          '" fill="none" stroke="' + accent + '" stroke-opacity="0.3" stroke-width="2"/>');
      }
    });
    nodes.forEach(function (n, i) {
      var isRoot = n.depth === 0;
      var lines = linesFor(n.label, n.w, style);
      if (style === 'flow') {
        out.push('<rect x="' + n1(n.x) + '" y="' + n1(n.y) + '" width="' + n1(n.w) + '" height="' + n1(n.h) +
          '" rx="12" fill="' + (isRoot ? accent : 'rgba(255,255,255,0.055)') + '"' +
          (isRoot ? '' : ' stroke="' + accent + '" stroke-opacity="0.65"') + '/>');
      } else {
        out.push('<rect x="' + n1(n.x) + '" y="' + n1(n.y) + '" width="' + n1(n.w) + '" height="' + n1(n.h) +
          '" rx="14" fill="rgba(255,255,255,0.05)" stroke="' + accent + '" stroke-opacity="0.35"/>');
        out.push('<circle cx="' + n1(n.x + 26) + '" cy="' + n1(n.y + n.h / 2) + '" r="13" fill="' + accent + '"/>');
        out.push('<text x="' + n1(n.x + 26) + '" y="' + n1(n.y + n.h / 2 + 5) + '" text-anchor="middle" font-family="' + FONT +
          '" font-size="14" font-weight="800" fill="#05222b">' + (i + 1) + '</text>');
      }
      var tx = style === 'cards' ? n.x + 50 : n.x + n.w / 2;
      var anchor = style === 'cards' ? 'start' : 'middle';
      var base = n.y + n.h / 2 + (lines.length > 1 ? 3 : 7);
      if (lines.length > 1) base -= 11;
      lines.forEach(function (line, li) {
        out.push('<text x="' + n1(tx) + '" y="' + n1(base + li * 22) + '" text-anchor="' + anchor + '" font-family="' + FONT +
          '" font-size="' + FS + '" font-weight="600" fill="' +
          (isRoot && style === 'flow' ? '#05222b' : '#f2f6fc') + '">' + esc(line) + '</text>');
      });
    });
    out.push('</g></svg>');
    return out.join('');
  }

  /* ---------- audit: the same invariants the tests rely on ---------- */
  function auditDiagram(opts) {
    opts = opts || {};
    var style = opts.style === 'cards' ? 'cards' : 'flow';
    var roots = parseOutline(opts.text);
    var total = countNodes(roots);
    var L = layout(roots, { gap: GAP, row: ROW });
    var checks = [];
    checks.push({ label: 'Outline has content', pass: total > 0, detail: total + ' box(es)' });
    checks.push({ label: 'Within ' + MAX_NODES + ' boxes', pass: total <= MAX_NODES, detail: total + '/' + MAX_NODES });
    var fit = fitBox(L.nodes);
    checks.push({ label: 'Readable at this size', pass: total === 0 || fit.scale >= 0.55, detail: Math.round(fit.scale * 100) + '% scale' });
    var truncated = L.nodes.filter(function (n) {
      return linesFor(n.label, n.w, style).some(function (l) { return /…$/.test(l); });
    }).length;
    checks.push({ label: 'Labels not shortened', pass: truncated === 0, detail: truncated ? truncated + ' shortened' : 'all fit' });
    var overlap = false;
    for (var i = 0; i < L.nodes.length && !overlap; i++) {
      for (var j = i + 1; j < L.nodes.length; j++) {
        var a = L.nodes[i], b = L.nodes[j];
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) { overlap = true; break; }
      }
    }
    checks.push({ label: 'No overlapping boxes', pass: !overlap });
    return checks;
  }

  var kit = {
    parseOutline: parseOutline, layout: layout, buildDiagramSVG: buildDiagramSVG,
    auditDiagram: auditDiagram, countNodes: countNodes, MAX_NODES: MAX_NODES, W: W, H: H
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = kit;
  if (typeof window !== 'undefined') window.DiagramKit = kit;
})();
