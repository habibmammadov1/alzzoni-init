import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import type { User } from '../src/auth'

// Dev-only stand-in for the backend. It is never part of the production build.
const PASSWORD = 'test1234'
const USERS: (User & { username: string })[] = [
  { id: 1, username: 'admin', name: 'Valeh Ağayev', role: 'Administrator' },
  { id: 7, username: 'satinalma', name: 'Səbinə Abbasova', role: 'Satınalma meneceri' },
  { id: 8, username: 'anbar', name: 'Vüqar İsmayılov', role: 'Anbardar' },
]
const sessions = new Map<string, User>()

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

export function mockApi(): Plugin {
  return {
    name: 'mock-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res) => {
        const sid = /(?:^|; )SESSION=([^;]+)/.exec(req.headers.cookie ?? '')?.[1] ?? ''
        switch (`${req.method} ${req.url}`) {
          case 'POST /auth/login': {
            const { username, password } = await readJson(req)
            const found = USERS.find((u) => u.username === username)
            if (!found || password !== PASSWORD) return send(res, 401, { message: 'İstifadəçi adı və ya şifrə yanlışdır.' })
            const user: User = { id: found.id, name: found.name, role: found.role }
            const id = randomUUID()
            sessions.set(id, user)
            res.setHeader('Set-Cookie', `SESSION=${id}; HttpOnly; SameSite=Lax; Path=/`)
            return send(res, 200, user)
          }
          case 'GET /auth/me': {
            const user = sessions.get(sid)
            return user ? send(res, 200, user) : send(res, 401, { message: 'Giriş edilməyib.' })
          }
          case 'POST /auth/logout':
            sessions.delete(sid)
            res.setHeader('Set-Cookie', 'SESSION=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0')
            return send(res, 204)
          default:
            return send(res, 404, { message: 'Bu API hələ yoxdur.' })
        }
      })
    },
  }
}
