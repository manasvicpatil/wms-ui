import { expect, request, test } from '@playwright/test'
import { API_BASE_URL, apiAs, cleanupTestPallets, freeLocations, loadViaApi, loginUI, uid, warehouse } from './helpers'

test('auditor dashboard matches live state and shows 7 days of history', async ({ page }) => {
  const api = await apiAs('auditor')
  const state = await warehouse(api)
  await loginUI(page, 'auditor')
  await page.getByRole('tab', { name: 'Dashboard' }).click()

  await expect(page.getByTestId('stat-occupied')).toHaveText(String(state.summary.occupied))
  await expect(page.getByTestId('stat-free')).toHaveText(String(state.summary.free))
  await expect(page.getByTestId('stat-on-hold')).toHaveText(String(state.summary.on_hold))
  await expect(page.getByTestId('history-chart')).toBeVisible()
  const rows = page.getByTestId('history-table').locator('tbody tr')
  await expect(rows).toHaveCount(7)
  // Today's row is live and equals the current occupancy.
  await expect(rows.last()).toContainText('live')
  await expect(rows.last().locator('td').nth(1)).toHaveText(String(state.summary.occupied))
  await expect(page.getByTestId('history-definition')).toContainText('end of that day')

  // Week pager: "next" is disabled on the current week; previous loads the week before, next returns.
  const range = page.getByTestId('history-range')
  await expect(range).toContainText('this week')
  await expect(page.getByRole('button', { name: 'Next week' })).toBeDisabled()
  await page.getByRole('button', { name: 'Previous week' }).click()
  await expect(range).not.toContainText('this week')
  await expect(page.locator('[data-testid^="history-bar-"]')).toHaveCount(7)
  await expect(rows.last()).not.toContainText('live')
  await page.getByRole('button', { name: 'Next week' }).click()
  await expect(range).toContainText('this week')
  await expect(page.getByTestId('inventory-table').locator('tbody tr')).toHaveCount(Math.max(state.summary.occupied, 1))
  await api.dispose()
})

test('auditor filters the movement log and pallet inventory', async ({ page }) => {
  const techApi = await apiAs('technician')
  const [code] = await freeLocations(techApi)
  const pallet = await loadViaApi(techApi, code)
  await loginUI(page, 'auditor')
  await page.goto('/dashboard')
  const log = page.getByTestId('movement-log')

  // Search by pallet number: exactly the one load we just made.
  await log.getByLabel('Search pallet, product or barcode').fill(pallet.pallet_number)
  await expect(log.getByTestId('movement-table').locator('tbody tr')).toHaveCount(1)
  await expect(log.getByTestId('movement-table')).toContainText(`A1 → ${code}`)

  // Type filter: only unloads remain, then clear restores everything.
  await log.getByRole('button', { name: 'Clear filters' }).click()
  await log.getByLabel('Type').click()
  await page.getByRole('option', { name: 'Unloads' }).click()
  const rows = log.getByTestId('movement-table').locator('tbody tr')
  await expect(rows.first()).toContainText('Unload')
  for (const text of await rows.allTextContents()) expect(text).toContain('Unload')

  // Date range in the past returns nothing.
  await log.getByLabel('From').fill('2001-01-01')
  await log.getByLabel('To').fill('2001-01-02')
  await expect(log).toContainText('No movements match these filters.')

  // Inventory search by product name.
  const inv = page.getByTestId('inventory')
  await inv.getByLabel('Search pallet, barcode or product').fill(pallet.pallet_number)
  await expect(inv.getByTestId('inventory-table').locator('tbody tr')).toHaveCount(1)
  await expect(inv.getByTestId('inventory-table')).toContainText('E2E Test Goods')

  await cleanupTestPallets(techApi)
  await techApi.dispose()
})

test('user edits their own profile name and picture', async ({ page }) => {
  await loginUI(page, 'auditor')
  await page.getByTestId('current-user').click()
  await page.getByRole('menuitem', { name: 'Profile & security' }).click()
  await expect(page).toHaveURL(/\/profile$/)

  const first = `Ada${uid().slice(-4)}`
  await page.getByLabel('First name').fill(first)
  await page.getByLabel('Last name').fill('Lovelace')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('toast')).toHaveText('Profile saved.')
  await expect(page.getByTestId('profile-display-name')).toHaveText(`${first} Lovelace`)
  await expect(page.getByTestId('current-user')).toContainText(`${first} Lovelace`)

  // 1x1 PNG upload is resized in the browser and stored by the API.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  await page.getByTestId('avatar-input').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByTestId('toast')).toHaveText('Profile picture updated.')
  const api = await apiAs('auditor')
  const me = await (await api.get('/api/auth/me/')).json()
  expect(me.avatar).toMatch(/^data:image\/jpeg;base64,/)

  // Wrong current password is rejected.
  await page.getByLabel('Current password').fill('not-my-password-123')
  await page.getByLabel('New password', { exact: true }).fill('Another-Strong-Pass-77')
  await page.getByLabel('Confirm new password').fill('Another-Strong-Pass-77')
  await page.getByRole('button', { name: 'Update password' }).click()
  await expect(page.getByTestId('password-error')).toContainText('Current password is incorrect.')

  // Restore the demo profile.
  await api.patch('/api/auth/me/', { data: { first_name: '', last_name: '', avatar: '' } })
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
