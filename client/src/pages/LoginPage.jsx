import { useState } from 'react'
import { api } from '../api'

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
    <div className="login-wrap">
      <div className="shapes" aria-hidden="true">
        <span className="shape s1" />
        <span className="shape s2" />
        <span className="shape s3" />
        <span className="shape s4" />
        <span className="shape s5" />
      </div>
      <form className="card login" onSubmit={handleSubmit}>
        <div className="login-logo" aria-hidden="true">🎟️</div>
        <h1>Campus Event</h1>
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
    </div>
  )
}
