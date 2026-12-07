import { useEffect, useState } from 'react'
import { clearSession, getSession, saveSession, setUnauthorizedHandler } from './api'
import { LOGO_SRC } from './brand'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import EventsPage from './pages/EventsPage'
import MyTicketsPage from './pages/MyTicketsPage'
import PanitiaPage from './pages/PanitiaPage'

// Menu per role. Navigasi cukup memakai state `page`.
const MENUS = {
  mahasiswa: [
    { key: 'events', label: 'Daftar Event' },
    { key: 'tickets', label: 'Tiket Saya' },
  ],
  panitia: [
    { key: 'events', label: 'Daftar Event' },
    { key: 'panitia', label: 'Panitia' },
  ],
}

export default function App() {
  const [session, setSession] = useState(getSession)
  const [page, setPage] = useState('events')
  // Halaman sebelum login: 'login' atau 'register', plus pesan & email setelah registrasi.
  const [authView, setAuthView] = useState('login')
  const [authNotice, setAuthNotice] = useState('')
  const [authEmail, setAuthEmail] = useState('')

  function logout() {
    clearSession()
    setSession(null)
    setPage('events')
    setAuthView('login')
    setAuthNotice('')
  }

  useEffect(() => {
    setUnauthorizedHandler(logout)
  }, [])

  if (!session) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onRegistered={(user) => {
            setAuthNotice(`Akun ${user.email} berhasil dibuat. Silakan masuk.`)
            setAuthEmail(user.email)
            setAuthView('login')
            window.scrollTo(0, 0)
          }}
          onShowLogin={() => {
            setAuthNotice('')
            setAuthView('login')
          }}
        />
      )
    }
    return (
      <LoginPage
        key={authEmail}
        initialEmail={authEmail}
        notice={authNotice}
        onShowRegister={() => {
          setAuthNotice('')
          setAuthView('register')
        }}
        onLogin={(result) => {
          saveSession(result)
          setSession(result)
          setPage('events')
          setAuthNotice('')
          setAuthEmail('')
        }}
      />
    )
  }

  const { user } = session
  const menu = MENUS[user.role] || []

  function navigate(key) {
    setPage(key)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <strong className="brand">
            {/* Hanya lambang yang terlihat; tulisan logo dipotong oleh container. */}
            <span className="brand-logo">
              <span className="brand-logo-crop">
                <img src={LOGO_SRC} alt="Logo UINSI Samarinda" width="221" height="320" />
              </span>
            </span>
            Campus Event
          </strong>
          <nav>
            {menu.map((item) => (
              <button
                key={item.key}
                type="button"
                className={page === item.key ? 'nav active' : 'nav'}
                aria-current={page === item.key ? 'page' : undefined}
                onClick={() => navigate(item.key)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="who">
            <span className="who-name">{user.name}</span>
            <span className="role-pill">{user.role}</span>
            <button type="button" className="logout" onClick={logout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="content">
        {page === 'events' && <EventsPage role={user.role} onNavigate={navigate} />}
        {page === 'tickets' && user.role === 'mahasiswa' && <MyTicketsPage onNavigate={navigate} />}
        {page === 'panitia' && user.role === 'panitia' && <PanitiaPage />}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="footer-logo">
              <img
                src={LOGO_SRC}
                alt="Logo UIN Sultan Aji Muhammad Idris Samarinda"
                width="221"
                height="320"
              />
            </span>
            <div>
              <strong>Campus Event</strong>
              <span className="footer-campus">UIN Sultan Aji Muhammad Idris Samarinda</span>
              <p>Sistem pendaftaran event kampus dengan tiket berkuota dan check-in QR.</p>
            </div>
          </div>
          <nav className="footer-nav" aria-label="Menu bawah">
            {menu.map((item) => (
              <button key={item.key} type="button" onClick={() => navigate(item.key)}>
                {item.label}
              </button>
            ))}
          </nav>
          <p className="footer-copy">© 2026 Campus Event · Dibuat untuk UAS</p>
        </div>
      </footer>
    </div>
  )
}
