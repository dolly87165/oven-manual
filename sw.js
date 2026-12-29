// 更新內容時把版本號加 1，已安裝的手機就會換成新版
const V = 'oven-v5', FONT = 'oven-font';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('oven-') && k !== V && k !== FONT).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONT).then(async c => {
      const hit = await c.match(r); if (hit) return hit;
      const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res;
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {   // 有網路就拿新版，3 秒沒回應或離線就用快取
    e.respondWith((async () => {
      const c = await caches.open(V), old = await c.match('index.html');
      const net = fetch(r).then(res => { if (res.ok) c.put('index.html', res.clone()); return res; });
      net.catch(() => {});
      try { return await (old ? Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]) : net); } catch { return old || Response.error(); }
    })());
    return;
  }
  e.respondWith(caches.match(r).then(h => h || fetch(r)));
});
