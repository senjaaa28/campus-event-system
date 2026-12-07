import { useEffect, useState } from 'react'
import { api } from '../api'
import { dateParts, formatDate } from '../format'
import { accentClass, eventEmoji, LEVEL_LABELS, quotaLevel } from '../eventVisuals'
import Confetti from '../components/Confetti'
import EditEventModal from '../components/EditEventModal'
import ConfirmModal from '../components/ConfirmModal'
import Toasts from '../components/Toasts'
import { useToasts } from '../useToasts'

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'available', label: 'Tersedia' },
  { key: 'low', label: 'Hampir habis' },
]

const STEPS = [
  { icon: '🔍', title: 'Pilih event', text: 'Telusuri daftar event dan temukan acara yang kamu suka.' },
  { icon: '🎟️', title: 'Klaim tiket', text: 'Tekan "Klaim Tiket". Satu mahasiswa, satu tiket per event.' },
  { icon: '📱', title: 'Tunjukkan QR', text: 'Buka Tiket Saya dan tunjukkan QR ke panitia saat masuk.' },
]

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

function matchesFilter(event, filter) {
  if (filter === 'available') return event.available_quota > 0
  if (filter === 'low') return quotaLevel(event.available_quota, event.total_quota) === 'low'
  return true
}

function QuotaBar({ available, total, level }) {
  const ratio = total > 0 ? available / total : 0
  return (
    <div className="quota">
      <div className="quota-head">
        <span className="quota-text">
          Sisa <strong>{available}</strong> dari {total} tiket
        </span>
        <span className="quota-percent">{Math.round(ratio * 100)}%</span>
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

export default function EventsPage({ role, onNavigate }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Pesan sukses edit per event untuk panitia: { [eventId]: { type, text } }
  const [messages, setMessages] = useState({})
  const [claimingId, setClaimingId] = useState(null)
  // Penghitung untuk memicu ulang efek confetti setiap klaim berhasil.
  const [confettiBurst, setConfettiBurst] = useState(0)
  const [filter, setFilter] = useState('all')
  // Tiket milik mahasiswa dari GET /tickets/me (null = belum/tidak tersedia).
  const [myTickets, setMyTickets] = useState(null)
  // Event yang sedang diedit panitia (null = modal tertutup).
  const [editingEvent, setEditingEvent] = useState(null)
  // Event yang sedang dikonfirmasi untuk dihapus (null = dialog tertutup).
  const [deletingEvent, setDeletingEvent] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const { toasts, show: showToast, dismiss: dismissToast } = useToasts()

  // event_id -> tiket milik mahasiswa, untuk menandai kartu yang sudah diklaim.
  const ticketByEvent = new Map((myTickets || []).map((t) => [t.event_id, t]))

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

  // Tiket saya hanya pelengkap tampilan; jika gagal, kartu tetap bisa diklaim seperti biasa.
  function fetchMyTickets() {
    return api('GET', '/tickets/me')
      .then(setMyTickets)
      .catch(() => setMyTickets(null))
  }

  // Pemuatan awal (isinya sama dengan loadEvents, ditulis sebagai promise chain untuk effect).
  useEffect(() => {
    api('GET', '/events')
      .then((list) => {
        setEvents(list)
        setError('')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
    if (role === 'mahasiswa') {
      api('GET', '/tickets/me')
        .then((tickets) => setMyTickets(tickets))
        .catch(() => setMyTickets(null))
    }
  }, [role])

  async function claim(eventId) {
    setClaimingId(eventId)
    try {
      const ticket = await api('POST', `/events/${eventId}/claim`)
      // Kartu langsung berubah ke "Tiket Anda" dan sisa kuota berkurang tanpa refresh.
      setMyTickets((list) => [...(list || []), ticket])
      setEvents((list) =>
        list.map((e) =>
          e.id === eventId ? { ...e, available_quota: Math.max(0, e.available_quota - 1) } : e
        )
      )
      setConfettiBurst((n) => n + 1)
      showToast('success', 'Tiket berhasil diklaim! Lihat di menu Tiket Saya.')
    } catch (err) {
      showToast('error', claimErrorMessage(err))
      // Mungkin tiket sudah diklaim dari tab/perangkat lain: sinkronkan tanda di kartu.
      if (err.status === 409) fetchMyTickets()
    } finally {
      setClaimingId(null)
      loadEvents()
    }
  }

  function closeDelete() {
    setDeletingEvent(null)
    setDeleteError('')
  }

  async function confirmDelete() {
    const event = deletingEvent
    setDeleting(true)
    setDeleteError('')
    try {
      await api('DELETE', `/events/${event.id}`)
      closeDelete()
      showToast('success', `Event "${event.title}" berhasil dihapus.`)
      loadEvents()
    } catch (err) {
      if (err.status === 409) {
        setDeleteError('Event masih punya tiket aktif, tidak bisa dihapus.')
      } else if (err.status === 404) {
        setDeleteError('Event ini sudah tidak ada.')
        loadEvents()
      } else {
        setDeleteError(err.message)
      }
    } finally {
      setDeleting(false)
    }
  }

  function handleEventSaved(saved) {
    setEditingEvent(null)
    setMessages((m) => ({
      ...m,
      [saved.id]: { type: 'success', text: 'Perubahan event berhasil disimpan.' },
    }))
    loadEvents()
  }

  const totalRemaining = events.reduce((sum, e) => sum + e.available_quota, 0)
  const soldOutCount = events.filter((e) => e.available_quota === 0).length
  const filterCounts = Object.fromEntries(
    FILTERS.map((f) => [f.key, events.filter((e) => matchesFilter(e, f.key)).length])
  )
  const visibleEvents = events.filter((e) => matchesFilter(e, filter))

  const stats = [
    { icon: '📅', label: 'Jumlah event', value: events.length, tone: 'violet' },
    { icon: '🎫', label: 'Total tiket tersisa', value: totalRemaining, tone: 'pink' },
    role === 'mahasiswa'
      ? { icon: '⭐', label: 'Tiket saya', value: myTickets ? myTickets.length : '-', tone: 'sky' }
      : { icon: '🔥', label: 'Event habis', value: soldOutCount, tone: 'sky' },
  ]

  return (
    <div className="events-page">
      {confettiBurst > 0 && <Confetti key={confettiBurst} />}
      <Toasts toasts={toasts} onDismiss={dismissToast} />
      {deletingEvent && (
        <ConfirmModal
          title="Hapus event?"
          confirmLabel="Ya, hapus"
          busyLabel="Menghapus..."
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onClose={closeDelete}
        >
          <p>
            Event <strong>{deletingEvent.title}</strong> akan dihapus permanen.
          </p>
          <p className="muted">Event yang sudah punya tiket tidak bisa dihapus.</p>
        </ConfirmModal>
      )}
      {editingEvent && (
        <EditEventModal
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSaved={handleEventSaved}
        />
      )}

      <section className="hero">
        <div className="hero-text">
          <span className="hero-eyebrow">✨ Event kampus terbaru</span>
          <h1>Jangan sampai kehabisan tiket event seru di kampus!</h1>
          <p>
            Seminar, konser, workshop, lomba, sampai bazar. Klaim tiketmu dalam satu klik dan
            masuk cukup dengan menunjukkan QR.
          </p>
          <div className="hero-actions">
            <a href="#daftar-event" className="primary">
              Jelajahi Event
            </a>
            {role === 'mahasiswa' ? (
              <button type="button" className="ghost" onClick={() => onNavigate('tickets')}>
                Lihat Tiket Saya
              </button>
            ) : (
              <button type="button" className="ghost" onClick={() => onNavigate('panitia')}>
                Buat Event Baru
              </button>
            )}
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <span className="blob b1" />
          <span className="blob b2" />
          <span className="blob b3" />
          <span className="bubble q1">🎤</span>
          <span className="bubble q2">🎉</span>
          <span className="bubble q3">🎸</span>
          <span className="bubble q4">📚</span>
          <span className="bubble q5">🎟️</span>
        </div>
      </section>

      <section className="stats" aria-label="Statistik">
        {stats.map((s, i) => (
          <div key={s.label} className={`stat tone-${s.tone}`} style={{ '--i': i }}>
            <span className="stat-icon" aria-hidden="true">
              {s.icon}
            </span>
            <div>
              <div className="stat-value">{loading ? '…' : s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </section>

      <section id="daftar-event" className="section">
        <div className="section-head">
          <div>
            <h2>Daftar Event</h2>
            <p className="muted">Pilih acara favoritmu dan amankan tiketnya sekarang.</p>
          </div>
          <div className="chips" role="group" aria-label="Filter event">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={filter === f.key ? 'chip active' : 'chip'}
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
                <span className="chip-count">{filterCounts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="loading">Memuat event...</p>}
        {error && <p className="msg error">{error}</p>}
        {!loading && !error && visibleEvents.length === 0 && (
          <div className="empty-state small">
            <span className="empty-icon" aria-hidden="true">
              🌱
            </span>
            <p>{events.length === 0 ? 'Belum ada event.' : 'Tidak ada event untuk filter ini.'}</p>
          </div>
        )}

        <div className="event-grid">
          {visibleEvents.map((event, index) => {
            const message = messages[event.id]
            const level = quotaLevel(event.available_quota, event.total_quota)
            const { day, month } = dateParts(event.event_date)
            // Hanya untuk mahasiswa: tiket miliknya di event ini (jika ada).
            const myTicket = role === 'mahasiswa' ? ticketByEvent.get(event.id) : undefined
            const checkedIn = myTicket?.status === 'CHECKED_IN'
            return (
              <article
                key={event.id}
                className={`event-card ${accentClass(event)}${myTicket ? ' owned' : ''}`}
                style={{ '--i': index }}
              >
                <div className="event-banner">
                  <span className="event-date" aria-hidden="true">
                    <strong>{day}</strong>
                    {month}
                  </span>
                  <span className="event-icon" aria-hidden="true">
                    {eventEmoji(event)}
                  </span>
                  <div className="banner-badges">
                    <span className={`status status-${level}`}>{LEVEL_LABELS[level]}</span>
                    {myTicket && (
                      <span className={checkedIn ? 'owned-badge used' : 'owned-badge'}>
                        {checkedIn ? '🎟️ Sudah check-in' : '✅ Tiket Anda'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="event-body">
                  <h3>{event.title}</h3>
                  {event.description && <p className="event-desc">{event.description}</p>}
                  <ul className="event-meta">
                    <li>
                      <span aria-hidden="true">📅</span> {formatDate(event.event_date)}
                    </li>
                    <li>
                      <span aria-hidden="true">📍</span> {event.venue}
                    </li>
                  </ul>

                  <QuotaBar
                    available={event.available_quota}
                    total={event.total_quota}
                    level={level}
                  />

                  {role === 'mahasiswa' && myTicket && (
                    <button
                      type="button"
                      className="owned-btn block"
                      onClick={() => onNavigate('tickets')}
                    >
                      <span aria-hidden="true">🎫</span> Lihat Tiket Saya
                    </button>
                  )}
                  {role === 'mahasiswa' && !myTicket && event.available_quota === 0 && (
                    <button type="button" className="soldout-btn block" disabled>
                      Kuota Habis
                    </button>
                  )}
                  {role === 'mahasiswa' && !myTicket && event.available_quota > 0 && (
                    <button
                      type="button"
                      className="primary block"
                      disabled={claimingId === event.id}
                      onClick={() => claim(event.id)}
                    >
                      {claimingId === event.id ? 'Memproses...' : 'Klaim Tiket'}
                    </button>
                  )}
                  {role === 'panitia' && (
                    <div className="card-actions">
                      <button
                        type="button"
                        className="ghost"
                        aria-label={`Edit event ${event.title}`}
                        onClick={() => setEditingEvent(event)}
                      >
                        <span aria-hidden="true">✏️</span> Edit
                      </button>
                      <button
                        type="button"
                        className="danger-outline"
                        aria-label={`Hapus event ${event.title}`}
                        onClick={() => setDeletingEvent(event)}
                      >
                        <span aria-hidden="true">🗑️</span> Hapus
                      </button>
                    </div>
                  )}
                  {message && (
                    <p key={message.text} className={`msg ${message.type}`} role="status">
                      {message.text}
                    </p>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="section steps">
        <div className="section-head center">
          <div>
            <h2>Cara klaim tiket</h2>
            <p className="muted">Tiga langkah mudah, tanpa antre di loket.</p>
          </div>
        </div>
        <ol className="steps-grid">
          {STEPS.map((step, i) => (
            <li key={step.title} className="step" style={{ '--i': i }}>
              <span className="step-number">{i + 1}</span>
              <span className="step-icon" aria-hidden="true">
                {step.icon}
              </span>
              <h3>{step.title}</h3>
              <p className="muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
