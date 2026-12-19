import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'

const port = 4176
const origin = `http://127.0.0.1:${port}`
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  stdio: 'inherit',
  // This test intentionally exercises the labeled local demo, never a live database.
  env: { ...process.env, VITE_ROZIROTI_DEMO: '1', VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
})
let browser
try {
  let ready = false
  for (let tries = 0; tries < 60; tries++) {
    if (vite.exitCode !== null) throw new Error('Dev server exited')
    try { if ((await fetch(origin)).ok) { ready = true; break } } catch { /* wait for startup */ }
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  assert.equal(ready, true, 'Dev server must start')
  browser = await chromium.launch({
    headless: true,
    ...(process.env.RR_CHROMIUM_PATH ? { executablePath: process.env.RR_CHROMIUM_PATH } : {}),
  })
  for (const width of [360, 390, 768, 1440, 1920]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 768 ? 844 : 900 },
      geolocation: { latitude: 28.42, longitude: 70.30, accuracy: 50 },
      permissions: ['geolocation'],
    })
    try {
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(origin)
      await page.waitForFunction(() => document.documentElement.getAttribute('data-intro-ready') === 'done', null, { timeout: 10000 })
      assert.equal(await page.evaluate(() => scrollY), 0)
      await page.locator('#home-location-btn').scrollIntoViewIfNeeded()
      await page.locator('#home-location-btn').click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Use my current location' }).click()
      await dialog.getByText(/Approximate supported location detected/).waitFor()
      await dialog.getByRole('button', { name: 'All areas in Rahim Yar Khan' }).click()
      await page.getByRole('button', { name: 'Switch to Urdu' }).click()
      assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await page.getByRole('button', { name: 'Switch to English' }).click()
      assert.equal(await page.locator('html').getAttribute('dir'), 'ltr')
      for (const path of ['/marketplace', '/auth/sign-in', '/worker/register', '/worker']) {
        await page.goto(origin + path)
        await page.waitForLoadState('networkidle')
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${path} overflow at ${width}px`)
      }
      assert.deepEqual(errors, [])
      console.log(`PASS ${width}px: opening, GPS, Urdu/English, marketplace, auth, worker registration and landing`)
    } finally { await context.close() }
  }
} finally {
  await browser?.close()
  vite.kill()
}
