import { useState } from 'react'
import { api } from '../api'

const EMPTY_EVENT = { title: '', description: '', venue: '', event_date: '', quota: '' }

function CreateEventForm() {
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
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Buat Event</h3>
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

      {message && <p className={`msg ${message.type}`}>{message.text}</p>}

      <button type="submit" className="primary" disabled={saving}>
        {saving ? 'Menyimpan...' : 'Buat Event'}
      </button>
    </form>
  )
}

function CheckInForm() {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await api('POST', '/checkin', { ticket_code: code.trim() })
      setMessage({ type: 'success', text: 'Check-in berhasil.' })
      setCode('')
    } catch (err) {
      const text =
        err.status === 409 ? 'Tiket ini sudah dipakai untuk check-in.'
        : err.status === 404 ? 'Kode tiket tidak ditemukan.'
        : err.message
      setMessage({ type: 'error', text })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Check-in Tiket</h3>
      <p className="muted">
        Ketik kode tiket, atau arahkan pemindai QR ke kolom ini (pemindai mengetik kodenya
        otomatis).
      </p>
      <label>
        Kode tiket
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          required
        />
      </label>

      {message && <p className={`msg ${message.type}`}>{message.text}</p>}

      <button type="submit" className="primary" disabled={saving}>
        {saving ? 'Memproses...' : 'Check-in'}
      </button>
    </form>
  )
}

export default function PanitiaPage() {
  return (
    <section>
      <h2>Panitia</h2>
      <div className="grid two">
        <CreateEventForm />
        <CheckInForm />
      </div>
    </section>
  )
}
