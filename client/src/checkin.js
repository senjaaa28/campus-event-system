// Helper check-in yang dipakai bersama oleh kartu Scan QR, form manual, dan riwayat.

// Alasan penolakan check-in dari respons backend.
export function checkInRejectReason(err) {
  if (err.status === 409 && err.message === 'Tiket ini untuk event lain') {
    return 'Tiket ini untuk event lain.'
  }
  if (err.status === 409) return 'Tiket sudah dipakai untuk check-in.'
  if (err.status === 404) return 'Kode tiket tidak dikenal.'
  return err.message
}

// Hasil check-in untuk kartu identitas (CheckInResultCard).
export function successResult(ticket) {
  return { type: 'success', ticket, key: Date.now() }
}

// code: kode yang dipindai/diketik, ditampilkan bila backend tidak mengirim data tiket.
export function errorResult(err, code) {
  const ticket = err.data?.ticket || null
  let kind = 'other'
  if (err.status === 404) kind = 'unknown'
  else if (err.status === 409 && err.message === 'Tiket ini untuk event lain') kind = 'other-event'
  else if (err.status === 409) kind = 'used'
  return {
    type: 'error',
    kind,
    reason: checkInRejectReason(err),
    ticket,
    code,
    key: Date.now(),
  }
}

// "Budi Santoso" -> "BS"
export function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)
  return letters.toUpperCase()
}

// Warna avatar tetap untuk nama yang sama.
const AVATAR_TONES = ['violet', 'pink', 'sky', 'mint', 'peach']
export function avatarTone(name) {
  let hash = 0
  for (const ch of String(name || '')) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}

// "8dfd3da5-53be-4683-9d3c-53f724ac0170" -> "8dfd3da5…0170"
export function shortCode(code) {
  if (!code) return '-'
  return code.length > 14 ? `${code.slice(0, 8)}…${code.slice(-4)}` : code
}
