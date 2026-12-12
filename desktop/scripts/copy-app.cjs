/* Copy the web app shell into desktop/app/ so Electron packages a self-contained app. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const dest = path.join(__dirname, '..', 'app');

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

for (const file of ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js']) {
  fs.copyFileSync(path.join(root, file), path.join(dest, file));
}
fs.cpSync(path.join(root, 'js'), path.join(dest, 'js'), { recursive: true });
fs.cpSync(path.join(root, 'icons'), path.join(dest, 'icons'), { recursive: true });
fs.mkdirSync(path.join(dest, 'output', 'logos'), { recursive: true });
fs.copyFileSync(
  path.join(root, 'output', 'logos', 'svg-studio-logo.svg'),
  path.join(dest, 'output', 'logos', 'svg-studio-logo.svg')
);
console.log('app copied -> desktop/app');
