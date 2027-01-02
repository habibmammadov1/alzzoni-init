import { useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from './auth'
import { DESIGN_PAGES, NAV_COUNTS } from './design'
import { initials } from './initials'
import { NAV, type NavItem } from './nav'

function Icon({ paths }: { paths: string }) {
  // The markup comes only from constants in nav.ts and in this file.
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: paths }} />
}

function ItemLink({ item, active }: { item: NavItem; active: boolean }) {
  const count = NAV_COUNTS[item.to]
  return (
    <Link to={item.to} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
      <Icon paths={item.icon} /><span>{item.label}</span>
      {count ? <span className="nav-count">{count}</span> : null}
    </Link>
  )
}

function LogoutButton() {
  const { logout } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function leave() {
    setBusy(true)
    setError('')
    try {
      await logout()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <>
      <button className="side-logout" type="button" disabled={busy} onClick={() => void leave()}>
        <Icon paths='<path d="M14 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h8"/><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>' />
        {busy ? 'Çıxılır…' : 'Çıxış'}
      </button>
      {error && <p className="side-error" role="alert">{error}</p>}
    </>
  )
}

export function Layout() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: pathname + search }} replace />

  // An order's page, for example, highlights "Sifarişlər".
  const current = pathname.startsWith('/user-') ? '/users' : DESIGN_PAGES[pathname.slice(1) || 'index']?.menu ?? pathname
  const inMrp = pathname === '/mrp'

  return (
    <div className="app">
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">A</span>
          <span className="brand-text"><strong>ALZZONI</strong><span>mebel · istehsalat</span></span>
        </Link>
        {inMrp && <label className="role-switch">Rol <select id="role" autoComplete="off" /></label>}
        <nav aria-label="Əsas menyu">
          <div className="nav-title">Proses</div>
          {NAV.map((group) =>
            group.label ? (
              <details className="nav-group" key={group.label} open={group.items.some((item) => item.to === current)}>
                <summary><Icon paths={group.icon} /><span>{group.label}</span></summary>
                {group.items.map((item) => <ItemLink key={item.to} item={item} active={item.to === current} />)}
              </details>
            ) : (
              group.items.map((item) =>
                inMrp && item.to === '/mrp' ? (
                  <details className="nav-group" key={item.to} open>
                    <summary><Icon paths={item.icon} /><span>{item.label}</span></summary>
                    <div className="nav-mrp" id="nav-mrp" />
                  </details>
                ) : (
                  <ItemLink key={item.to} item={item} active={item.to === current} />
                ),
              )
            ),
          )}
        </nav>
        <p className="credit">
          Platforma <a href="https://www.beitpartners.com/" target="_blank" rel="noopener">BeIT&amp;Partners</a>
          <br />tərəfindən hazırlanıb
        </p>
        <div className="side-user">
          {/* The MRP script writes the chosen role into this chip, so it is rebuilt on leaving MRP. */}
          <NavLink className="user-chip" to="/profile" key={inMrp ? 'mrp' : 'app'}>
            <span className="avatar" id="user-avatar">{initials(user.name)}</span>
            <span className="user-chip-text">
              <strong id="user-name">{user.name}</strong>
              <small id="user-role">{user.role}</small>
            </span>
          </NavLink>
          <LogoutButton />
        </div>
      </aside>
      <div className="shell"><Outlet /></div>
    </div>
  )
}
