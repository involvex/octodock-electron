import {getSettings, saveSettings, type Settings} from './settings.ts'
import type {BrowserWindow, Tray, Event} from 'electron'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const require = createRequire(import.meta.url)
const {
	app,
	BrowserWindow: BrowserWindowConstructor,
	Tray: TrayConstructor,
	Menu,
	nativeImage,
	globalShortcut,
	ipcMain,
} = require('electron') as typeof import('electron')

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
	? path.join(process.env.APP_ROOT, 'public')
	: RENDERER_DIST

let win: BrowserWindow | null
let tray: Tray | null

function createWindow() {
	const settings = getSettings()
	win = new BrowserWindowConstructor({
		icon: path.join(process.env.VITE_PUBLIC, 'icon.ico'),
		autoHideMenuBar: true,
		webPreferences: {
			preload: path.join(__dirname, 'preload.mjs'),
			webviewTag: true,
		},
	})
	win.setBounds(settings.windowBounds)

	// Hide to tray instead of closing
	win.on('close', (event: Event) => {
		event.preventDefault()
		const bounds = win?.getBounds() ?? settings.windowBounds
		saveSettings({...settings, windowBounds: bounds})
		win?.hide()
	})

	// Test active push message to Renderer-process.
	win.webContents.on('did-finish-load', () => {
		win?.webContents.send('main-process-message', new Date().toLocaleString())
		if (VITE_DEV_SERVER_URL) {
			win?.webContents.openDevTools()
		}
	})

	if (VITE_DEV_SERVER_URL) {
		win.loadURL(VITE_DEV_SERVER_URL)
	} else {
		// win.loadFile('dist/index.html')
		win.loadFile(path.join(RENDERER_DIST, 'index.html'))
	}
}

function createTray() {
	const iconPath = path.join(process.env.VITE_PUBLIC, 'icon.ico')
	const icon = nativeImage.createFromPath(iconPath)
	tray = new TrayConstructor(icon)
	tray.setToolTip('OctoDock')

	const contextMenu = Menu.buildFromTemplate([
		{
			label: 'Settings',
			click: () => {
				win?.webContents.send('settings:toggle')
			},
		},
		{
			label: 'Show',
			click: () => {
				win?.show()
			},
		},
		{
			label: 'Quit',
			click: () => {
				app.quit()
			},
		},
	])

	tray.setContextMenu(contextMenu)

	tray.on('click', () => {
		win?.show()
	})
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') {
		app.quit()
		win = null
	}
})

app.on('activate', () => {
	// On OS X it's common to re-create a window in the app when the
	// dock icon is clicked and there are no other windows open.
	if (BrowserWindowConstructor.getAllWindows().length === 0) {
		createWindow()
	}
})

app.whenReady().then(() => {
	const registered = globalShortcut.register('CmdOrCtrl+Shift+m', () => {
		win?.webContents.send('settings:toggle')
	})
	if (!registered) {
		console.error('Failed to register global shortcut CmdOrCtrl+Shift+m')
	}
	createWindow()
	createTray()

	ipcMain.handle('settings:get', () => {
		return getSettings()
	})

	ipcMain.handle('settings:set', (_event, settings: Settings) => {
		saveSettings(settings)
		return settings
	})
})

app.on('will-quit', () => {
	globalShortcut.unregisterAll()
})
