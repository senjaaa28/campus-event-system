import { useEffect, useState } from 'react'
import { api } from '../api'

// "2026-12-20 09:00:00" -> "2026-12-20T09:00" (nilai untuk input datetime-local)
function toDateTimeLocal(value) {
  return value ? value.slice(0, 16).replace(' ', 'T') : ''
}

function editErrorMessage(err, claimed) {
  if (err.status === 409) {
    // Jumlah dari backend paling akurat (bisa berubah jika ada klaim baru).
    const match = err.message.match(/\((\d+)\)/)
    const count = match ? match[1] : claimed
    return `Kuota tidak bisa dikurangi di bawah ${count} karena sudah ada ${count} tiket terklaim. Isi minimal ${count}.`
  }
  if (err.status === 404) return 'Event ini sudah tidak ada.'
  if (err.status === 403) return 'Hanya panitia yang boleh mengedit event.'
  return err.message
}

export default function EditEventModal({ event, onClose, onSaved }) {
  const claimed = event.total_quota - event.available_quota
  const [form, setForm] = useState({
    title: event.title,
    description: event.description || '',
    venue: event.venue,
    event_date: toDateTimeLocal(event.event_date),
    total_quota: String(event.total_quota),
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const totalQuota = Number(form.total_quota)
    if (totalQuota < claimed) {
      setError(
        `Kuota tidak bisa dikurangi di bawah ${claimed} karena sudah ada ${claimed} tiket terklaim. Isi minimal ${claimed}.`
      )
      return
    }

    setSaving(true)
    try {
      const saved = await api('PUT', `/events/${event.id}`, { ...form, total_quota: totalQuota })
      onSaved(saved)
    } catch (err) {
      setError(editErrorMessage(err, claimed))
      setSaving(false)
    }
  }

  const newRemaining = Number(form.total_quota) - claimed

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="modal card form accent-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-event-title"
        onSubmit={handleSubmit}
      >
        <div className="modal-head">
          <h3 id="edit-event-title">
            <span aria-hidden="true">✏️</span> Edit Event
          </h3>
          <button type="button" className="modal-close" aria-label="Tutup" onClick={onClose}>
            ✕
          </button>
        </div>

        <label>
          Judul
          <input value={form.title} onChange={update('title')} required maxLength={200} autoFocus />
        </label>
        <label>
          Deskripsi
          <textarea value={form.description} onChange={update('description')} rows={3} />
        </label>
        <div className="form-row">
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
        </div>
        <label>
          Kuota total
          <input
            type="number"
            min="1"
            step="1"
            value={form.total_quota}
            onChange={update('total_quota')}
            required
            aria-describedby="quota-hint"
          />
          <span
            id="quota-hint"
            className={Number(form.total_quota) < claimed ? 'field-hint warn' : 'field-hint'}
          >
            {claimed > 0
              ? `Sudah ${claimed} tiket terklaim, jadi kuota minimal ${claimed}.`
              : 'Belum ada tiket terklaim.'}
            {Number.isInteger(newRemaining) && newRemaining >= 0 && ` Sisa kuota menjadi ${newRemaining}.`}
          </span>
        </label>

        {error && (
          <p key={error} className="msg error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  )
}
