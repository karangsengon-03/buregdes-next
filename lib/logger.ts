// ─────────────────────────────────────────────
// BuRegDes Next — lib/logger.ts
// Logging terpusat. Semua console.* di app HARUS lewat sini,
// bukan dipanggil langsung, supaya:
// - Konsisten diberi konteks (nama modul/hook)
// - Bisa di-nonaktifkan atau dikirim ke layanan eksternal
//   di satu tempat tanpa menyisir seluruh codebase
// - Production tidak berisik dengan log level 'debug'
// ─────────────────────────────────────────────

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const isDev = process.env.NODE_ENV !== 'production'

function format(scope: string, message: string): string {
  return `[${scope}] ${message}`
}

function log(level: LogLevel, scope: string, message: string, extra?: unknown): void {
  // debug hanya tampil saat development — hindari noise di production
  if (level === 'debug' && !isDev) return

  const line = format(scope, message)
  switch (level) {
    case 'debug':
      console.debug(line, extra ?? '')
      break
    case 'info':
      console.info(line, extra ?? '')
      break
    case 'warn':
      console.warn(line, extra ?? '')
      break
    case 'error':
      console.error(line, extra ?? '')
      break
  }
}

/**
 * Logger berskop modul. Pakai di tiap file dengan nama modulnya sendiri:
 *   const log = createLogger('useBookData')
 *   log.error('Gagal update cell', err)
 */
export function createLogger(scope: string) {
  return {
    debug: (message: string, extra?: unknown) => log('debug', scope, message, extra),
    info:  (message: string, extra?: unknown) => log('info', scope, message, extra),
    warn:  (message: string, extra?: unknown) => log('warn', scope, message, extra),
    error: (message: string, extra?: unknown) => log('error', scope, message, extra),
  }
}

export type Logger = ReturnType<typeof createLogger>
