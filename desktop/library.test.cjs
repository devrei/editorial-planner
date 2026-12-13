const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { listArticles, saveArticle } = require('./library.cjs')

async function library(t) {
  const folder = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'editorial-planner-test-')))
  t.after(() => fs.rm(folder, { recursive: true, force: true }))
  return folder
}

test('existing Markdown stays untouched when saving metadata, including BOM and CRLF', async (t) => {
  const folder = await library(t)
  const original = '\uFEFF# Existing\r\n\r\n| one | two |\r\n| --- | --- |\r\n| x | y |\r\n'
  await fs.writeFile(path.join(folder, 'existing.md'), original)
  const [article] = await listArticles(folder)
  assert.equal(article.content, original)
  const saved = await saveArticle(folder, { ...article, metadata: { title: 'Existing', tags: ['test'] } })
  assert.equal(await fs.readFile(path.join(folder, 'existing.md'), 'utf8'), original)
  assert.deepEqual(saved.metadata.tags, ['test'])
  const [sidecar] = await fs.readdir(path.join(folder, '.editorial-planner'))
  const metadata = await fs.readFile(path.join(folder, '.editorial-planner', sidecar), 'utf8')
  assert.match(metadata, /^# Editorial Planner metadata\n/)
  assert.match(metadata, /- title: "Existing"/)
  assert.doesNotMatch(original, /^---/)
})

test('creating a filename collision never replaces an existing article', async (t) => {
  const folder = await library(t)
  await fs.writeFile(path.join(folder, 'existing.md'), 'keep this')
  await assert.rejects(saveArticle(folder, {
    name: 'existing.md', content: 'replacement', metadata: {}, revision: null, metadataRevision: null,
  }), { code: 'EEXIST' })
  assert.equal(await fs.readFile(path.join(folder, 'existing.md'), 'utf8'), 'keep this')
})

test('external changes to an article or metadata cause a conflict', async (t) => {
  const folder = await library(t)
  let saved = await saveArticle(folder, {
    name: 'draft.md', content: 'original', metadata: { title: 'Draft' }, revision: null, metadataRevision: null,
  })
  await fs.writeFile(path.join(folder, 'draft.md'), 'external')
  await assert.rejects(saveArticle(folder, { ...saved, content: 'my edit' }), /changed outside/)
  assert.equal(await fs.readFile(path.join(folder, 'draft.md'), 'utf8'), 'external')
  ;[saved] = await listArticles(folder)
  const [sidecar] = await fs.readdir(path.join(folder, '.editorial-planner'))
  await fs.appendFile(path.join(folder, '.editorial-planner', sidecar), '\n')
  await assert.rejects(saveArticle(folder, { ...saved, content: 'my edit' }), /changed outside/)
  assert.equal(await fs.readFile(path.join(folder, 'draft.md'), 'utf8'), 'external')
})

test('editing an existing article preserves its permissions', async (t) => {
  const folder = await library(t)
  const file = path.join(folder, 'draft.md')
  await fs.writeFile(file, 'original')
  await fs.chmod(file, 0o644)
  const [article] = await listArticles(folder)
  await saveArticle(folder, { ...article, content: 'edited', metadata: { title: 'Draft' } })
  assert.equal((await fs.stat(file)).mode & 0o777, 0o644)
  assert.equal(await fs.readFile(file, 'utf8'), 'edited')
})

test('refuses traversal and symlinked metadata', async (t) => {
  const folder = await library(t)
  await assert.rejects(saveArticle(folder, {
    name: '../outside.md', content: '', metadata: {}, revision: null, metadataRevision: null,
  }), /Invalid Markdown filename/)
  const target = await library(t)
  await fs.symlink(target, path.join(folder, '.editorial-planner'))
  await assert.rejects(saveArticle(folder, {
    name: 'draft.md', content: '', metadata: {}, revision: null, metadataRevision: null,
  }), /not a regular directory/)
  assert.deepEqual(await fs.readdir(target), [])
})

test('rejects invalid UTF-8 rather than corrupting an existing article', async (t) => {
  const folder = await library(t)
  await fs.writeFile(path.join(folder, 'invalid.md'), Buffer.from([0xff]))
  await assert.rejects(listArticles(folder), /encoded data/)
  assert.deepEqual(await fs.readFile(path.join(folder, 'invalid.md')), Buffer.from([0xff]))
})
