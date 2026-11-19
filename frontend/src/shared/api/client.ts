export interface User { id: number; name: string; email: string }
interface TokenResponse { access_token: string; user: User }
export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}
let accessToken: string | null = null
let revision = 0
let refreshing: Promise<User | null> | null = null
const listeners = new Set<(user: User | null) => void>()
export function subscribeAuth(listener: (user: User | null) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
function publish(data: TokenResponse | null) {
  accessToken = data?.access_token ?? null
  listeners.forEach((listener) => listener(data?.user ?? null))
}
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('X-BookSwap-Request', '1')
  if (options.body) headers.set('Content-Type', 'application/json')
  const response = await fetch(`/api${path}`, { ...options, headers, credentials: 'same-origin' })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const fields = body.errors?.map((item: { message: string }) => item.message).join(' ')
    throw new ApiError(fields || body.detail || 'Не удалось выполнить запрос.', response.status)
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}
export function refreshSession(): Promise<User | null> {
  if (!refreshing) {
    const started = revision
    refreshing = request<TokenResponse>('/auth/refresh', { method: 'POST' })
      .then((data) => { if (started === revision) publish(data); return started === revision ? data.user : null })
      .catch((error: unknown) => {
        if (started === revision) publish(null)
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }).finally(() => { refreshing = null })
  }
  return refreshing
}
export async function authenticate(mode: 'login' | 'register', data: { email: string; password: string; name?: string }) {
  if (refreshing) await refreshing.catch(() => null)
  const result = await request<TokenResponse>(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(data) })
  revision++
  publish(result)
}
export async function logout() {
  // Дожидаемся ротации, чтобы отозвать актуальный refresh cookie.
  if (refreshing) await refreshing.catch(() => null)
  await request<void>('/auth/logout', { method: 'POST' })
  revision++
  publish(null)
}
export async function api<T>(path: string, options: RequestInit = {}, protectedRequest = false): Promise<T> {
  const send = () => {
    const headers = new Headers(options.headers)
    if (protectedRequest && accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    return request<T>(path, { ...options, headers })
  }
  const started = revision
  try { return await send() } catch (error) {
    if (!protectedRequest || !(error instanceof ApiError) || error.status !== 401 || started !== revision) throw error
    if (!await refreshSession()) throw error
    return send() // Только одна повторная попытка, без цикла обновлений.
  }
}
