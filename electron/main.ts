import {
	getSettings,
	saveSettings,
	validateUrl,
	buildSearchUrl,
	type Settings,
} from './settings.ts'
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
let currentHotkey: string
let currentPaletteShortcut: string
let forceQuitting = false

function updateLaunchAtLogin(enabled: boolean): void {
	app.setLoginItemSettings({
		openAtLogin: enabled,
		openAsHidden: enabled,
	})
}

function registerHotkey(hotkey: string): void {
	if (currentHotkey) {
		globalShortcut.unregister(currentHotkey)
	}
	const registered = globalShortcut.register(hotkey, () => {
		if (!win) return
		if (win.isVisible()) {
			win.hide()
		} else {
			win.show()
		}
	})
	if (!registered) {
		console.error('Failed to register global shortcut', hotkey)
	} else {
		currentHotkey = hotkey
	}
}

function registerPaletteShortcut(shortcut: string): void {
	if (currentPaletteShortcut) {
		globalShortcut.unregister(currentPaletteShortcut)
	}
	if (!shortcut.trim()) return
	const registered = globalShortcut.register(shortcut, () => {
		if (!win) return
		if (!win.isVisible()) {
			win.show()
		}
		win.webContents.send('palette:toggle')
	})
	if (!registered) {
		console.error('Failed to register palette shortcut', shortcut)
	} else {
		currentPaletteShortcut = shortcut
	}
}

function createWindow() {
	const settings = getSettings()
	currentHotkey = settings.hotkey
	win = new BrowserWindowConstructor({
		icon: path.join(process.env.VITE_PUBLIC, 'icon.ico'),
		autoHideMenuBar: true,
		show: false,
		webPreferences: {
			preload: path.join(__dirname, 'preload.mjs'),
			webviewTag: true,
		},
	})
	win.setBounds(settings.windowBounds)
	win.setAlwaysOnTop(settings.alwaysOnTop)

	if (!settings.startMinimized) {
		win.show()
	}

	// Save window bounds on close
	win.on('close', (event: Event) => {
		const bounds = win?.getBounds() ?? settings.windowBounds
		const currentSettings = getSettings()
		saveSettings({...currentSettings, windowBounds: bounds})
		if (!forceQuitting && currentSettings.minimizeToTray) {
			event.preventDefault()
			win?.hide()
		}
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

function buildTrayMenu(): void {
	const settings = getSettings()
	const menuItems: Electron.MenuItemConstructorOptions[] = [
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
		{type: 'separator'},
		{
			label: `${settings.alwaysOnTop ? '✓ ' : ''}Always on Top`,
			click: () => {
				const currentSettings = getSettings()
				const newValue = !currentSettings.alwaysOnTop
				win?.setAlwaysOnTop(newValue)
				saveSettings({...currentSettings, alwaysOnTop: newValue})
				buildTrayMenu()
			},
		},
	]

	if (settings.showPagesInTray) {
		menuItems.push({type: 'separator'})
		settings.urls.forEach(url => {
			menuItems.push({
				label: url.name || url.url,
				click: () => {
					win?.show()
					win?.webContents.send('navigate-to', url.url)
				},
			})
		})
		menuItems.push({type: 'separator'})
	}

	menuItems.push({
		label: 'Quit',
		click: () => {
			forceQuitting = true
			app.quit()
		},
	})

	const contextMenu = Menu.buildFromTemplate(menuItems)
	tray?.setContextMenu(contextMenu)
}

function createTray() {
	const iconPath = path.join(process.env.VITE_PUBLIC, 'icon.ico')
	const icon = nativeImage.createFromPath(iconPath)
	tray = new TrayConstructor(icon)
	tray.setToolTip('OctoDock')

	buildTrayMenu()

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
	const settings = getSettings()
	registerHotkey(settings.hotkey)
	registerPaletteShortcut(settings.paletteShortcut || 'CmdOrCtrl+Shift+P')
	createWindow()
	createTray()
	updateLaunchAtLogin(settings.launchAtLogin)

	ipcMain.handle('settings:get', () => {
		return getSettings()
	})

	ipcMain.handle('settings:set', (_event, settings: Settings) => {
		saveSettings(settings)
		registerHotkey(settings.hotkey)
		registerPaletteShortcut(settings.paletteShortcut)
		updateLaunchAtLogin(settings.launchAtLogin)
		return settings
	})

	ipcMain.on('settings:updated', () => {
		const updatedSettings = getSettings()
		registerHotkey(updatedSettings.hotkey)
		registerPaletteShortcut(updatedSettings.paletteShortcut)
		updateLaunchAtLogin(updatedSettings.launchAtLogin)
		buildTrayMenu()
	})

	ipcMain.on('webview:url-changed', (_event, url: string) => {
		const currentSettings = getSettings()
		currentSettings.lastActiveUrl = url
		saveSettings(currentSettings)
	})

	ipcMain.handle('settings:validate-url', (_event, url: string) => {
		return validateUrl(url)
	})

	ipcMain.handle('settings:get-last-url', () => {
		const settings = getSettings()
		return (
			settings.lastActiveUrl || settings.urls[0]?.url || 'https://github.com'
		)
	})

	ipcMain.handle('url:build-search', (_event, query: string) => {
		const settings = getSettings()
		return buildSearchUrl(settings.searchEngine, query)
	})

	ipcMain.handle(
		'settings:validate-hotkey',
		(_event, hotkey: string): boolean => {
			if (!hotkey.trim()) return false
			try {
				const registered = globalShortcut.register(hotkey, () => {})
				if (registered) {
					globalShortcut.unregister(hotkey)
				}
				return registered
			} catch {
				return false
			}
		},
	)

	ipcMain.on('settings:toggle-always-on-top', () => {
		const currentSettings = getSettings()
		const newValue = !currentSettings.alwaysOnTop
		win?.setAlwaysOnTop(newValue)
		saveSettings({...currentSettings, alwaysOnTop: newValue})
		buildTrayMenu()
	})
})

app.on('will-quit', () => {
	globalShortcut.unregisterAll()
})
