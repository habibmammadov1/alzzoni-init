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

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  // The backend refuses writes without a CSRF token. Login and logout replace it, so each write asks for a fresh one.
  if (method !== 'GET') {
    const csrf = await api<{ headerName: string; token: string }>('GET', '/auth/csrf')
    headers[csrf.headerName] = csrf.token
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
    if (res.status === 401) onUnauthorized()
    throw new ApiError(res.status, data?.message ?? 'Gözlənilməz xəta baş verdi.')
  }
  // Some refusals arrive with status 200 and only say so in the body.
  if (data?.success === false) throw new ApiError(res.status, data.message ?? 'Gözlənilməz xəta baş verdi.')
  return data as T
}
