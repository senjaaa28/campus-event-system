import { useState } from 'react'
import { api } from '../api'
import { LOGO_SRC } from '../brand'

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await api('POST', '/auth/login', { email, password })
      onLogin(result)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <aside className="login-panel">
        <div className="shapes" aria-hidden="true">
          <span className="shape s1" />
          <span className="shape s2" />
          <span className="shape s3" />
          <span className="shape s4" />
          <span className="shape s5" />
        </div>

        <div className="login-panel-inner">
          <div className="login-illustration">
            <span className="bubble l1" aria-hidden="true">🎤</span>
            <span className="bubble l2" aria-hidden="true">🎉</span>
            <span className="bubble l3" aria-hidden="true">🎸</span>
            <span className="bubble l4" aria-hidden="true">🏆</span>
            <span className="logo-card">
              <img
                src={LOGO_SRC}
                alt="Logo UIN Sultan Aji Muhammad Idris Samarinda"
                width="221"
                height="320"
              />
            </span>
          </div>

          <span className="login-brand">
            <span aria-hidden="true">🎟️</span> Campus Event · UINSI Samarinda
          </span>
          <h1>Semua event kampus, satu tiket digital.</h1>
          <p>Klaim tiket seminar, konser, workshop, dan lomba tanpa antre di loket.</p>

          <ul className="perks">
            <li>
              <span aria-hidden="true">⚡</span>
              <div>
                <strong>Klaim instan</strong>
                Satu klik, tiket langsung jadi milikmu.
              </div>
            </li>
            <li>
              <span aria-hidden="true">🔒</span>
              <div>
                <strong>Adil dan aman</strong>
                Satu tiket per orang, kuota tidak pernah lebih.
              </div>
            </li>
            <li>
              <span aria-hidden="true">📱</span>
              <div>
                <strong>Masuk pakai QR</strong>
                Cukup tunjukkan QR dari ponselmu.
              </div>
            </li>
          </ul>
        </div>
      </aside>

      <main className="login-main">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Selamat datang 👋</h2>
          <p className="muted">Masuk untuk melihat dan mengklaim tiket event.</p>

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && (
            <p key={error} className="msg error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="primary block" disabled={loading}>
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </main>
    </div>
  )
}
