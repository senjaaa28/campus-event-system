import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../api'
import { formatDate } from '../format'

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api('GET', '/tickets/me')
      .then(setTickets)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="loading">Memuat tiket...</p>

  return (
    <section>
      <div className="page-head">
        <h2>Tiket Saya</h2>
        <p className="muted">Tunjukkan QR tiket ke panitia saat masuk acara.</p>
      </div>
      {error && <p className="msg error">{error}</p>}
      {!error && tickets.length === 0 && (
        <p className="empty">Anda belum punya tiket. Klaim dari menu Daftar Event. 🎟️</p>
      )}

      <div className="grid tickets">
        {tickets.map((ticket, index) => {
          const checkedIn = ticket.status === 'CHECKED_IN'
          return (
            <article key={ticket.id} className="ticket" style={{ '--i': index }}>
              <div className="ticket-top">
                <span className="ticket-label">E-Ticket</span>
                <h3>{ticket.event_title}</h3>
                <ul className="event-meta">
                  <li>
                    <span aria-hidden="true">📅</span> {formatDate(ticket.event_date)}
                  </li>
                  <li>
                    <span aria-hidden="true">📍</span> {ticket.event_venue}
                  </li>
                </ul>
              </div>

              <div className="ticket-bottom">
                <div className="qr">
                  <QRCodeSVG value={ticket.ticket_code} size={168} />
                </div>
                <code className="code">{ticket.ticket_code}</code>
                {checkedIn ? (
                  <p className="badge used">
                    ✓ Sudah check-in
                    <small>{formatDate(ticket.checked_in_at)}</small>
                  </p>
                ) : (
                  <p className="badge active">● Aktif</p>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
