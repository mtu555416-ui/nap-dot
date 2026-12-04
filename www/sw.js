// Bản web (GitHub Pages / iPhone): mở được khi không có mạng, nhưng LUÔN lấy bản mới khi có mạng.
// - Trang, mã và dữ liệu (html/js/json/css): ưu tiên mạng, mất mạng thì dùng bản đã lưu.
// - Ảnh, phông chữ, biểu tượng: ưu tiên bản đã lưu (ít khi đổi, tiết kiệm dữ liệu).
const APP = 'napdot-app-v9', MEDIA = 'napdot-media-v1';
const CORE = ['./', 'index.html', 'health.html', 'health.css', 'health.js', 'health-core.mjs', 'programs.js', 'anat3d.js', 'data.json', 'vn.json', 'vn2.json', 'sync.js', 'firebase-config.js', 'manifest.webmanifest', 'fonts/fonts.css', 'fimg/map.json', 'fimg/credits.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
const isMedia = p => /\/(fimg|ex|fonts)\/.+\.(jpg|jpeg|png|webp|svg|woff2?)$/.test(p);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (isMedia(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(MEDIA).then(c => c.put(r, cp)) } return res })));
    return;
  }
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(APP).then(c => c.put(r, cp)) } return res })
    .catch(() => caches.match(r).then(hit => hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
