// Helper tampilan untuk kartu event (tidak memengaruhi logika bisnis).

export const ACCENT_COUNT = 5

export function accentClass(event) {
  return `accent-${(event.id - 1) % ACCENT_COUNT}`
}

const KEYWORD_EMOJIS = [
  ['konser', '🎸'],
  ['workshop', '🛠️'],
  ['lomba', '🏆'],
  ['bazar', '🛍️'],
  ['talkshow', '💬'],
  ['seminar', '🎤'],
]
const FALLBACK_EMOJIS = ['🎉', '📚', '🎟️', '🎤']

export function eventEmoji(event) {
  const title = event.title.toLowerCase()
  const match = KEYWORD_EMOJIS.find(([keyword]) => title.includes(keyword))
  return match ? match[1] : FALLBACK_EMOJIS[(event.id - 1) % FALLBACK_EMOJIS.length]
}

// Tingkat sisa kuota untuk warna/badge:
// empty = habis, low = tinggal sedikit (<= 2 tiket atau <= 30%), plenty = masih banyak.
export function quotaLevel(available, total) {
  if (available === 0) return 'empty'
  if (available <= 2 || available / total <= 0.3) return 'low'
  return 'plenty'
}

export const LEVEL_LABELS = {
  plenty: 'Tersedia',
  low: 'Hampir habis',
  empty: 'Habis',
}
