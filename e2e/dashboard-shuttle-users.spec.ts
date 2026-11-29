import { expect, request, test } from '@playwright/test'
import { API_BASE_URL, apiAs, loginUI, uid, warehouse } from './helpers'

test('auditor dashboard matches live state and shows 7 days of history', async ({ page }) => {
  const api = await apiAs('auditor')
  const state = await warehouse(api)
  await loginUI(page, 'auditor')
  await page.getByRole('tab', { name: 'Dashboard' }).click()

  await expect(page.getByTestId('stat-occupied')).toHaveText(String(state.summary.occupied))
  await expect(page.getByTestId('stat-free')).toHaveText(String(state.summary.free))
  await expect(page.getByTestId('history-chart')).toBeVisible()
  const rows = page.getByTestId('history-table').locator('tbody tr')
  await expect(rows).toHaveCount(7)
  // Today's row is live and equals the current occupancy.
  await expect(rows.last()).toContainText('live')
  await expect(rows.last().locator('td').nth(1)).toHaveText(String(state.summary.occupied))
  await expect(page.getByTestId('history-definition')).toContainText('end of that day')
  await expect(page.getByTestId('inventory-table').locator('tbody tr')).toHaveCount(Math.max(state.summary.occupied, 1))
  await api.dispose()
})

test('all roles can view shuttle status from the database', async ({ page }) => {
  await loginUI(page, 'technician')
  await page.getByRole('tab', { name: 'Shuttle' }).click()
  await expect(page.getByTestId('shuttle-id')).toHaveText('SHUTTLE-01')
  await expect(page.getByTestId('shuttle-battery')).toHaveText(/Battery \d{1,3}%/)
  await expect(page.getByTestId('shuttle-status')).toBeVisible()
})

test('admin creates a technician, who can sign in, then removes their access', async ({ page, browser }) => {
  const username = `e2e_tech_${uid().toLowerCase()}`
  const password = `Pw-${uid()}-${uid()}`
  await loginUI(page, 'admin')
  await page.getByRole('tab', { name: 'Users' }).click()

  // Weak password is rejected by the server.
  await page.getByRole('button', { name: 'Create user' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Username').fill(username)
  await dialog.getByLabel('Password').fill('short')
  await dialog.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByTestId('create-user-error')).toContainText('too short')

  await dialog.getByLabel('Password').fill(password)
  await dialog.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByTestId('toast')).toContainText(`Created technician ${username}`)
  await expect(page.getByTestId(`user-row-${username}`)).toContainText('Active')

  // New user signs in in a separate browser session and sees technician actions.
  const ctx = await browser.newContext()
  const other = await ctx.newPage()
  await other.goto('/login')
  await other.getByLabel('Username').fill(username)
  await other.getByLabel('Password').fill(password)
  await other.getByRole('button', { name: 'Sign in' }).click()
  await expect(other.getByTestId('current-user')).toContainText('Technician')
  await expect(other.getByRole('button', { name: 'Load pallet' })).toBeVisible()

  // Admin removes access.
  await page.getByTestId(`user-row-${username}`).getByRole('button', { name: 'Remove access' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Remove access' }).click()
  await expect(page.getByTestId(`user-row-${username}`)).toContainText('No access')

  // The open session is ended on its next request, and sign-in now fails.
  await expect(other).toHaveURL(/\/login$/, { timeout: 8_000 })
  const anon = await request.newContext({ baseURL: API_BASE_URL })
  const res = await anon.post('/api/auth/login/', { data: { username, password } })
  expect(res.status()).toBe(401)
  await anon.dispose()
  await ctx.close()
})
