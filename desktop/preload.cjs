const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('editorialDesktop', {
  getFolder: () => ipcRenderer.invoke('library:folder'),
  chooseFolder: () => ipcRenderer.invoke('library:choose'),
  listArticles: () => ipcRenderer.invoke('library:list'),
  saveArticle: (input) => ipcRenderer.invoke('library:save', input),
  fetchOllama: (id, url, method, body) => ipcRenderer.invoke('ollama:fetch', id, url, method, body),
  cancelOllama: (id) => ipcRenderer.send('ollama:cancel', id),
})
