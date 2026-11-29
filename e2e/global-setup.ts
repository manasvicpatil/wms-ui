import { request } from '@playwright/test'
import { API_BASE_URL, credentials } from './helpers'

/** Fail fast with a clear message if servers or credentials are missing. */
export default async function globalSetup() {
  for (const role of ['admin', 'auditor', 'technician'] as const) credentials(role)
  const ctx = await request.newContext({ baseURL: API_BASE_URL })
  const health = await ctx.get('/health/').catch(() => null)
  if (!health || !health.ok()) {
    throw new Error(`API is not ready at ${API_BASE_URL}/health/. Start the API (and run seed_demo) first.`)
  }
  await ctx.dispose()
}
