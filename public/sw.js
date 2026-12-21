// Registra Desa — Service Worker
// Strategy: Network First — selalu ambil dari network, tanpa cache delay
// Update: skipWaiting + clientsClaim untuk instant update tanpa hard refresh
//
// Fase audit 2026-08: sebelumnya OFFLINE_FALLBACK mengarah ke '/' (yang
// redirect ke /login) TANPA pernah memastikan '/' sendiri sudah ter-cache.
// Kalau user baru install PWA lalu langsung offline sebelum sempat online
// sekali (cold-start offline), caches.match('/') mengembalikan undefined
// — meneruskan undefined ke respondWith() menyebabkan network error mentah
// di browser, bukan halaman offline yang ramah.
//
// Sekarang offline.html di-cache SECARA EKSPLISIT saat install (baris di
// bawah), jadi selalu tersedia sebagai fallback bahkan di cold-start,
// dan fallback diarahkan ke offline.html (bukan '/') karena halaman ini
// dirancang khusus untuk kondisi offline (auto-reload saat koneksi
// kembali), alih-alih memaksakan render halaman aplikasi normal yang
// mengasumsikan ada koneksi ke Firebase.

// Redesain Fase 2 (rebrand): CACHE_NAME dinaikkan 'buregdes-v20' → 'registra-v21'.
// Handler 'activate' di bawah menghapus semua cache selain CACHE_NAME, jadi
// cache lama 'buregdes-v20' otomatis terhapus di perangkat yang sudah
// memasang aplikasi. Strategi cache (Network First) TIDAK berubah.
const CACHE_NAME = 'registra-v21'
const OFFLINE_FALLBACK = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.add(OFFLINE_FALLBACK))
  )
  // Skip waiting — langsung aktif tanpa menunggu tab lama tutup
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      // Hapus cache lama
      caches.keys().then(keys =>
        Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
      ),
      // Ambil kontrol semua tab segera
      self.clients.claim(),
    ])
  )
})

self.addEventListener('fetch', (event) => {
  // Hanya handle GET request
  if (event.request.method !== 'GET') return
  // Skip chrome-extension dan non-http
  if (!event.request.url.startsWith('http')) return
  // Skip Firebase RTDB — biarkan native handle
  if (event.request.url.includes('firebaseio.com')) return
  if (event.request.url.includes('googleapis.com')) return

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Simpan ke cache untuk fallback offline
        if (response.ok) {
          const clone = response.clone()
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone))
        }
        return response
      })
      .catch(() =>
        // Fallback ke cache jika offline. Urutan: request asli yang
        // mungkin sudah ter-cache dari kunjungan sebelumnya → offline.html
        // (SELALU ada sejak install, lihat di atas) → tidak pernah undefined.
        caches.match(event.request).then(cached => cached || caches.match(OFFLINE_FALLBACK))
      )
  )
})

// Notify client saat ada update baru
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})
