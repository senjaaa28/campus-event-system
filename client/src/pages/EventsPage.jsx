import { useEffect, useState } from 'react'
import { api } from '../api'
import { formatDate } from '../format'
import Confetti from '../components/Confetti'

// Tampilan: warna aksen dan emoji kartu berputar berdasarkan id event.
const ACCENT_COUNT = 5
const EMOJIS = ['🎤', '🎉', '📚', '🎟️']

// Pesan klaim yang lebih jelas untuk mahasiswa, berdasarkan pesan dari backend.
function claimErrorMessage(err) {
  if (err.status === 409 && err.message === 'Kuota habis') {
    return 'Maaf, kuota event ini sudah habis.'
  }
  if (err.status === 409) {
    return 'Anda sudah punya tiket untuk event ini. Lihat di menu Tiket Saya.'
  }
  if (err.status === 404) {
    return 'Event tidak ditemukan.'
  }
  return err.message
}

// Progress bar sisa kuota: hijau (banyak), oranye (menipis, <= 30%), merah (habis).
function QuotaBar({ available, total }) {
  const ratio = total > 0 ? available / total : 0
  const level = available === 0 ? 'empty' : ratio <= 0.3 ? 'low' : 'plenty'

  return (
    <div className="quota">
      <div className="quota-head">
        <span className="quota-text">
          Sisa <strong>{available}</strong> dari {total} tiket
        </span>
        {level === 'empty' && <span className="pill pill-empty">Habis</span>}
        {level === 'low' && <span className="pill pill-low">Hampir habis</span>}
      </div>
      <div
        className="quota-track"
        role="progressbar"
        aria-label="Sisa kuota"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={available}
      >
        <div className={`quota-fill ${level}`} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  )
}

export default function EventsPage({ role }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Pesan hasil klaim per event: { [eventId]: { type: 'success' | 'error', text } }
  const [messages, setMessages] = useState({})
  const [claimingId, setClaimingId] = useState(null)
  // Penghitung untuk memicu ulang efek confetti setiap klaim berhasil.
  const [confettiBurst, setConfettiBurst] = useState(0)

  async function loadEvents() {
    try {
      setEvents(await api('GET', '/events'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEvents()
  }, [])

  async function claim(eventId) {
    setClaimingId(eventId)
    try {
      await api('POST', `/events/${eventId}/claim`)
      setMessages((m) => ({
        ...m,
        [eventId]: { type: 'success', text: 'Tiket berhasil diklaim. Lihat di menu Tiket Saya.' },
      }))
      setConfettiBurst((n) => n + 1)
    } catch (err) {
      setMessages((m) => ({ ...m, [eventId]: { type: 'error', text: claimErrorMessage(err) } }))
    } finally {
      setClaimingId(null)
      loadEvents()
    }
  }

  if (loading) return <p className="loading">Memuat event...</p>

  return (
    <section>
      {confettiBurst > 0 && <Confetti key={confettiBurst} />}

      <div className="page-head">
        <h2>Daftar Event</h2>
        <p className="muted">Temukan acara kampus seru dan amankan tiketmu.</p>
      </div>
      {error && <p className="msg error">{error}</p>}
      {!error && events.length === 0 && <p className="empty">Belum ada event. 🌱</p>}

      <div className="grid">
        {events.map((event, index) => {
          const message = messages[event.id]
          return (
            <article
              key={event.id}
              className={`card event-card accent-${(event.id - 1) % ACCENT_COUNT}`}
              style={{ '--i': index }}
            >
              <div className="event-top">
                <span className="event-emoji" aria-hidden="true">
                  {EMOJIS[(event.id - 1) % EMOJIS.length]}
                </span>
                <h3>{event.title}</h3>
              </div>
              {event.description && <p className="event-desc">{event.description}</p>}
              <ul className="event-meta">
                <li>
                  <span aria-hidden="true">📅</span> {formatDate(event.event_date)}
                </li>
                <li>
                  <span aria-hidden="true">📍</span> {event.venue}
                </li>
              </ul>

              <QuotaBar available={event.available_quota} total={event.total_quota} />

              {role === 'mahasiswa' && (
                <button
                  type="button"
                  className="primary block"
                  disabled={claimingId === event.id}
                  onClick={() => claim(event.id)}
                >
                  {claimingId === event.id ? 'Memproses...' : 'Klaim Tiket'}
                </button>
              )}
              {message && (
                <p key={message.text} className={`msg ${message.type}`} role="status">
                  {message.text}
                </p>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
