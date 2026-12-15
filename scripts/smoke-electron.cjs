/* scripts/smoke-electron.cjs - run tests/smoke.js against the real app.
 *
 * Boots index.html in Electron (the same Chromium the desktop build ships),
 * runs the suite in three phases: main flow -> reload (session restore) ->
 * phone width. Exits non-zero on any failure, so CI can gate on it.
 *
 * Usage: npm run test:smoke   (needs `cd desktop && npm install` once)
 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const INDEX = path.join(ROOT, 'index.html');
const SMOKE = fs.readFileSync(path.join(ROOT, 'tests', 'smoke.js'), 'utf8');
const TIMEOUT_MS = 180000;

let failed = 0;
let finished = false;
const errors = [];

/* Environment noise that is not an app bug: the PWA service worker cannot
 * register over file:// in the desktop shell, and Electron prints its own
 * security hints. Anything else at error level fails the suite. */
const BENIGN = [/service.?worker/i, /file:\/\//i, /Autofill/i, /Electron Security Warning/i];

app.disableHardwareAcceleration();
/* Isolated profile: the suite clears localStorage, so it must never touch
 * the developer's real studio data. */
const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'svg-studio-smoke-'));
app.setPath('userData', tmpProfile);

function finish(code) {
  if (finished) return;
  finished = true;
  try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch (e) {}
  app.exit(code);
}

function log(report, label) {
  (report.results || []).forEach(function (r) {
    var mark = r.status === 'pass' ? 'PASS' : r.status === 'skip' ? 'SKIP' : 'FAIL';
    console.log('  ' + mark + '  ' + r.name + (r.detail ? '  [' + r.detail + ']' : ''));
  });
  failed += report.failed || 0;
  console.log(label + ': ' + report.passed + ' passed, ' + report.failed + ' failed' +
    (report.skipped ? ', ' + report.skipped + ' skipped' : '') + '\n');
}

function waitLoad(win) {
  return new Promise(function (res) { win.webContents.once('did-finish-load', res); });
}

app.whenReady().then(async function () {
  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 900,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.webContents.on('console-message', function (e, level, message, line, sourceId) {
    if (level < 3) return;
    if (BENIGN.some(function (re) { return re.test(message); })) return;
    errors.push(message + ' @ ' + sourceId + ':' + line);
  });
  win.webContents.on('render-process-gone', function (e, details) { errors.push('renderer gone: ' + details.reason); });
  const timer = setTimeout(function () { console.error('SMOKE TIMEOUT after ' + TIMEOUT_MS + 'ms'); finish(1); }, TIMEOUT_MS);

  try {
    const run = function (code) { return win.webContents.executeJavaScript(code); };
    /* The suite source ends by assigning window.__smoke, whose value holds
       functions - not structured-cloneable over IPC. void 0 makes the
       script's completion value cloneable. */
    const inject = function () { return run(SMOKE + '\nvoid 0;'); };
    await win.loadFile(INDEX);

    console.log('\n[1/3] main flow');
    await inject();
    const r1 = await run('__smoke.part1()');
    log(r1.report, '[1/3]');

    console.log('[2/3] reload -> session restore');
    const loaded = waitLoad(win);
    win.webContents.reload();
    await loaded;
    await inject();
    const r2 = await run('__smoke.part2(' + JSON.stringify(r1.carry) + ')');
    log(r2, '[2/3]');

    console.log('[3/3] phone width');
    win.setBounds({ width: 390, height: 844 });
    const rm = await run('__smoke.mobile()');
    log(rm, '[3/3]');

    if (errors.length) {
      console.error('Uncaught console errors:');
      errors.forEach(function (e) { console.error('  ' + e); });
      failed += errors.length;
    }
  } catch (err) {
    console.error('SMOKE CRASHED: ' + (err && err.stack ? err.stack : err));
    failed += 1;
  }
  clearTimeout(timer);
  console.log(failed ? 'SMOKE FAILED (' + failed + ')' : 'SMOKE PASSED');
  finish(failed ? 1 : 0);
});
