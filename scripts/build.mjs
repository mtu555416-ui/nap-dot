// Build: bundle src/sync.js -> www/sync.js and write www/firebase-config.js from env (FIREBASE_CONFIG = JSON of the Firebase web config).
import { build } from 'esbuild';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
await build({ entryPoints: ['src/sync.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'chrome89', 'safari15'], outfile: 'www/sync.js', legalComments: 'none' });
await build({ entryPoints: ['src/anat3d.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'chrome89', 'safari15'], outfile: 'www/anat3d.js', legalComments: 'none' });
await build({ entryPoints: ['src/scan.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'chrome89', 'safari15'], outfile: 'www/scan.js', legalComments: 'none' });
const cfgEnv = process.env.FIREBASE_CONFIG && process.env.FIREBASE_CONFIG.trim();
// firebase.public.json: cấu hình web của Firebase (không phải mật khẩu — bảo mật nằm ở Firestore rules), được phép đưa vào kho mã
const local = existsSync('firebase.config.json') ? readFileSync('firebase.config.json', 'utf8') : existsSync('firebase.public.json') ? readFileSync('firebase.public.json', 'utf8') : null;
let cfg = null;
try { cfg = cfgEnv ? JSON.parse(cfgEnv) : local ? JSON.parse(local) : null } catch (e) { console.error('FIREBASE_CONFIG is not valid JSON'); process.exit(1) }
const pages = process.env.PAGES_URL || '';
writeFileSync('www/firebase-config.js',
  `window.NAPDOT_FIREBASE=${JSON.stringify(cfg)};\nwindow.NAPDOT_PRIVACY_URL=${JSON.stringify(pages ? pages + '/privacy.html' : '')};\nwindow.NAPDOT_DELETE_URL=${JSON.stringify(pages ? pages + '/delete-account.html' : '')};\n`);
if (pages) { const p = 'www/index.html'; writeFileSync(p, readFileSync(p, 'utf8').replaceAll('https://REPLACE_PAGES_URL', pages)) }
console.log('built sync.js; firebase config:', cfg ? 'yes (' + cfg.projectId + ')' : 'none — app runs offline only');
