// Registra Desa — Service Worker
// Strategi: Network First (selalu coba jaringan dulu), cache hanya sebagai
// cadangan offline. skipWaiting + clients.claim → update langsung aktif.
//
// v22 (penggabungan Registra Desa + perbaikan audit 2026-12; cache lama 'registra-v21'/'registra-v22' dihapus saat activate):
//  • offline.html HANYA dipakai untuk navigasi halaman (request.mode==='navigate').
//    Sebelumnya semua request gagal (JS/CSS/gambar/font) dijawab offline.html
//    → browser menerima HTML di tempat file JS/CSS dan aplikasi rusak.
//  • Hanya respons GET same-origin berstatus 200 (bukan 206 partial) yang di-cache,
//    dibungkus try/catch (quota penuh tidak lagi menjadi rejection tak tertangani).
//  • Jumlah entri cache dibatasi (MAX_ENTRIES) agar tidak membengkak.

const CACHE_NAME = 'registra-v22'
const OFFLINE_FALLBACK = '/offline.html'
const MAX_ENTRIES = 80

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.add(OFFLINE_FALLBACK))
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then(keys =>
        Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
      ),
      self.clients.claim(),
    ])
  )
})

async function trimCache(cache) {
  const keys = await cache.keys()
  // Entri tertua ada di depan; offline.html tidak pernah dibuang
  const removable = keys.filter(k => !k.url.endsWith(OFFLINE_FALLBACK))
  const excess = removable.length - MAX_ENTRIES
  for (let i = 0; i < excess; i++) await cache.delete(removable[i])
}

async function remember(request, response) {
  try {
    const cache = await caches.open(CACHE_NAME)
    await cache.put(request, response)
    await trimCache(cache)
  } catch {
    // quota penuh / respons tak bisa disimpan → abaikan, bukan error fatal
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  if (!request.url.startsWith('http')) return

  const url = new URL(request.url)
  // Hanya same-origin; Firebase/Google dibiarkan native
  if (url.origin !== self.location.origin) return
  // Permintaan Range (media) tidak di-cache
  if (request.headers.has('range')) return

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.status === 200 && response.type === 'basic') {
          event.waitUntil(remember(request, response.clone()))
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        // Fallback halaman offline hanya untuk navigasi
        if (request.mode === 'navigate') {
          const offline = await caches.match(OFFLINE_FALLBACK)
          if (offline) return offline
        }
        return Response.error()
      })
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})
