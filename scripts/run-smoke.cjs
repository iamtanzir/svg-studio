/* scripts/run-smoke.cjs - locate the Electron already installed for the
 * desktop shell and run the UI smoke suite with it (no new dependency).
 * Usage: npm run test:smoke
 */
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..');
const electronPkg = path.join(root, 'desktop', 'node_modules', 'electron');
if (!fs.existsSync(electronPkg)) {
  console.error('Electron is not installed. Run: cd desktop && npm install');
  process.exit(2);
}
const electron = require(electronPkg); /* the npm package exports the executable path */
const main = path.join(root, 'scripts', 'smoke-electron.cjs');
const r = spawnSync(electron, [main], { stdio: 'inherit', cwd: root });
if (r.error) { console.error(r.error.message); process.exit(1); }
process.exit(r.status == null ? 1 : r.status);
