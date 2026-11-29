import type {
  Dashboard,
  Hold,
  OccupancyHistory,
  LoadInput,
  Movement,
  MovementFilters,
  Pallet,
  PalletFilters,
  Role,
  Shuttle,
  User,
  WarehouseState,
} from './types'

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

function query(params: object): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') q.set(k, String(v).trim())
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

type WarehouseResult = { detail: string; warehouse: WarehouseState }

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login/', { method: 'POST', body: json({ username, password }) }),
  logout: () => request<void>('/api/auth/logout/', { method: 'POST' }),
  me: () => request<User>('/api/auth/me/'),
  updateMe: (patch: Partial<Pick<User, 'first_name' | 'last_name' | 'email' | 'avatar'>>) =>
    request<User>('/api/auth/me/', { method: 'PATCH', body: json(patch) }),
  changePassword: (current_password: string, new_password: string) =>
    request<{ detail: string }>('/api/auth/change-password/', {
      method: 'POST',
      body: json({ current_password, new_password }),
    }),
  logoutAll: () => request<void>('/api/auth/logout-all/', { method: 'POST' }),

  warehouse: () => request<WarehouseState>('/api/warehouse/'),
  pallets: (filters: PalletFilters = {}) => request<Pallet[]>(`/api/pallets/${query(filters)}`),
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
  movements: (filters: MovementFilters = {}) => request<Movement[]>(`/api/movements/${query(filters)}`),
  holds: (active = false) => request<Hold[]>(`/api/holds/${query({ active: active ? 'true' : '' })}`),
  placeHold: (code: string, reason: string) =>
    request<WarehouseResult & { hold: Hold }>(`/api/locations/${code}/hold/`, { method: 'POST', body: json({ reason }) }),
  releaseHold: (code: string) =>
    request<WarehouseResult & { hold: Hold }>(`/api/locations/${code}/hold/`, { method: 'DELETE' }),
  shuttle: () => request<Shuttle>('/api/shuttle/'),
  dashboard: () => request<Dashboard>('/api/dashboard/'),
  occupancyHistory: (end?: string) => request<OccupancyHistory>(`/api/occupancy-history/${query({ end })}`),

  users: () => request<User[]>('/api/users/'),
  createUser: (username: string, password: string, role: Exclude<Role, 'admin'>) =>
    request<User>('/api/users/', { method: 'POST', body: json({ username, password, role }) }),
  updateUser: (id: number, patch: { role?: Exclude<Role, 'admin'>; is_active?: boolean }) =>
    request<User>(`/api/users/${id}/`, { method: 'PATCH', body: json(patch) }),
  removeUser: (id: number) => request<User>(`/api/users/${id}/`, { method: 'DELETE' }),
  setPassword: (id: number, password: string) =>
    request<{ detail: string }>(`/api/users/${id}/set-password/`, { method: 'POST', body: json({ password }) }),
}
