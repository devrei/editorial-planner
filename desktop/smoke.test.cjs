const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const http = require('node:http')
const { once } = require('node:events')
const os = require('node:os')
const path = require('node:path')
const { _electron: electron, expect } = require('@playwright/test')

test('desktop opens, edits, detects conflicts, and creates Markdown articles', { timeout: 60000 }, async (t) => {
  const temp = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'editorial-planner-ui-')))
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
  const original = `# Existing\n\n${'Long article content. '.repeat(120)}\n`
  const file = path.join(folder, 'existing.md')
  await fs.writeFile(file, original)
  const root = path.join(__dirname, '..')
  const packaged = process.env.EDITORIAL_PLANNER_PACKAGED
  const launch = () => electron.launch({
    cwd: root,
    executablePath: packaged ? path.resolve(root, packaged) : undefined,
    args: [...(packaged ? [] : [path.join(root, 'desktop/main.cjs')]), `--user-data-dir=${profile}`],
  })
  app = await launch()
  assert.equal(await app.evaluate(({ app: instance }) => instance.getPath('userData')), profile)
  await app.evaluate(({ dialog }, selected) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selected] })
  }, folder)
  const page = await app.firstWindow()
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Choose folder' }).click()
  const editor = page.getByRole('textbox', { name: 'Markdown article' })
  await expect(editor).toHaveValue(original)
  await page.getByLabel('Summary', { exact: true }).fill('A summary')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Saved to your articles folder.')).toBeVisible()
  assert.equal(await fs.readFile(file, 'utf8'), original)

  await editor.fill('# My changes\n')
  await fs.writeFile(file, '# External changes\n')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('alert')).toContainText('changed outside')
  assert.equal(await fs.readFile(file, 'utf8'), '# External changes\n')
  await page.getByRole('button', { name: 'Reload articles' }).click()
  await expect(editor).toHaveValue('# External changes\n')

  await page.getByLabel('New article title').fill('Fresh article')
  await page.getByRole('button', { name: 'Create article' }).click()
  await expect(editor).toHaveValue('# Fresh article\n\n')
  assert.equal(await fs.readFile(path.join(folder, 'fresh-article.md'), 'utf8'), '# Fresh article\n\n')
  const rejected = await page.evaluate(async () => {
    try {
      await window.editorialDesktop.fetchOllama('test', 'https://example.com/api/tags', 'GET')
      return false
    } catch {
      return true
    }
  })
  assert.equal(rejected, true)
  const server = http.createServer((request, response) => {
    assert.equal(request.url, '/api/tags')
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end('{"models":[{"name":"local-test"}]}')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const port = server.address().port
    const response = await page.evaluate((port) => window.editorialDesktop.fetchOllama('local-test', `http://127.0.0.1:${port}/api/tags`, 'GET'), port)
    assert.equal(JSON.parse(response.body).models[0].name, 'local-test')
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
  await app.close()
  app = await launch()
  const reopened = await app.firstWindow()
  await expect(reopened.getByRole('textbox', { name: 'Markdown article' })).toBeVisible()
  await expect(reopened.getByRole('button', { name: /Fresh article/ })).toBeVisible()
})
