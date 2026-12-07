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

  if (loading) return <p>Memuat tiket...</p>

  return (
    <section>
      <h2>Tiket Saya</h2>
      {error && <p className="msg error">{error}</p>}
      {!error && tickets.length === 0 && (
        <p className="muted">Anda belum punya tiket. Klaim dari menu Daftar Event.</p>
      )}

      <div className="grid">
        {tickets.map((ticket) => (
          <article key={ticket.id} className="card ticket">
            <h3>{ticket.event_title}</h3>
            <p className="muted">
              {formatDate(ticket.event_date)}
              <br />
              {ticket.event_venue}
            </p>
            <div className="qr">
              <QRCodeSVG value={ticket.ticket_code} size={180} />
            </div>
            <code className="code">{ticket.ticket_code}</code>
            {ticket.status === 'CHECKED_IN' ? (
              <p className="badge used">Sudah check-in ({formatDate(ticket.checked_in_at)})</p>
            ) : (
              <p className="badge active">Aktif, tunjukkan QR ini ke panitia</p>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
