import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../api'
import { formatDate } from '../format'

export default function MyTicketsPage({ onNavigate }) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api('GET', '/tickets/me')
      .then(setTickets)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const activeCount = tickets.filter((t) => t.status === 'ACTIVE').length

  return (
    <div>
      <section className="page-banner tone-sky">
        <div>
          <h1>Tiket Saya</h1>
          <p>Tunjukkan QR tiket ke panitia saat masuk acara.</p>
        </div>
        {!loading && tickets.length > 0 && (
          <div className="banner-pills">
            <span className="banner-pill">🎫 {tickets.length} tiket</span>
            <span className="banner-pill">● {activeCount} aktif</span>
          </div>
        )}
      </section>

      {loading && <p className="loading">Memuat tiket...</p>}
      {error && <p className="msg error">{error}</p>}

      {!loading && !error && tickets.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            🎫
          </span>
          <h2>Belum ada tiket</h2>
          <p className="muted">
            Kamu belum mengklaim tiket apa pun. Yuk cari event seru dan amankan kursimu!
          </p>
          <button type="button" className="primary" onClick={() => onNavigate('events')}>
            🔍 Cari event
          </button>
        </div>
      )}

      <div className="ticket-grid">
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
    </div>
  )
}
