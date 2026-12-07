// "2026-12-20 09:00:00" -> "Minggu, 20 Desember 2026 09.00"
export function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value.replace(' ', 'T'))
  return date.toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })
}
