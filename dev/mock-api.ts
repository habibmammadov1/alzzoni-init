import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

// Dev-only stand-in for the backend. It is never part of the production build.
// It follows the same rules, so that the screens can be tried without the real database.
const PASSWORD = 'test1234'
const ROLES: Record<number, string> = { 1: 'USER', 2: 'ADMIN', 3: 'SUPER ADMIN' }
const MODULES = [
  'planning|Planlaşdırma və BOM', 'mrp|MRP hesablaması', 'procurement|Satınalma', 'warehouse|Anbar', 'workshops|Sexlər və istehsal',
  'approval|İstehsal təsdiqi', 'reports|Panel və hesabatlar', 'settings|Sorğu kitabçaları', 'orders|Sifarişlər', 'customers|Müştərilər',
  'recipes|Reseptlər', 'materials|Material kartları', 'users|İstifadəçilər',
].map((line, i) => ({ moduleId: i + 1, moduleCode: line.split('|')[0], moduleName: line.split('|')[1] }))

type MockUser = { id: number; username: string; password: string; fullName: string; phone: string | null; email: string | null; roleId: number; active: boolean; modules: number[] }
const users: MockUser[] = [
  { id: 1, username: 'admin', password: PASSWORD, fullName: 'Valeh Ağayev', phone: null, email: null, roleId: 3, active: true, modules: [] },
  { id: 7, username: 'satinalma', password: PASSWORD, fullName: 'Səbinə Abbasova', phone: '+994 50 000 00 05', email: 'sabina@alzoni.example', roleId: 2, active: true, modules: [3] },
  { id: 8, username: 'anbar', password: PASSWORD, fullName: 'Vüqar İsmayılov', phone: '+994 50 000 00 06', email: 'vuqar@alzoni.example', roleId: 1, active: true, modules: [4] },
]
const sessions = new Map<string, number>()
const show = ({ password: _password, modules: _modules, ...user }: MockUser) => ({ ...user, roleName: ROLES[user.roleId] })

class Refused extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
const check = (ok: unknown, status: number, message: string) => { if (!ok) throw new Refused(status, message) }

function send(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(body === undefined ? undefined : JSON.stringify(body))
}

async function readJson(req: IncomingMessage) {
  let text = ''
  for await (const chunk of req) text += chunk
  return JSON.parse(text || '{}')
}

/** Everything that needs a session. */
function answer(method: string, path: string, body: any, me: MockUser): [status: number, body: unknown] {
  const ok = (message: string, more = {}): [number, unknown] => [200, { success: true, message, ...more }]
  if (path === '/auth/me') return [200, { success: true, ...show(me) }]
  check(me.roleId > 1, 403, 'Bu əməliyyatı yerinə yetirmək üçün icazəniz yoxdur.')
  if (path === '/modules') return [200, MODULES]

  const [, idText, part] = /^\/users(?:\/(\d+)(?:\/([a-z-]+))?)?$/.exec(path) ?? []
  check(path.startsWith('/users'), 404, 'Bu API hələ yoxdur.')
  const fields = () => {
    check(!users.some((u) => u.username === body.username && u.id !== Number(idText)), 409, 'Bu istifadəçi adı artıq mövcuddur.')
    const { username, fullName, phone, email, roleId, active } = body
    return { username, fullName, phone, email, roleId, active }
  }
  if (!idText) {
    if (method === 'GET') return [200, users.map(show)]
    const user: MockUser = { ...fields(), id: Math.max(...users.map((u) => u.id)) + 1, password: body.password, modules: [] }
    users.push(user)
    return [201, { success: true, message: 'İstifadəçi əlavə olundu.', user: show(user) }]
  }

  const user = users.find((u) => u.id === Number(idText))!
  check(user, 404, 'İstifadəçi tapılmadı.')
  switch (`${method} ${part ?? ''}`) {
    case 'GET ':
      return [200, show(user)]
    case 'PUT ':
      Object.assign(user, fields())
      return ok('İstifadəçi məlumatları yeniləndi.', { user: show(user) })
    case 'DELETE ':
      check(me.roleId === 3, 403, 'Bu əməliyyatı yerinə yetirmək üçün icazəniz yoxdur.')
      check(user.roleId !== 3, 409, 'SUPER ADMIN hesabını silmək olmaz.')
      users.splice(users.indexOf(user), 1)
      return ok('İstifadəçi silindi.', { user: show(user) })
    case 'GET permissions':
      return [200, MODULES.filter((m) => user.roleId === 3 || user.modules.includes(m.moduleId))]
    case 'PUT permissions':
      check(me.roleId === 3, 403, 'Bu əməliyyatı yerinə yetirmək üçün icazəniz yoxdur.')
      user.modules = body.moduleIds
      return ok('İcazələr yadda saxlanıldı.')
    case 'PUT reset-password':
      check(user.roleId < me.roleId, 403, 'Bu əməliyyatı yerinə yetirmək üçün icazəniz yoxdur.')
      user.password = body.newPassword
      return ok('İstifadəçinin şifrəsi uğurla sıfırlandı.')
  }
  throw new Refused(404, 'Bu API hələ yoxdur.')
}

export function mockApi(): Plugin {
  return {
    name: 'mock-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res) => {
        const sid = /(?:^|; )SESSION=([^;]+)/.exec(req.headers.cookie ?? '')?.[1] ?? ''
        try {
          switch (`${req.method} ${req.url}`) {
            case 'GET /auth/csrf':
              return send(res, 200, { headerName: 'X-XSRF-TOKEN', token: 'mock' })
            case 'POST /auth/login': {
              const { username, password } = await readJson(req)
              const found = users.find((u) => u.username === username && u.password === password && u.active)
              check(found, 401, 'İstifadəçi adı və ya şifrə yanlışdır.')
              const id = randomUUID()
              sessions.set(id, found!.id)
              res.setHeader('Set-Cookie', `SESSION=${id}; HttpOnly; SameSite=Lax; Path=/`)
              return send(res, 200, { success: true, ...show(found!) })
            }
            case 'POST /auth/logout':
              sessions.delete(sid)
              res.setHeader('Set-Cookie', 'SESSION=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0')
              return send(res, 204)
          }
          const me = users.find((u) => u.id === sessions.get(sid))
          check(me, 401, 'Sistemə daxil olun.')
          const [status, body] = answer(req.method!, req.url!, await readJson(req), me!)
          send(res, status, body)
        } catch (e) {
          send(res, e instanceof Refused ? e.status : 500, { success: false, message: (e as Error).message })
        }
      })
    },
  }
}
