import { useEffect, useState } from 'react'
import { api } from '../api'
import { avatarTone, initials } from '../checkin'
import { formatTime } from '../format'

// Panel riwayat check-in untuk event yang dipilih. refreshKey dinaikkan oleh halaman
// setiap kali ada check-in berhasil, sehingga daftar dimuat ulang otomatis.
export default function CheckinHistory({ eventId, refreshKey }) {
  // Hasil disimpan bersama kunci permintaannya; jika kuncinya beda, berarti sedang memuat.
  const [state, setState] = useState({ key: null, data: null, error: null })
  const requestKey = eventId ? `${eventId}:${refreshKey}` : null

  useEffect(() => {
    if (!eventId) return
    let active = true
    const key = `${eventId}:${refreshKey}`
    api('GET', `/events/${eventId}/checkins`)
      .then((data) => active && setState({ key, data, error: null }))
      .catch((err) => active && setState({ key, data: null, error: err.message }))
    return () => {
      active = false
    }
  }, [eventId, refreshKey])

  const loading = requestKey !== null && state.key !== requestKey
  // Saat memuat ulang event yang sama, tetap tampilkan data lama agar daftar tidak berkedip.
  const sameEvent = state.data && String(state.data.event_id) === String(eventId)
  const data = sameEvent ? state.data : null
  const ratio = data && data.claimed_count > 0 ? data.checked_in_count / data.claimed_count : 0

  return (
    <section className="card form accent-4 history-card" style={{ '--i': 2 }} aria-labelledby="history-title">
      <h3 id="history-title">
        <span aria-hidden="true">🧾</span> Riwayat Check-in
      </h3>

      {!eventId && <p className="muted">Pilih event untuk melihat riwayat check-in.</p>}

      {eventId && !data && loading && <p className="loading">Memuat riwayat...</p>}

      {eventId && !loading && state.error && (
        <p className="msg error" role="alert">
          {state.error}
        </p>
      )}

      {data && (
        <>
          <div className="history-count" aria-live="polite">
            <strong>
              {data.checked_in_count} dari {data.claimed_count} hadir
            </strong>
            <span className="muted">{data.event_title}</span>
          </div>
          <div
            className="quota-track"
            role="progressbar"
            aria-label="Kehadiran"
            aria-valuemin={0}
            aria-valuemax={data.claimed_count}
            aria-valuenow={data.checked_in_count}
          >
            <div className="quota-fill plenty" style={{ width: `${Math.round(ratio * 100)}%` }} />
          </div>

          {data.checkins.length === 0 ? (
            <p className="muted history-empty">Belum ada peserta yang check-in.</p>
          ) : (
            <ol className="history-list">
              {data.checkins.map((c) => (
                <li key={c.ticket_id}>
                  <span className={`avatar small tone-${avatarTone(c.student_name)}`} aria-hidden="true">
                    {initials(c.student_name)}
                  </span>
                  <div className="history-info">
                    <span className="history-name">{c.student_name}</span>
                    <span className="history-email">{c.student_email}</span>
                  </div>
                  <div className="history-time">
                    <time dateTime={c.checked_in_at.replace(' ', 'T')}>{formatTime(c.checked_in_at)}</time>
                    {c.checked_in_by_name && <span>oleh {c.checked_in_by_name}</span>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
