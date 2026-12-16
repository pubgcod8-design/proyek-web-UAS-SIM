// Service Worker SIPOS-NOKEN: aplikasi tetap bisa dibuka tanpa internet setelah dibuka sekali.
// Ubah nomor versi di bawah setiap kali file proyek diperbarui agar cache lama diganti.
const CACHE = 'sipos-noken-v4';
const ASSETS = [
  './',
  'index.html',
  'style.css',
  'script.js',
  'auth.js',
  'data_posyandu.csv',
  'aset/dokumentasi-survei.jpg',
  'lib/chart.umd.js',
  'lib/papaparse.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // allSettled: file yang belum ada (misalnya lib/) tidak membatalkan instalasi
      Promise.allSettled(ASSETS.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Strategi: tampilkan dari cache dulu, sambil memperbarui cache di latar belakang
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
      return cached || network;
    })
  );
});
