import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth'
import { initials } from '../initials'

// Sample counters from the design. The API will supply the real ones.
const TASKS = [
  { label: 'Yönləndirilməli sifarişlər', to: '/orders?status=Yeni', count: 1 },
  { label: 'Dizayn gözləyir', to: '/orders?status=Dizayn%20mərhələsində', count: 1 },
  { label: 'Kalkulyasiya gözləyir', to: '/orders?status=Kalkulyasiya%20/%20Gözləyir', count: 1 },
  { label: 'Təsdiq gözləyir', to: '/approval', count: 1 },
  { label: 'Satınalma tələbləri', to: '/purchasing', count: 3 },
  { label: 'Anbar əməliyyatları', to: '/warehouse', count: 2 },
  { label: 'İstehsaldakı sifarişlər', to: '/production', count: 1 },
  { label: 'Təhvil gözləyir', to: '/orders#completion', count: 0 },
]

export function Profile() {
  const { user, logout } = useAuth()
  const [error, setError] = useState('')
  useEffect(() => { document.title = 'Profil · Alzoni ERP' }, [])
  if (!user) return null
  return (
    <main className="content">
      <div className="page-head">
        <div className="profile-head">
          <span className="avatar avatar-large">{initials(user.name)}</span>
          <div>
            <h1>{user.name}</h1>
            <p>{user.role} · Alzoni MMC</p>
          </div>
        </div>
        <button className="btn" onClick={() => logout().catch((e: Error) => setError(e.message))}>Çıxış</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="columns">
        <form className="card card-pad" onSubmit={(event) => event.preventDefault()}>
          <h2>Şəxsi məlumatlar</h2>
          <label>Ad, soyad <input name="name" defaultValue={user.name} required /></label>
          <label>Əlaqə nömrəsi <input name="phone" type="tel" /></label>
          <label>E-poçt <input name="email" type="email" /></label>
          <div className="form-actions"><button className="btn btn-primary" type="submit">Yadda saxla</button></div>
        </form>
        <section className="card card-pad">
          <div className="card-title-row">
            <h2>Tapşırıqlarım</h2>
            <span className="muted">8 açıq iş</span>
          </div>
          <div className="task-list">
            {TASKS.map((task) => (
              <Link className="task-row" to={task.to} key={task.label}>
                <span>{task.label}</span>
                <strong className={task.count ? undefined : 'task-zero'}>{task.count}</strong>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
