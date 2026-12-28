import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import type { UserResponse } from '../src/auth'

// Dev-only stand-in for the backend. It is never part of the production build.
const PASSWORD = 'test1234'
const USERS: UserResponse[] = [
  { id: 1, username: 'admin', fullName: 'Valeh Ağayev', roleName: 'Administrator' },
  { id: 7, username: 'satinalma', fullName: 'Səbinə Abbasova', roleName: 'Satınalma meneceri' },
  { id: 8, username: 'anbar', fullName: 'Vüqar İsmayılov', roleName: 'Anbardar' },
]
const sessions = new Map<string, UserResponse>()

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
            const id = randomUUID()
            sessions.set(id, found)
            res.setHeader('Set-Cookie', `SESSION=${id}; HttpOnly; SameSite=Lax; Path=/`)
            return send(res, 200, found)
          }
          case 'GET /auth/csrf':
            return send(res, 200, { headerName: 'X-XSRF-TOKEN', token: 'mock' })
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
