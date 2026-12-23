import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth'

export function Login() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={location.state?.from ?? '/'} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await login(String(form.get('username')).trim(), String(form.get('password')))
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <div className="login-brand">
        <span className="brand-mark">A</span>
        <span className="brand-text"><strong>ALZZONI</strong><span>mebel · istehsalat</span></span>
      </div>
      <form className="card card-pad login-card" onSubmit={submit}>
        <h1>Sistemə giriş</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        <label>İstifadəçi adı <input name="username" autoComplete="username" autoCapitalize="none" required autoFocus /></label>
        <label>Şifrə <input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Yoxlanılır…' : 'Daxil ol'}</button>
      </form>
    </main>
  )
}
