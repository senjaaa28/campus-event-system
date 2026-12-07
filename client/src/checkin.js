// Alasan penolakan check-in dari respons backend, dipakai scan QR dan input manual.
export function checkInRejectReason(err) {
  if (err.status === 409 && err.message === 'Tiket ini untuk event lain') {
    return 'Tiket ini untuk event lain.'
  }
  if (err.status === 409) return 'Tiket sudah dipakai untuk check-in.'
  if (err.status === 404) return 'Kode tiket tidak dikenal.'
  return err.message
}
