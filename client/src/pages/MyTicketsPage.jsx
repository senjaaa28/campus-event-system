import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../api'
import { formatDate } from '../format'
import ConfirmModal from '../components/ConfirmModal'
import Toasts from '../components/Toasts'
import { useToasts } from '../useToasts'

function cancelErrorMessage(err) {
  if (err.status === 409) return 'Tiket ini sudah dipakai untuk check-in, jadi tidak bisa dibatalkan.'
  // Hanya 404 dari service yang berarti tiketnya hilang. 404 lain (mis. "Endpoint
  // tidak ditemukan" dari server versi lama) jangan disamarkan sebagai tiket hilang.
  if (err.status === 404 && err.message === 'Tiket tidak ditemukan') {
    return 'Tiket ini sudah tidak ada (mungkin sudah dibatalkan).'
  }
  if (err.status === 404) return `${err.message}. Coba restart server API.`
  return err.message
}

export default function MyTicketsPage({ onNavigate }) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Tiket yang sedang dikonfirmasi untuk dibatalkan (null = dialog tertutup).
  const [confirmTicket, setConfirmTicket] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  // Id tiket yang sedang menjalankan animasi keluar sebelum dihapus dari daftar.
  const [leavingIds, setLeavingIds] = useState(() => new Set())
  const { toasts, show: showToast, dismiss: dismissToast } = useToasts()

  useEffect(() => {
    api('GET', '/tickets/me')
      .then(setTickets)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function closeConfirm() {
    setConfirmTicket(null)
    setCancelError('')
  }

  async function confirmCancel() {
    const ticket = confirmTicket
    setCancelling(true)
    setCancelError('')
    try {
      await api('DELETE', `/tickets/${ticket.id}`)
      closeConfirm()
      setLeavingIds((ids) => new Set(ids).add(ticket.id))
      showToast('success', `Tiket "${ticket.event_title}" dibatalkan. Kuota dikembalikan.`)
    } catch (err) {
      setCancelError(cancelErrorMessage(err))
    } finally {
      setCancelling(false)
    }
  }

  // Setelah animasi keluar selesai, tiket benar-benar dihapus dari daftar.
  function handleAnimationEnd(e, ticketId) {
    if (e.animationName !== 'ticket-leave') return
    setTickets((list) => list.filter((t) => t.id !== ticketId))
    setLeavingIds((ids) => {
      const next = new Set(ids)
      next.delete(ticketId)
      return next
    })
  }

  const activeCount = tickets.filter((t) => t.status === 'ACTIVE').length

  return (
    <div>
      <Toasts toasts={toasts} onDismiss={dismissToast} />
      {confirmTicket && (
        <ConfirmModal
          title="Batalkan tiket?"
          confirmLabel="Ya, batalkan"
          busyLabel="Membatalkan..."
          cancelLabel="Tidak"
          busy={cancelling}
          error={cancelError}
          onConfirm={confirmCancel}
          onClose={closeConfirm}
        >
          <p>
            Tiket untuk <strong>{confirmTicket.event_title}</strong> akan dibatalkan dan kuotanya
            dikembalikan untuk mahasiswa lain.
          </p>
          <p className="muted">
            Kamu bisa mengklaim lagi nanti selama kuota masih tersedia.
          </p>
        </ConfirmModal>
      )}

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
          const leaving = leavingIds.has(ticket.id)
          return (
            <article
              key={ticket.id}
              className={leaving ? 'ticket leaving' : 'ticket'}
              style={{ '--i': index }}
              onAnimationEnd={(e) => handleAnimationEnd(e, ticket.id)}
            >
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
                  <>
                    <p className="badge active">● Aktif</p>
                    <button
                      type="button"
                      className="danger-outline"
                      disabled={leaving}
                      onClick={() => setConfirmTicket(ticket)}
                    >
                      Batalkan Tiket
                    </button>
                  </>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
