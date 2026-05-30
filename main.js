const { app, BrowserWindow, ipcMain, screen } = require('electron')
const { exec } = require('child_process')
const path = require('path')
const fs = require('fs')

let win

function getExe() {
  // In packaged build, extraResources land in process.resourcesPath
  // In dev, it sits next to main.js
  const inResources = path.join(process.resourcesPath || '', 'ControlMyMonitor.exe')
  const inDev = path.join(__dirname, 'ControlMyMonitor.exe')
  if (fs.existsSync(inResources)) return inResources
  return inDev
}

function createWindow() {
  const display = screen.getPrimaryDisplay()
  const { width, height } = display.workAreaSize
  win = new BrowserWindow({
    width: 420,
    height: 560,
    x: width - 440,
    y: height - 600,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    webPreferences: { nodeIntegration: true, contextIsolation: false },
    backgroundColor: '#0d1117',
  })
  win.loadFile('index.html')
}

function getBrightness(callback) {
  const exe = getExe()
  const tmp = path.join(__dirname, 'lumen_tmp.csv')
  const cmd = `"${exe}" /scomma "${tmp}" Primary 10`
  exec(cmd, (err) => {
    if (err) return callback(null, err)
    fs.readFile(tmp, 'utf8', (err2, data) => {
      if (err2) return callback(null, err2)
      // CSV line: VCPCode,Name,RW,Current,Max,Possible
      for (const line of data.split('\n')) {
        const cols = line.split(',')
        if (cols[0] && cols[0].trim().toUpperCase() === '10') {
          const val = parseInt(cols[3])
          return callback(isNaN(val) ? 70 : val)
        }
      }
      callback(70)
    })
  })
}

function setBrightness(level, callback) {
  const exe = getExe()
  const cmd = `"${exe}" /SetValue Primary 10 ${level}`
  exec(cmd, (err) => {
    if (callback) callback(err || null)
  })
}

app.whenReady().then(() => {
  createWindow()

  win.webContents.once('did-finish-load', () => {
    const exe = getExe()

    if (!fs.existsSync(exe)) {
      win.webContents.send('status', {
        state: 'error',
        msg: 'ControlMyMonitor.exe not found',
        detail: 'Place it next to the app'
      })
      return
    }

    win.webContents.send('status', { state: 'init', msg: 'Reading monitor…', detail: 'DDC/CI' })

    getBrightness((val, err) => {
      if (err || val === null) {
        win.webContents.send('status', {
          state: 'error',
          msg: 'DDC/CI read failed',
          detail: err ? err.message.slice(0, 40) : 'Unknown error'
        })
        return
      }
      win.webContents.send('status', { state: 'ok', msg: 'Connected', detail: 'DDC/CI · Monitor 1' })
      win.webContents.send('initial-brightness', val)
    })
  })
})

ipcMain.handle('get-brightness', async () => {
  return new Promise((resolve) => {
    getBrightness((val, err) => {
      resolve({ value: val !== null ? val : 70 })
    })
  })
})

ipcMain.handle('set-brightness', async (event, level) => {
  return new Promise((resolve) => {
    setBrightness(level, (err) => {
      resolve(err ? { error: err.message } : { success: true })
    })
  })
})

ipcMain.on('close-window', () => app.quit())
ipcMain.on('minimize-window', () => win && win.minimize())
app.on('window-all-closed', () => app.quit())
