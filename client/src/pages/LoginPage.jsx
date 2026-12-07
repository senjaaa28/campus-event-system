import { useState } from 'react'
import { api } from '../api'
import AuthLayout from '../components/AuthLayout'

// notice: pesan sukses dari halaman lain (mis. setelah registrasi).
export default function LoginPage({ onLogin, onShowRegister, notice, initialEmail = '' }) {
  const [email, setEmail] = useState(initialEmail)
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
    <AuthLayout>
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>Selamat datang 👋</h2>
        <p className="muted">Masuk untuk melihat dan mengklaim tiket event.</p>

        {notice && !error && (
          <p className="msg success" role="status">
            {notice}
          </p>
        )}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus={!initialEmail}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus={Boolean(initialEmail)}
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

        <p className="auth-switch">
          Belum punya akun?{' '}
          <button type="button" className="text-link" onClick={onShowRegister}>
            Daftar
          </button>
        </p>
      </form>
    </AuthLayout>
  )
}
