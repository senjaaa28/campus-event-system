function toDate(value) {
  return new Date(value.replace(' ', 'T'))
}

// "2026-12-20 09:00:00" -> "Minggu, 20 Desember 2026 09.00"
export function formatDate(value) {
  if (!value) return '-'
  return toDate(value).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })
}

// "2026-12-20 09:00:00" -> "20 Des 2026, 09.00"
export function formatDateTime(value) {
  if (!value) return '-'
  return toDate(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

// "2026-12-20 09:00:00" -> "09.00"
export function formatTime(value) {
  if (!value) return '-'
  return toDate(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

// "2026-12-20 09:00:00" -> { day: "20", month: "Des" }
export function dateParts(value) {
  const date = toDate(value)
  return {
    day: date.toLocaleDateString('id-ID', { day: 'numeric' }),
    month: date.toLocaleDateString('id-ID', { month: 'short' }),
  }
}
