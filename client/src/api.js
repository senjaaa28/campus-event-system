// Pembungkus fetch untuk backend. Token JWT disimpan di localStorage.
const TOKEN_KEY = 'token'
const USER_KEY = 'user'

export function getSession() {
  const token = localStorage.getItem(TOKEN_KEY)
  const user = localStorage.getItem(USER_KEY)
  return token && user ? { token, user: JSON.parse(user) } : null
}

export function saveSession({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

// Error dari backend: status HTTP + pesan dari { error: "..." }. data berisi seluruh body
// error, misalnya data pemilik tiket pada 409 check-in.
export class ApiError extends Error {
  constructor(status, message, data = {}) {
    super(message)
    this.status = status
    this.data = data
  }
}

// Dipanggil saat token ditolak (401), misalnya karena kedaluwarsa.
let onUnauthorized = () => {}
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

export async function api(method, path, body) {
  const headers = {}
  const session = getSession()
  if (session) headers.Authorization = `Bearer ${session.token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && session) onUnauthorized()
    throw new ApiError(res.status, data.error || `Terjadi kesalahan (${res.status})`, data)
  }
  return data
}
