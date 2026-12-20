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
      for (const path of ['/marketplace', '/auth/sign-in', '/auth/sign-up', '/worker/register', '/worker', '/faq', '/help', '/privacy', '/terms', '/contact']) {
        await page.goto(origin + path)
        await page.waitForLoadState('networkidle')
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${path} overflow at ${width}px`)
      }
      await page.goto(origin+'/worker/register')
      await page.getByLabel('Full name').fill('QA Worker')
      await page.getByLabel('Mobile number').fill('03001234567')
      await page.getByRole('button',{name:'Continue'}).click()
      await page.getByRole('button',{name:'Continue'}).click()
      await page.getByRole('button',{name:/CNIC verification/}).click()
      await page.getByRole('dialog').getByText(/Available in the next update/).waitFor()
      await page.getByRole('button',{name:'Got it'}).click()
      await page.getByRole('button',{name:/Police clearance/}).click()
      await page.getByRole('dialog').getByText(/Available in the next update/).waitFor()
      await page.getByRole('button',{name:'Got it'}).click()
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'registration overflow')
      await page.evaluate(()=>localStorage.setItem('roziroti.session.userId','usr-cust-ayesha'))
      await page.goto(origin+'/settings')
      await page.getByLabel('Full name').fill('Updated Customer')
      await page.getByRole('button',{name:'Save changes'}).click()
      await page.getByRole('status').filter({hasText:'Changes saved.'}).waitFor()
      await page.reload()
      assert.equal(await page.getByLabel('Full name').inputValue(),'Updated Customer')
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'settings overflow')
      await page.evaluate(()=>localStorage.setItem('roziroti.session.userId','usr-wrk-tariq'))
      await page.goto(origin+'/worker/profile')
      await page.getByRole('button',{name:'Shop location',exact:true}).click()
      await page.getByLabel('Shop address (optional)').fill('Test shop, Rahim Yar Khan')
      await page.getByRole('button',{name:'Use current shop location'}).click()
      await page.getByText('Location pin selected').waitFor()
      assert.match(await page.getByRole('link',{name:'Check on map'}).getAttribute('href'),/28.42%2C70.3/)
      await page.getByRole('button',{name:'Save & continue'}).click()
      await page.getByRole('heading',{name:'Show your work.'}).waitFor()
      await page.reload()
      await page.getByRole('button',{name:'Shop location',exact:true}).click()
      assert.equal(await page.getByLabel('Shop address (optional)').inputValue(),'Test shop, Rahim Yar Khan')
      await page.getByText('Location pin selected').waitFor()
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'worker profile overflow')
      assert.deepEqual(errors, [])
      console.log(`PASS ${width}px: opening, GPS, Urdu/English, marketplace, auth, worker registration, settings persistence and shop GPS persistence`)
    } finally { await context.close() }
  }
} finally {
  await browser?.close()
  vite.kill()
}
