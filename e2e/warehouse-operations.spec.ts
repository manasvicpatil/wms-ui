import { expect, test, type APIRequestContext } from '@playwright/test'
import { apiAs, cleanupTestPallets, freeLocations, loadViaApi, loginUI, uid, warehouse } from './helpers'

let techApi: APIRequestContext

test.beforeAll(async () => {
  techApi = await apiAs('technician')
})
test.afterAll(async () => {
  await cleanupTestPallets(techApi)
  await techApi.dispose()
})

test.describe('Warehouse map', () => {
  test('shows the 5x5 floor, legend, A1 transfer point and consistent counts', async ({ page }) => {
    await loginUI(page, 'auditor')
    const map = page.getByTestId('warehouse-map')
    await expect(map.getByRole('gridcell')).toHaveCount(25)
    await expect(page.getByTestId('location-A1')).toHaveAttribute('data-state', 'transfer')
    await expect(page.getByTestId('location-A1')).toContainText('Transfer')
    await expect(page.getByTestId('legend')).toContainText('Free storage')
    await expect(page.getByTestId('legend')).toContainText('Occupied storage')

    const state = await warehouse(techApi)
    await expect(map.locator('[data-state="occupied"]')).toHaveCount(state.summary.occupied)
    await expect(map.locator('[data-state="free"]')).toHaveCount(state.summary.free)
    await expect(map.locator('[data-state="on_hold"]')).toHaveCount(state.summary.on_hold)
    await expect(page.getByTestId('legend')).toContainText('On hold')
    await expect(page.getByTestId('summary-occupied')).toHaveText(String(state.summary.occupied))
    // Text label, not only colour, conveys state.
    const firstOccupied = state.locations.find((l) => l.occupied)
    if (firstOccupied) await expect(page.getByTestId(`location-${firstOccupied.code}`)).toContainText('Occupied')
  })

  test('selecting an occupied location shows its pallet details', async ({ page }) => {
    const [code] = await freeLocations(techApi)
    const pallet = await loadViaApi(techApi, code)
    await loginUI(page, 'auditor')
    await page.getByTestId(`location-${code}`).click()
    const details = page.getByTestId('pallet-details')
    await expect(details).toContainText(pallet.pallet_number)
    await expect(details).toContainText('E2E Test Goods')
    await expect(details.locator('[data-field="Quantity"]')).toHaveText('7')
    // Auditor is read-only: no unload action.
    await expect(page.getByRole('button', { name: /Unload/ })).toHaveCount(0)
  })
})

test.describe('Load and unload (technician)', () => {
  test('loads a pallet through the dialog, then unloads it back to A1', async ({ page }) => {
    const [code] = await freeLocations(techApi)
    const palletNumber = `E2E-${uid()}`
    await loginUI(page, 'technician')
    const cell = page.getByTestId(`location-${code}`)
    await expect(cell).toHaveAttribute('data-state', 'free')
    const occupiedBefore = (await warehouse(techApi)).summary.occupied

    // Select the free cell and load into it.
    await cell.click()
    await page.getByRole('button', { name: `Load pallet to ${code}` }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Pallet number').fill(palletNumber)
    await dialog.getByLabel('Barcode').fill(`77${Date.now()}`)
    await dialog.getByLabel('Item / product name').fill('Playwright Widgets')
    await dialog.getByLabel('Quantity').fill('42')
    await dialog.getByRole('button', { name: 'Load pallet' }).click()

    await expect(page.getByTestId('toast')).toContainText(`Pallet ${palletNumber} loaded to ${code}`)
    await expect(dialog).toBeHidden()
    await expect(cell).toHaveAttribute('data-state', 'occupied')
    await expect(cell).toContainText(palletNumber)
    await expect(page.getByTestId('pallet-details')).toContainText('Playwright Widgets')

    // Persisted on the server, attributed to the technician.
    const after = await warehouse(techApi)
    expect(after.summary.occupied).toBe(occupiedBefore + 1)
    expect(after.locations.find((l) => l.code === code)?.pallet?.pallet_number).toBe(palletNumber)

    // Unload with confirmation.
    await page.getByRole('button', { name: 'Unload to A1' }).click()
    await expect(page.getByRole('dialog')).toContainText(palletNumber)
    await page.getByRole('button', { name: 'Confirm unload' }).click()
    await expect(page.getByTestId('toast')).toContainText(`unloaded from ${code} to A1`)
    await expect(cell).toHaveAttribute('data-state', 'free')
    expect((await warehouse(techApi)).summary.occupied).toBe(occupiedBefore)

    const shuttle = await (await techApi.get('/api/shuttle/')).json()
    expect(shuttle.last_task).toBe(`Unloaded ${palletNumber} ${code} → A1`)
  })

  test('client validation blocks bad input and server rejects a duplicate pallet', async ({ page }) => {
    const [occupiedCode, target] = await freeLocations(techApi, 2)
    const existing = await loadViaApi(techApi, occupiedCode)
    const before = (await warehouse(techApi)).summary.occupied
    await loginUI(page, 'technician')
    await page.getByRole('button', { name: 'Load pallet' }).click()
    const dialog = page.getByRole('dialog')

    // Invalid quantity and barcode: nothing is sent.
    await dialog.getByLabel('Pallet number').fill(`E2E-${uid()}`)
    await dialog.getByLabel('Barcode').fill('bad code!')
    await dialog.getByLabel('Item / product name').fill('Widgets')
    await dialog.getByLabel('Quantity').fill('0')
    await dialog.getByRole('button', { name: 'Load pallet' }).click()
    await expect(dialog.getByText('4-64 letters or digits, no spaces.')).toBeVisible()
    await expect(dialog.getByText('Whole number from 1 to 100,000.')).toBeVisible()
    await expect(dialog.getByText('Choose a free storage location.')).toBeVisible()

    // Fix fields but reuse a pallet number already in stock: server says no.
    await dialog.getByLabel('Pallet number').fill(existing.pallet_number)
    await dialog.getByLabel('Barcode').fill(`55${Date.now()}`)
    await dialog.getByLabel('Quantity').fill('3')
    await dialog.getByLabel('Destination location').click()
    await page.getByRole('option', { name: target, exact: true }).click()
    await dialog.getByRole('button', { name: 'Load pallet' }).click()
    await expect(page.getByTestId('load-error')).toHaveText(`Pallet ${existing.pallet_number} is already in the warehouse.`)
    await expect(dialog).toBeVisible()
    expect((await warehouse(techApi)).summary.occupied).toBe(before)
  })

  test('stale unload is refused when another session already changed the location', async ({ page }) => {
    const [code] = await freeLocations(techApi)
    const first = await loadViaApi(techApi, code)
    await loginUI(page, 'technician')
    await page.getByTestId(`location-${code}`).click()
    await page.getByRole('button', { name: 'Unload to A1' }).click()
    await expect(page.getByRole('dialog')).toContainText(first.pallet_number)

    // Meanwhile another session swaps the pallet in that location.
    await techApi.post('/api/operations/unload/', { data: { location: code, pallet_id: first.id } })
    const second = await loadViaApi(techApi, code)

    await page.getByRole('button', { name: 'Confirm unload' }).click()
    await expect(page.getByTestId('unload-error')).toContainText(`now holds a different pallet (${second.pallet_number})`)
    const state = await warehouse(techApi)
    expect(state.locations.find((l) => l.code === code)?.pallet?.pallet_number).toBe(second.pallet_number)
  })
})

test.describe('Location holds', () => {
  test('technician puts a free location on hold, it cannot be loaded, then releases it', async ({ page }) => {
    const [code] = await freeLocations(techApi)
    const reason = `E2E rack inspection ${uid()}`
    await loginUI(page, 'technician')
    const cell = page.getByTestId(`location-${code}`)
    await cell.click()
    await page.getByRole('button', { name: 'Put on hold' }).click()
    const dialog = page.getByRole('dialog')
    // Reason is required.
    await dialog.getByRole('button', { name: 'Confirm hold' }).click()
    await expect(page.getByTestId('hold-error')).toContainText('Enter a reason')
    await dialog.getByRole('textbox', { name: 'Reason' }).fill(reason)
    await dialog.getByRole('button', { name: 'Confirm hold' }).click()

    await expect(page.getByTestId('toast')).toContainText(`Location ${code} is on hold`)
    await expect(cell).toHaveAttribute('data-state', 'on_hold')
    await expect(cell).toContainText('On hold')
    await expect(page.getByTestId('hold-details')).toContainText(reason)
    await expect(page.getByRole('button', { name: `Load pallet to ${code}` })).toHaveCount(0)

    // Not offered as a destination, and the API refuses a direct load.
    await page.getByRole('button', { name: 'Load pallet', exact: true }).click()
    await page.getByRole('dialog').getByLabel('Destination location').click()
    await expect(page.getByRole('option', { name: code, exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
    const direct = await techApi.post('/api/operations/load/', {
      data: { pallet_number: `E2E-${uid()}`, barcode: `4${Date.now()}`, product_name: 'Nope', quantity: 1, location: code },
    })
    expect(direct.status()).toBe(409)
    expect((await direct.json()).code).toBe('location_on_hold')

    // Auditors can see the hold but cannot release it.
    const auditorApi = await apiAs('auditor')
    expect((await auditorApi.delete(`/api/locations/${code}/hold/`)).status()).toBe(403)
    await auditorApi.dispose()

    await page.getByRole('button', { name: 'Release hold' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Release hold' }).click()
    await expect(cell).toHaveAttribute('data-state', 'free')
    expect((await warehouse(techApi)).locations.find((l) => l.code === code)?.state).toBe('free')
  })
})

test('changes from another session appear on the map within five seconds', async ({ page }) => {
  const [code] = await freeLocations(techApi)
  await loginUI(page, 'auditor')
  const cell = page.getByTestId(`location-${code}`)
  await expect(cell).toHaveAttribute('data-state', 'free')

  const pallet = await loadViaApi(techApi, code)
  await expect(cell).toHaveAttribute('data-state', 'occupied', { timeout: 5_000 })
  await expect(cell).toContainText(pallet.pallet_number)

  await techApi.post('/api/operations/unload/', { data: { location: code, pallet_id: pallet.id } })
  await expect(cell).toHaveAttribute('data-state', 'free', { timeout: 5_000 })
})

test('map is usable on a phone-sized screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await loginUI(page, 'technician')
  // Whole grid fits the phone width: the far-right column is fully on screen once scrolled to.
  const e5 = page.getByTestId('location-E5')
  await e5.scrollIntoViewIfNeeded()
  await expect(e5).toBeInViewport({ ratio: 1 })
  await expect(page.getByTestId('location-A1')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  // Selecting a cell brings its details panel into view.
  await e5.click()
  await expect(page.getByTestId('location-panel')).toBeInViewport()
  await page.getByRole('button', { name: 'Load pallet', exact: true }).click()
  await expect(page.getByRole('dialog').getByLabel('Pallet number')).toBeVisible()
  await context.close()
})
