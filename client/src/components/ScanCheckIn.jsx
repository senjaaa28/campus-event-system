import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { api } from '../api'

const READER_ID = 'qr-reader'
const SAME_CODE_COOLDOWN_MS = 3000
const RESULT_VISIBLE_MS = 4500

// Pesan yang jelas untuk kegagalan membuka kamera.
function cameraErrorMessage(err) {
  const text = String(err?.name || err?.message || err)
  if (!window.isSecureContext) {
    return 'Kamera hanya bisa dipakai lewat HTTPS atau localhost.'
  }
  if (/NotAllowed|Permission/i.test(text)) {
    return 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser, lalu tekan Mulai Scan lagi.'
  }
  if (/NotFound|Requested device not found|no camera/i.test(text)) {
    return 'Kamera tidak ditemukan di perangkat ini. Gunakan check-in manual.'
  }
  if (/NotReadable|in use|Could not start/i.test(text)) {
    return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.'
  }
  return 'Kamera tidak bisa dibuka. Gunakan check-in manual sebagai cadangan.'
}

// Alasan penolakan dari respons backend.
function rejectReason(err) {
  if (err.status === 409 && err.message === 'Tiket ini untuk event lain') {
    return 'Tiket ini untuk event lain.'
  }
  if (err.status === 409) return 'Tiket sudah dipakai untuk check-in.'
  if (err.status === 404) return 'Kode tiket tidak dikenal.'
  return err.message
}

async function stopScanner(scanner) {
  try {
    if (scanner.isScanning) await scanner.stop()
    scanner.clear()
  } catch {
    // Kamera sudah berhenti atau elemen sudah dilepas; tidak ada yang perlu dilakukan.
  }
}

export default function ScanCheckIn({ events }) {
  const [eventId, setEventId] = useState('')
  const [scanning, setScanning] = useState(false)
  const [starting, setStarting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [result, setResult] = useState(null)

  const scannerRef = useRef(null)
  const startPromiseRef = useRef(null)
  const busyRef = useRef(false)
  const lastScanRef = useRef({ code: null, time: 0 })
  const eventIdRef = useRef('')
  const resultTimerRef = useRef(null)

  // Hentikan kamera dan timer saat halaman ditinggalkan, termasuk jika kamera
  // masih dalam proses dibuka.
  useEffect(() => {
    return () => {
      clearTimeout(resultTimerRef.current)
      const scanner = scannerRef.current
      if (!scanner) return
      Promise.resolve(startPromiseRef.current)
        .catch(() => {})
        .then(() => stopScanner(scanner))
    }
  }, [])

  function showResult(next) {
    clearTimeout(resultTimerRef.current)
    setResult({ ...next, key: Date.now() })
    resultTimerRef.current = setTimeout(() => setResult(null), RESULT_VISIBLE_MS)
  }

  async function handleDecoded(text) {
    const code = text.trim()
    const now = Date.now()
    const last = lastScanRef.current
    // Jangan kirim saat request masih berjalan, dan abaikan kode yang sama selama 3 detik.
    if (busyRef.current) return
    if (code === last.code && now - last.time < SAME_CODE_COOLDOWN_MS) return

    lastScanRef.current = { code, time: now }
    busyRef.current = true
    setBusy(true)
    try {
      const ticket = await api('POST', '/checkin', {
        ticket_code: code,
        event_id: Number(eventIdRef.current),
      })
      showResult({
        type: 'success',
        title: '✅ Check-in berhasil',
        name: ticket.student_name,
        event: ticket.event_title,
      })
    } catch (err) {
      showResult({ type: 'error', title: '❌ Check-in ditolak', reason: rejectReason(err) })
    } finally {
      // Jeda 3 detik dihitung sejak hasil terakhir, bukan sejak kode pertama terbaca.
      lastScanRef.current = { code, time: Date.now() }
      busyRef.current = false
      setBusy(false)
    }
  }

  async function startScan() {
    setCameraError(null)
    setStarting(true)
    eventIdRef.current = eventId
    const scanner = new Html5Qrcode(READER_ID, { verbose: false })
    scannerRef.current = scanner
    startPromiseRef.current = scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 230, height: 230 } },
      handleDecoded,
      () => {} // dipanggil tiap frame tanpa QR; bukan error yang perlu ditampilkan
    )
    try {
      await startPromiseRef.current
      setScanning(true)
    } catch (err) {
      setCameraError(cameraErrorMessage(err))
      await stopScanner(scanner)
      scannerRef.current = null
    } finally {
      setStarting(false)
    }
  }

  async function stopScan() {
    const scanner = scannerRef.current
    scannerRef.current = null
    setScanning(false)
    if (scanner) await stopScanner(scanner)
  }

  return (
    <section className="card form accent-3 scan-card" style={{ '--i': 0 }} aria-labelledby="scan-title">
      <h3 id="scan-title">
        <span aria-hidden="true">📸</span> Scan QR
      </h3>
      <p className="muted">Pilih event yang sedang dilayani, lalu arahkan kamera ke QR tiket peserta.</p>

      <label>
        Event
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          disabled={scanning || starting}
        >
          <option value="">Pilih event...</option>
          {(events || []).map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
      </label>

      <div className="scan-stage">
        <div id={READER_ID} className="scan-video" />
        {!scanning && (
          <div className="scan-placeholder" aria-hidden="true">
            <span>📷</span>
            {starting ? 'Membuka kamera...' : 'Kamera belum aktif'}
          </div>
        )}
        {busy && <div className="scan-busy">Memeriksa tiket...</div>}
      </div>

      {cameraError && (
        <p className="msg error" role="alert">
          {cameraError}
        </p>
      )}

      <div aria-live="polite">
        {result && (
          <div key={result.key} className={`scan-result ${result.type}`} role="status">
            <strong>{result.title}</strong>
            {result.type === 'success' ? (
              <>
                <span className="scan-result-name">{result.name}</span>
                <span>{result.event}</span>
              </>
            ) : (
              <span>{result.reason}</span>
            )}
          </div>
        )}
      </div>

      {scanning ? (
        <button type="button" className="ghost block" onClick={stopScan}>
          Hentikan Scan
        </button>
      ) : (
        <button
          type="button"
          className="primary block"
          onClick={startScan}
          disabled={!eventId || starting}
        >
          {starting ? 'Membuka kamera...' : 'Mulai Scan'}
        </button>
      )}
      {!eventId && !scanning && <p className="muted scan-hint">Pilih event dulu untuk mulai scan.</p>}
    </section>
  )
}
