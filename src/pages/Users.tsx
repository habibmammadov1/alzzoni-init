import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { api, cache } from '../api'
import { useAuth } from '../auth'
import { initials } from '../initials'

type UserDto = {
  id: number
  username: string
  fullName: string
  phone: string | null
  email: string | null
  roleId: number
  roleName: string
  active: boolean
}
type Module = { moduleId: number; moduleCode: string; moduleName: string }
type Result = { message: string }

const USER = 1
const ADMIN = 2
const SUPER_ADMIN = 3
// The API has no list of roles. The ids are those of the backend's role table.
const ROLES: Record<number, string> = { [USER]: 'İstifadəçi', [ADMIN]: 'Administrator', [SUPER_ADMIN]: 'Super admin' }
const roleLabel = (user: UserDto) => ROLES[user.roleId] ?? user.roleName

/**
 * Loads one address; without a path it waits. `data` stays undefined until the answer arrives.
 * With `keep`, the last answer is shown at once and replaced by the new one. Not for forms: they would keep old values.
 */
function useLoad<T>(path: string | undefined, keep = false) {
  const [data, setState] = useState(() => (keep && path ? cache.get(path) as T | undefined : undefined))
  const [error, setError] = useState('')
  const setData = (value: T) => {
    if (keep && path) cache.set(path, value)
    setState(value)
  }
  useEffect(() => {
    if (!path) return
    let current = true
    api<T>('GET', path).then(
      (value) => { if (current) setData(value) },
      (e: Error) => { if (current) setError(e.message) },
    )
    return () => { current = false }
  }, [path])
  return { data, setData, error }
}

/** Runs one save at a time and keeps its outcome for the message next to the button. */
function useSave(initialNotice = '') {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(initialNotice)
  async function save(action: () => Promise<string | void>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      setNotice((await action()) ?? '')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const messages = (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="flash flash-success inline-flash" role="status">{notice}</p>}
    </>
  )
  return { busy, save, messages }
}

/** The message the previous page left. It is dropped from the history, so a reload does not show it again. */
function useNotice() {
  const [notice] = useState<string>(useLocation().state?.notice ?? '')
  useEffect(() => { window.history.replaceState({ ...window.history.state, usr: null }, '') }, [])
  return notice
}

const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim()

/** Reads a new password and its repeat; a mismatch is reported like any other error. */
function newPassword(form: FormData) {
  const password = String(form.get('password'))
  if (password !== String(form.get('confirmPassword'))) throw new Error('Şifrələr eyni deyil.')
  if (new TextEncoder().encode(password).length > 72) throw new Error('Şifrə çox uzundur.')
  return password
}

const PasswordFields = () => (
  <div className="form-grid">
    <label>Şifrə <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} placeholder="Ən azı 8 simvol" required /></label>
    <label>Şifrənin təkrarı <input name="confirmPassword" type="password" autoComplete="new-password" required /></label>
  </div>
)

const BackToList = () => (
  <Link className="back-link" to="/users">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4.5M11 5.5 4.5 12l6.5 6.5" /></svg>
    İstifadəçilər
  </Link>
)

export function Users() {
  const { user: me } = useAuth()
  const { data: users, setData: setUsers, error } = useLoad<UserDto[]>('/users', true)
  const [notice, setNotice] = useState(useNotice())
  const [leaving, setLeaving] = useState<UserDto>()
  // The backend checks this rule itself. Here it only hides what it would refuse.
  const canDelete = (user: UserDto) => me?.roleId === SUPER_ADMIN && user.id !== me.id && user.roleId !== SUPER_ADMIN
  useEffect(() => { document.title = 'İstifadəçilər · Alzoni ERP' }, [])
  return (
    <main className="content">
      <div className="page-head">
        <div><h1>İstifadəçilər</h1><p>Sistemə girişi olan əməkdaşlar və rolları.</p></div>
        <Link className="btn btn-primary" to="/user-new">Yeni istifadəçi</Link>
      </div>
      {notice && <p className="flash flash-success inline-flash" role="status">{notice}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!users && !error && <p className="muted" role="status">Yüklənir…</p>}
      {users && (
        <section className="card">
          <div className="table-wrap">
            <table className="table users-table">
              <thead><tr><th>Ad, soyad</th><th>İstifadəçi adı</th><th>Rol</th><th>Əlaqə nömrəsi</th><th>E-poçt</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td><div className="user-cell"><span className="avatar">{initials(user.fullName)}</span><span>{user.fullName}</span></div></td>
                    <td>{user.username}</td>
                    <td>{roleLabel(user)}</td>
                    <td className="nowrap">{user.phone || '—'}</td>
                    <td className="user-email">{user.email || '—'}</td>
                    <td><span className={user.active ? 'badge badge-green' : 'badge badge-red'}>{user.active ? 'Aktiv' : 'Deaktiv'}</span></td>
                    <td className="actions">
                      <Link className="btn btn-small" to={`/user-${user.id}`} aria-label={`${user.fullName}: düzəliş et`}>Düzəliş et</Link>
                      {canDelete(user) && <button className="btn btn-small btn-danger" type="button" aria-label={`${user.fullName}: sil`} onClick={() => { setNotice(''); setLeaving(user) }}>Sil</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {leaving && (
        <DeleteUser
          user={leaving}
          onClose={() => setLeaving(undefined)}
          onDeleted={(message) => { setUsers(users!.filter((u) => u.id !== leaving.id)); setNotice(message) }}
        />
      )}
    </main>
  )
}

/** The fields shared by the new and the existing user. Nobody can change their own role or switch themselves off. */
function UserForm({ user, own, save, children }: { user?: UserDto; own?: boolean; save: ReturnType<typeof useSave> & { submit: (form: FormData) => Promise<string | void> }; children?: ReactNode }) {
  return (
    <form
      className="card card-pad"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void save.save(() => save.submit(form))
      }}
    >
      <label>Ad, soyad <input name="fullName" defaultValue={user?.fullName} maxLength={100} required /></label>
      <div className="form-grid">
        <label>İstifadəçi adı
          <input name="username" defaultValue={user?.username} maxLength={50} autoComplete="off" autoCapitalize="none" spellCheck={false} required />
          {own && <small className="muted">Dəyişsəniz, yenidən daxil olmalısınız.</small>}
        </label>
        <label>Rol
          <select name="roleId" defaultValue={user?.roleId ?? USER} disabled={own} required>
            {Object.entries(ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          {own && <small className="muted">Öz rolunuzu dəyişə bilməzsiniz.</small>}
        </label>
      </div>
      {children}
      <div className="form-grid">
        <label>Əlaqə nömrəsi <input name="phone" type="tel" defaultValue={user?.phone ?? ''} maxLength={30} /></label>
        <label>E-poçt <input name="email" type="email" defaultValue={user?.email ?? ''} maxLength={254} /></label>
      </div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={user?.active ?? true} disabled={own} /> Aktiv istifadəçi</label>
      {save.messages}
      <div className="form-actions">
        {!user && <Link className="btn btn-ghost" to="/users">Ləğv et</Link>}
        <button className="btn btn-primary" type="submit" disabled={save.busy}>{save.busy ? 'Saxlanılır…' : 'Yadda saxla'}</button>
      </div>
    </form>
  )
}

const userBody = (form: FormData) => ({
  username: text(form, 'username'),
  fullName: text(form, 'fullName'),
  phone: text(form, 'phone') || null,
  email: text(form, 'email') || null,
  roleId: Number(form.get('roleId')),
  active: form.has('active'),
})

export function UserNew() {
  const navigate = useNavigate()
  const save = useSave()
  useEffect(() => { document.title = 'Yeni istifadəçi · Alzoni ERP' }, [])
  async function submit(form: FormData) {
    const password = newPassword(form)
    const { message, user } = await api<Result & { user: UserDto }>('POST', '/users', { ...userBody(form), password })
    cache.delete('/users')
    // The next step is usually to open modules for the new user.
    navigate(`/user-${user.id}`, { replace: true, state: { notice: message } })
  }
  return (
    <main className="content narrow">
      <div className="page-head"><div><BackToList /><h1>Yeni istifadəçi</h1></div></div>
      <UserForm save={{ ...save, submit }}><PasswordFields /></UserForm>
    </main>
  )
}

export function UserEdit({ id }: { id: number }) {
  const { user: me, refresh } = useAuth()
  const { data: user, setData: setUser, error } = useLoad<UserDto>(`/users/${id}`)
  // Asked for together with the user, so the page does not wait for one answer after another.
  const isSuper = me?.roleId === SUPER_ADMIN
  const modules = useLoad<Module[]>(isSuper ? '/modules' : undefined, true)
  const granted = useLoad<Module[]>(isSuper && me?.id !== id ? `/users/${id}/permissions` : undefined)
  const save = useSave(useNotice())
  useEffect(() => { document.title = `${user?.fullName ?? 'İstifadəçi'} · Alzoni ERP` }, [user])

  if (!me) return null
  if (!user) {
    return (
      <main className="content narrow">
        <div className="page-head"><div><BackToList /><h1>İstifadəçi</h1></div></div>
        {error ? <p className="form-error" role="alert">{error}</p> : <p className="muted" role="status">Yüklənir…</p>}
      </main>
    )
  }

  // The backend checks these rules itself. Here they only hide what it would refuse.
  const own = user.id === me.id
  const canReset = !own && (isSuper ? user.roleId !== SUPER_ADMIN : me.roleId === ADMIN && user.roleId === USER)

  async function submit(form: FormData) {
    const body = userBody(form)
    if (own) Object.assign(body, { roleId: user!.roleId, active: user!.active })
    const result = await api<Result & { user: UserDto }>('PUT', `/users/${id}`, body)
    cache.delete('/users')
    setUser(result.user)
    if (own) refresh()
    return result.message
  }

  return (
    <main className="content narrow">
      <div className="page-head"><div><BackToList /><h1>{user.fullName}</h1></div></div>
      <UserForm user={user} own={own} save={{ ...save, submit }} />
      {isSuper && (user.roleId === SUPER_ADMIN
        ? <section className="card card-pad"><h2>Modul icazələri</h2><p className="muted">Super admin bütün modulları görür.</p></section>
        : <Permissions id={id} modules={modules} granted={granted} />)}
      {canReset && <ResetPassword id={id} />}
    </main>
  )
}

type Loaded<T> = { data?: T; error: string }

function Permissions({ id, modules, granted }: { id: number; modules: Loaded<Module[]>; granted: Loaded<Module[]> }) {
  const { busy, save, messages } = useSave()
  const error = modules.error || granted.error

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const moduleIds = new FormData(event.currentTarget).getAll('module').map(Number)
    void save(async () => (await api<Result>('PUT', `/users/${id}/permissions`, { moduleIds })).message)
  }

  return (
    <form className="card card-pad" onSubmit={submit}>
      <h2>Modul icazələri</h2>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!error && !(modules.data && granted.data) && <p className="muted" role="status">Yüklənir…</p>}
      {modules.data && granted.data && (
        <>
          <div className="form-grid module-list">
            {modules.data.map((module) => (
              <label className="check" key={module.moduleId}>
                <input type="checkbox" name="module" value={module.moduleId} defaultChecked={granted.data!.some((g) => g.moduleId === module.moduleId)} /> {module.moduleName}
              </label>
            ))}
          </div>
          {messages}
          <div className="form-actions"><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Saxlanılır…' : 'İcazələri saxla'}</button></div>
        </>
      )}
    </form>
  )
}

function ResetPassword({ id }: { id: number }) {
  const { busy, save, messages } = useSave()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const element = event.currentTarget
    void save(async () => {
      const password = newPassword(new FormData(element))
      const { message } = await api<Result>('PUT', `/users/${id}/reset-password`, { newPassword: password, confirmPassword: password })
      element.reset()
      return message
    })
  }
  return (
    <form className="card card-pad" onSubmit={submit}>
      <h2>Yeni şifrə təyin et</h2>
      <PasswordFields />
      {messages}
      <div className="form-actions"><button className="btn" type="submit" disabled={busy}>{busy ? 'Saxlanılır…' : 'Şifrəni yenilə'}</button></div>
    </form>
  )
}

/** Asks before deleting. The browser may send the close event late, so the buttons call `onClose` themselves. */
function DeleteUser({ user, onClose, onDeleted }: { user: UserDto; onClose: () => void; onDeleted: (message: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { busy, save, messages } = useSave()
  useEffect(() => { if (!dialog.current!.open) dialog.current!.showModal() }, [])
  const close = () => {
    dialog.current!.close()
    onClose()
  }
  const remove = () => save(async () => {
    onDeleted((await api<Result>('DELETE', `/users/${user.id}`)).message)
    close()
  })
  return (
    <dialog className="dialog user-delete" ref={dialog} aria-labelledby="user-delete-title" onClose={onClose}>
      <h2 id="user-delete-title">{user.fullName} silinsin?</h2>
      <p>Hesab və modul icazələri silinəcək. Bunu geri qaytarmaq olmur. Girişi müvəqqəti bağlamaq üçün istifadəçini deaktiv edin.</p>
      {messages}
      <div className="form-actions">
        <button className="btn btn-ghost" type="button" autoFocus onClick={close}>Ləğv et</button>
        <button className="btn btn-danger" type="button" disabled={busy} onClick={() => void remove()}>{busy ? 'Silinir…' : 'Sil'}</button>
      </div>
    </dialog>
  )
}
