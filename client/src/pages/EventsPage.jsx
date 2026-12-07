import { useEffect, useState } from 'react'
import { api } from '../api'
import { formatDate } from '../format'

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

export default function EventsPage({ role }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Pesan hasil klaim per event: { [eventId]: { type: 'success' | 'error', text } }
  const [messages, setMessages] = useState({})
  const [claimingId, setClaimingId] = useState(null)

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
    } catch (err) {
      setMessages((m) => ({ ...m, [eventId]: { type: 'error', text: claimErrorMessage(err) } }))
    } finally {
      setClaimingId(null)
      loadEvents()
    }
  }

  if (loading) return <p>Memuat event...</p>

  return (
    <section>
      <h2>Daftar Event</h2>
      {error && <p className="msg error">{error}</p>}
      {!error && events.length === 0 && <p className="muted">Belum ada event.</p>}

      <div className="grid">
        {events.map((event) => {
          const soldOut = event.available_quota === 0
          const message = messages[event.id]
          return (
            <article key={event.id} className="card">
              <h3>{event.title}</h3>
              {event.description && <p>{event.description}</p>}
              <p className="muted">
                {formatDate(event.event_date)}
                <br />
                {event.venue}
              </p>
              <p className={soldOut ? 'quota soldout' : 'quota'}>
                Sisa kuota: {event.available_quota} / {event.total_quota}
              </p>

              {role === 'mahasiswa' && (
                <button
                  type="button"
                  className="primary"
                  disabled={claimingId === event.id}
                  onClick={() => claim(event.id)}
                >
                  {claimingId === event.id ? 'Memproses...' : 'Klaim Tiket'}
                </button>
              )}
              {message && <p className={`msg ${message.type}`}>{message.text}</p>}
            </article>
          )
        })}
      </div>
    </section>
  )
}
