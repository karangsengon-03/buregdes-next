// ─────────────────────────────────────────────
// BuRegDes Next — lib/pendingWrites.ts
// Promise tulis RTDB baru resolve setelah server mengakui. Saat offline
// promise itu menggantung (perubahan hanya ada di memori halaman). Helper
// ini memberi batas waktu: setelah `timeoutMs` hasilnya "pending" (UI bisa
// memberi tahu pengguna) sementara tulis tetap berjalan di latar belakang
// dan dilacak supaya penutupan halaman bisa diperingatkan.
// ─────────────────────────────────────────────

export type WriteOutcome<T> = { status: 'saved'; value: T } | { status: 'pending' }

let pendingCount = 0
const listeners = new Set<() => void>()

function emit() { listeners.forEach(l => l()) }

export function getPendingWrites(): number { return pendingCount }

export function subscribePendingWrites(cb: () => void): () => void {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}

export async function trackWrite<T>(
  promise: Promise<T>,
  opts: { timeoutMs?: number; onLateFailure?: (err: unknown) => void } = {},
): Promise<WriteOutcome<T>> {
  const { timeoutMs = 8000, onLateFailure } = opts
  pendingCount++
  emit()

  let settled = false
  let timedOut = false
  const done = () => { pendingCount--; emit() }

  const tracked = promise.then(
    v => { settled = true; done(); return v },
    err => {
      settled = true; done()
      if (timedOut) onLateFailure?.(err)
      throw err
    },
  )
  // Cegah "unhandled rejection" bila promise gagal setelah timeout.
  tracked.catch(() => {})

  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<'timeout'>(resolve => {
    timer = setTimeout(() => { if (!settled) timedOut = true; resolve('timeout') }, timeoutMs)
  })

  try {
    const winner = await Promise.race([tracked, timeout])
    if (winner === 'timeout') return { status: 'pending' }
    return { status: 'saved', value: winner as T }
  } finally {
    if (timer) clearTimeout(timer)
  }
}
