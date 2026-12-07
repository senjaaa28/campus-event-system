import { avatarTone, initials, shortCode } from '../checkin'
import { formatDateTime } from '../format'

// Kartu identitas pemilik tiket setelah check-in. Tetap tampil sampai hasil berikutnya
// datang atau panitia menutupnya, supaya sempat mencocokkan orangnya.
export default function CheckInResultCard({ result, onClose }) {
  const { type, ticket } = result
  const ok = type === 'success'

  return (
    <article
      className={`id-card ${ok ? 'success' : 'error'}`}
      role={ok ? 'status' : 'alert'}
      aria-label={ok ? 'Check-in berhasil' : 'Check-in ditolak'}
    >
      <header className="id-card-head">
        <strong>{ok ? '✅ Check-in berhasil' : '❌ Check-in ditolak'}</strong>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup kartu hasil">
          ✕
        </button>
      </header>

      {!ok && <p className="id-card-reason">{result.reason}</p>}

      {ticket ? (
        <div className="id-card-body">
          <span className={`avatar tone-${avatarTone(ticket.student_name)}`} aria-hidden="true">
            {initials(ticket.student_name)}
          </span>
          <div className="id-card-info">
            <span className="id-card-name">{ticket.student_name}</span>
            {ticket.student_email && <span className="id-card-email">{ticket.student_email}</span>}
            <dl className="id-card-meta">
              <div>
                <dt>Event</dt>
                <dd>
                  {ticket.event_title}
                  {result.kind === 'other-event' && ' (event asli tiket ini)'}
                </dd>
              </div>
              {ticket.ticket_code && (
                <div>
                  <dt>Kode</dt>
                  <dd title={ticket.ticket_code}>
                    <code>{shortCode(ticket.ticket_code)}</code>
                  </dd>
                </div>
              )}
              {ticket.checked_in_at && (
                <div>
                  <dt>{ok ? 'Waktu' : 'Sudah check-in'}</dt>
                  <dd>
                    {formatDateTime(ticket.checked_in_at)}
                    {ticket.checked_in_by_name && ` oleh ${ticket.checked_in_by_name}`}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      ) : (
        result.code && (
          <p className="id-card-code">
            Kode: <code title={result.code}>{shortCode(result.code)}</code>
          </p>
        )
      )}
    </article>
  )
}
