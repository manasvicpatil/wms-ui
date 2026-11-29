import { expect, request, type APIRequestContext, type Page } from '@playwright/test'

export type RoleName = 'admin' | 'auditor' | 'technician'

export const API_BASE_URL = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const ENV_NAMES: Record<RoleName, [string, string]> = {
  admin: ['EVAL_ADMIN_USERNAME', 'EVAL_ADMIN_PASSWORD'],
  auditor: ['EVAL_AUDITOR_USERNAME', 'EVAL_AUDITOR_PASSWORD'],
  technician: ['EVAL_TECHNICIAN_USERNAME', 'EVAL_TECHNICIAN_PASSWORD'],
}

/** Credentials always come from the environment; nothing is embedded. */
export function credentials(role: RoleName) {
  const [u, p] = ENV_NAMES[role]
  const username = process.env[u] || `demo_${role}`
  const password = process.env[p]
  if (!password) throw new Error(`${p} is not set. See README "Running the Playwright tests".`)
  return { username, password }
}

/** A short unique suffix so repeated runs never collide with earlier data. */
export function uid(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`.toUpperCase()
}

export async function loginUI(page: Page, role: RoleName) {
  const { username, password } = credentials(role)
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByTestId('current-user')).toContainText(username)
}

/** Authenticated API client for test setup, cleanup and backend assertions. */
export async function apiAs(role: RoleName): Promise<APIRequestContext> {
  const { username, password } = credentials(role)
  const anon = await request.newContext({ baseURL: API_BASE_URL })
  const res = await anon.post('/api/auth/login/', { data: { username, password } })
  expect(res.status(), `API login as ${role}`).toBe(200)
  const { token } = await res.json()
  await anon.dispose()
  return request.newContext({ baseURL: API_BASE_URL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } })
}

export interface ApiLocation {
  code: string
  kind: string
  state: 'transfer' | 'free' | 'occupied' | 'on_hold'
  occupied: boolean
  pallet: { id: number; pallet_number: string } | null
  hold: { reason: string } | null
}

export async function warehouse(api: APIRequestContext) {
  const res = await api.get('/api/warehouse/')
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { locations: ApiLocation[]; summary: { occupied: number; free: number; on_hold: number } }
}

/** Returns free storage codes; frees one (via API) if the warehouse is full. */
export async function freeLocations(api: APIRequestContext, needed = 1): Promise<string[]> {
  let state = await warehouse(api)
  let free = state.locations.filter((l) => l.state === 'free').map((l) => l.code)
  const occupied = state.locations.filter((l) => l.occupied)
  while (free.length < needed && occupied.length) {
    const loc = occupied.pop()!
    await api.post('/api/operations/unload/', { data: { location: loc.code } })
    state = await warehouse(api)
    free = state.locations.filter((l) => l.state === 'free').map((l) => l.code)
  }
  return free
}

export async function loadViaApi(api: APIRequestContext, location: string, palletNumber = `E2E-${uid()}`) {
  const res = await api.post('/api/operations/load/', {
    data: { pallet_number: palletNumber, barcode: `9${Date.now()}${Math.floor(Math.random() * 1000)}`, product_name: 'E2E Test Goods', quantity: 7, location },
  })
  expect(res.status(), await res.text()).toBe(201)
  return (await res.json()).pallet as { id: number; pallet_number: string; location: string }
}

/** Remove any pallets and holds created by tests (pallet numbers / reasons start with E2E). */
export async function cleanupTestPallets(api: APIRequestContext) {
  const state = await warehouse(api)
  for (const loc of state.locations) {
    if (loc.hold?.reason.startsWith('E2E')) await api.delete(`/api/locations/${loc.code}/hold/`)
    if (loc.pallet?.pallet_number.startsWith('E2E-')) {
      await api.post('/api/operations/unload/', { data: { location: loc.code, pallet_id: loc.pallet.id } })
    }
  }
}
