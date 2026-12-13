const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { _electron: electron, expect } = require('@playwright/test')

test('desktop connects to a real Ollama model', { timeout: 300000 }, async (t) => {
  const model = process.env.OLLAMA_TEST_MODEL
  assert.ok(model, 'Set OLLAMA_TEST_MODEL to an installed Ollama model.')
  const origin = process.env.OLLAMA_TEST_URL || 'http://127.0.0.1:11434'
  const temp = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'editorial-planner-ollama-')))
  let app
  t.after(async () => {
    try {
      if (app) await app.close()
    } finally {
      await fs.rm(temp, { recursive: true, force: true })
    }
  })
  const folder = path.join(temp, 'articles')
  const profile = path.join(temp, 'profile')
  await fs.mkdir(folder)
  await fs.mkdir(profile)
  const root = path.join(__dirname, '..')
  app = await electron.launch({
    cwd: root,
    args: [
      path.join(root, 'desktop/main.cjs'),
      `--user-data-dir=${profile}`,
      ...(process.platform === 'linux' && process.env.CI ? ['--no-sandbox'] : []),
    ],
  })
  await app.evaluate(({ dialog }, selected) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selected] })
  }, folder)
  const page = await app.firstWindow()
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Choose folder' }).click()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Ollama address').fill(origin)
  await page.getByRole('button', { name: 'Save model settings' }).click()
  await page.getByRole('button', { name: 'Refresh installed models' }).click()
  await expect(page.getByText(/^Found \d+ installed model\(s\)\.$/)).toBeVisible({ timeout: 20000 })
  const installed = await page.locator('#installed-ollama-models option').evaluateAll((options) => options.map((option) => option.value))
  assert.ok(installed.includes(model), `Ollama model "${model}" is not installed.`)

  const response = await page.evaluate(({ origin, model }) => window.editorialDesktop.fetchOllama(
    crypto.randomUUID(),
    `${origin}/api/chat`,
    'POST',
    JSON.stringify({
      model,
      messages: [{ role: 'user', content: 'Write one short greeting.' }],
      stream: false,
      think: false,
      options: { num_ctx: 1024, num_predict: 128, temperature: 0 },
    }),
  ), { origin, model })
  assert.equal(response.status, 200, response.body)
  const payload = JSON.parse(response.body)
  assert.ok(typeof payload.message?.content === 'string' && payload.message.content.trim(), 'Ollama returned no message content.')
})
