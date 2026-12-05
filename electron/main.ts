import {
	getSettings,
	saveSettings,
	validateUrl,
	buildSearchUrl,
	sanitizeSettings,
	type Settings,
} from './settings.ts'
import {initAutoUpdater, checkForUpdates} from './updater.ts'
import type {BrowserWindow, Tray, Event} from 'electron'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const {
	app,
	BrowserWindow: BrowserWindowConstructor,
	Tray: TrayConstructor,
	Menu,
	nativeImage,
	globalShortcut,
	ipcMain,
	dialog,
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
let currentAlwaysOnTopHotkey: string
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

function registerAlwaysOnTopHotkey(hotkey: string): void {
	if (currentAlwaysOnTopHotkey) {
		globalShortcut.unregister(currentAlwaysOnTopHotkey)
	}
	if (!hotkey.trim()) {
		currentAlwaysOnTopHotkey = ''
		return
	}
	const registered = globalShortcut.register(hotkey, () => {
		if (!win) return
		const currentSettings = getSettings()
		const newValue = !currentSettings.alwaysOnTop
		win.setAlwaysOnTop(newValue)
		saveSettings({...currentSettings, alwaysOnTop: newValue})
		buildTrayMenu()
	})
	if (!registered) {
		console.error('Failed to register always-on-top hotkey', hotkey)
		currentAlwaysOnTopHotkey = ''
	} else {
		currentAlwaysOnTopHotkey = hotkey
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
	win.setOpacity(settings.opacity)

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

	win.webContents.on('before-input-event', (_event, input) => {
		const mouseInput = input as {type: string; button?: number}
		if (mouseInput.type === 'mouseDown' && mouseInput.button === 3) {
			win?.webContents.send('webview:go-back')
		} else if (mouseInput.type === 'mouseDown' && mouseInput.button === 4) {
			win?.webContents.send('webview:go-forward')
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
		const trayUrls = settings.urls.filter(u => u.showInTray)
		if (trayUrls.length > 0) {
			menuItems.push({type: 'separator'})
			trayUrls.forEach(url => {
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
	}

	menuItems.push(
		{type: 'separator'},
		{
			label: 'Check for Updates',
			click: () => {
				void checkForUpdates({silent: false})
			},
		},
		{
			label: 'Quit',
			click: () => {
				forceQuitting = true
				app.quit()
			},
		},
	)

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
	registerAlwaysOnTopHotkey(settings.alwaysOnTopHotkey)
	createWindow()
	createTray()
	updateLaunchAtLogin(settings.launchAtLogin)
	initAutoUpdater(
		() => win,
		() => {
			forceQuitting = true
		},
	)

	ipcMain.handle('app:get-version', () => {
		return app.getVersion()
	})

	ipcMain.handle('updates:check', async () => {
		await checkForUpdates({silent: false})
	})

	ipcMain.handle('settings:get', () => {
		return getSettings()
	})

	ipcMain.handle('settings:set', (_event, settings: Settings) => {
		saveSettings(settings)
		registerHotkey(settings.hotkey)
		registerPaletteShortcut(settings.paletteShortcut)
		registerAlwaysOnTopHotkey(settings.alwaysOnTopHotkey)
		updateLaunchAtLogin(settings.launchAtLogin)
		return settings
	})

	ipcMain.on('settings:updated', () => {
		const updatedSettings = getSettings()
		registerHotkey(updatedSettings.hotkey)
		registerPaletteShortcut(updatedSettings.paletteShortcut)
		registerAlwaysOnTopHotkey(updatedSettings.alwaysOnTopHotkey)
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

	ipcMain.on('settings:set-opacity', (_event, value: number) => {
		win?.setOpacity(value)
	})

	ipcMain.handle('settings:export', async () => {
		const result = await dialog.showSaveDialog(win!, {
			title: 'Export Settings',
			defaultPath: 'octodock-settings.json',
			filters: [{name: 'JSON', extensions: ['json']}],
		})
		if (result.canceled || !result.filePath) return false
		try {
			const settings = getSettings()
			fs.writeFileSync(
				result.filePath,
				JSON.stringify(settings, null, 2),
				'utf-8',
			)
			return true
		} catch {
			return false
		}
	})

	ipcMain.handle('settings:open-file', async (_event, options) => {
		const result = await dialog.showOpenDialog(
			win!,
			options as Electron.OpenDialogOptions,
		)
		if (result.canceled || !result.filePaths.length) return null
		return result.filePaths[0]
	})

	ipcMain.handle('settings:import', async () => {
		const result = await dialog.showOpenDialog(win!, {
			title: 'Import Settings',
			filters: [{name: 'JSON', extensions: ['json']}],
			properties: ['openFile'],
		})
		if (result.canceled || !result.filePaths.length) return false
		try {
			const raw = fs.readFileSync(result.filePaths[0], 'utf-8')
			const imported = JSON.parse(raw)
			const sanitized = sanitizeSettings(imported)
			saveSettings(sanitized)
			registerHotkey(sanitized.hotkey)
			registerPaletteShortcut(sanitized.paletteShortcut)
			registerAlwaysOnTopHotkey(sanitized.alwaysOnTopHotkey)
			updateLaunchAtLogin(sanitized.launchAtLogin)
			win?.setAlwaysOnTop(sanitized.alwaysOnTop)
			win?.setOpacity(sanitized.opacity)
			buildTrayMenu()
			win?.webContents.send('settings:updated')
			return true
		} catch {
			return false
		}
	})

	ipcMain.on('settings:set-tray-icon', (_event, iconPath: string) => {
		if (!tray) return
		if (iconPath && fs.existsSync(iconPath)) {
			const icon = nativeImage.createFromPath(iconPath)
			tray.setImage(icon)
		} else {
			const defaultIcon = nativeImage.createFromPath(
				path.join(process.env.VITE_PUBLIC, 'icon.ico'),
			)
			tray.setImage(defaultIcon)
		}
	})

	ipcMain.on('settings:set-csp', (_event, cspHeader: string) => {
		if (!win || !cspHeader.trim()) return
		win.webContents.session.webRequest.onHeadersReceived(
			{urls: ['*://*/*']},
			(details, callback) => {
				if (details.responseHeaders) {
					details.responseHeaders['Content-Security-Policy'] = [cspHeader]
				}
				callback({responseHeaders: details.responseHeaders})
			},
		)
	})
})

ipcMain.handle('settings:open-file', async (_event, options) => {
	const result = await dialog.showOpenDialog(
		win!,
		options as Electron.OpenDialogOptions,
	)
	if (result.canceled || !result.filePaths.length) return null
	return result.filePaths[0]
})

ipcMain.on('settings:set-tray-icon', (_event, iconPath: string) => {
	if (!tray) return
	if (iconPath && fs.existsSync(iconPath)) {
		const icon = nativeImage.createFromPath(iconPath)
		tray.setImage(icon)
	} else {
		const defaultIcon = nativeImage.createFromPath(
			path.join(process.env.VITE_PUBLIC, 'icon.ico'),
		)
		tray.setImage(defaultIcon)
	}
})

ipcMain.on('settings:set-csp', (_event, cspHeader: string) => {
	if (!win || !cspHeader.trim()) return
	win.webContents.session.webRequest.onHeadersReceived(
		{urls: ['*://*/*']},
		(details, callback) => {
			if (details.responseHeaders) {
				details.responseHeaders['Content-Security-Policy'] = [cspHeader]
			}
			callback({responseHeaders: details.responseHeaders})
		},
	)
})

app.on('will-quit', () => {
	globalShortcut.unregisterAll()
})
