const fs = require('node:fs/promises')
const { constants } = require('node:fs')
const path = require('node:path')
const { createHash, randomUUID } = require('node:crypto')

const metadataDirectory = '.editorial-planner'
const hash = (value) => createHash('sha256').update(value).digest('hex')

function assertFileName(name) {
  if (typeof name !== 'string' || name !== path.basename(name) || !name.toLowerCase().endsWith('.md') || name === '.md') {
    throw new Error('Invalid Markdown filename.')
  }
}

async function assertFolder(folder) {
  const stat = await fs.lstat(folder)
  if (!stat.isDirectory() || stat.isSymbolicLink() || await fs.realpath(folder) !== folder) {
    throw new Error('The selected folder is no longer available as a regular directory.')
  }
}

async function readFile(file) {
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const stat = await handle.stat()
    if (!stat.isFile()) throw new Error(`Not a regular file: ${path.basename(file)}`)
    const bytes = await handle.readFile()
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } finally {
    await handle.close()
  }
}

async function metadataPath(folder, name, create) {
  const dir = path.join(folder, metadataDirectory)
  try {
    if (create) await fs.mkdir(dir, { recursive: false })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  try {
    const stat = await fs.lstat(dir)
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('The planner metadata folder is not a regular directory.')
  } catch (error) {
    if (error.code === 'ENOENT' && !create) return null
    throw error
  }
  return path.join(dir, `${hash(name)}.md`)
}

function parseMetadata(text) {
  const result = Object.create(null)
  for (const line of text.split('\n')) {
    if (!line.startsWith('- ')) continue
    const match = /^- ([A-Za-z][A-Za-z0-9]*): (.*)$/.exec(line)
    if (!match || Object.hasOwn(result, match[1])) throw new Error('Invalid planner metadata.')
    result[match[1]] = JSON.parse(match[2])
  }
  if (result.version !== 1) {
    throw new Error('Unsupported or invalid planner metadata.')
  }
  delete result.version
  return result
}

function formatMetadata(draft) {
  return `# Editorial Planner metadata\n\n- version: 1\n${Object.entries(draft).filter(([, value]) => value !== undefined).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n')}\n`
}

async function readMetadata(folder, name) {
  const file = await metadataPath(folder, name, false)
  if (!file) return { value: null, revision: null }
  try {
    const text = await readFile(file)
    return { value: parseMetadata(text), revision: hash(text) }
  } catch (error) {
    if (error.code === 'ENOENT') return { value: null, revision: null }
    throw error
  }
}

async function readArticle(folder, name) {
  assertFileName(name)
  try {
    const content = await readFile(path.join(folder, name))
    const metadata = await readMetadata(folder, name)
    return { name, content, metadata: metadata.value, revision: hash(content), metadataRevision: metadata.revision }
  } catch (error) {
    throw new Error(`Could not read "${name}": ${error.message}`, { cause: error })
  }
}

async function listArticles(folder) {
  await assertFolder(folder)
  const entries = await fs.readdir(folder, { withFileTypes: true })
  const files = entries.filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.md'))
  return Promise.all(files.sort((a, b) => a.name.localeCompare(b.name)).map((entry) => readArticle(folder, entry.name)))
}

async function writeAtomic(file, value, mode = 0o600) {
  const temporary = path.join(path.dirname(file), `.editorial-planner-${randomUUID()}.tmp`)
  await fs.writeFile(temporary, value, { flag: 'wx', mode })
  try {
    await fs.chmod(temporary, mode)
    await fs.rename(temporary, file)
  } catch (error) {
    await fs.unlink(temporary)
    throw error
  }
}

async function saveArticle(folder, input) {
  await assertFolder(folder)
  if (!input || typeof input !== 'object' || typeof input.content !== 'string' || !input.metadata || typeof input.metadata !== 'object' || Array.isArray(input.metadata)) {
    throw new Error('Invalid article data.')
  }
  const { name, content, metadata, revision, metadataRevision } = input
  assertFileName(name)
  const articlePath = path.join(folder, name)
  const sidecar = await metadataPath(folder, name, true)
  const metadataText = formatMetadata(metadata)
  if (revision === null && metadataRevision === null) {
    await fs.writeFile(articlePath, content, { flag: 'wx', mode: 0o600 })
    try {
      await fs.writeFile(sidecar, metadataText, { flag: 'wx', mode: 0o600 })
    } catch (error) {
      throw new Error(`The article was created, but its metadata could not be saved. Reload the library before retrying. ${error.message}`)
    }
  } else {
    const current = await readArticle(folder, name)
    if (current.revision !== revision || current.metadataRevision !== metadataRevision) {
      throw new Error('This article or its metadata changed outside the planner. Reload before saving to avoid overwriting those changes.')
    }
    if (current.content !== content) {
      const stat = await fs.lstat(articlePath)
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('The article is no longer a regular file.')
      await writeAtomic(articlePath, content, stat.mode & 0o777)
    }
    try {
      if (current.metadataRevision === null) {
        await fs.writeFile(sidecar, metadataText, { flag: 'wx', mode: 0o600 })
      } else {
        await writeAtomic(sidecar, metadataText)
      }
    } catch (error) {
      throw new Error(`The article may have been saved, but its metadata could not be saved. Reload the library before retrying. ${error.message}`)
    }
  }
  return readArticle(folder, name)
}

module.exports = { listArticles, saveArticle }
