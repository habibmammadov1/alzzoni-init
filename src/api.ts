export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let onUnauthorized = () => {}
/** Called when any request finds that the session has ended. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

/** Answers a page may show at once while it asks again. Emptied when the signed-in user changes. */
export const cache = new Map<string, unknown>()

type Csrf = { headerName: string; token: string }
// One token serves many writes, so a write does not wait for an extra request.
let csrf: Promise<Csrf> | undefined

/** Login and logout replace the token, and nothing of the previous user may stay. */
function forgetSession() {
  csrf = undefined
  cache.clear()
}

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  // The backend refuses writes without a CSRF token.
  if (method !== 'GET') {
    csrf ??= api<Csrf>('GET', '/auth/csrf')
    try {
      const { headerName, token } = await csrf
      headers[headerName] = token
    } catch (e) {
      csrf = undefined
      throw e
    }
  }
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Serverlə əlaqə yoxdur. Bir az sonra yenidən cəhd edin.')
  }
  const data = await res.json().catch(() => undefined)
  if (!res.ok) {
    // The token can be replaced elsewhere, such as in another tab. The refused write did nothing, so it is safe to repeat.
    if (data?.code === 'CSRF_INVALID' && retry) {
      csrf = undefined
      return api<T>(method, path, body, false)
    }
    if (res.status === 401) {
      forgetSession()
      onUnauthorized()
    }
    throw new ApiError(res.status, data?.message ?? 'Gözlənilməz xəta baş verdi.')
  }
  // Some refusals arrive with status 200 and only say so in the body.
  if (data?.success === false) throw new ApiError(res.status, data.message ?? 'Gözlənilməz xəta baş verdi.')
  if (method === 'POST' && (path === '/auth/login' || path === '/auth/logout')) forgetSession()
  return data as T
}
