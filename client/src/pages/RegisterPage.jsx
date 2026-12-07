import { useState } from 'react'
import { api } from '../api'
import AuthLayout from '../components/AuthLayout'

const PASSWORD_MIN = 8

function registerErrorMessage(err) {
  if (err.status === 409) {
    return 'Email ini sudah terdaftar. Silakan masuk, atau gunakan email lain.'
  }
  if (err.status === 400 && err.message.startsWith('Password minimal')) {
    return `Password terlalu pendek. Gunakan minimal ${PASSWORD_MIN} karakter.`
  }
  if (err.status === 400 && err.message === 'Format email tidak valid') {
    return 'Format email tidak valid. Contoh: nama@kampus.ac.id'
  }
  return err.message
}

export default function RegisterPage({ onRegistered, onShowLogin }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < PASSWORD_MIN) {
      setError(`Password terlalu pendek. Gunakan minimal ${PASSWORD_MIN} karakter.`)
      return
    }

    setLoading(true)
    try {
      const user = await api('POST', '/auth/register', { name, email, password })
      onRegistered(user)
    } catch (err) {
      setError(registerErrorMessage(err))
      setLoading(false)
    }
  }

  const passwordTooShort = password.length > 0 && password.length < PASSWORD_MIN

  return (
    <AuthLayout>
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>Buat akun ✨</h2>
        <p className="muted">Daftar sebagai mahasiswa untuk mulai mengklaim tiket event.</p>

        <label>
          Nama lengkap
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            autoComplete="name"
            autoFocus
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={150}
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            aria-describedby="password-hint"
          />
          <span id="password-hint" className={passwordTooShort ? 'field-hint warn' : 'field-hint'}>
            Minimal {PASSWORD_MIN} karakter
            {password.length > 0 && ` (${password.length}/${PASSWORD_MIN})`}
          </span>
        </label>

        {error && (
          <p key={error} className="msg error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="primary block" disabled={loading}>
          {loading ? 'Memproses...' : 'Daftar'}
        </button>

        <p className="auth-switch">
          Sudah punya akun?{' '}
          <button type="button" className="text-link" onClick={onShowLogin}>
            Masuk
          </button>
        </p>
      </form>
    </AuthLayout>
  )
}
