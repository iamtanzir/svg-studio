/*
 * banners.js — Banner template system for Tanzir's free-tools family.
 *
 * One unified, editable 1200x630 SVG template (real <text>, not raster)
 * refined from the three original banners (Digital Note, writewell,
 * Mr.Robot). Refinement preserves each product's identity (colours,
 * headline, card) with the audited flaws fixed.
 *
 * Runs in the browser (window.BannerKit) and in Node (module.exports)
 * so scripts/export-banners.js can write output/*.svg offline.
 */
(function () {
  'use strict';

  var DISPLAY = "Archivo,'Arial Black',Arial,Helvetica,sans-serif";
  var BODY = "Archivo,Arial,Helvetica,sans-serif";

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- colour helpers (shared by audit + node export) ---------- */
  function hexRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function luminance(hex) {
    var c = hexRgb(hex), out = [c.r, c.g, c.b].map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2];
  }
  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  /* ---------- icons (authored SVG, min stroke 6px at 1200 scale) ---------- */
  function icon(kind, x, y, accent) {
    if (kind === 'note') {
      // Real Digital Note app icon at banner scale: white note card on the
      // indigo tile, indigo text lines + amber tick (matches make_pwa icon).
      return '<rect x="' + (x + 19) + '" y="' + (y + 12) + '" width="50" height="64" rx="9" fill="#ffffff"/>' +
        '<rect x="' + (x + 29) + '" y="' + (y + 23) + '" width="20" height="6" rx="3" fill="#4f46e5"/>' +
        '<rect x="' + (x + 29) + '" y="' + (y + 36) + '" width="30" height="6" rx="3" fill="#818cf8"/>' +
        '<rect x="' + (x + 29) + '" y="' + (y + 48) + '" width="30" height="6" rx="3" fill="#818cf8"/>' +
        '<rect x="' + (x + 29) + '" y="' + (y + 60) + '" width="18" height="6" rx="3" fill="#818cf8"/>' +
        '<rect x="' + (x + 29) + '" y="' + (y + 68) + '" width="16" height="6" rx="3" fill="#f59e0b"/>';
    }
    if (kind === 'writewell') {
      return '<text x="' + (x + 22) + '" y="' + (y + 60) + '" font-family="' + DISPLAY + '" font-size="46" font-weight="900" fill="#ffffff">W</text>' +
        '<circle cx="' + (x + 66) + '" cy="' + (y + 62) + '" r="6" fill="' + accent + '"/>';
    }
    if (kind === 'bolt') {
      return '<path d="M' + (x + 50) + ' ' + (y + 12) + ' L' + (x + 26) + ' ' + (y + 48) + ' L' + (x + 42) + ' ' + (y + 48) +
        ' L' + (x + 38) + ' ' + (y + 76) + ' L' + (x + 64) + ' ' + (y + 38) + ' L' + (x + 47) + ' ' + (y + 38) + ' Z" fill="' + accent + '"/>';
    }
    if (kind === 'shield') {
      return '<path d="M' + (x + 44) + ' ' + (y + 10) + ' L' + (x + 72) + ' ' + (y + 20) + ' V' + (y + 44) +
        ' C' + (x + 72) + ' ' + (y + 64) + ' ' + (x + 58) + ' ' + (y + 76) + ' ' + (x + 44) + ' ' + (y + 82) +
        ' C' + (x + 30) + ' ' + (y + 76) + ' ' + (x + 16) + ' ' + (y + 64) + ' ' + (x + 16) + ' ' + (y + 44) +
        ' V' + (y + 20) + ' Z" fill="none" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>' +
        '<polyline points="' + (x + 32) + ',' + (y + 46) + ' ' + (x + 41) + ',' + (y + 56) + ' ' + (x + 58) + ',' + (y + 34) +
        '" fill="none" stroke="' + accent + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    if (kind === 'star') {
      return '<polygon points="' + (x + 44) + ',' + (y + 12) + ' ' + (x + 53) + ',' + (y + 35) + ' ' + (x + 78) + ',' + (y + 35) + ' ' +
        (x + 58) + ',' + (y + 50) + ' ' + (x + 66) + ',' + (y + 74) + ' ' + (x + 44) + ',' + (y + 59) + ' ' +
        (x + 22) + ',' + (y + 74) + ' ' + (x + 30) + ',' + (y + 50) + ' ' + (x + 10) + ',' + (y + 35) + ' ' +
        (x + 35) + ',' + (y + 35) + '" fill="' + accent + '"/>';
    }
    if (kind === 'leaf') {
      return '<path d="M' + (x + 68) + ' ' + (y + 16) + ' C' + (x + 40) + ' ' + (y + 20) + ' ' + (x + 22) + ' ' + (y + 38) + ' ' + (x + 22) + ' ' + (y + 62) +
        ' C' + (x + 22) + ' ' + (y + 68) + ' ' + (x + 23) + ' ' + (y + 73) + ' ' + (x + 24) + ' ' + (y + 76) +
        ' C' + (x + 30) + ' ' + (y + 60) + ' ' + (x + 42) + ' ' + (y + 46) + ' ' + (x + 56) + ' ' + (y + 38) +
        ' C' + (x + 44) + ' ' + (y + 52) + ' ' + (x + 34) + ' ' + (y + 66) + ' ' + (x + 28) + ' ' + (y + 78) +
        ' C' + (x + 34) + ' ' + (y + 80) + ' ' + (x + 40) + ' ' + (y + 80) + ' ' + (x + 46) + ' ' + (y + 78) +
        ' C' + (x + 62) + ' ' + (y + 72) + ' ' + (x + 72) + ' ' + (y + 54) + ' ' + (x + 72) + ' ' + (y + 34) +
        ' C' + (x + 72) + ' ' + (y + 26) + ' ' + (x + 71) + ' ' + (y + 20) + ' ' + (x + 68) + ' ' + (y + 16) + ' Z" fill="' + accent + '"/>';
    }
    if (kind === 'crown') {
      return '<polygon points="' + (x + 14) + ',' + (y + 62) + ' ' + (x + 20) + ',' + (y + 28) + ' ' + (x + 36) + ',' + (y + 46) + ' ' +
        (x + 44) + ',' + (y + 22) + ' ' + (x + 52) + ',' + (y + 46) + ' ' + (x + 68) + ',' + (y + 28) + ' ' +
        (x + 74) + ',' + (y + 62) + ' ' + (x + 70) + ',' + (y + 72) + ' ' + (x + 18) + ',' + (y + 72) + '" fill="' + accent + '"/>';
    }
    if (kind === 'heart') {
      return '<path d="M' + (x + 44) + ' ' + (y + 74) + ' C' + (x + 20) + ' ' + (y + 54) + ' ' + (x + 14) + ' ' + (y + 38) + ' ' + (x + 22) + ' ' + (y + 26) +
        ' C' + (x + 29) + ' ' + (y + 16) + ' ' + (x + 42) + ' ' + (y + 18) + ' ' + (x + 44) + ' ' + (y + 30) +
        ' C' + (x + 46) + ' ' + (y + 18) + ' ' + (x + 59) + ' ' + (y + 16) + ' ' + (x + 66) + ' ' + (y + 26) +
        ' C' + (x + 74) + ' ' + (y + 38) + ' ' + (x + 68) + ' ' + (y + 54) + ' ' + (x + 44) + ' ' + (y + 74) + ' Z" fill="' + accent + '"/>';
    }
    if (kind === 'house') {
      return '<path d="M' + (x + 44) + ' ' + (y + 14) + ' L' + (x + 76) + ' ' + (y + 42) + ' L' + (x + 68) + ' ' + (y + 42) +
        ' L' + (x + 68) + ' ' + (y + 74) + ' L' + (x + 52) + ' ' + (y + 74) + ' L' + (x + 52) + ' ' + (y + 56) +
        ' L' + (x + 36) + ' ' + (y + 56) + ' L' + (x + 36) + ' ' + (y + 74) + ' L' + (x + 20) + ' ' + (y + 74) +
        ' L' + (x + 20) + ' ' + (y + 42) + ' L' + (x + 12) + ' ' + (y + 42) + ' Z" fill="' + accent + '"/>';
    }
    if (kind === 'rocket') {
      return '<path d="M' + (x + 44) + ' ' + (y + 8) + ' C' + (x + 56) + ' ' + (y + 20) + ' ' + (x + 62) + ' ' + (y + 34) + ' ' + (x + 62) + ' ' + (y + 50) +
        ' L' + (x + 26) + ' ' + (y + 50) + ' C' + (x + 26) + ' ' + (y + 34) + ' ' + (x + 32) + ' ' + (y + 20) + ' ' + (x + 44) + ' ' + (y + 8) + ' Z" fill="' + accent + '"/>' +
        '<path d="M' + (x + 26) + ' ' + (y + 48) + ' L' + (x + 14) + ' ' + (y + 68) + ' L' + (x + 28) + ' ' + (y + 66) + ' Z" fill="' + accent + '"/>' +
        '<path d="M' + (x + 62) + ' ' + (y + 48) + ' L' + (x + 74) + ' ' + (y + 68) + ' L' + (x + 60) + ' ' + (y + 66) + ' Z" fill="' + accent + '"/>' +
        '<circle cx="' + (x + 44) + '" cy="' + (y + 32) + '" r="7" fill="#ffffff"/>' +
        '<path d="M' + (x + 37) + ' ' + (y + 57) + ' L' + (x + 44) + ' ' + (y + 76) + ' L' + (x + 51) + ' ' + (y + 57) + ' Z" fill="' + accent + '" opacity="0.7"/>';
    }
    if (kind === 'coffee') {
      return '<rect x="' + (x + 24) + '" y="' + (y + 34) + '" width="40" height="32" rx="6" fill="' + accent + '"/>' +
        '<path d="M' + (x + 64) + ' ' + (y + 42) + ' a12 12 0 0 1 0 24" fill="none" stroke="' + accent + '" stroke-width="6"/>' +
        '<rect x="' + (x + 20) + '" y="' + (y + 70) + '" width="48" height="6" rx="3" fill="' + accent + '"/>' +
        '<path d="M' + (x + 38) + ' ' + (y + 26) + ' C' + (x + 34) + ' ' + (y + 20) + ' ' + (x + 42) + ' ' + (y + 16) + ' ' + (x + 38) + ' ' + (y + 10) + '" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M' + (x + 50) + ' ' + (y + 26) + ' C' + (x + 46) + ' ' + (y + 20) + ' ' + (x + 54) + ' ' + (y + 16) + ' ' + (x + 50) + ' ' + (y + 10) + '" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>';
    }
    if (kind === 'mountain') {
      return '<polygon points="' + (x + 44) + ',' + (y + 18) + ' ' + (x + 72) + ',' + (y + 66) + ' ' + (x + 16) + ',' + (y + 66) + '" fill="' + accent + '"/>' +
        '<polygon points="' + (x + 44) + ',' + (y + 18) + ' ' + (x + 53) + ',' + (y + 33) + ' ' + (x + 44) + ',' + (y + 28) + ' ' + (x + 35) + ',' + (y + 33) + '" fill="#ffffff"/>' +
        '<circle cx="' + (x + 64) + '" cy="' + (y + 24) + '" r="7" fill="#ffffff" opacity="0.9"/>';
    }
    if (kind === 'paw') {
      return '<ellipse cx="' + (x + 44) + '" cy="' + (y + 58) + '" rx="16" ry="13" fill="' + accent + '"/>' +
        '<circle cx="' + (x + 24) + '" cy="' + (y + 42) + '" r="6.5" fill="' + accent + '"/>' +
        '<circle cx="' + (x + 36) + '" cy="' + (y + 32) + '" r="6.5" fill="' + accent + '"/>' +
        '<circle cx="' + (x + 52) + '" cy="' + (y + 32) + '" r="6.5" fill="' + accent + '"/>' +
        '<circle cx="' + (x + 64) + '" cy="' + (y + 42) + '" r="6.5" fill="' + accent + '"/>';
    }
    if (kind === 'camera') {
      return '<rect x="' + (x + 14) + '" y="' + (y + 30) + '" width="60" height="42" rx="9" fill="' + accent + '"/>' +
        '<rect x="' + (x + 34) + '" y="' + (y + 20) + '" width="20" height="12" rx="4" fill="' + accent + '"/>' +
        '<circle cx="' + (x + 44) + '" cy="' + (y + 51) + '" r="11" fill="#ffffff"/>' +
        '<circle cx="' + (x + 44) + '" cy="' + (y + 51) + '" r="5" fill="' + accent + '"/>';
    }
    if (kind === 'music') {
      return '<path d="M' + (x + 36) + ' ' + (y + 68) + ' V' + (y + 22) + ' L' + (x + 76) + ' ' + (y + 14) + ' V' + (y + 60) + '" fill="none" stroke="' + accent + '" stroke-width="7" stroke-linejoin="round"/>' +
        '<ellipse cx="' + (x + 27) + '" cy="' + (y + 70) + '" rx="11" ry="9" fill="' + accent + '"/>' +
        '<ellipse cx="' + (x + 67) + '" cy="' + (y + 62) + '" rx="11" ry="9" fill="' + accent + '"/>';
    }
    if (kind === 'studio') {
      /* SVG Studio own mark, mini: white note card + indigo stroke S + amber dot */
      return '<rect x="' + (x + 24) + '" y="' + (y + 14) + '" width="40" height="60" rx="8" fill="#ffffff"/>' +
        '<path d="M' + (x + 58) + ' ' + (y + 30) + ' C' + (x + 52) + ' ' + (y + 20) + ' ' + (x + 34) + ' ' + (y + 20) + ' ' + (x + 32) + ' ' + (y + 32) +
        ' C' + (x + 30) + ' ' + (y + 44) + ' ' + (x + 44) + ' ' + (y + 47) + ' ' + (x + 52) + ' ' + (y + 51) +
        ' C' + (x + 60) + ' ' + (y + 55) + ' ' + (x + 61) + ' ' + (y + 64) + ' ' + (x + 54) + ' ' + (y + 68) +
        ' C' + (x + 48) + ' ' + (y + 72) + ' ' + (x + 38) + ' ' + (y + 70) + ' ' + (x + 34) + ' ' + (y + 63) +
        '" fill="none" stroke="#4f46e5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="' + (x + 34) + '" cy="' + (y + 63) + '" r="4" fill="#f59e0b"/>';
    }
    if (kind === 'trio') {
      /* SVG Studio trio mark scaled into the 88px tile (512-coord geometry) */
      return '<g transform="translate(' + x + ' ' + y + ') scale(0.171875)">' +
        '<path d="M105 330 L339 330 A117 117 0 0 1 105 330 Z" fill="#b8e62e"/>' +
        '<rect x="252" y="150" width="208" height="192" rx="44" fill="#8b5cf6"/>' +
        '<polygon points="192,92 340,300 70,300" fill="#22d3ee" stroke="#22d3ee" stroke-width="30" stroke-linejoin="round"/></g>';
    }
    /* robot — thicker strokes than the original so it survives thumbnail size */
    return '<line x1="' + (x + 44) + '" y1="' + (y + 14) + '" x2="' + (x + 44) + '" y2="' + (y + 26) + '" stroke="' + accent + '" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="' + (x + 44) + '" cy="' + (y + 12) + '" r="6" fill="' + accent + '"/>' +
      '<rect x="' + (x + 18) + '" y="' + (y + 26) + '" width="52" height="40" rx="12" fill="none" stroke="#ffffff" stroke-width="6"/>' +
      '<circle cx="' + (x + 34) + '" cy="' + (y + 44) + '" r="4.5" fill="' + accent + '"/>' +
      '<circle cx="' + (x + 54) + '" cy="' + (y + 44) + '" r="4.5" fill="' + accent + '"/>' +
      '<line x1="' + (x + 34) + '" y1="' + (y + 56) + '" x2="' + (x + 54) + '" y2="' + (y + 56) + '" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="' + (x + 10) + '" y1="' + (y + 46) + '" x2="' + (x + 18) + '" y2="' + (y + 46) + '" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>' +
      '<line x1="' + (x + 70) + '" y1="' + (y + 46) + '" x2="' + (x + 78) + '" y2="' + (y + 46) + '" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>';
  }

  /* ---------- the one template ---------- */
  var W = 1200, H = 630, M = 72; /* 72px safe margin on every side */
  var CARD_PAD = 28; /* stat-card padding — single source for builder + audit */

  /* ---------- background decor motifs ----------
     One distinct look per template (24 motifs) so no two backgrounds read
     the same. All are low-opacity accent shapes behind the content. */
  function decorPattern(kind, accent) {
    var o = function (a) { return ' opacity="' + a + '"'; };
    var s = '', i;
    if (kind === 'tl') return '<circle cx="14" cy="26" r="190" fill="' + accent + '"' + o(0.08) + '/><circle cx="1182" cy="612" r="150" fill="' + accent + '"' + o(0.06) + '/>';
    if (kind === 'center') return '<circle cx="600" cy="315" r="300" fill="' + accent + '"' + o(0.07) + '/>';
    if (kind === 'dots') {
      for (var x = 40; x < 1200; x += 46) for (var y = 40; y < 630; y += 46) s += '<circle cx="' + x + '" cy="' + y + '" r="3" fill="' + accent + '"' + o(0.12) + '/>';
      return s;
    }
    if (kind === 'stripes') {
      for (i = -630; i < 1200; i += 52) s += '<line x1="' + i + '" y1="630" x2="' + (i + 630) + '" y2="0" stroke="' + accent + '" stroke-width="2"' + o(0.09) + '/>';
      return s;
    }
    if (kind === 'rings') {
      for (var r = 110; r <= 330; r += 55) s += '<circle cx="1090" cy="90" r="' + r + '" fill="none" stroke="' + accent + '" stroke-width="2"' + o(0.1) + '/>';
      return s;
    }
    if (kind === 'burst') {
      for (var a = 0; a <= 90; a += 10) {
        var rad = a * Math.PI / 180;
        s += '<line x1="0" y1="630" x2="' + Math.round(700 * Math.cos(rad)) + '" y2="' + Math.round(630 - 700 * Math.sin(rad)) + '" stroke="' + accent + '" stroke-width="2"' + o(0.1) + '/>';
      }
      return s;
    }
    if (kind === 'wave') return '<path d="M0 560 Q 300 480 600 560 T 1200 560 V630 H0 Z" fill="' + accent + '"' + o(0.08) + '/><path d="M0 590 Q 300 510 600 590 T 1200 590 V630 H0 Z" fill="' + accent + '"' + o(0.06) + '/>';
    if (kind === 'arch') return '<circle cx="600" cy="740" r="400" fill="' + accent + '"' + o(0.08) + '/><circle cx="600" cy="760" r="300" fill="' + accent + '"' + o(0.05) + '/>';
    if (kind === 'grid') {
      for (var gx = 0; gx <= 1200; gx += 80) s += '<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="630" stroke="' + accent + '" stroke-width="1"' + o(0.07) + '/>';
      for (var gy = 0; gy <= 630; gy += 80) s += '<line x1="0" y1="' + gy + '" x2="1200" y2="' + gy + '" stroke="' + accent + '" stroke-width="1"' + o(0.07) + '/>';
      return s;
    }
    if (kind === 'tris') return '<polygon points="1140,40 1190,130 1090,130" fill="' + accent + '"' + o(0.1) + '/><polygon points="40,600 80,520 120,600" fill="' + accent + '"' + o(0.08) + '/><polygon points="1080,560 1120,480 1160,560" fill="' + accent + '"' + o(0.06) + '/>';
    if (kind === 'blob') return '<circle cx="140" cy="160" r="240" fill="' + accent + '"' + o(0.08) + '/><circle cx="1150" cy="520" r="110" fill="' + accent + '"' + o(0.1) + '/>';
    if (kind === 'chevrons') {
      for (var c = 0; c < 5; c++) {
        var yy = 120 + c * 90;
        s += '<polyline points="980,' + yy + ' 1080,' + (yy + 60) + ' 1180,' + yy + '" fill="none" stroke="' + accent + '" stroke-width="4"' + o(0.1) + '/>';
      }
      return s;
    }
    if (kind === 'stars') {
      for (i = 0; i < 14; i++) {
        var sx = 60 + (i * 137) % 1100, sy = 40 + (i * 97) % 550;
        s += '<polygon points="' + sx + ',' + (sy - 7) + ' ' + (sx + 2) + ',' + (sy - 2) + ' ' + (sx + 7) + ',' + sy + ' ' + (sx + 2) + ',' + (sy + 2) + ' ' + sx + ',' + (sy + 7) + ' ' + (sx - 2) + ',' + (sy + 2) + ' ' + (sx - 7) + ',' + sy + ' ' + (sx - 2) + ',' + (sy - 2) + '" fill="' + accent + '"' + o(0.16) + '/>';
      }
      return s;
    }
    if (kind === 'band') return '<rect x="0" y="0" width="18" height="630" fill="' + accent + '"' + o(0.18) + '/><rect x="0" y="0" width="6" height="630" fill="' + accent + '"/>';
    if (kind === 'halftone') {
      for (var row = 0; row < 9; row++) for (var col = 0; col < 12; col++) {
        var rr = Math.max(1, 6 - row * 0.6);
        s += '<circle cx="' + (1000 + col * 18) + '" cy="' + (80 + row * 18) + '" r="' + rr.toFixed(1) + '" fill="' + accent + '"' + o(0.12) + '/>';
      }
      return s;
    }
    if (kind === 'confetti') {
      for (i = 0; i < 18; i++) {
        var px = 50 + (i * 173) % 1100, py = 30 + (i * 89) % 570, rot = (i * 37) % 180;
        s += '<rect x="' + px + '" y="' + py + '" width="14" height="5" rx="2" fill="' + accent + '" transform="rotate(' + rot + ' ' + px + ' ' + py + ')"' + o(0.2) + '/>';
      }
      return s;
    }
    if (kind === 'plus') {
      for (i = 0; i < 10; i++) {
        var qx = 70 + (i * 211) % 1060, qy = 60 + (i * 149) % 520;
        s += '<path d="M' + (qx - 6) + ' ' + qy + ' h12 M' + qx + ' ' + (qy - 6) + ' v12" stroke="' + accent + '" stroke-width="3"' + o(0.18) + '/>';
      }
      return s;
    }
    if (kind === 'diag') return '<polygon points="0,630 500,630 0,180" fill="' + accent + '"' + o(0.07) + '/><polygon points="1200,0 1200,240 760,0" fill="' + accent + '"' + o(0.06) + '/>';
    if (kind === 'corner-arc') return '<path d="M1200 0 A 420 420 0 0 1 780 420 L1200 420 Z" fill="' + accent + '"' + o(0.07) + '/><path d="M0 630 A 260 260 0 0 1 260 370 L0 370 Z" fill="' + accent + '"' + o(0.05) + '/>';
    if (kind === 'columns') {
      for (i = 0; i < 4; i++) s += '<rect x="' + (900 + i * 70) + '" y="0" width="34" height="630" fill="' + accent + '"' + o(0.05 + i * 0.015) + '/>';
      return s;
    }
    if (kind === 'hexagon') {
      var hx = function (cx, cy, hr) {
        var pts = [];
        for (var h = 0; h < 6; h++) { var an = Math.PI / 3 * h + Math.PI / 6; pts.push((cx + hr * Math.cos(an)).toFixed(1) + ',' + (cy + hr * Math.sin(an)).toFixed(1)); }
        return pts.join(' ');
      };
      return '<polygon points="' + hx(1090, 120, 90) + '" fill="none" stroke="' + accent + '" stroke-width="2"' + o(0.12) + '/><polygon points="' + hx(1090, 120, 55) + '" fill="none" stroke="' + accent + '" stroke-width="2"' + o(0.1) + '/><polygon points="' + hx(90, 560, 60) + '" fill="none" stroke="' + accent + '" stroke-width="2"' + o(0.08) + '/>';
    }
    if (kind === 'spark') return '<path d="M1120 60 l16 40 40 16 -40 16 -16 40 -16 -40 -40 -16 40 -16 Z" fill="' + accent + '"' + o(0.12) + '/><path d="M90 580 l10 24 24 10 -24 10 -10 24 -10 -24 -24 -10 24 -10 Z" fill="' + accent + '"' + o(0.1) + '/>';
    if (kind === 'plain') return '';
    return '<circle cx="1186" cy="26" r="190" fill="' + accent + '"' + o(0.08) + '/><circle cx="18" cy="612" r="150" fill="' + accent + '"' + o(0.06) + '/>';
  }

  function buildBannerSVG(cfg) {
    var DF = cfg.displayFont || DISPLAY, BF = cfg.bodyFont || BODY;
    var layout = cfg.layout || 'classic';
    var cardX = layout === 'split' ? M : layout === 'centered' ? (W - 376) / 2 : 752;
    var cardW = 376, cardY = 64, pad = CARD_PAD;
    var cardTheme = cfg.cardTheme || 'light';
    var cardFill = '#ffffff', cardStrokeAttr = '', cardTitleCol = '#131720', cardSubCol = '#505a6a',
      rowLabelCol = '#1c2330', rowValCol = '#505a6a', dividerCol = '#e3e8f0',
      metricStrokeCol = cfg.accent, metricTextCol = '#131720', ctaFillCol = cfg.accent, ctaTextCol = cfg.ctaText;
    if (cardTheme === 'dark' || cardTheme === 'outline') {
      cardTitleCol = '#f2f6fc'; cardSubCol = '#aebbd2'; rowLabelCol = '#e6edf7'; rowValCol = '#aebbd2';
      dividerCol = 'rgba(255,255,255,0.18)'; metricTextCol = '#f2f6fc';
      if (cardTheme === 'dark') { cardFill = shadeColor(cfg.bg, 1.7); cardStrokeAttr = ' stroke="rgba(255,255,255,0.16)" stroke-width="2"'; }
      else { cardFill = 'none'; cardStrokeAttr = ' stroke="' + cfg.accent + '" stroke-width="4"'; }
    } else if (cardTheme === 'accent') {
      cardFill = cfg.accent; cardTitleCol = cfg.ctaText; cardSubCol = cfg.ctaText;
      rowLabelCol = cfg.ctaText; rowValCol = cfg.ctaText; dividerCol = 'rgba(0,0,0,0.18)';
      metricStrokeCol = cfg.bg; metricTextCol = cfg.ctaText; ctaFillCol = cfg.bg; ctaTextCol = '#ffffff';
    }
    var rows = cfg.card.rows;
    var headerH = 84, dividerGap = 24, rowH = 46, ctaH = 52;
    var dividerY = cardY + pad + headerH + dividerGap;
    var rowsTop = dividerY + 30;
    var ctaY = rowsTop + rows.length * rowH + 14;
    var cardH = ctaY - cardY + ctaH + pad;

    var rowMarker = cfg.rowMarker || 'dot';
    var rowsSvg = rows.map(function (r, i) {
      var y = rowsTop + i * rowH;
      var mcx = cardX + pad + 8, mcy = y + 20, mark;
      if (rowMarker === 'bar') mark = '<rect x="' + (mcx - 4) + '" y="' + (mcy - 9) + '" width="8" height="18" rx="4" fill="' + r.dot + '"/>';
      else if (rowMarker === 'check') mark = '<polyline points="' + (mcx - 8) + ',' + (mcy + 1) + ' ' + (mcx - 2) + ',' + (mcy + 7) + ' ' + (mcx + 9) + ',' + (mcy - 7) + '" fill="none" stroke="' + r.dot + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
      else if (rowMarker === 'star') mark = '<polygon points="' + mcx + ',' + (mcy - 9) + ' ' + (mcx + 2.6) + ',' + (mcy - 2.8) + ' ' + (mcx + 9) + ',' + (mcy - 2.8) + ' ' + (mcx + 4) + ',' + (mcy + 1.6) + ' ' + (mcx + 6) + ',' + (mcy + 8) + ' ' + mcx + ',' + (mcy + 4) + ' ' + (mcx - 6) + ',' + (mcy + 8) + ' ' + (mcx - 4) + ',' + (mcy + 1.6) + ' ' + (mcx - 9) + ',' + (mcy - 2.8) + ' ' + (mcx - 2.6) + ',' + (mcy - 2.8) + '" fill="' + r.dot + '"/>';
      else if (rowMarker === 'ring') mark = '<circle cx="' + mcx + '" cy="' + mcy + '" r="7" fill="none" stroke="' + r.dot + '" stroke-width="3"/>';
      else mark = '<circle cx="' + mcx + '" cy="' + mcy + '" r="7" fill="' + r.dot + '"/>';
      return mark +
        '<text x="' + (cardX + pad + 28) + '" y="' + (y + 28) + '" font-family="' + BF + '" font-size="21" font-weight="600" fill="' + rowLabelCol + '">' + esc(r.label) + '</text>' +
        '<text x="' + (cardX + cardW - pad) + '" y="' + (y + 28) + '" text-anchor="end" font-family="' + BF + '" font-size="21" fill="' + rowValCol + '">' + esc(r.value) + '</text>';
    }).join('');

    var metricCx = cardX + pad + 44, metricCy = cardY + pad + 42;
    var tileGrad = cfg.tileStroke === 'gradient'
      ? '<linearGradient id="tileGrad" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>'
      : '';
    var tileStroke = cfg.tileStroke === 'gradient'
      ? 'stroke="url(#tileGrad)" stroke-width="5"'
      : (cfg.tileStroke ? 'stroke="' + cfg.tileStroke + '" stroke-width="5"' : '');
    /* Digital Note tile: real app-icon indigo gradient (top #635bff -> #4338ca). */
    var tileGradDN = cfg.tile === 'gradientDN'
      ? '<linearGradient id="tileGradDN" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#635bff"/><stop offset="1" stop-color="#4338ca"/></linearGradient>'
      : '';
    var tileFill = cfg.tile === 'gradientDN' ? 'url(#tileGradDN)' : cfg.tile;

    var headSize = cfg.headlineSize || 76;
    /* Fit guards: long edited copy must not run under the card / out of its pill.
       (Found via user screenshot: long product name hid the byline behind the card.) */
    var longestHead = Math.max(cfg.headline[0].length, cfg.headline[1].length);
    if (longestHead > 18) headSize = Math.max(40, Math.floor(headSize * 18 / longestHead));
    var identity = cfg.identity || 'brand';
    var nameLen = cfg.name.length;
    var nameFs = nameLen <= 10 ? 52 : nameLen <= 14 ? 46 : nameLen <= 18 ? 38 : 30;
    var showByline = !!cfg.byline && nameLen <= 24 && identity === 'brand';
    var badgeW = Math.min(640, Math.max(cfg.badge.width, Math.round(cfg.badge.text.length * 12.5) + 76));
    /* split layout starts the badge at x=640: never let the pill itself
       run past the right safe margin (user screenshot: badge clipped). */
    if (layout === 'split') badgeW = Math.min(badgeW, W - M - 640);
    var align = cfg.align || 'left';
    var zoneX0 = layout === 'split' ? 640 : M;
    var zoneX1 = layout === 'split' ? W - M : 728;
    var textX = layout === 'centered' ? W / 2 : align === 'center' ? (zoneX0 + zoneX1) / 2 : align === 'right' ? zoneX1 : zoneX0;
    var textAnchor = (layout === 'centered' || align === 'center') ? ' text-anchor="middle"' : align === 'right' ? ' text-anchor="end"' : '';
    var badgeX = layout === 'centered' ? W / 2 - badgeW / 2 : align === 'center' ? textX - badgeW / 2 : align === 'right' ? textX - badgeW : textX;
    var badgeStyle = cfg.badgeStyle || 'pill';
    var badgeFill = cfg.badge.bg, badgeRectStroke = '', badgeTextCol = cfg.badge.fg, badgeDotCol = cfg.badge.dot;
    if (badgeStyle === 'outline') { badgeFill = 'none'; badgeRectStroke = ' stroke="' + cfg.badge.fg + '" stroke-width="3"'; }
    else if (badgeStyle === 'solid') { badgeFill = cfg.accent; badgeTextCol = cfg.ctaText; badgeDotCol = cfg.bg; }
    var decorSvg = decorPattern(cfg.decor || 'tr', cfg.accent);
    var bgFill = cfg.bg, bgDef = '';
    if (cfg.bgGrad) {
      bgDef = '<linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + cfg.bg + '"/><stop offset="1" stop-color="' + shadeColor(cfg.bg, cfg.bgGrad) + '"/></linearGradient>';
      bgFill = 'url(#bgGrad)';
    }
    var logoX = layout === 'split' ? 640 : layout === 'centered' ? W / 2 - 44 : M;
    var nameX = layout === 'centered' ? W / 2 : logoX + 112;
    var nameAnchor = layout === 'centered' ? ' text-anchor="middle"' : '';
    /* Lockup fit guard: the name (plus byline) must stay inside the canvas.
       (Found via user screenshot: long names ran off the split layout.) */
    var nameAvail = layout === 'centered' ? W - 200 : layout === 'split' ? (W - M - nameX) : (752 - nameX - 24);
    var lockupW = function (fs, withByline) {
      return cfg.name.length * fs * 0.62 + (withByline ? 16 + cfg.byline.length * 27 * 0.62 : 0);
    };
    if (showByline && lockupW(nameFs, true) > nameAvail) showByline = false;
    while (nameFs > 22 && lockupW(nameFs, showByline) > nameAvail) nameFs -= 2;
    /* Identity: product templates get the brand tile; people/events get a
       photo place holder instead of a logo (user rule: a birthday banner
       must not carry a product logo, a portfolio must not show "by Tanzir"
       next to Tanzir Ahmed). */
    function identitySvg(x, y) {
      return identity === 'brand'
        ? '<rect x="' + x + '" y="' + y + '" width="88" height="88" rx="' + (cfg.tileRx || 22) + '" fill="' + tileFill + '" ' + tileStroke + '/>' +
          icon(cfg.icon, x, y, cfg.accent)
        : '<circle cx="' + (x + 44) + '" cy="' + (y + 44) + '" r="44" fill="' + cfg.tile + '" stroke="' + cfg.accent + '" stroke-width="4"/>' +
          '<circle cx="' + (x + 44) + '" cy="' + (y + 33) + '" r="13" fill="#ffffff" opacity="0.92"/>' +
          '<path d="M' + (x + 27) + ' ' + (y + 71) + ' C' + (x + 27) + ' ' + (y + 55) + ' ' + (x + 35) + ' ' + (y + 47) + ' ' + (x + 44) + ' ' + (y + 47) + ' C' + (x + 53) + ' ' + (y + 47) + ' ' + (x + 61) + ' ' + (y + 55) + ' ' + (x + 61) + ' ' + (y + 71) + ' Z" fill="#ffffff" opacity="0.92"/>';
    }
    var lockupSvg = identitySvg(logoX, 64);
    var ctaRx = cfg.ctaShape === 'rect' ? 12 : cfg.ctaShape === 'sharp' ? 2 : 26;
    var metricShape = cfg.metricShape || 'ring';
    var ctaFs = cfg.card.cta.length <= 26 ? 19 : cfg.card.cta.length <= 32 ? 16 : 13;
    var cardTitleFs = cfg.card.title.length <= 16 ? 26 : cfg.card.title.length <= 20 ? 22 : 18;
    var metricFs = cfg.card.metricSize || 38;
    var metricCircleFill = cardTheme === 'accent' ? cfg.bg : cfg.accent;
    var metricOnFill = cardTheme === 'accent' ? '#ffffff' : cfg.ctaText;
    var metricSvg = metricShape === 'fill'
      ? '<circle cx="' + metricCx + '" cy="' + metricCy + '" r="42" fill="' + metricCircleFill + '"/>' +
        '<text x="' + metricCx + '" y="' + (metricCy + metricFs * 0.36) + '" text-anchor="middle" font-family="' + DF + '" font-size="' + metricFs + '" font-weight="900" fill="' + metricOnFill + '">' + esc(cfg.card.metric) + '</text>'
      : metricShape === 'none'
        ? '<text x="' + (cardX + pad + 4) + '" y="' + (metricCy + 12) + '" font-family="' + DF + '" font-size="46" font-weight="900" fill="' + metricTextCol + '">' + esc(cfg.card.metric) + '</text>'
        : '<circle cx="' + metricCx + '" cy="' + metricCy + '" r="42" fill="none" stroke="' + metricStrokeCol + '" stroke-width="6"/>' +
          '<text x="' + metricCx + '" y="' + (metricCy + metricFs * 0.36) + '" text-anchor="middle" font-family="' + DF + '" font-size="' + metricFs + '" font-weight="900" fill="' + metricTextCol + '">' + esc(cfg.card.metric) + '</text>';
    var sub = cfg.subtitle.map(function (line, i) {
      var fs = line.length <= 48 ? 27 : line.length <= 58 ? 24 : 21;
      return '<text x="' + textX + '"' + textAnchor + ' y="' + (462 + i * 36) + '" font-family="' + BF + '" font-size="' + fs + '" fill="' + cfg.subText + '">' + esc(line) + '</text>';
    }).join('');

    if (layout === 'centered') {
      /* Poster rhythm: the badge ends at y=244 and the headline cap starts at
         baseline-0.72*size, so cap the size at 64 (cap top 254) and start the
         subtitle right under the second headline line. 3 subtitle lines then
         end at y=490, safely above the CTA pill at 512. */
      var cHead = Math.min(headSize, 64);
      var cSub = cfg.subtitle.map(function (line, i) {
        var fs2 = line.length <= 48 ? 27 : line.length <= 58 ? 24 : 21;
        return '<text x="' + (W / 2) + '" y="' + (300 + cHead + 54 + i * 36) + '" text-anchor="middle" font-family="' + BF + '" font-size="' + fs2 + '" fill="' + cfg.subText + '">' + esc(line) + '</text>';
      }).join('');
      var ctaW2 = Math.min(560, cfg.card.cta.length * 13 + 80);
      var badgeX2 = W / 2 - badgeW / 2;
      return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img">' +
        '<title>' + esc(cfg.name) + ' — ' + esc(cfg.headline[0]) + ' ' + esc(cfg.headline[1]) + '</title>' +
        '<desc>Editable banner generated by SVG Studio. ' + esc(cfg.badge.text) + '. ' + esc(cfg.url) + '</desc>' +
        '<defs>' + bgDef + tileGrad + tileGradDN + '</defs>' +
        '<rect width="' + W + '" height="' + H + '" fill="' + bgFill + '"/>' +
        decorSvg +
        identitySvg(W / 2 - 44, 36) +
        '<text x="' + (W / 2) + '" y="176" text-anchor="middle" font-family="' + DF + '" font-size="' + nameFs + '" font-weight="900" letter-spacing="-1" fill="#ffffff">' +
        esc(cfg.name) +
        (showByline ? '<tspan dx="16" font-size="27" font-weight="700" fill="' + cfg.bylineColor + '">' + esc(cfg.byline) + '</tspan>' : '') +
        '</text>' +
        '<rect x="' + badgeX2 + '" y="196" width="' + badgeW + '" height="48" rx="24" fill="' + badgeFill + '"' + badgeRectStroke + '/>' +
        '<circle cx="' + (badgeX2 + 28) + '" cy="220" r="7" fill="' + badgeDotCol + '"/>' +
        '<text x="' + (badgeX2 + 48) + '" y="228" font-family="' + BF + '" font-size="22" font-weight="700" fill="' + badgeTextCol + '">' + esc(cfg.badge.text) + '</text>' +
        '<text x="' + (W / 2) + '" y="300" text-anchor="middle" font-family="' + DF + '" font-size="' + cHead + '" font-weight="900" letter-spacing="-2" fill="#ffffff">' + esc(cfg.headline[0]) + '</text>' +
        '<text x="' + (W / 2) + '" y="' + (300 + cHead + 14) + '" text-anchor="middle" font-family="' + DF + '" font-size="' + cHead + '" font-weight="900" letter-spacing="-2" fill="' + cfg.accent + '">' + esc(cfg.headline[1]) + '</text>' +
        cSub +
        '<rect x="' + (W / 2 - ctaW2 / 2) + '" y="512" width="' + ctaW2 + '" height="44" rx="' + Math.min(ctaRx, 22) + '" fill="' + cfg.accent + '"/>' +
        '<text x="' + (W / 2) + '" y="542" text-anchor="middle" font-family="' + BF + '" font-size="' + ctaFs + '" font-weight="800" fill="' + cfg.ctaText + '">' + esc(cfg.card.cta) + '</text>' +
        '<line x1="' + M + '" y1="566" x2="' + (W - M) + '" y2="566" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.5"/>' +
        '<text x="' + M + '" y="604" font-family="' + BF + '" font-size="24" font-weight="700" fill="' + cfg.accent + '">' + esc(cfg.url) + '</text>' +
        '<text x="' + (W - M) + '" y="604" text-anchor="end" font-family="' + BF + '" font-size="22" fill="' + cfg.footerMuted + '">' + esc(cfg.platforms) + '</text>' +
        '</svg>';
    }

    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img">' +
      '<title>' + esc(cfg.name) + ' — ' + esc(cfg.headline[0]) + ' ' + esc(cfg.headline[1]) + '</title>' +
      '<desc>Editable banner generated by SVG Studio. ' + esc(cfg.badge.text) + '. ' + esc(cfg.url) + '</desc>' +
      '<defs>' + bgDef + tileGrad + tileGradDN +
      '<filter id="cardShadow" x="-20%" y="-20%" width="140%" height="140%">' +
      '<feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#000000" flood-opacity="0.38"/></filter>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="' + bgFill + '"/>' +
      decorSvg +
      /* identity lockup — brand tile for products, photo place holder for people/events */
      lockupSvg +
      '<text x="' + nameX + '"' + nameAnchor + ' y="122" font-family="' + DF + '" font-size="' + nameFs + '" font-weight="900" letter-spacing="-1" fill="#ffffff">' +
      esc(cfg.name) +
      (showByline ? '<tspan dx="16" font-size="27" font-weight="700" fill="' + cfg.bylineColor + '">' + esc(cfg.byline) + '</tspan>' : '') +
      '</text>' +
      /* badge — ONE proof claim only (no duplicate of the CTA) */
      '<rect x="' + badgeX + '" y="176" width="' + badgeW + '" height="48" rx="24" fill="' + badgeFill + '"' + badgeRectStroke + '/>' +
      '<circle cx="' + (badgeX + 28) + '" cy="200" r="7" fill="' + badgeDotCol + '"/>' +
      '<text x="' + (badgeX + 48) + '" y="208" font-family="' + BF + '" font-size="22" font-weight="700" fill="' + badgeTextCol + '">' + esc(cfg.badge.text) + '</text>' +
      /* headline — no dangling comma at the line break */
      '<text x="' + textX + '"' + textAnchor + ' y="300" font-family="' + DF + '" font-size="' + headSize + '" font-weight="900" letter-spacing="-2" fill="#ffffff">' + esc(cfg.headline[0]) + '</text>' +
      '<text x="' + textX + '"' + textAnchor + ' y="' + (300 + headSize + 14) + '" font-family="' + DF + '" font-size="' + headSize + '" font-weight="900" letter-spacing="-2" fill="' + cfg.accent + '">' + esc(cfg.headline[1]) + '</text>' +
      sub +
      '<line x1="' + M + '" y1="566" x2="' + (W - M) + '" y2="566" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.5"/>' +
      '<text x="' + M + '" y="604" font-family="' + BF + '" font-size="24" font-weight="700" fill="' + cfg.accent + '">' + esc(cfg.url) + '</text>' +
      '<text x="' + (W - M) + '" y="604" text-anchor="end" font-family="' + BF + '" font-size="22" fill="' + cfg.footerMuted + '">' + esc(cfg.platforms) + '</text>' +
      /* stat card — height fits its content (no empty bottom third) */
      '<rect x="' + cardX + '" y="' + cardY + '" width="' + cardW + '" height="' + cardH + '" rx="28" fill="' + cardFill + '"' + cardStrokeAttr + ' filter="url(#cardShadow)"/>' +
      metricSvg +
      '<text x="' + (metricCx + 58) + '" y="' + (metricCy - 2) + '" font-family="' + DF + '" font-size="' + cardTitleFs + '" font-weight="800" fill="' + cardTitleCol + '">' + esc(cfg.card.title) + '</text>' +
      '<text x="' + (metricCx + 60) + '" y="' + (metricCy + 28) + '" font-family="' + BF + '" font-size="20" fill="' + cardSubCol + '">' + esc(cfg.card.sub) + '</text>' +
      '<line x1="' + (cardX + pad) + '" y1="' + dividerY + '" x2="' + (cardX + cardW - pad) + '" y2="' + dividerY + '" stroke="' + dividerCol + '" stroke-width="1.5"/>' +
      rowsSvg +
      '<rect x="' + (cardX + pad) + '" y="' + ctaY + '" width="' + (cardW - pad * 2) + '" height="' + ctaH + '" rx="' + ctaRx + '" fill="' + ctaFillCol + '"/>' +
      '<text x="' + (cardX + cardW / 2) + '" y="' + (ctaY + 33) + '" text-anchor="middle" font-family="' + BF + '" font-size="' + ctaFs + '" font-weight="800" fill="' + ctaTextCol + '">' + esc(cfg.card.cta) + '</text>' +
      '</svg>';
  }

  /* ---------- presets: the fixed versions of the 3 attached banners ---------- */
  var PLATFORMS = 'Windows · macOS · Linux · Android · iOS · browser';
  var PRESETS = [
    {
      id: 'digital-note', label: 'Digital Note (fixed)',
      bg: '#171233', accent: '#22c8e5', ctaText: '#06222b',
      tile: 'gradientDN', icon: 'note',
      name: 'Digital Note', byline: 'by Tanzir', bylineColor: '#aab4cc',
      badge: { text: '100% offline · free forever', width: 350, bg: '#0e3a47', fg: '#63e6f5', dot: '#22c8e5' },
      headline: ['Offline notes', 'formulas & calc.'], headlineSize: 72,
      subtitle: ['20 skill packs · 604 formulas · calculator —', 'no sign-up, no server, no tracking.'],
      subText: '#ccd5e8', footerMuted: '#c2cad9',
      card: {
        metric: '604', metricSize: 34, title: 'Formulas inside', sub: '20 packs · all offline',
        rows: [
          { dot: '#f43f5e', label: 'Excel formulas', value: '33' },
          { dot: '#f59e0b', label: 'Math', value: '36' },
          { dot: '#3b82f6', label: 'Physics', value: '25' },
          { dot: '#8b5cf6', label: 'Electronics', value: '34' },
          { dot: '#94a3b8', label: '+ 16 more packs', value: '476' }
        ],
        cta: 'Download free — no account'
      },
      url: 'github.com/iamtanzir/Digital-Note', platforms: PLATFORMS
    },
    {
      id: 'writewell', label: 'writewell (fixed)',
      bg: '#05231b', accent: '#b8e62e', ctaText: '#14260a',
      tile: '#087f5f', icon: 'writewell',
      name: 'writewell', byline: 'by Tanzir', bylineColor: '#9db8ab',
      badge: { text: '100% free, forever', width: 290, bg: '#0d3d2c', fg: '#c6f16d', dot: '#b8e62e' },
      headline: ['Free grammar', 'checker.'], headlineSize: 84,
      subtitle: ['Spelling, grammar, punctuation, clarity —', 'no sign-up, no paywall, no limits.'],
      subText: '#d3e2d9', footerMuted: '#b9cabd',
      card: {
        metric: '100', metricSize: 34, title: 'Writing score', sub: '7 fixes applied',
        rows: [
          { dot: '#f43f5e', label: 'Spelling', value: '2 fixed' },
          { dot: '#f97316', label: 'Grammar', value: '1 fixed' },
          { dot: '#f59e0b', label: 'Punctuation', value: '3 fixed' },
          { dot: '#3b82f6', label: 'Clarity', value: '1 fixed' }
        ],
        cta: 'Check your writing — free'
      },
      url: 'github.com/iamtanzir/writewell', platforms: PLATFORMS
    },
    {
      id: 'mr-robot', label: 'Mr.Robot (fixed)',
      bg: '#05080f', accent: '#22d3ee', ctaText: '#06222b',
      tile: '#0d1424', tileStroke: 'gradient', icon: 'robot',
      name: 'Mr.Robot', byline: 'by Tanzir', bylineColor: '#93a5c4',
      badge: { text: 'Free · private · offline-ready', width: 430, bg: '#0b2f3a', fg: '#7fe7f7', dot: '#34d399' },
      headline: ['Offline AI', 'free & private.'], headlineSize: 78,
      subtitle: ['305+ providers · local GGUF · Bengali-first —', 'online optional. No sign-up, no tracking.'],
      subText: '#c3cedd', footerMuted: '#b6c1d4',
      card: {
        metric: '305+', metricSize: 28, title: 'AI providers', sub: 'online + offline, one chat',
        rows: [
          { dot: '#22d3ee', label: 'Free online', value: 'no key' },
          { dot: '#8b5cf6', label: 'Offline GGUF', value: 'on-device' },
          { dot: '#ec4899', label: 'Bengali-first', value: 'script-perfect' }
        ],
        cta: 'Chat free — no account'
      },
      url: 'github.com/iamtanzir/tanzir-ai', platforms: PLATFORMS
    },
    {
      id: 'custom', label: 'Custom (blank)',
      bg: '#101828', accent: '#22d3ee', ctaText: '#06222b',
      tile: '#2563eb', icon: 'bolt',
      name: 'Your Product', byline: 'by Tanzir', bylineColor: '#9db3cc',
      badge: { text: 'Your one proof claim', width: 330, bg: '#0b2b3a', fg: '#7fe7f7', dot: '#22d3ee' },
      headline: ['Your headline', 'second line.'], headlineSize: 76,
      subtitle: ['First subtitle line — what it does, honestly.', 'Second line — no sign-up, no tracking.'],
      subText: '#c3cedd', footerMuted: '#b6c1d4',
      card: {
        metric: '100', metricSize: 34, title: 'Card title', sub: 'Card subtitle',
        rows: [
          { dot: '#22d3ee', label: 'Feature one', value: 'detail' },
          { dot: '#8b5cf6', label: 'Feature two', value: 'detail' },
          { dot: '#ec4899', label: 'Feature three', value: 'detail' }
        ],
        cta: 'Get started free'
      },
      url: 'github.com/iamtanzir/your-product', platforms: PLATFORMS
    },
    {
      id: 'svg-studio', label: 'SVG Studio (own)',
      bg: '#0a1120', accent: '#22d3ee', ctaText: '#06222b',
      tile: '#0d1424', tileStroke: 'gradient', icon: 'trio',
      name: 'SVG Studio', byline: 'by Tanzir', bylineColor: '#93a5c4',
      badge: { text: 'Free · offline · no key', width: 360, bg: '#0b2f3a', fg: '#7fe7f7', dot: '#34d399' },
      headline: ['Banners & logos', 'free & offline.'], headlineSize: 72,
      subtitle: ['Editable SVG banners & logos — no server,', 'no sign-up, no key, runs in your browser.'],
      subText: '#c3cedd', footerMuted: '#b6c1d4',
      card: {
        metric: '8', metricSize: 42, title: 'Logo styles', sub: 'built-in · export free',
        rows: [
          { dot: '#22d3ee', label: 'Banner Studio', value: 'templates' },
          { dot: '#b8e62e', label: 'Logo Maker', value: '8 styles' },
          { dot: '#a78bfa', label: 'Trace-On', value: 'image → SVG' }
        ],
        cta: 'Try it free — no account'
      },
      url: 'github.com/iamtanzir/svg-studio', platforms: PLATFORMS
    }
  ];

  /* ---------- robot logo: faithful vector recreation of the Mr.Robot app icon ---------- */
  function buildRobotLogo(lg) {
    var face = lg.fg || '#e8f6f8';
    var bg = lg.bg || '#08131d';
    var accent = lg.accent || '#22d3ee';
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img">' +
      '<title>Mr.Robot logo</title>' +
      '<desc>Robot face logo generated by SVG Studio.</desc>' +
      '<defs><linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + accent + '"/><stop offset="0.55" stop-color="#3b82f6"/>' +
      '<stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>' +
      '<rect width="1024" height="1024" fill="' + bg + '"/>' +
      '<rect x="118" y="118" width="788" height="788" rx="196" fill="#05080f" stroke="url(#logoGrad)" stroke-width="34"/>' +
      '<rect x="498" y="292" width="28" height="78" fill="' + face + '"/>' +
      '<circle cx="512" cy="260" r="36" fill="' + accent + '"/>' +
      '<rect x="272" y="362" width="480" height="358" rx="104" fill="none" stroke="' + face + '" stroke-width="34"/>' +
      '<rect x="206" y="524" width="68" height="32" rx="16" fill="' + face + '"/>' +
      '<rect x="750" y="524" width="68" height="32" rx="16" fill="' + face + '"/>' +
      '<circle cx="414" cy="516" r="37" fill="' + accent + '"/>' +
      '<circle cx="610" cy="516" r="37" fill="' + accent + '"/>' +
      '<rect x="447" y="626" width="130" height="30" rx="15" fill="' + face + '"/>' +
      '</svg>';
  }

  /* ---------- app icon logo: gradient tile + detailed pictogram (Digital Note note card) ---------- */
  function buildAppIconLogo(lg) {
    var top = lg.accent || '#635bff';
    var bottom = lg.bg || '#4338ca';
    var card = lg.fg || '#ffffff';
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="Digital Note logo">' +
      '<title>Digital Note logo</title>' +
      '<desc>True app icon as vector: indigo gradient tile, white note card, indigo lines, amber tick.</desc>' +
      '<defs><linearGradient id="appIconTileGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + top + '"/><stop offset="1" stop-color="' + bottom + '"/></linearGradient></defs>' +
      '<rect width="512" height="512" rx="112" fill="url(#appIconTileGrad)"/>' +
      '<rect x="128" y="80" width="256" height="352" rx="28" fill="' + card + '"/>' +
      '<rect x="170" y="150" width="84" height="24" rx="12" fill="#4f46e5"/>' +
      '<rect x="170" y="202" width="172" height="20" rx="10" fill="#818cf8"/>' +
      '<rect x="170" y="250" width="172" height="20" rx="10" fill="#818cf8"/>' +
      '<rect x="170" y="298" width="120" height="20" rx="10" fill="#818cf8"/>' +
      '<rect x="170" y="348" width="88" height="20" rx="10" fill="#f59e0b"/>' +
      '</svg>';
  }

  /* ---------- stroke word/letter logo: letter drawn as one thick rounded stroke ---------- */
  var STROKE_LETTERS = {
    W: 'M116 151 L186 361 L255 215 L326 361 L395 151',
    M: 'M116 361 L116 151 L256 300 L396 151 L396 361',
    N: 'M140 361 L140 151 L372 361 L372 151',
    V: 'M116 151 L256 380 L396 151',
    A: 'M116 361 L256 151 L396 361 M176 282 L336 282',
    X: 'M140 151 L372 361 M372 151 L140 361',
    Y: 'M140 151 L256 275 L372 151 M256 275 L256 361'
  };
  function buildStrokeLogo(lg) {
    var letter = String(lg.letter || 'W').toUpperCase();
    var d = STROKE_LETTERS[letter] || STROKE_LETTERS.W;
    var word = lg.wordmark || '';
    var anim = lg.animate ? '<style>.draw{stroke-dasharray:100;stroke-dashoffset:100;animation:drawIn 1.6s ease forwards}.dot{opacity:0;animation:dotIn .4s ease 1.5s forwards}@keyframes drawIn{to{stroke-dashoffset:0}}@keyframes dotIn{to{opacity:1}}</style>' : '';
    var pathAttrs = lg.animate ? ' class="draw" pathLength="100"' : '';
    var dotAttrs = lg.animate ? ' class="dot"' : '';
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="' + esc(word || letter) + ' logo">' +
      '<title>' + esc(word || letter) + ' logo</title>' + anim +
      '<rect width="512" height="512" rx="90" fill="' + (lg.bg || '#036f4f') + '"/>' +
      '<g fill="none" stroke="' + (lg.fg || '#ffffff') + '" stroke-width="50" stroke-linecap="round" stroke-linejoin="round">' +
      '<path' + pathAttrs + ' d="' + d + '"/></g>' +
      '<circle' + dotAttrs + ' cx="404.5" cy="374.5" r="25" fill="' + (lg.accent || '#c1f354') + '"/>' +
      '</svg>';
  }

  /* ---------- SVG Studio own brand logo (ORIGINAL design, copyright-safe) ----------
     User supplied a reference mark and asked for the same look without
     copyright trouble — so this is a fresh drawing in the same genre
     (three overlapping geometric shapes) with original geometry, layout
     and the 3 product colours (indigo/cyan/lime). No paths traced. */
  function buildStudioLogo() {
    /* Tile version (user-approved favourite, positions aligned to their
       reference layout): lime half-disc bottom, violet rounded rect right,
       cyan triangle front-top. Colours from our 3 product logos.
       Original paths/proportions — not traced from any reference. */
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="SVG Studio logo">' +
      '<title>SVG Studio logo</title>' +
      '<desc>SVG Studio brand logo — original geometric trio on a dark gradient-bordered tile.</desc>' +
      '<defs><linearGradient id="studioLogoGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>' +
      '<rect x="12" y="12" width="488" height="488" rx="106" fill="#0d1424" stroke="url(#studioLogoGrad)" stroke-width="16"/>' +
      '<path d="M105 330 L339 330 A117 117 0 0 1 105 330 Z" fill="#b8e62e"/>' +
      '<rect x="252" y="150" width="208" height="192" rx="44" fill="#8b5cf6"/>' +
      '<polygon points="192,92 340,300 70,300" fill="#22d3ee" stroke="#22d3ee" stroke-width="30" stroke-linejoin="round"/></svg>';
  }

  /* ---------- more logo styles: wordmark / badge / abstract / glyph-in-ring ---------- */
  function buildWordmarkLogo(lg) {
    var word = String(lg.wordmark || 'BRAND');
    var fs = word.length <= 8 ? 150 : word.length <= 14 ? 112 : 84;
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="' + esc(word) + ' logo">' +
      '<title>' + esc(word) + ' logo</title><rect width="1024" height="1024" fill="' + (lg.bg || '#101828') + '"/>' +
      '<text x="512" y="540" text-anchor="middle" font-family="' + DISPLAY + '" font-size="' + fs + '" font-weight="800" letter-spacing="2" fill="' + (lg.fg || '#ffffff') + '">' + esc(word) + '</text>' +
      '<rect x="452" y="592" width="120" height="16" rx="8" fill="' + (lg.accent || '#22d3ee') + '"/></svg>';
  }
  function buildBadgeLogo(lg) {
    var center = String(lg.initials || 'TS').slice(0, 3);
    var word = String(lg.wordmark || '').toUpperCase();
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="' + esc(word || center) + ' badge logo">' +
      '<title>' + esc(word || center) + ' badge logo</title><rect width="1024" height="1024" fill="' + (lg.bg || '#101828') + '"/>' +
      '<circle cx="512" cy="512" r="420" fill="none" stroke="' + (lg.fg || '#ffffff') + '" stroke-width="18"/>' +
      '<circle cx="512" cy="512" r="332" fill="none" stroke="' + (lg.accent || '#22d3ee') + '" stroke-width="6"/>' +
      '<text x="512" y="560" text-anchor="middle" font-family="' + DISPLAY + '" font-size="300" font-weight="900" fill="' + (lg.fg || '#ffffff') + '">' + esc(center) + '</text>' +
      (word ? '<text x="512" y="782" text-anchor="middle" font-family="' + BODY + '" font-size="46" font-weight="700" letter-spacing="8" fill="' + (lg.accent || '#22d3ee') + '">' + esc(word) + '</text>' : '') +
      '</svg>';
  }
  function buildAbstractLogo(lg) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img"><title>Abstract logo</title>' +
      '<rect width="1024" height="1024" fill="' + (lg.bg || '#101828') + '"/>' +
      '<polygon points="512,252 736,652 288,652" fill="none" stroke="' + (lg.fg || '#ffffff') + '" stroke-width="26" stroke-linejoin="round"/>' +
      '<circle cx="420" cy="478" r="185" fill="' + (lg.accent || '#22d3ee') + '"/>' +
      '<circle cx="618" cy="566" r="138" fill="' + (lg.fg || '#ffffff') + '" opacity="0.85"/></svg>';
  }
  function buildGlyphLogo(lg) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img"><title>Glyph logo</title>' +
      '<rect width="1024" height="1024" fill="' + (lg.bg || '#101828') + '"/>' +
      '<circle cx="512" cy="512" r="400" fill="none" stroke="' + (lg.fg || '#ffffff') + '" stroke-width="20"/>' +
      '<g transform="translate(512 512) scale(6.5) translate(-44 -44)">' + icon(lg.glyph || 'bolt', 0, 0, lg.accent || '#22d3ee') + '</g></svg>';
  }

  /* ---------- shape library mark: star / ring / arc / polygon / ellipse / triangle ---------- */
  var SHAPE_KINDS = ['star', 'ring', 'arc', 'polygon', 'ellipse', 'triangle'];
  function buildShapeLogo(lg) {
    var kind = SHAPE_KINDS.includes(lg.shapeKind) ? lg.shapeKind : 'star';
    var a = lg.accent || '#22d3ee';
    var shape = '';
    if (kind === 'ring') shape = '<circle cx="512" cy="512" r="280" fill="none" stroke="' + a + '" stroke-width="90"/>';
    else if (kind === 'arc') shape = '<path d="M235 672 A320 320 0 1 1 789 352" fill="none" stroke="' + a + '" stroke-width="70" stroke-linecap="round"/>';
    else if (kind === 'polygon') shape = '<polygon points="812,512 662,772 362,772 212,512 362,252 662,252" fill="' + a + '"/>';
    else if (kind === 'ellipse') shape = '<ellipse cx="512" cy="512" rx="340" ry="220" fill="' + a + '"/>';
    else if (kind === 'triangle') shape = '<polygon points="512,212 812,712 212,712" fill="' + a + '"/>';
    else shape = '<polygon points="512,192 587,408 816,413 634,552 700,771 512,640 324,771 390,552 208,413 437,408" fill="' + a + '"/>';
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="' + kind + ' logo">' +
      '<title>' + kind + ' logo</title><rect width="1024" height="1024" fill="' + (lg.bg || '#101828') + '"/>' + shape + '</svg>';
  }

  /* ---------- 3D cube logo: isometric cube, three shaded faces of one accent ---------- */
  function shadeColor(hex, f) {
    var c = hexRgb(hex);
    function ch(v) { return Math.max(0, Math.min(255, Math.round(v * f))); }
    return '#' + [ch(c.r), ch(c.g), ch(c.b)].map(function (v) {
      var s = v.toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }
  function buildCubeLogo(lg) {
    var a = lg.accent || '#22d3ee';
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="3D cube logo">' +
      '<title>3D cube logo</title><rect width="1024" height="1024" fill="' + (lg.bg || '#101828') + '"/>' +
      '<polygon points="512,190 800,350 512,510 224,350" fill="' + shadeColor(a, 1.45) + '"/>' +
      '<polygon points="224,350 512,510 512,810 224,650" fill="' + a + '"/>' +
      '<polygon points="512,510 800,350 800,650 512,810" fill="' + shadeColor(a, 0.68) + '"/></svg>';
  }
  /* Wrap a logo SVG with a 3D tilt baked as one 2D affine matrix.
     Orthographic projection of a flat plane is exactly affine, so the same
     transform renders identically in the preview, PNG export and every SVG
     viewer (no CSS 3D support needed). */
  function tiltWrap(svg, rx, ry) {
    var cx = 512, cy = 512;
    var vb = svg.match(/viewBox="([^"]+)"/);
    if (vb) {
      var p = vb[1].trim().split(/[\s,]+/).map(Number);
      if (p.length === 4 && p[2] && p[3]) { cx = p[0] + p[2] / 2; cy = p[1] + p[3] / 2; }
    }
    var rxr = rx * Math.PI / 180, ryr = ry * Math.PI / 180;
    var cosX = Math.cos(rxr), sinX = Math.sin(rxr), cosY = Math.cos(ryr), sinY = Math.sin(ryr);
    /* R = Rx * Ry, projected onto the z=0 plane: x' = cosY*x,
       y' = sinX*sinY*x + cosX*y. */
    var a = cosY, b = 0, c = sinX * sinY, d = cosX;
    var n = function (v) { return Math.round(v * 100000) / 100000; };
    var tf = 'translate(' + cx + ' ' + cy + ') matrix(' + [a, b, c, d, 0, 0].map(n).join(' ') +
      ') translate(' + (-cx) + ' ' + (-cy) + ')';
    return svg.replace(/(<svg[^>]*>)/, '$1<g class="t3d" transform="' + tf + '">')
      .replace(/<\/svg>\s*$/, '</g></svg>');
  }

  /* ---------- real perspective 3D slab: extruded logo tile ----------
     The flat logo becomes the front face of a box with real thickness:
     solid shaded back + four side walls. Points rotate (azimuth around
     Y, then elevation around X) and project with a true perspective
     divide, scale = focal / (focal - z) — near parts are genuinely
     bigger than far parts, and orbiting a full 360° shows front, side,
     back, side, front again. Coordinates are centred on (0,0); the
     front face spans -size/2..size/2 at z=+depth/2 (toward viewer).
     The front face is meshed into cells; each cell carries an affine
     map (unit square -> projected quad) so a static SVG export stays
     perspective-correct in every viewer. */
  function slabGeometry(o) {
    o = o || {};
    var size = o.size || 1024, S = size / 2;
    var depth = (o.depth === undefined ? 90 : o.depth), H = depth / 2;
    var focal = o.focal || 2600;
    var cellsN = Math.max(2, Math.min(24, o.cells || 10));
    var azr = (o.azimuth || 0) * Math.PI / 180, elr = (o.elevation || 0) * Math.PI / 180;
    var cA = Math.cos(azr), sA = Math.sin(azr), cE = Math.cos(elr), sE = Math.sin(elr);
    function rot(p) {
      var x1 = p[0] * cA + p[2] * sA, z1 = -p[0] * sA + p[2] * cA;
      return [x1, p[1] * cE - z1 * sE, p[1] * sE + z1 * cE];
    }
    function project(p) {
      var r = rot(p);
      var s = focal / Math.max(60, focal - r[2]);
      return [r[0] * s, r[1] * s];
    }
    var radius = Math.max(0, Math.min(S, o.radius || 0));
    function outlineXY() {
      if (radius <= 0.01) return [[-S, -S], [S, -S], [S, S], [-S, S]];
      var pts = [], seg = Math.max(3, Math.round(radius / 48));
      var cd = [
        [S - radius, -S + radius, -Math.PI / 2],
        [S - radius, S - radius, 0],
        [-S + radius, S - radius, Math.PI / 2],
        [-S + radius, -S + radius, Math.PI]
      ];
      cd.forEach(function (c) {
        for (var i = 0; i <= seg; i++) {
          var a = c[2] + (Math.PI / 2) * i / seg;
          pts.push([c[0] + radius * Math.cos(a), c[1] + radius * Math.sin(a)]);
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
    var oxy = outlineXY();
    var front3 = oxy.map(function (p) { return [p[0], p[1], H]; });
    var back3 = oxy.map(function (p) { return [p[0], p[1], -H]; });
    var light = [-0.45, -0.65, 0.75];
    var ll = Math.sqrt(light[0] * light[0] + light[1] * light[1] + light[2] * light[2]);
    light = [light[0] / ll, light[1] / ll, light[2] / ll];
    function shadeOf(n) {
      var dot = Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
      return 0.42 + 0.58 * dot;
    }
    var faces = [], frontVisible = false;
    var fn = rot([0, 0, 1]);
    if (fn[2] > 0.001) {
      frontVisible = true;
      faces.push({ kind: 'front', pts: front3.map(project), depth: rot([0, 0, H])[2], shade: shadeOf(fn) });
    }
    var bn = rot([0, 0, -1]);
    var backVisible = bn[2] > 0.001;
    if (backVisible) {
      faces.push({ kind: 'back', pts: back3.map(project), depth: rot([0, 0, -H])[2], shade: 0.5 });
    }
    if (H > 0.25) {
      for (var si = 0; si < oxy.length; si++) {
        var sj = (si + 1) % oxy.length;
        var dx = oxy[sj][0] - oxy[si][0], dy = oxy[sj][1] - oxy[si][1];
        var len = Math.hypot(dx, dy);
        if (len < 0.5) continue;
        var rn = rot([dy / len, -dx / len, 0]);
        if (rn[2] <= 0.001) continue;
        var mid = rot([(oxy[si][0] + oxy[sj][0]) / 2, (oxy[si][1] + oxy[sj][1]) / 2, 0]);
        faces.push({
          kind: 'side',
          pts: [project(front3[si]), project(front3[sj]), project(back3[sj]), project(back3[si])],
          depth: mid[2],
          shade: shadeOf(rn)
        });
      }
    }
    faces.sort(function (a, b) { return a.depth - b.depth; });
    var cells = [];
    if (frontVisible) {
      var step = size / cellsN;
      for (var j = 0; j < cellsN; j++) {
        for (var i = 0; i < cellsN; i++) {
          var x0 = -S + i * step, y0 = -S + j * step;
          var p00 = project([x0, y0, H]), p10 = project([x0 + step, y0, H]);
          var p11 = project([x0 + step, y0 + step, H]), p01 = project([x0, y0 + step, H]);
          var ux = p10[0] - p00[0], uy = p10[1] - p00[1], vx = p01[0] - p00[0], vy = p01[1] - p00[1];
          if (Math.abs(ux * vy - uy * vx) < 0.5) continue;
          cells.push({
            quad: [p00, p10, p11, p01],
            sx: i * step, sy: j * step, sw: step, sh: step,
            matrix: [ux, uy, vx, vy, p00[0], p00[1]]
          });
        }
      }
    }
    /* Back face carries the artwork too (mirrored U so it reads correctly
       from behind, like print on the back of a glass tile) — a full 360°
       orbit always shows the logo, never a blank backing. */
    var backCells = [];
    if (backVisible) {
      var bstep = size / cellsN;
      for (var bj = 0; bj < cellsN; bj++) {
        for (var bi = 0; bi < cellsN; bi++) {
          var bx0 = -S + bi * bstep, by0 = -S + bj * bstep;
          var bp00 = project([bx0 + bstep, by0, -H]), bp10 = project([bx0, by0, -H]);
          var bp11 = project([bx0, by0 + bstep, -H]), bp01 = project([bx0 + bstep, by0 + bstep, -H]);
          var bux = bp10[0] - bp00[0], buy = bp10[1] - bp00[1], bvx = bp01[0] - bp00[0], bvy = bp01[1] - bp00[1];
          if (Math.abs(bux * bvy - buy * bvx) < 0.5) continue;
          backCells.push({
            quad: [bp00, bp10, bp11, bp01],
            sx: size - (bi + 1) * bstep, sy: bj * bstep, sw: bstep, sh: bstep,
            matrix: [bux, buy, bvx, bvy, bp00[0], bp00[1]]
          });
        }
      }
    }
    var bounds = [Infinity, Infinity, -Infinity, -Infinity];
    front3.concat(back3).forEach(function (c) {
      var p = project(c);
      if (p[0] < bounds[0]) bounds[0] = p[0];
      if (p[1] < bounds[1]) bounds[1] = p[1];
      if (p[0] > bounds[2]) bounds[2] = p[0];
      if (p[1] > bounds[3]) bounds[3] = p[1];
    });
    return { faces: faces, cells: cells, backCells: backCells, bounds: bounds, frontVisible: frontVisible, backVisible: backVisible };
  }
  function fmtPts(pts) {
    return pts.map(function (p) { return Math.round(p[0] * 10) / 10 + ',' + Math.round(p[1] * 10) / 10; }).join(' ');
  }
  function slabInner(flatSvg) {
    var inner = String(flatSvg || '');
    inner = inner.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    inner = inner.replace(/<style[\s\S]*?<\/style>/g, '');
    var dm = inner.match(/<defs>[\s\S]*?<\/defs>/);
    var defs = '';
    if (dm) { defs = dm[0]; inner = inner.split(defs).join(''); }
    return { inner: inner, defs: defs };
  }
  function buildSlabSVG(flatSvg, o) {
    o = o || {};
    var bg = o.bg || '#101828';
    var geo = slabGeometry(o);
    var glass = !!o.glass;
    var gloss = (o.gloss === undefined ? 0.6 : Math.max(0, Math.min(1, o.gloss)));
    var glassDefs = '';
    if (glass) {
      glassDefs = '<defs><linearGradient id="s3dGlass" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#ffffff" stop-opacity="' + (0.30 * gloss).toFixed(2) + '"/>' +
        '<stop offset="0.45" stop-color="#ffffff" stop-opacity="' + (0.08 * gloss).toFixed(2) + '"/>' +
        '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>';
    }
    var parts = slabInner(flatSvg);
    var b = geo.bounds, pad = 28;
    var vbW = (b[2] - b[0]) + pad * 2, vbH = (b[3] - b[1]) + pad * 2;
    var W = 1024, H = Math.max(1, Math.round(1024 * vbH / vbW));
    function rn(v) { return Math.round(v * 10) / 10; }
    var out = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="' +
      rn(b[0] - pad) + ' ' + rn(b[1] - pad) + ' ' + rn(vbW) + ' ' + rn(vbH) + '" role="img"><title>3D logo</title>';
    if (parts.defs) out += parts.defs;
    out += glassDefs;
    var frontFace = null, backFace = null, overlayFace = null;
    geo.faces.forEach(function (f) {
      if (f.kind === 'front') frontFace = f;
      if (f.kind === 'back') backFace = f;
      if (f.kind === 'front') overlayFace = f;
      else if (f.kind === 'back' && !overlayFace) overlayFace = f;
    });
    var clipDefs = '';
    geo.cells.forEach(function (c, k) {
      clipDefs += '<clipPath id="s3dc' + k + '"><polygon points="' + fmtPts(c.quad) + '"/></clipPath>';
    });
    if (frontFace) clipDefs += '<clipPath id="s3dClipFront"><polygon points="' + fmtPts(frontFace.pts) + '"/></clipPath>';
    if (backFace) clipDefs += '<clipPath id="s3dClipBack"><polygon points="' + fmtPts(backFace.pts) + '"/></clipPath>';
    (geo.backCells || []).forEach(function (c, k) {
      clipDefs += '<clipPath id="s3dbk' + k + '"><polygon points="' + fmtPts(c.quad) + '"/></clipPath>';
    });
    if (glass && overlayFace && overlayFace !== frontFace) clipDefs += '<clipPath id="s3dClipFace"><polygon points="' + fmtPts(overlayFace.pts) + '"/></clipPath>';
    if (clipDefs) out += '<defs>' + clipDefs + '</defs>';
    function mixPt(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    geo.faces.forEach(function (f) {
      if (f.kind === 'front') return;
      if (f.kind === 'side' && f.pts.length === 4) {
        /* One continuous solid wall (no slice seams) — per-segment shading
           from the face normal gives the smooth real-extrusion gradient. */
        if (glass) {
          var ga2 = Math.round((0.16 + 0.30 * f.shade) * 100) / 100;
          out += '<polygon points="' + fmtPts(f.pts) + '" fill="#eaf6ff" fill-opacity="' + ga2 +
            '" stroke="rgba(255,255,255,0.4)" stroke-width="3" stroke-linejoin="round"/>';
        } else {
          out += '<polygon points="' + fmtPts(f.pts) + '" fill="' + shadeColor(bg, f.shade) +
            '" stroke="rgba(0,0,0,0.25)" stroke-width="3" stroke-linejoin="round"/>';
        }
        return;
      }
      if (glass) {
        var ga = Math.round((0.14 + 0.30 * f.shade) * 100) / 100;
        out += '<polygon points="' + fmtPts(f.pts) + '" fill="#eaf6ff" fill-opacity="' + ga +
          '" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linejoin="round"/>';
      } else {
        out += '<polygon points="' + fmtPts(f.pts) + '" fill="' + shadeColor(bg, f.shade) +
          '" stroke="rgba(0,0,0,0.18)" stroke-width="3" stroke-linejoin="round"/>';
      }
    });
    if (frontFace) out += '<polygon points="' + fmtPts(frontFace.pts) + '" fill="' + bg + '"/>';
    if (frontFace) out += '<g clip-path="url(#s3dClipFront)">';
    geo.cells.forEach(function (c, k) {
      var m = c.matrix.map(function (v) { return Math.round(v * 100) / 100; }).join(' ');
      out += '<g' + (glass ? ' opacity="0.9"' : '') + ' clip-path="url(#s3dc' + k + ')"><g transform="matrix(' + m + ')">' +
        '<svg width="1" height="1" viewBox="' + rn(c.sx) + ' ' + rn(c.sy) + ' ' + rn(c.sw) + ' ' + rn(c.sh) +
        '" preserveAspectRatio="none">' + parts.inner + '</svg></g></g>';
    });
    if (frontFace) out += '</g>';
    if (backFace && geo.backCells && geo.backCells.length) {
      out += '<g clip-path="url(#s3dClipBack)"' + (glass ? ' opacity="0.88"' : '') + '>';
      geo.backCells.forEach(function (c, k) {
        var m = c.matrix.map(function (v) { return Math.round(v * 100) / 100; }).join(' ');
        out += '<g clip-path="url(#s3dbk' + k + ')"><g transform="matrix(' + m + ')">' +
          '<svg width="1" height="1" viewBox="' + rn(c.sx) + ' ' + rn(c.sy) + ' ' + rn(c.sw) + ' ' + rn(c.sh) +
          '" preserveAspectRatio="none">' + parts.inner + '</svg></g></g>';
      });
      out += '</g>';
    }
    if (glass) {
      var face = overlayFace;
      geo.faces.forEach(function (f) { if (f.kind === 'front' || f.kind === 'back') face = f; });
      if (face) {
        var q = face.pts;
        function lerpPt(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
        var fxs = q.map(function (p) { return p[0]; }), fys = q.map(function (p) { return p[1]; });
        var TL = [Math.min.apply(null, fxs), Math.min.apply(null, fys)], TR = [Math.max.apply(null, fxs), Math.min.apply(null, fys)];
        var BR = [Math.max.apply(null, fxs), Math.max.apply(null, fys)], BL = [Math.min.apply(null, fxs), Math.max.apply(null, fys)];
        var band = [lerpPt(TL, TR, 0.18), lerpPt(TL, TR, 0.42), lerpPt(BL, BR, 0.42), lerpPt(BL, BR, 0.18)];
        var clipOpen = (face === frontFace && frontFace) ? '<g clip-path="url(#s3dClipFront)">' : '<g clip-path="url(#s3dClipFace)">';
        out += clipOpen + '<polygon points="' + fmtPts(q) + '" fill="url(#s3dGlass)"/>';
        out += '<polygon points="' + fmtPts(band) + '" fill="#ffffff" fill-opacity="' + (0.16 * gloss).toFixed(2) + '"/></g>';
        out += '<polygon points="' + fmtPts(q) + '" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3" stroke-linejoin="round"/>';
      }
    }
    return out + '</svg>';
  }

  /* Logo style template catalog — listed styles (built = usable now, queued = spec noted) */
  var LOGO_STYLES = [
    { id: 'initials', label: 'Initials / monogram', status: 'built', use: 'Apps, products — 1–3 letter text logo on tile' },
    { id: 'stroke', label: 'Stroke word logo', status: 'built', use: 'Letter drawn as one thick stroke + accent dot (writewell W)' },
    { id: 'robot', label: 'Robot mascot icon', status: 'built', use: 'Mr.Robot app icon: gradient border + robot face' },
    { id: 'appicon', label: 'App icon pictogram', status: 'built', use: 'Gradient tile + detailed pictogram (Digital Note note card)' },
    { id: 'wordmark', label: 'Minimal wordmark', status: 'built', use: 'Brand name as text + accent bar, plain background' },
    { id: 'badge', label: 'Badge / emblem', status: 'built', use: 'Double-ring badge, centre initials, name below' },
    { id: 'abstract', label: 'Abstract geometric', status: 'built', use: 'Circles + triangle composition, tech/startup feel' },
    { id: 'glyph', label: 'Glyph in ring', status: 'built', use: 'Single icon (bolt/shield/star/leaf/crown/heart/house) in a ring' },
    { id: 'shape', label: 'Shape mark (library)', status: 'built', use: 'Star/ring/arc/polygon/ellipse/triangle from the shape library' },
    { id: 'cube3d', label: '3D cube', status: 'built', use: 'Isometric cube, three shades of one accent; 3D tilt preview/export on any style' },
    { id: 'vintage', label: 'Vintage stamp', status: 'queued', use: 'Retro badge with distressed type — needs vintage font spec' },
    { id: 'gradient-blob', label: 'Gradient blob / wave', status: 'queued', use: 'Soft gradient shape + initials — needs blob path spec' }
  ];

  /* ---------- logo builder: any initials/shape/colour combo, 1024x1024 ---------- */
  function buildLogoSVG(lg) {
    if (lg.style === 'robot') return buildRobotLogo(lg);
    if (lg.style === 'stroke') return buildStrokeLogo(lg);
    if (lg.style === 'appicon') return buildAppIconLogo(lg);
    if (lg.style === 'wordmark') return buildWordmarkLogo(lg);
    if (lg.style === 'badge') return buildBadgeLogo(lg);
    if (lg.style === 'abstract') return buildAbstractLogo(lg);
    if (lg.style === 'glyph') return buildGlyphLogo(lg);
    if (lg.style === 'shape') return buildShapeLogo(lg);
    if (lg.style === 'cube3d') return buildCubeLogo(lg);
    var initials = String(lg.initials || '?').slice(0, 6);
    var fs = initials.length <= 1 ? 560 : initials.length === 2 ? 440 : initials.length === 3 ? 330 : 260;
    var shapeSvg = '';
    if (lg.shape === 'circle') {
      shapeSvg = '<circle cx="512" cy="512" r="448" fill="' + lg.bg + '"/>';
    } else if (lg.shape === 'plain') {
      shapeSvg = '<rect width="1024" height="1024" fill="' + lg.bg + '"/>';
    } else {
      shapeSvg = '<rect x="64" y="64" width="896" height="896" rx="200" fill="' + lg.bg + '"/>';
    }
    var barY = 512 + Math.round(fs * 0.36) + 72;
    var bar = lg.bar === false ? '' :
      '<rect x="402" y="' + barY + '" width="220" height="28" rx="14" fill="' + lg.accent + '"/>';
    var word = lg.wordmark ? '<text x="512" y="884" text-anchor="middle" font-family="' + BODY + '" font-size="62" font-weight="700" letter-spacing="8" fill="' + lg.fg + '" opacity="0.88">' + esc(String(lg.wordmark).toUpperCase()) + '</text>' : '';
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img">' +
      '<title>Logo — ' + esc(initials) + (lg.wordmark ? ' · ' + esc(lg.wordmark) : '') + '</title>' +
      '<desc>Logo generated by SVG Studio.</desc>' +
      shapeSvg +
      '<text x="512" y="' + (512 + Math.round(fs * 0.36)) + '" text-anchor="middle" font-family="' + DISPLAY + '" font-size="' + fs + '" font-weight="900" letter-spacing="-6" fill="' + lg.fg + '">' + esc(initials) + '</text>' +
      bar + word +
      '</svg>';
  }

  /* ---------- audit thresholds ---------- */
  function auditConfig(cfg) {
    var checks = [];
    function ratio(label, fg, bg, min, note) {
      var r = contrast(fg, bg);
      checks.push({
        label: label, fg: fg, bg: bg, ratio: Math.round(r * 100) / 100,
        min: min, pass: r >= min, note: note || ''
      });
    }
    ratio('Subtitle body text', cfg.subText, cfg.bg, 4.5, 'body text needs 4.5:1');
    ratio('Footer platforms', cfg.footerMuted, cfg.bg, 4.5, 'was low-contrast grey in originals');
    ratio('Footer URL / headline accent (large)', cfg.accent, cfg.bg, 3.0, 'large/bold text needs 3:1');
    ratio('Badge text on badge', cfg.badge.fg, cfg.badge.bg, 4.5, '');
    ratio('CTA text on accent', cfg.ctaText, cfg.accent, 4.5, '');
    ratio('Card row values', '#505a6a', '#ffffff', 4.5, 'was pale grey (~3:1) in originals');
    ratio('Card row labels', '#1c2330', '#ffffff', 4.5, '');
    ratio('Card subtitle', '#505a6a', '#ffffff', 4.5, '');
    if (cfg.byline) ratio('“by Tanzir” byline (large)', cfg.bylineColor, cfg.bg, 3.0, '27px bold = large text');
    checks.push({ label: 'Safe margin', fg: '-', bg: '-', ratio: M, min: 72, pass: M >= 72, note: '72px on all sides at 1200×630' });
    checks.push({ label: 'Card bottom padding', fg: '-', bg: '-', ratio: CARD_PAD, min: 24, pass: CARD_PAD >= 24, note: 'same CARD_PAD the builder uses — card height is computed from its rows' });
    return checks;
  }

  var kit = {
    buildBannerSVG: buildBannerSVG, decorPattern: decorPattern, icon: icon, buildLogoSVG: buildLogoSVG, buildRobotLogo: buildRobotLogo, buildStrokeLogo: buildStrokeLogo, buildAppIconLogo: buildAppIconLogo, buildStudioLogo: buildStudioLogo, buildWordmarkLogo: buildWordmarkLogo, buildBadgeLogo: buildBadgeLogo, buildAbstractLogo: buildAbstractLogo, buildGlyphLogo: buildGlyphLogo, buildShapeLogo: buildShapeLogo, buildCubeLogo: buildCubeLogo, tiltWrap: tiltWrap, buildSlabSVG: buildSlabSVG, slabGeometry: slabGeometry, shadeColor: shadeColor, SHAPE_KINDS: SHAPE_KINDS, LOGO_STYLES: LOGO_STYLES, STROKE_LETTERS: STROKE_LETTERS, PRESETS: PRESETS,
    auditConfig: auditConfig, contrast: contrast, esc: esc, W: W, H: H, M: M
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = kit;
  if (typeof window !== 'undefined') window.BannerKit = kit;
})();
