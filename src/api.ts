import type { Dashboard, LoadInput, Movement, Pallet, Role, Shuttle, User, WarehouseState } from './types'

declare const __API_BASE_URL__: string
export const API_BASE_URL: string = __API_BASE_URL__

const TOKEN_KEY = 'wms.token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable: session lasts for this page only */
  }
}

export class ApiError extends Error {
  status: number
  code: string
  fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, code = 'error', fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler = () => {}
export function setUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorized = handler
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body) headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.', 'network_error')
  }

  if (response.status === 204) return undefined as T
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    const data = (body ?? {}) as { detail?: string; code?: string; errors?: Record<string, string[]> }
    if (response.status === 401 && token && path !== '/api/auth/login/') onUnauthorized()
    throw new ApiError(
      response.status,
      data.detail || `Request failed (${response.status}).`,
      data.code,
      data.errors ?? {},
    )
  }
  return body as T
}

const json = (data: unknown) => JSON.stringify(data)

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login/', { method: 'POST', body: json({ username, password }) }),
  logout: () => request<void>('/api/auth/logout/', { method: 'POST' }),
  me: () => request<User>('/api/auth/me/'),

  warehouse: () => request<WarehouseState>('/api/warehouse/'),
  pallets: (status: 'in_stock' | 'unloaded', search = '') =>
    request<Pallet[]>(`/api/pallets/?status=${status}&search=${encodeURIComponent(search)}`),
  load: (input: LoadInput) =>
    request<{ detail: string; pallet: Pallet; warehouse: WarehouseState }>('/api/operations/load/', {
      method: 'POST',
      body: json(input),
    }),
  unload: (location: string, palletId: number) =>
    request<{ detail: string; pallet: Pallet; warehouse: WarehouseState }>('/api/operations/unload/', {
      method: 'POST',
      body: json({ location, pallet_id: palletId }),
    }),
  movements: (limit = 25) => request<Movement[]>(`/api/movements/?limit=${limit}`),
  shuttle: () => request<Shuttle>('/api/shuttle/'),
  dashboard: () => request<Dashboard>('/api/dashboard/'),

  users: () => request<User[]>('/api/users/'),
  createUser: (username: string, password: string, role: Exclude<Role, 'admin'>) =>
    request<User>('/api/users/', { method: 'POST', body: json({ username, password, role }) }),
  updateUser: (id: number, patch: { role?: Exclude<Role, 'admin'>; is_active?: boolean }) =>
    request<User>(`/api/users/${id}/`, { method: 'PATCH', body: json(patch) }),
  removeUser: (id: number) => request<User>(`/api/users/${id}/`, { method: 'DELETE' }),
  setPassword: (id: number, password: string) =>
    request<{ detail: string }>(`/api/users/${id}/set-password/`, { method: 'POST', body: json({ password }) }),
}
