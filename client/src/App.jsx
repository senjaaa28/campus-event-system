import { useEffect, useState } from 'react'
import { clearSession, getSession, saveSession, setUnauthorizedHandler } from './api'
import LoginPage from './pages/LoginPage'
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

  function logout() {
    clearSession()
    setSession(null)
    setPage('events')
  }

  useEffect(() => {
    setUnauthorizedHandler(logout)
  }, [])

  if (!session) {
    return (
      <LoginPage
        onLogin={(result) => {
          saveSession(result)
          setSession(result)
          setPage('events')
        }}
      />
    )
  }

  const { user } = session
  const menu = MENUS[user.role] || []

  return (
    <div className="app">
      <header className="topbar">
        <strong className="brand">
          <span aria-hidden="true">🎟️</span> Campus Event
        </strong>
        <nav>
          {menu.map((item) => (
            <button
              key={item.key}
              type="button"
              className={page === item.key ? 'nav active' : 'nav'}
              aria-current={page === item.key ? 'page' : undefined}
              onClick={() => setPage(item.key)}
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
      </header>

      <main className="content">
        {page === 'events' && <EventsPage role={user.role} />}
        {page === 'tickets' && user.role === 'mahasiswa' && <MyTicketsPage />}
        {page === 'panitia' && user.role === 'panitia' && <PanitiaPage />}
      </main>
    </div>
  )
}
