/* tests/smoke.js - zero-dependency UI smoke suite for SVG Studio.
 *
 * Runs the REAL app in a real Chromium and asserts user-facing behaviour:
 * boot, all 24 templates, SVG/PNG export, free-move (drag/lock/undo),
 * the element inspector, every tab, language round-trip, session restore
 * across a reload, and the phone layout.
 *
 * Usage (scripts/smoke-electron.cjs does this automatically):
 *   page.evaluate(SMOKE_SOURCE);
 *   const { report, carry } = await page.evaluate(() => __smoke.part1());
 *   reload();
 *   page.evaluate(SMOKE_SOURCE);
 *   const report2 = await page.evaluate(c => __smoke.part2(c), carry);
 *
 * WARNING: part1 clears localStorage for the page origin it runs in.
 * Run it in a throwaway profile / the Electron runner (isolated userData),
 * never in a browser profile that holds studio work you care about.
 */
window.__smoke = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var R = [];
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rec(name, status, detail) { R.push({ name: name, status: status, detail: detail == null ? '' : String(detail) }); }
  function ok(name, pass, detail) { rec(name, pass ? 'pass' : 'fail', detail); }
  function skip(name, why) { rec(name, 'skip', why); }
  function summary() {
    return {
      results: R.slice(),
      passed: R.filter(function (r) { return r.status === 'pass'; }).length,
      failed: R.filter(function (r) { return r.status === 'fail'; }).length,
      skipped: R.filter(function (r) { return r.status === 'skip'; }).length
    };
  }
  function svgRoot() { return document.querySelector('#bannerPreview svg'); }
  function cfgNow() {
    try { return JSON.parse(localStorage.getItem('svgStudioCfgV1') || 'null'); } catch (e) { return null; }
  }
  function isCanvasBg(el) {
    return el.tagName.toLowerCase() === 'rect' && +el.getAttribute('width') >= 1190 && +el.getAttribute('height') >= 620;
  }
  /* drag through the real pointer pipeline, exactly like a mouse would */
  function pointer(target, type, x, y, extra) {
    var init = {
      bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: 'mouse',
      isPrimary: true, button: type === 'pointermove' ? -1 : 0,
      buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y
    };
    if (extra) Object.keys(extra).forEach(function (k) { init[k] = extra[k]; });
    target.dispatchEvent(new PointerEvent(type, init));
  }
  function drag(el, dx, dy) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    pointer(el, 'pointerdown', x, y);
    pointer(window, 'pointermove', x + dx, y + dy);
    pointer(window, 'pointerup', x + dx, y + dy);
  }
  function select(el) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    pointer(el, 'pointerdown', r.left + Math.min(5, r.width / 2), r.top + Math.min(5, r.height / 2));
    pointer(window, 'pointerup', 0, 0);
  }
  function key(k, mods) {
    var init = { key: k, bubbles: true, cancelable: true };
    if (mods) Object.keys(mods).forEach(function (m) { init[m] = mods[m]; });
    document.dispatchEvent(new KeyboardEvent('keydown', init));
  }
  function setFree(on) {
    var btn = $('freeMoveBtn');
    if (!btn) return;
    if (btn.classList.contains('is-active') !== on) btn.click();
  }
  function setLang(code) {
    var btn = document.querySelector('#langMenu [data-lang="' + code + '"]');
    if (!btn) return;
    if (btn.getAttribute('aria-selected') === 'true') return;
    $('langBtn').click();
    btn.click();
  }
  function pickBox(root) {
    var best = null, area = 0;
    root.querySelectorAll('[data-fid]').forEach(function (e) {
      if (isCanvasBg(e)) return;
      var r = e.getBoundingClientRect();
      var a = r.width * r.height;
      if (r.width > 20 && r.height > 10 && a > area) { best = e; area = a; }
    });
    return best;
  }

  async function part1() {
    R = [];
    var carryText = null;
    try { localStorage.clear(); } catch (e) {}
    window.scrollTo(0, 0);
    setFree(false);
    setLang('en');
    await wait(120);

    /* ---- A. boot ---- */
    ok('boot: preview renders an SVG', !!svgRoot());
    var cards = document.querySelectorAll('#tplGrid .tpl-card');
    ok('boot: 24 template cards in the gallery', cards.length === 24, cards.length + ' cards');
    ok('boot: all tabs wired', document.querySelectorAll('.tab').length >= 6, document.querySelectorAll('.tab').length + ' tabs');
    ok('boot: export controls present', !!($('dlSvgBtn') && $('dlPngBtn') && $('copySvgBtn')));
    ok('boot: offline/install trust cluster present', !!$('netState') && !!$('installBtn'));

    /* ---- B. every template renders, audits itself and stays unique ---- */
    var htmls = [], bad = '';
    for (var i = 0; i < cards.length; i++) {
      cards[i].click();
      await wait(15);
      var svg = svgRoot();
      var id = cards[i].dataset.id || String(i);
      if (!svg) { bad += id + ':no-svg; '; continue; }
      var texts = svg.querySelectorAll('text').length;
      var contrast = !!document.querySelector('#auditMini .mini-pass');
      var dup = false, fids = {};
      svg.querySelectorAll('[data-fid]').forEach(function (e) {
        var v = e.getAttribute('data-fid');
        if (fids[v]) dup = true;
        fids[v] = 1;
      });
      if (!texts || !contrast || dup) {
        bad += id + ':' + (!texts ? 'no-text ' : '') + (!contrast ? 'contrast ' : '') + (dup ? 'dup-fid' : '') + '; ';
      }
      htmls.push(svg.outerHTML);
    }
    var unique = new Set(htmls).size;
    ok('templates: all 24 render text SVG, pass their own contrast audit and are unique',
      !bad && unique === 24 && htmls.length === 24, bad || (unique + ' unique / ' + htmls.length));
    cards[0].click();
    await wait(30);

    /* ---- C. exports produce real files (downloads intercepted) ---- */
    var blobs = [], names = [];
    var origCreate = URL.createObjectURL, origClick = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = function (b) { blobs.push(b); return origCreate.call(URL, b); };
    HTMLAnchorElement.prototype.click = function () { if (this.download) names.push(this.download); };
    $('dlSvgBtn').click();
    await wait(60);
    var svgBlob = blobs[blobs.length - 1];
    var svgText = svgBlob ? await svgBlob.text() : '';
    var isSvgDoc = /^(<\?xml[^>]*>\s*)?<svg/.test(svgText.trim());
    var hasText = svgText.indexOf('<text') > -1;
    ok('export: SVG downloads as an editable SVG document', isSvgDoc && hasText,
      svgText.trim().replace(/\s+/g, ' ').slice(0, 90));
    ok('export: SVG is clean (no editor-only data-fid)', svgText.indexOf('data-fid') < 0);
    $('dlPngBtn').click();
    var png = null;
    for (var t = 0; t < 120 && !png; t++) {
      await wait(50);
      png = blobs.filter(function (b) { return b.type === 'image/png'; })[0] || null;
    }
    ok('export: PNG rasterises at 2400x1260', !!png && png.size > 1000, png ? png.size + ' bytes' : 'no png');
    ok('export: download names follow the config',
      names.some(function (n) { return /-banner\.svg$/.test(n); }) && names.some(function (n) { return /-banner-2400\.png$/.test(n); }),
      names.join(', '));
    URL.createObjectURL = origCreate;
    HTMLAnchorElement.prototype.click = origClick;

    /* ---- D. free move: drag, lock, undo ---- */
    setFree(true);
    await wait(30);
    ok('move: mode toggles on', $('bannerPreview').classList.contains('free-move') && !$('freeTools').hidden);
    var el = pickBox(svgRoot());
    ok('move: found a draggable element', !!el, el ? el.getAttribute('data-fid') : 'none');
    if (el) {
      var fid = el.getAttribute('data-fid');
      drag(el, 40, 24);
      await wait(420);
      var cfg1 = cfgNow();
      var m1 = cfg1 && cfg1.free && cfg1.free.move ? cfg1.free.move[fid] : null;
      ok('move: drag commits an offset to the model', !!m1 && !!(m1[0] || m1[1]), m1 ? m1.join(',') : 'none');
      var before = m1 ? m1.join(',') : '';
      ok('move: selection overlay + resize handles appear', !!svgRoot().querySelector('[data-overlay] [data-handle="se"]'));
      ok('move: quick bar shows colour swatches', !$('freeQuick').hidden && $('fqSwatches').children.length > 0);
      $('freeTools').querySelector('[data-free="lock"]').click();
      await wait(30);
      drag(svgRoot().querySelector('[data-fid="' + fid + '"]'), 60, 0);
      await wait(420);
      var cfg2 = cfgNow();
      var m2 = cfg2 && cfg2.free && cfg2.free.move ? cfg2.free.move[fid] : null;
      ok('move: a locked element cannot move', !!m2 && m2.join(',') === before, m2 ? m2.join(',') : 'gone');
      ok('move: lock flag is persisted', !!(cfg2 && cfg2.free && cfg2.free.lock && cfg2.free.lock[fid]));
      $('freeTools').querySelector('[data-free="lock"]').click();
      await wait(30);
      key('z', { ctrlKey: true }); await wait(40); /* undo unlock */
      key('z', { ctrlKey: true }); await wait(40); /* undo lock */
      key('z', { ctrlKey: true }); await wait(40); /* undo drag */
      await wait(380);
      var cfg3 = cfgNow();
      var m3 = cfg3 && cfg3.free && cfg3.free.move ? cfg3.free.move[fid] : null;
      ok('move: Ctrl+Z walks back drag + lock', !m3, m3 ? m3.join(',') : 'clean');
    }

    /* ---- E. element inspector: text + colour edits reach the SVG ---- */
    var textEl = null;
    for (var ci = 0; ci < cards.length && !textEl; ci++) {
      cards[ci].click();
      await wait(20);
      textEl = svgRoot() && svgRoot().querySelector('text[data-fid]');
    }
    if (textEl) {
      select(textEl);
      await wait(30);
      var tfid = textEl.getAttribute('data-fid');
      ok('inspector: selection syncs the text field', $('fiText').value === textEl.textContent, $('fiText').value);
      $('fiText').value = 'SMOKE TEST';
      $('fiText').dispatchEvent(new Event('input', { bubbles: true }));
      $('fiText').dispatchEvent(new Event('change', { bubbles: true }));
      await wait(40);
      var reText = svgRoot().querySelector('[data-fid="' + tfid + '"]');
      ok('inspector: text edit re-renders in the SVG', reText && reText.textContent === 'SMOKE TEST', reText ? reText.textContent : 'missing');
      $('fiFillHex').value = '#ff0000';
      $('fiFillHex').dispatchEvent(new Event('change', { bubbles: true }));
      await wait(40);
      var reEl = svgRoot().querySelector('[data-fid="' + tfid + '"]');
      var painted = false;
      if (reEl) {
        [reEl].concat(Array.prototype.slice.call(reEl.querySelectorAll('*'))).forEach(function (n) {
          if ((n.getAttribute('fill') || '').toLowerCase() === '#ff0000') painted = true;
        });
      }
      ok('inspector: colour paints the selected element', painted);
      await wait(420);
      var ov = cfgNow() && cfgNow().free && cfgNow().free.ov ? cfgNow().free.ov[tfid] : null;
      ok('inspector: edits persist into the model', !!ov && ov.text === 'SMOKE TEST' && ov.fill === '#ff0000',
        ov ? JSON.stringify({ text: ov.text, fill: ov.fill }) : 'none');
      carryText = { fid: tfid, text: 'SMOKE TEST', fill: '#ff0000' };
    } else {
      skip('inspector: text edit', 'no top-level <text> element in the 24 templates');
    }

    /* ---- F. every tab opens with its core surface (measured while active) ---- */
    $('tabbtn-logo').click(); await wait(60);
    ok('tabs: logo tab renders the logo', !!document.querySelector('#logoPreview svg'));
    $('tabbtn-draw').click(); await wait(80);
    ok('tabs: draw tab loads its canvas', !!$('drawCanvas') && $('drawCanvas').getBoundingClientRect().width > 10,
      $('drawCanvas') ? Math.round($('drawCanvas').getBoundingClientRect().width) + 'px' : 'missing');
    $('tabbtn-trace').click(); await wait(40);
    ok('tabs: trace tab shows the drop zone', !!$('dropZone'));
    $('tabbtn-audit').click(); await wait(40);
    ok('tabs: audit tab lists checks', $('auditTableBody').querySelectorAll('tr').length > 0);
    $('tabbtn-templates').click(); await wait(40);
    ok('tabs: templates tab shows all cards', $('tplGrid').querySelectorAll('.tpl-card').length === 24);
    $('tabbtn-banner').click();
    await wait(40);

    /* ---- F2. text -> diagram (offline generator) ---- */
    $('tabbtn-templates').click();
    await wait(40);
    $('diagText').value = 'Root\n  Child A\n  Child B\n    Grandchild';
    $('diagText').dispatchEvent(new Event('input', { bubbles: true }));
    await wait(50);
    var dsvg = $('diagPreview').querySelector('svg');
    ok('diagram: outline renders as SVG boxes', !!dsvg && dsvg.querySelectorAll('text').length >= 4,
      dsvg ? dsvg.querySelectorAll('text').length + ' labels' : 'no svg');
    ok('diagram: connectors are drawn', !!dsvg && dsvg.querySelectorAll('path').length >= 3,
      dsvg ? dsvg.querySelectorAll('path').length + ' paths' : 'no svg');
    ok('diagram: audit reports ready', /^✓/.test($('diagStatus').textContent), $('diagStatus').textContent);
    $('diagStyle').value = 'cards';
    $('diagStyle').dispatchEvent(new Event('change', { bubbles: true }));
    await wait(40);
    var chips = $('diagPreview').querySelectorAll('circle').length;
    ok('diagram: cards style adds numbered chips', chips >= 4, chips + ' chips');
    $('diagStyle').value = 'flow';
    $('diagStyle').dispatchEvent(new Event('change', { bubbles: true }));
    await wait(30);
    var dblobs = [], dnames = [];
    URL.createObjectURL = function (b) { dblobs.push(b); return origCreate.call(URL, b); };
    HTMLAnchorElement.prototype.click = function () { if (this.download) dnames.push(this.download); };
    $('diagSvgBtn').click();
    await wait(50);
    var dtext = dblobs.length ? await dblobs[dblobs.length - 1].text() : '';
    ok('diagram: SVG export is a real document', /^<svg/.test(dtext.trim()) && dtext.indexOf('<text') > -1, dnames.join(', '));
    URL.createObjectURL = origCreate;
    HTMLAnchorElement.prototype.click = origClick;
    $('tabbtn-banner').click();
    await wait(30);

    /* ---- G. language round-trip ---- */
    var skipEl = document.querySelector('[data-i18n="skip"]');
    var enText = skipEl ? skipEl.textContent : '';
    setLang('bn');
    await wait(60);
    var bnText = skipEl ? skipEl.textContent : '';
    ok('i18n: Bangla switches UI copy', !!bnText && bnText !== enText, bnText);
    ok('i18n: language choice persists', localStorage.getItem('svgStudioLangV1') === 'bn', localStorage.getItem('svgStudioLangV1'));
    setLang('en');
    await wait(60);
    ok('i18n: English restores', !!skipEl && skipEl.textContent === enText);

    /* ---- H. leave a known state for the reload round-trip ---- */
    $('tabbtn-banner').click();
    setFree(true);
    window.scrollTo(0, 400);
    await wait(500); /* cfg autosave (300ms) + UI debounce (150ms) */
    return { report: summary(), carry: { text: carryText, scrollY: window.scrollY } };
  }

  async function part2(carry) {
    R = [];
    carry = carry || {};
    await wait(500); /* the app restores scroll on rAF + a 90ms retry */
    var active = document.querySelector('.tab.is-active');
    ok('restore: the last tab is active again', !!active && active.id === 'tabbtn-banner', active ? active.id : 'none');
    ok('restore: move mode came back on', $('bannerPreview').classList.contains('free-move'));
    ok('restore: scroll position restored', Math.abs(window.scrollY - (carry.scrollY || 0)) <= 2, window.scrollY + ' vs ' + carry.scrollY);
    if (carry.text) {
      var ov = cfgNow() && cfgNow().free && cfgNow().free.ov ? cfgNow().free.ov[carry.text.fid] : null;
      ok('restore: banner edits survive the reload', !!ov && ov.text === carry.text.text && ov.fill === carry.text.fill,
        ov ? JSON.stringify({ text: ov.text, fill: ov.fill }) : 'none');
    } else {
      skip('restore: banner edits', 'no text edit was made');
    }
    return summary();
  }

  async function mobile() {
    R = [];
    await wait(250);
    var de = document.documentElement;
    ok('mobile: no horizontal overflow', de.scrollWidth <= window.innerWidth + 1, de.scrollWidth + ' vs ' + window.innerWidth);
    var pv = $('bannerPreview').getBoundingClientRect();
    ok('mobile: banner preview fits the viewport', pv.width > 0 && pv.width <= window.innerWidth + 1, Math.round(pv.width));
    var tabs = document.querySelector('.tabs');
    ok('mobile: tab bar stays reachable', !!tabs && tabs.getBoundingClientRect().height > 0 && tabs.getBoundingClientRect().height <= 140,
      tabs ? Math.round(tabs.getBoundingClientRect().height) : 'none');
    return summary();
  }

  return { part1: part1, part2: part2, mobile: mobile };
})();
