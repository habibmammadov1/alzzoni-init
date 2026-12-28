import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth'
import { WardrobeDrawing } from './WardrobeDrawing'

export function Login() {
  const { user, login } = useAuth()
  const location = useLocation()
  const password = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState(false)
  const [capsLock, setCapsLock] = useState(false)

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
      password.current?.select()
    }
  }

  const checkCapsLock = (event: KeyboardEvent) => setCapsLock(event.getModifierState('CapsLock'))

  return (
    <main className="login">
      <section className="login-side">
        <div className="login-brand">
          <span className="brand-mark">A</span>
          <span className="brand-text"><strong>ALZZONI</strong><span>mebel · istehsalat</span></span>
        </div>
        <WardrobeDrawing />
        <p className="login-line">Sifarişdən təhvilə qədər bütün istehsal bir yerdə.</p>
      </section>
      <section className="login-main">
        <form className="login-form" onSubmit={submit}>
          <div className="login-head">
            <h1>Sistemə giriş</h1>
            <p>İşçi hesabınızla daxil olun.</p>
          </div>
          {error && <p className="form-error" id="login-error" role="alert">{error}</p>}
          <label>
            İstifadəçi adı
            <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus
              aria-describedby={error ? 'login-error' : undefined} />
          </label>
          <div className="login-field">
            <label htmlFor="login-password">Şifrə</label>
            <div className="login-password">
              <input ref={password} id="login-password" name="password" type={shown ? 'text' : 'password'} autoComplete="current-password" required
                aria-describedby={error ? 'login-error' : undefined}
                onKeyDown={checkCapsLock} onKeyUp={checkCapsLock} onBlur={() => setCapsLock(false)} />
              <button type="button" aria-label={shown ? 'Şifrəni gizlət' : 'Şifrəni göstər'} onClick={() => setShown(!shown)}>
                {shown ? 'Gizlət' : 'Göstər'}
              </button>
            </div>
            {capsLock && <p className="login-caps" role="status">Caps Lock açıqdır.</p>}
          </div>
          <button className="btn btn-primary login-submit" type="submit" disabled={busy}>{busy ? 'Yoxlanılır…' : 'Daxil ol'}</button>
          <p className="login-help">Şifrəni unutmusunuzsa, administratora müraciət edin.</p>
        </form>
      </section>
    </main>
  )
}
