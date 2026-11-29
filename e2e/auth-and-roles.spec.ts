import { expect, request, test } from '@playwright/test'
import { API_BASE_URL, apiAs, credentials, freeLocations, loginUI } from './helpers'

test.describe('Authentication and role-based access', () => {
  test('rejects a wrong password and keeps the user on the login page', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/login$/)
    await page.getByLabel('Username').fill(credentials('technician').username)
    await page.getByLabel('Password').fill('definitely-not-the-password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByTestId('login-error')).toHaveText('Invalid username or password.')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('navigation reflects each role', async ({ browser }) => {
    const expected = {
      admin: ['Warehouse map', 'Shuttle', 'Dashboard', 'Users'],
      auditor: ['Warehouse map', 'Shuttle', 'Dashboard'],
      technician: ['Warehouse map', 'Shuttle'],
    } as const
    for (const role of ['admin', 'auditor', 'technician'] as const) {
      const context = await browser.newContext()
      const page = await context.newPage()
      await loginUI(page, role)
      const tabs = page.getByRole('tablist', { name: 'Main navigation' })
      await expect(tabs.getByRole('tab')).toHaveText([...expected[role]])
      const loadButton = page.getByRole('button', { name: 'Load pallet' })
      if (role === 'auditor') await expect(loadButton).toHaveCount(0)
      else await expect(loadButton).toBeVisible()
      await context.close()
    }
  })

  test('auditor is blocked from admin pages in the UI and from stock changes in the API', async ({ page }) => {
    await loginUI(page, 'auditor')
    await page.goto('/users')
    await expect(page.getByTestId('forbidden')).toBeVisible()

    // Backend enforcement, independent of the UI.
    const auditorApi = await apiAs('auditor')
    const techApi = await apiAs('technician')
    const [free] = await freeLocations(techApi)
    const load = await auditorApi.post('/api/operations/load/', {
      data: { pallet_number: 'E2E-FORBIDDEN', barcode: '12345678', product_name: 'Nope', quantity: 1, location: free },
    })
    expect(load.status()).toBe(403)
    expect((await auditorApi.get('/api/users/')).status()).toBe(403)
    const state = await (await auditorApi.get('/api/warehouse/')).json()
    expect(state.locations.find((l: { code: string }) => l.code === free).occupied).toBe(false)
    await auditorApi.dispose()
    await techApi.dispose()
  })

  test('technician cannot open the dashboard (UI and API)', async ({ page }) => {
    await loginUI(page, 'technician')
    await page.goto('/dashboard')
    await expect(page.getByTestId('forbidden')).toBeVisible()
    const techApi = await apiAs('technician')
    expect((await techApi.get('/api/dashboard/')).status()).toBe(403)
    await techApi.dispose()
  })

  test('unauthenticated API calls are rejected', async () => {
    const anon = await request.newContext({ baseURL: API_BASE_URL })
    expect((await anon.get('/api/warehouse/')).status()).toBe(401)
    expect((await anon.get('/health/')).status()).toBe(200)
    await anon.dispose()
  })
})
