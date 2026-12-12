/*
 * export-banners.js — write the 3 fixed banners to output/*.svg and audit them.
 * Usage:  node scripts/export-banners.js [--check]
 * --check: audit only, exit 1 if any contrast check fails (CI-friendly).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../js/banners.js');
const T = require('../js/trace.js');

const outDir = path.join(__dirname, '..', 'output');
fs.mkdirSync(outDir, { recursive: true });

let failed = 0;
for (const preset of B.PRESETS) {
  const svg = B.buildBannerSVG(preset);
  const file = path.join(outDir, preset.id + '-fixed.svg');
  if (!process.argv.includes('--check')) fs.writeFileSync(file, svg);
  const checks = B.auditConfig(preset);
  const bad = checks.filter(c => !c.pass);
  failed += bad.length;
  console.log(`${preset.id}: ${svg.length} bytes -> ${path.relative(process.cwd(), file)}`);
  for (const c of checks) {
    console.log(`  ${c.pass ? 'PASS' : 'FAIL'}  ${c.label}: ${c.fg === '-' ? c.ratio + 'px' : c.ratio.toFixed(2) + ':1'} (min ${c.min})`);
  }
  /* sanity: card rows must sum to the metric where the claim is numeric */
  if (preset.id === 'digital-note') {
    const sum = preset.card.rows.reduce((a, r) => a + (parseInt(r.value, 10) || 0), 0);
    console.log(`  ${sum === 604 ? 'PASS' : 'FAIL'}  row values sum to metric: ${sum} == 604`);
    if (sum !== 604) failed++;
  }
  if (preset.id === 'writewell') {
    const sum = preset.card.rows.reduce((a, r) => a + (parseInt(r.value, 10) || 0), 0);
    console.log(`  ${sum === 7 ? 'PASS' : 'FAIL'}  fixes sum: ${sum} == 7 (matches "7 fixes applied")`);
    if (sum !== 7) failed++;
  }
}

/* Trace-On smoke test: synthetic logo-ish image -> layered SVG */
const w = 80, h = 50, d = new Uint8ClampedArray(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const o = (y * w + x) * 4;
  const dx = x - 55, dy = y - 25;
  const c = dx * dx + dy * dy < 144 ? [20, 20, 20] : (x > 10 && x < 28 && y > 10 && y < 38 ? [250, 240, 200] : [240, 240, 240]);
  d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
}
const tr = T.tracePixels(d, w, h, { colors: 3 });
const traceOk = tr.palette.length === 3 && tr.loops === 2 && tr.svg.includes('<path');
console.log(`trace smoke test: palette=${tr.palette.length} loops=${tr.loops} layers=${tr.layers} ${traceOk ? 'PASS' : 'FAIL'}`);
if (!traceOk) failed++;

/* Logo samples: one per product preset, in output/logos/ */
const logoDir = path.join(__dirname, '..', 'output', 'logos');
fs.mkdirSync(logoDir, { recursive: true });
for (const preset of B.PRESETS) {
  const initials = preset.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
  /* Mr.Robot = robot icon style; writewell = stroke word logo (W); bakira initials logo */
  const logoSvg = preset.id === 'svg-studio'
    ? B.buildStudioLogo()
    : preset.id === 'mr-robot'
    ? B.buildRobotLogo({ bg: '#08131d', fg: '#e8f6f8', accent: '#22d3ee' })
    : preset.id === 'writewell'
    ? B.buildStrokeLogo({ letter: 'W', wordmark: 'Writewell', bg: '#036f4f', fg: '#ffffff', accent: '#c1f354' })
    : preset.id === 'digital-note'
    ? B.buildAppIconLogo({ bg: '#4338ca', fg: '#ffffff', accent: '#635bff' })
    : B.buildLogoSVG({
        initials, wordmark: preset.name, shape: 'rounded', bar: true,
        bg: preset.bg, fg: '#ffffff', accent: preset.accent
      });
  if (!logoSvg.includes('<svg')) failed++;
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(path.join(logoDir, preset.id + '-logo.svg'), logoSvg);
  }
}
console.log(`logo samples: ${B.PRESETS.length} generated (${process.argv.includes('--check') ? 'check-only' : 'output/logos/'})`);

/* Style catalog samples: one SVG per BUILT logo style in output/logos/styles/ */
const styleDir = path.join(__dirname, '..', 'output', 'logos', 'styles');
fs.mkdirSync(styleDir, { recursive: true });
const styleSamples = {
  initials: { style: 'initials', initials: 'TS', wordmark: 'SVG STUDIO', shape: 'rounded', bar: true, bg: '#101828', fg: '#ffffff', accent: '#22d3ee' },
  stroke:   { style: 'stroke', letter: 'W', wordmark: 'Writewell', bg: '#036f4f', fg: '#ffffff', accent: '#c1f354', animate: true },
  robot:    { style: 'robot', bg: '#08131d', fg: '#e8f6f8', accent: '#22d3ee' },
  appicon:  { style: 'appicon', bg: '#4338ca', fg: '#ffffff', accent: '#635bff' },
  wordmark: { style: 'wordmark', wordmark: 'SVG STUDIO', bg: '#101828', fg: '#ffffff', accent: '#22d3ee' },
  badge:    { style: 'badge', initials: 'TS', wordmark: 'SVG STUDIO', bg: '#101828', fg: '#ffffff', accent: '#22d3ee' },
  abstract: { style: 'abstract', bg: '#101828', fg: '#ffffff', accent: '#22d3ee' },
  glyph:    { style: 'glyph', glyph: 'bolt', bg: '#101828', fg: '#ffffff', accent: '#22d3ee' },
  shape:    { style: 'shape', shapeKind: 'star', bg: '#101828', fg: '#ffffff', accent: '#22d3ee' },
  cube3d:   { style: 'cube3d', bg: '#101828', fg: '#ffffff', accent: '#22d3ee' }
};
for (const st of B.LOGO_STYLES) {
  if (st.status !== 'built') continue;
  const svg = B.buildLogoSVG(styleSamples[st.id]);
  if (!svg.includes('<svg')) failed++;
  if (!process.argv.includes('--check')) fs.writeFileSync(path.join(styleDir, st.id + '.svg'), svg);
}
console.log(`style catalog samples: ${B.LOGO_STYLES.filter(s => s.status === 'built').length} built styles (${process.argv.includes('--check') ? 'check-only' : 'output/logos/styles/'})`);

/* Shape library samples: one SVG per shape kind in output/shapes/ */
const shapesDir = path.join(__dirname, '..', 'output', 'shapes');
fs.mkdirSync(shapesDir, { recursive: true });
for (const kind of B.SHAPE_KINDS) {
  const svg = B.buildShapeLogo({ shapeKind: kind, bg: '#101828', accent: '#22d3ee' });
  if (!svg.includes('<svg')) failed++;
  if (!process.argv.includes('--check')) fs.writeFileSync(path.join(shapesDir, kind + '.svg'), svg);
}
console.log(`shape library samples: ${B.SHAPE_KINDS.length} kinds (${process.argv.includes('--check') ? 'check-only' : 'output/shapes/'})`);

/* SVG Studio own brand logo */
if (!process.argv.includes('--check')) {
  fs.writeFileSync(path.join(__dirname, '..', 'output', 'logos', 'svg-studio-logo.svg'), B.buildStudioLogo());
  console.log('brand logo: output/logos/svg-studio-logo.svg');
}

console.log(failed ? `\nFAILURES: ${failed}` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
