import { expect, test } from '@playwright/test'

test('explains how to set up the macOS desktop app', async ({ page }) => {
  await page.goto('/#/')
  await expect(page.getByText('Build the unsigned desktop app from source. There is no downloadable installer yet.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'View desktop setup' })).toHaveAttribute(
    'href',
    'https://github.com/devrei/editorial-planner#macos-desktop-version',
  )
})

test('edits, saves, approves, and schedules a draft across reloads', async ({ page }) => {
  const title = 'A saved editorial draft'
  await page.goto('/#/app/review')
  await page.getByLabel('Article title', { exact: true }).fill(title)
  await page.getByRole('textbox', { name: 'Article body' }).fill('A revised article body.')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Saved in this browser.')).toBeVisible()

  await page.reload()
  await expect(page.getByLabel('Article title', { exact: true })).toHaveValue(title)
  await expect(page.getByRole('textbox', { name: 'Article body' })).toContainText('A revised article body.')
  await page.getByRole('button', { name: 'Approve for schedule' }).click()
  await expect(page.locator('.review-heading .status-pill')).toHaveText('approved')

  await page.getByRole('link', { name: 'Schedule' }).click()
  const row = page.locator('.schedule-item').filter({ has: page.getByRole('heading', { name: title }) })
  const selectedDate = await row.getByLabel(`Schedule date for ${title}`).inputValue()
  expect(selectedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  await row.getByRole('button', { name: 'Schedule draft' }).click()
  await expect(page.getByRole('status')).toContainText(`Scheduled “${title}”`)

  await page.reload()
  const scheduledRow = page.locator('.schedule-item').filter({ has: page.getByRole('heading', { name: title }) })
  await expect(scheduledRow.getByLabel(`Schedule date for ${title}`)).toHaveValue(selectedDate)
  await expect(scheduledRow.locator('.status-pill')).toHaveText('scheduled')
})

test('prevents typing beyond the article character limit', async ({ page }) => {
  await page.goto('/#/app/review')
  const editor = page.getByRole('textbox', { name: 'Article body' })
  await editor.click()
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.insertText('a'.repeat(2000))
  await expect(page.getByText('Article body: 2000 / 2000 characters')).toBeVisible()
  await page.keyboard.insertText('b')
  await expect(page.getByText('Article body is limited to 2000 characters; extra input was not added.')).toBeVisible()
  await expect(editor).toHaveText('a'.repeat(2000))
})

test('describes the local-only Ollama address restriction', async ({ page }) => {
  await page.goto('/#/faq')
  await page.getByText('Does the AI run in the cloud?').click()
  await expect(page.getByText('Draft generation and translation previews use the Ollama server configured in Settings. The app accepts only HTTP loopback addresses on this computer and does not provide a hosted AI service.')).toBeVisible()
  await page.getByRole('link', { name: 'Technology' }).click()
  await expect(page.getByText('AI requests go to the Ollama server configured in Settings. Only HTTP loopback addresses on this computer are accepted. The app does not provide a hosted AI service or publish automatically.')).toBeVisible()
})
