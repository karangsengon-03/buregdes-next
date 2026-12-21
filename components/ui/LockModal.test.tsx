// Tes LockModal (Fase 5): SEMUA mode & langkah tetap; pesan galat IDENTIK; keypad hanya di langkah PIN
// dengan tombol konfirmasi wajib (tanpa kirim otomatis); master password tetap isian teks maks 50.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { LockModal, type LockModalMode } from './LockModal'

const mk = (over: Partial<Record<string, unknown>> = {}) => ({
  onClose: vi.fn(),
  onSetPin: vi.fn().mockResolvedValue(undefined),
  onUnlock: vi.fn().mockReturnValue(true),
  onVerifyMaster: vi.fn().mockResolvedValue(true),
  onSetMaster: vi.fn().mockResolvedValue(undefined),
  ...over,
})
type Cb = ReturnType<typeof mk>

// page.tsx merender LockModal SELALU terpasang (open=false → true); langkah awal direset saat
// kunci open|mode berubah, jadi tes meniru urutan itu (mount tertutup, lalu dibuka).
const show = (mode: LockModalMode, cb: Cb = mk()) => {
  const utils = render(<LockModal open={false} mode={mode} {...cb} />)
  utils.rerender(<LockModal open mode={mode} {...cb} />)
  return { cb, ...utils }
}
const pinInput = () => screen.getByLabelText('PIN (angka)') as HTMLInputElement
const pwdInput = () => screen.getByLabelText('Master password') as HTMLInputElement
const key  = (d: string) => screen.getByRole('button', { name: d })
const typePin = (s: string) => { for (const d of s) fireEvent.click(key(d)) }
const cta = (name: string | RegExp) => screen.getByRole('button', { name })
const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el) }) }
const enter = async (el: HTMLElement) => { await act(async () => { fireEvent.keyDown(el, { key: 'Enter' }) }) }
const title = () => screen.getByRole('heading', { level: 2 }).textContent
const err = () => screen.queryByRole('alert')?.textContent

afterEach(() => cleanup())

describe('LockModal — kerangka', () => {
  it('open=false tidak merender apa pun', () => {
    const cb = mk()
    const { container } = render(<LockModal open={false} mode="set" {...cb} />)
    expect(container.firstChild).toBeNull()
  })

  it('dialog modal berlabel judul; fokus masuk ke isian PIN', () => {
    show('set')
    const dlg = screen.getByRole('dialog')
    expect(dlg).toHaveAttribute('aria-modal', 'true')
    expect(document.getElementById(dlg.getAttribute('aria-labelledby')!)!.textContent).toBe('Buat PIN Baru')
    expect(document.activeElement).toBe(pinInput())
  })

  it('Escape, tombol Tutup, dan klik latar menutup', () => {
    const { cb, container } = show('unlock')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    fireEvent.click(container.querySelector('.rg-ov')!)
    expect(cb.onClose).toHaveBeenCalledTimes(3)
  })

  it('mode relock tetap dirender tanpa galat (page.tsx sendiri tidak merendernya)', () => {
    show('relock')
    expect(title()).toBe('Mengunci...')
  })

  it('dibuka ulang → langkah dan isian direset', () => {
    const cb = mk()
    const { rerender } = render(<LockModal open mode="set" {...cb} />)
    typePin('1234')
    fireEvent.click(cta('Lanjut'))
    expect(title()).toBe('Konfirmasi PIN')
    rerender(<LockModal open={false} mode="set" {...cb} />)
    rerender(<LockModal open mode="set" {...cb} />)
    expect(title()).toBe('Buat PIN Baru')
    expect(pinInput().value).toBe('')
  })
})

describe('LockModal — mode set (PIN baru)', () => {
  it('keypad: tombol konfirmasi nonaktif sampai ≥4 angka dan TIDAK auto-kirim di angka ke-4', async () => {
    const { cb } = show('set')
    const lanjut = cta('Lanjut')
    expect(lanjut).toBeDisabled()
    typePin('123')
    expect(lanjut).toBeDisabled()
    typePin('4')
    expect(lanjut).toBeEnabled()
    expect(title()).toBe('Buat PIN Baru')        // belum maju sendiri
    expect(cb.onSetPin).not.toHaveBeenCalled()
  })

  it('alur lengkap: pin → konfirmasi → onSetPin(pin) lalu onClose', async () => {
    const { cb } = show('set')
    typePin('1234')
    await click(cta('Lanjut'))
    expect(title()).toBe('Konfirmasi PIN')
    expect(screen.getByText('Masukkan ulang PIN untuk konfirmasi.')).toBeInTheDocument()
    expect(pinInput().value).toBe('')
    typePin('1234')
    await click(cta('Konfirmasi & Simpan'))
    expect(cb.onSetPin).toHaveBeenCalledWith('1234')
    expect(cb.onClose).toHaveBeenCalledTimes(1)
  })

  it('konfirmasi tidak cocok → "PIN tidak cocok, coba lagi" dan isian konfirmasi dikosongkan', async () => {
    const { cb } = show('set')
    typePin('1234'); await click(cta('Lanjut'))
    typePin('1235')
    await click(cta('Konfirmasi & Simpan'))
    expect(err()).toBe('PIN tidak cocok, coba lagi')
    expect(pinInput().value).toBe('')
    expect(cb.onSetPin).not.toHaveBeenCalled()
  })

  it('onSetPin gagal → "Gagal menyimpan PIN" dan modal tetap terbuka', async () => {
    const cb = mk({ onSetPin: vi.fn().mockRejectedValue(new Error('x')) })
    show('set', cb)
    typePin('4321'); await click(cta('Lanjut'))
    typePin('4321'); await click(cta('Konfirmasi & Simpan'))
    expect(err()).toBe('Gagal menyimpan PIN')
    expect(cb.onClose).not.toHaveBeenCalled()
  })

  it('Enter di papan ketik fisik dengan <4 angka → "PIN minimal 4 angka"', async () => {
    show('set')
    fireEvent.change(pinInput(), { target: { value: '12' } })
    await enter(pinInput())
    expect(err()).toBe('PIN minimal 4 angka')
  })

  it('Enter dengan 4 angka lewat papan ketik fisik maju ke konfirmasi', async () => {
    show('set')
    fireEvent.change(pinInput(), { target: { value: '9876' } })
    await enter(pinInput())
    expect(title()).toBe('Konfirmasi PIN')
  })

  it('maksimum 6 digit dan huruf ditolak pada langkah PIN', () => {
    show('set')
    typePin('1234567')
    expect(pinInput().value).toBe('123456')
    fireEvent.change(pinInput(), { target: { value: '12ab' } })
    expect(pinInput().value).toBe('123456')   // perubahan non-angka diabaikan
    expect(document.querySelectorAll('.rg-dots i.f')).toHaveLength(6)
  })
})

describe('LockModal — mode unlock', () => {
  it('judul, label "Buka Kunci", petunjuk lupa PIN; salah → "PIN salah" + isian dikosongkan', async () => {
    const cb = mk({ onUnlock: vi.fn().mockReturnValue(false) })
    show('unlock', cb)
    expect(title()).toBe('Masukkan PIN')
    expect(screen.getByText('Lupa PIN? Hubungi admin untuk reset via master password.')).toBeInTheDocument()
    typePin('0000')
    await click(cta('Buka Kunci'))
    expect(cb.onUnlock).toHaveBeenCalledWith('0000')
    expect(err()).toBe('PIN salah')
    expect(pinInput().value).toBe('')
    expect(cb.onClose).not.toHaveBeenCalled()
  })

  it('benar → onClose; Enter dengan <4 angka → "Masukkan PIN terlebih dahulu"', async () => {
    const { cb } = show('unlock')
    fireEvent.change(pinInput(), { target: { value: '12' } })
    await enter(pinInput())
    expect(err()).toBe('Masukkan PIN terlebih dahulu')
    typePin('34')
    await click(cta('Buka Kunci'))
    expect(cb.onUnlock).toHaveBeenCalledWith('1234')
    expect(cb.onClose).toHaveBeenCalledTimes(1)
  })

  it('tombol mata menampilkan angka PIN', () => {
    show('unlock')
    typePin('55')
    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan PIN' }))
    expect(Array.from(document.querySelectorAll('.rg-dots b')).map(b => b.textContent)).toEqual(['5', '5'])
  })
})

describe('LockModal — mode change (ganti PIN lewat master)', () => {
  it('langkah master = isian teks (bukan keypad), maks 50; kosong → pesan; salah → "Master password salah"', async () => {
    const cb = mk({ onVerifyMaster: vi.fn().mockResolvedValue(false) })
    show('change', cb)
    expect(title()).toBe('Verifikasi Master Password')
    expect(screen.queryByRole('group', { name: 'Keypad angka' })).toBeNull()
    expect(pwdInput().maxLength).toBe(50)
    expect(pwdInput().type).toBe('password')
    await enter(pwdInput())
    expect(err()).toBe('Masukkan master password')
    fireEvent.change(pwdInput(), { target: { value: 'rahasia' } })
    await click(cta('Lanjut'))
    expect(cb.onVerifyMaster).toHaveBeenCalledWith('rahasia')
    expect(err()).toBe('Master password salah')
    expect(pwdInput().value).toBe('')
  })

  it('tombol mata master password mengubah tipe isian', () => {
    show('change')
    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan password' }))
    expect(pwdInput().type).toBe('text')
    fireEvent.click(screen.getByRole('button', { name: 'Sembunyikan password' }))
    expect(pwdInput().type).toBe('password')
  })

  it('master benar → PIN baru (keypad) → konfirmasi → onSetPin', async () => {
    const { cb } = show('change')
    fireEvent.change(pwdInput(), { target: { value: 'rahasia' } })
    await click(cta('Lanjut'))
    expect(title()).toBe('PIN Baru')
    expect(screen.getByRole('group', { name: 'Keypad angka' })).toBeInTheDocument()
    typePin('2468')
    await click(cta('Lanjut'))
    expect(title()).toBe('Konfirmasi PIN Baru')
    typePin('2469')
    await click(cta('Konfirmasi & Simpan'))
    expect(err()).toBe('PIN tidak cocok')
    typePin('2468')
    await click(cta('Konfirmasi & Simpan'))
    expect(cb.onSetPin).toHaveBeenCalledWith('2468')
    expect(cb.onClose).toHaveBeenCalledTimes(1)
  })
})

describe('LockModal — mode master & change-master', () => {
  it('master: <4 karakter → pesan; konfirmasi tak cocok → "Password tidak cocok"; cocok → onSetMaster', async () => {
    const { cb } = show('master')
    expect(title()).toBe('Set Master Password')
    expect(screen.queryByRole('group', { name: 'Keypad angka' })).toBeNull()
    fireEvent.change(pwdInput(), { target: { value: 'abc' } })
    await click(cta('Lanjut'))
    expect(err()).toBe('Master password minimal 4 karakter')
    fireEvent.change(pwdInput(), { target: { value: 'abcd' } })
    await click(cta('Lanjut'))
    expect(title()).toBe('Konfirmasi Master Password')
    fireEvent.change(pwdInput(), { target: { value: 'abce' } })
    await click(cta('Konfirmasi & Simpan'))
    expect(err()).toBe('Password tidak cocok')
    fireEvent.change(pwdInput(), { target: { value: 'abcd' } })
    await click(cta('Konfirmasi & Simpan'))
    expect(cb.onSetMaster).toHaveBeenCalledWith('abcd')
    expect(cb.onClose).toHaveBeenCalledTimes(1)
  })

  it('master: onSetMaster gagal → "Gagal menyimpan master password"', async () => {
    const cb = mk({ onSetMaster: vi.fn().mockRejectedValue(new Error('x')) })
    show('master', cb)
    fireEvent.change(pwdInput(), { target: { value: 'abcd' } }); await click(cta('Lanjut'))
    fireEvent.change(pwdInput(), { target: { value: 'abcd' } }); await click(cta('Konfirmasi & Simpan'))
    expect(err()).toBe('Gagal menyimpan master password')
  })

  it('change-master: verifikasi lama → baru (min 4) → konfirmasi → onSetMaster', async () => {
    const { cb } = show('change-master')
    expect(title()).toBe('Verifikasi Master Lama')
    await enter(pwdInput())
    expect(err()).toBe('Masukkan master password lama')
    fireEvent.change(pwdInput(), { target: { value: 'lama' } })
    await click(cta('Lanjut'))
    expect(cb.onVerifyMaster).toHaveBeenCalledWith('lama')
    expect(title()).toBe('Master Password Baru')
    expect(pwdInput().value).toBe('')
    fireEvent.change(pwdInput(), { target: { value: 'xy' } })
    await click(cta('Lanjut'))
    expect(err()).toBe('Master password baru minimal 4 karakter')
    fireEvent.change(pwdInput(), { target: { value: 'baru1' } })
    await click(cta('Lanjut'))
    expect(title()).toBe('Konfirmasi Master Baru')
    fireEvent.change(pwdInput(), { target: { value: 'baru1' } })
    await click(cta('Konfirmasi & Simpan'))
    expect(cb.onSetMaster).toHaveBeenCalledWith('baru1')
  })

  it('change-master: master lama salah → "Master password salah"', async () => {
    const cb = mk({ onVerifyMaster: vi.fn().mockResolvedValue(false) })
    show('change-master', cb)
    fireEvent.change(pwdInput(), { target: { value: 'salah' } })
    await click(cta('Lanjut'))
    expect(err()).toBe('Master password salah')
    expect(title()).toBe('Verifikasi Master Lama')
  })
})
