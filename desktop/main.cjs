const { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { listArticles, saveArticle } = require('./library.cjs')

protocol.registerSchemesAsPrivileged([{ scheme: 'planner', privileges: { standard: true, secure: true, supportFetchAPI: true } }])
const userDataArgument = process.argv.find((argument) => argument.startsWith('--user-data-dir='))
if (userDataArgument) {
  const userData = userDataArgument.slice('--user-data-dir='.length)
  if (!path.isAbsolute(userData)) throw new Error('The user-data directory must be an absolute path.')
  app.setPath('userData', userData)
}

let mainWindow
let folder = null
const requests = new Map()
const dist = path.join(__dirname, '..', 'dist')

function assertSender(event) {
  if (!mainWindow || event.sender !== mainWindow.webContents || !event.senderFrame.url.startsWith('planner://app/')) {
    throw new Error('Untrusted request.')
  }
}

function selectedFolder() {
  if (!folder) throw new Error('Choose an article folder first.')
  return folder
}

async function loadFolder() {
  try {
    const config = JSON.parse(await fs.readFile(path.join(app.getPath('userData'), 'library.json'), 'utf8'))
    if (typeof config.folder !== 'string' || !path.isAbsolute(config.folder)) throw new Error('Invalid saved folder.')
    folder = config.folder
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

async function chooseFolder() {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose your articles folder',
    properties: ['openDirectory', 'createDirectory'],
  })
  if (result.canceled) return null
  const chosen = await fs.realpath(result.filePaths[0])
  const stat = await fs.stat(chosen)
  if (!stat.isDirectory()) throw new Error('Choose a directory.')
  await fs.writeFile(path.join(app.getPath('userData'), 'library.json'), JSON.stringify({ folder: chosen }), { mode: 0o600 })
  folder = chosen
  return folder
}

function validateOllamaRequest(urlString, method) {
  const url = new URL(urlString)
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash
    || !((url.pathname === '/api/tags' && method === 'GET') || (url.pathname === '/api/chat' && method === 'POST'))) {
    throw new Error('Only local Ollama requests are allowed.')
  }
  return url.href
}

app.whenReady().then(async () => {
  protocol.handle('planner', async (request) => {
    const url = new URL(request.url)
    if (url.hostname !== 'app') return new Response('Not found', { status: 404 })
    const file = path.resolve(dist, `.${decodeURIComponent(url.pathname)}`)
    if (!file.startsWith(`${dist}${path.sep}`)) return new Response('Not found', { status: 404 })
    const response = await net.fetch(pathToFileURL(file).href)
    const headers = new Headers(response.headers)
    headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'")
    return new Response(response.body, { status: response.status, headers })
  })

  await loadFolder()
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('planner://app/')) event.preventDefault()
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) void shell.openExternal(url)
    return { action: 'deny' }
  })

  ipcMain.handle('library:folder', (event) => { assertSender(event); return folder })
  ipcMain.handle('library:choose', (event) => { assertSender(event); return chooseFolder() })
  ipcMain.handle('library:list', (event) => { assertSender(event); return listArticles(selectedFolder()) })
  ipcMain.handle('library:save', (event, input) => { assertSender(event); return saveArticle(selectedFolder(), input) })
  ipcMain.handle('ollama:fetch', async (event, id, url, method, body) => {
    assertSender(event)
    if (typeof id !== 'string' || typeof url !== 'string' || typeof method !== 'string'
      || (body !== undefined && typeof body !== 'string') || requests.has(id)) throw new Error('Invalid Ollama request.')
    const target = validateOllamaRequest(url, method)
    const controller = new AbortController()
    requests.set(id, controller)
    try {
      const response = await fetch(target, {
        method,
        body,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        signal: controller.signal,
        redirect: 'error',
      })
      return { status: response.status, body: await response.text() }
    } finally {
      requests.delete(id)
    }
  })
  ipcMain.on('ollama:cancel', (event, id) => {
    assertSender(event)
    requests.get(id)?.abort()
  })
  await mainWindow.loadURL('planner://app/index.html#/app/review')
}).catch((error) => {
  dialog.showErrorBox('Editorial Planner could not start', error.message)
  app.quit()
})

app.on('window-all-closed', () => app.quit())
