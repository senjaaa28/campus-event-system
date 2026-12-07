import { lazy, Suspense, useEffect, useState } from 'react'
import { api } from '../api'
import { errorResult, successResult } from '../checkin'
import CheckInResultCard from '../components/CheckInResultCard'
import CheckinHistory from '../components/CheckinHistory'
import EventSelect from '../components/EventSelect'

// html5-qrcode cukup besar, jadi kartu scan hanya diunduh saat halaman Panitia dibuka.
const ScanCheckIn = lazy(() => import('../components/ScanCheckIn'))

const EMPTY_EVENT = { title: '', description: '', venue: '', event_date: '', quota: '' }

function CreateEventForm({ onCreated }) {
  const [form, setForm] = useState(EMPTY_EVENT)
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      const event = await api('POST', '/events', { ...form, quota: Number(form.quota) })
      setMessage({ type: 'success', text: `Event "${event.title}" berhasil dibuat.` })
      setForm(EMPTY_EVENT)
      onCreated()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form accent-1" style={{ '--i': 2 }} onSubmit={handleSubmit}>
      <h3>
        <span aria-hidden="true">✨</span> Buat Event
      </h3>
      <label>
        Judul
        <input value={form.title} onChange={update('title')} required maxLength={200} />
      </label>
      <label>
        Deskripsi
        <textarea value={form.description} onChange={update('description')} rows={3} />
      </label>
      <label>
        Lokasi
        <input value={form.venue} onChange={update('venue')} required maxLength={200} />
      </label>
      <label>
        Tanggal dan jam
        <input
          type="datetime-local"
          value={form.event_date}
          onChange={update('event_date')}
          required
        />
      </label>
      <label>
        Kuota
        <input type="number" min="1" step="1" value={form.quota} onChange={update('quota')} required />
      </label>

      {message && (
        <p key={message.text} className={`msg ${message.type}`} role="status">
          {message.text}
        </p>
      )}

      <button type="submit" className="primary block" disabled={saving}>
        {saving ? 'Menyimpan...' : 'Buat Event'}
      </button>
    </form>
  )
}

// eventId dipegang halaman Panitia agar sama dengan kartu Scan QR dan panel riwayat.
function CheckInForm({ events, eventId, onEventChange, onCheckedIn }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const typed = code.trim()
    setSaving(true)
    try {
      const ticket = await api('POST', '/checkin', { ticket_code: typed, event_id: Number(eventId) })
      setResult(successResult(ticket))
      setCode('')
      onCheckedIn()
    } catch (err) {
      setResult(errorResult(err, typed))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form accent-2" style={{ '--i': 1 }} onSubmit={handleSubmit}>
      <h3>
        <span aria-hidden="true">⌨️</span> Check-in Manual
      </h3>
      <p className="muted">
        Cadangan jika kamera tidak bisa dipakai: ketik kode tiket, atau arahkan pemindai QR USB
        ke kolom ini.
      </p>
      <EventSelect events={events} value={eventId} onChange={onEventChange} />
      <label>
        Kode tiket
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          required
        />
      </label>

      {result && <CheckInResultCard key={result.key} result={result} onClose={() => setResult(null)} />}

      <button type="submit" className="primary block" disabled={saving || !eventId}>
        {saving ? 'Memproses...' : 'Check-in'}
      </button>
    </form>
  )
}

const TIPS = [
  { icon: '✍️', text: 'Gunakan judul yang singkat dan jelas, misalnya "Workshop UI/UX".' },
  { icon: '🎯', text: 'Kuota tidak bisa diubah setelah event dibuat, jadi tentukan dengan cermat.' },
  { icon: '📸', text: 'Pilih event dulu, baik untuk scan maupun manual; tiket event lain ditolak.' },
  { icon: '📷', text: 'Pemindai QR USB bisa langsung dipakai di kolom kode tiket.' },
  { icon: '🔁', text: 'Setiap tiket hanya bisa check-in satu kali.' },
  { icon: '⏰', text: 'Buka meja check-in 30 menit sebelum acara agar tidak antre.' },
]

export default function PanitiaPage() {
  const [events, setEvents] = useState(null)
  // Event yang sedang dilayani: dipakai bersama oleh scan, input manual, dan riwayat.
  const [checkinEventId, setCheckinEventId] = useState('')
  const [historyKey, setHistoryKey] = useState(0)
  const refreshHistory = () => setHistoryKey((k) => k + 1)

  // Statistik hanya pelengkap tampilan; jika gagal, kartu menampilkan "-".
  function loadEvents() {
    return api('GET', '/events')
      .then(setEvents)
      .catch(() => setEvents(null))
  }

  useEffect(() => {
    api('GET', '/events')
      .then(setEvents)
      .catch(() => setEvents(null))
  }, [])

  const stat = (fn) => (events ? fn(events) : '-')
  const stats = [
    { icon: '📅', label: 'Total event', value: stat((e) => e.length), tone: 'violet' },
    {
      icon: '🎫',
      label: 'Tiket terklaim',
      value: stat((e) => e.reduce((s, x) => s + x.total_quota - x.available_quota, 0)),
      tone: 'pink',
    },
    {
      icon: '🪑',
      label: 'Sisa kuota',
      value: stat((e) => e.reduce((s, x) => s + x.available_quota, 0)),
      tone: 'sky',
    },
  ]

  return (
    <div>
      <section className="page-banner tone-violet">
        <div>
          <h1>Dashboard Panitia</h1>
          <p>Check-in peserta, pantau kehadiran, dan buat event baru dari satu tempat.</p>
        </div>
      </section>

      <section className="stats" aria-label="Statistik">
        {stats.map((s, i) => (
          <div key={s.label} className={`stat tone-${s.tone}`} style={{ '--i': i }}>
            <span className="stat-icon" aria-hidden="true">
              {s.icon}
            </span>
            <div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </section>

      <div className="panitia-layout">
        <div className="panitia-forms">
          <Suspense fallback={<div className="card loading">Menyiapkan pemindai QR...</div>}>
            <ScanCheckIn
              events={events}
              eventId={checkinEventId}
              onEventChange={setCheckinEventId}
              onCheckedIn={refreshHistory}
            />
          </Suspense>
          <CheckInForm
            events={events}
            eventId={checkinEventId}
            onEventChange={setCheckinEventId}
            onCheckedIn={refreshHistory}
          />
          <CheckinHistory eventId={checkinEventId} refreshKey={historyKey} />
          <CreateEventForm onCreated={loadEvents} />
        </div>

        <aside className="tips" style={{ '--i': 3 }}>
          <h3>
            <span aria-hidden="true">💡</span> Tips panitia
          </h3>
          <ul>
            {TIPS.map((tip) => (
              <li key={tip.text}>
                <span className="tip-icon" aria-hidden="true">
                  {tip.icon}
                </span>
                {tip.text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}
