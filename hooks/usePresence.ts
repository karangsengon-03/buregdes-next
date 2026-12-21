'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — usePresence hook (Session 8 Fixed)
// Multi-user presence via RTDB .info/connected
// Path: /presence/{uid} → { name, uid, online, lastSeen }
// Rules: akses dibatasi whitelist UID (lihat database.rules.json) — akun di luar
// whitelist tidak bisa membaca/menulis presence.
//
// Fase audit 2026-08: sebelumnya effect ini punya dependency
// array kosong ([]) tapi langsung membaca auth.currentUser di
// dalamnya dan `return` diam-diam kalau null. onAuthStateChanged
// (di useAuth) bersifat async — di render pertama, auth.currentUser
// SERING masih null sesaat sebelum listener auth-nya sendiri
// selesai resolve. Kalau timing itu terjadi, effect ini gagal
// setup presence dan (karena dependency kosong) TIDAK PERNAH
// retry — fitur "siapa online" diam-diam rusak untuk sesi itu
// sampai reload manual.
//
// Sekarang dipakai onAuthStateChanged milik hook ini sendiri
// sebagai sumber kebenaran: effect selalu tahu persis kapan user
// benar-benar resolve (bukan menebak dari snapshot sesaat), dan
// otomatis setup ulang presence tiap kali user berubah (termasuk
// dari null → ada, kasus yang sebelumnya terlewat).
// ─────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { database, auth } from '@/lib/firebase'
import {
  ref,
  onValue,
  onDisconnect,
  serverTimestamp,
  set,
  remove,
} from 'firebase/database'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { createLogger } from '@/lib/logger'

const log = createLogger('usePresence')

export interface OnlineUser {
  uid:      string
  name:     string
  online:   boolean
  lastSeen: number | null
}

interface UsePresenceReturn {
  onlineUsers: OnlineUser[]
  myUid:       string | null
  count:       number
}

export function usePresence(): UsePresenceReturn {
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([])
  const [myUid, setMyUid]             = useState<string | null>(null)

  // Listener global: selalu tahu kapan user benar-benar resolve,
  // termasuk transisi null → ada yang sebelumnya bisa terlewat.
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user: User | null) => {
      setMyUid(user?.uid ?? null)
    })
    return () => unsubAuth()
  }, [])

  // Setup presence RTDB — jalan ulang tiap kali myUid berubah,
  // termasuk saat pertama kali resolve dari null.
  useEffect(() => {
    if (!myUid) return // onlineUsers otomatis [] saat !myUid — lihat derivasi di bawah, tidak perlu setState di sini

    const currentUser = auth.currentUser
    if (!currentUser || currentUser.uid !== myUid) return

    const name = currentUser.displayName
      || currentUser.email?.split('@')[0]
      || 'Pengguna'

    const connectedRef  = ref(database, '.info/connected')
    const myPresenceRef = ref(database, `presence/${myUid}`)

    // Saat connect → tulis presence, saat disconnect → hapus otomatis
    const unsubConnected = onValue(connectedRef, snap => {
      if (!snap.val()) return
      onDisconnect(myPresenceRef).remove()
      set(myPresenceRef, {
        name,
        uid: myUid,
        online:   true,
        lastSeen: serverTimestamp(),
      }).catch(err => log.warn('Gagal menulis presence', err))
    })

    // Listen semua user yang online
    const presenceRootRef = ref(database, 'presence')
    const unsubPresence   = onValue(
      presenceRootRef,
      snap => {
        if (!snap.exists()) {
          setOnlineUsers([])
          return
        }
        const data  = snap.val() as Record<string, OnlineUser>
        const users = Object.values(data).filter(u => u.online)
        setOnlineUsers(users)
      },
      err => log.warn('Gagal memuat daftar presence', err)
    )

    return () => {
      // Firebase v10: onValue() returns unsubscribe fn — panggil langsung
      unsubConnected()
      unsubPresence()
      remove(myPresenceRef).catch(err => log.warn('Gagal menghapus presence saat unmount', err))
    }
  }, [myUid])

  // Fase audit 2026-08: sebelumnya setOnlineUsers([]) dipanggil di awal
  // effect saat !myUid — di-flag ESLint set-state-in-effect. Ini memang
  // derivasi murni dari myUid (react.dev/learn/you-might-not-need-an-
  // effect#updating-state-based-on-props-or-state): saat belum login,
  // TIDAK ADA listener presence yang jalan sama sekali (early return di
  // atas), jadi onlineUsers SELALU [] pada kondisi itu — dihitung
  // langsung di sini, bukan lewat setState di effect.
  const effectiveOnlineUsers = myUid ? onlineUsers : []

  return { onlineUsers: effectiveOnlineUsers, myUid, count: effectiveOnlineUsers.length }
}
