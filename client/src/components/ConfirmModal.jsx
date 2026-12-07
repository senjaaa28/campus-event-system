import { useEffect } from 'react'

// Dialog konfirmasi bergaya modal (pengganti window.confirm).
export default function ConfirmModal({
  title,
  children,
  confirmLabel,
  busyLabel = 'Memproses...',
  cancelLabel = 'Batal',
  busy = false,
  error = '',
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div
        className="modal card confirm accent-0"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
      >
        <div className="confirm-icon" aria-hidden="true">
          ⚠️
        </div>
        <h3 id="confirm-title">{title}</h3>
        <div id="confirm-body" className="confirm-body">
          {children}
        </div>

        {error && (
          <p key={error} className="msg error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onClose} disabled={busy} autoFocus>
            {cancelLabel}
          </button>
          <button type="button" className="danger-btn" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
