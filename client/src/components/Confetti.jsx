const COLORS = ['#f472b6', '#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#fb923c']
const PIECES = 36

// Angka acak semu yang tetap (0..1) dari indeks, agar render tetap murni.
function pseudoRandom(i, salt) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

const pieces = Array.from({ length: PIECES }, (_, i) => ({
  left: `${pseudoRandom(i, 1) * 100}%`,
  color: COLORS[i % COLORS.length],
  delay: `${pseudoRandom(i, 2) * 0.35}s`,
  duration: `${1.6 + pseudoRandom(i, 3) * 1.1}s`,
  drift: `${(pseudoRandom(i, 4) - 0.5) * 220}px`,
  spin: `${360 + pseudoRandom(i, 5) * 540}deg`,
  round: i % 3 === 0,
}))

// Efek confetti sederhana dari CSS. Pasang dengan `key` baru untuk memicu ulang.
// Disembunyikan oleh CSS jika pengguna memilih prefers-reduced-motion.
export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={p.round ? 'confetti-piece round' : 'confetti-piece'}
          style={{
            left: p.left,
            background: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            '--drift': p.drift,
            '--spin': p.spin,
          }}
        />
      ))}
    </div>
  )
}
