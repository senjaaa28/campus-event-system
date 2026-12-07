import { LOGO_SRC } from '../brand'

// Tata letak terbelah untuk halaman Masuk dan Daftar:
// panel gradasi di kiri, form (children) di kanan.
export default function AuthLayout({ children }) {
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

      <main className="login-main">{children}</main>
    </div>
  )
}
