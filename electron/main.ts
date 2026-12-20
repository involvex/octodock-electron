import type {BrowserWindow, Event, Tray} from 'electron'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {importChromeGoogleCookies, importCookieText} from './cookie-import.ts'
import {
	isValidAccelerator,
	matchesInputEvent,
	type ShortcutInputEvent,
} from './settings-utils.ts'
import {
	buildSearchUrl,
	getSettings,
	sanitizeSettings,
	saveSettings,
	validateUrl,
} from './settings.ts'
import {checkForUpdates, initAutoUpdater} from './updater.ts'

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

// Google (accounts.google.com) blocks sign-ins from embedded browsers when it
// detects Electron via the User-Agent or Client Hints (`Sec-CH-UA` leaking
// `Electron/...`). WhatsApp-style UA spoofing on the `<webview>` attribute
// alone is not enough — the network headers must be spoofed too.
function getChromeUserAgent(): string {
	const chromeVersion = process.versions.chrome ?? '144.0.0.0'
	return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/537.36`
}

function getChromeFullVersion(): string {
	return process.versions.chrome ?? '144.0.0.0'
}

function getChromeSecChUa(): string {
	const major = getChromeFullVersion().split('.')[0]
	return `"Chromium";v="${major}", "Google Chrome";v="${major}", "Not-A.Brand";v="99"`
}

function getChromeSecChUaFullVersionList(): string {
	const full = getChromeFullVersion()
	return `"Chromium";v="${full}", "Google Chrome";v="${full}", "Not-A.Brand";v="99.0.0.0"`
}

const CHROME_UA = getChromeUserAgent()
const CHROME_SEC_CH_UA = getChromeSecChUa()
const CHROME_SEC_CH_UA_FULL = getChromeSecChUaFullVersionList()

const WEBVIEW_PRELOAD = path.join(process.env.VITE_PUBLIC, 'webview-preload.js')

// Forces a <webview> guest to look like plain Chrome, both on the network
// (User-Agent is set by the caller) and in page JS (preload script).
// The preload must run in the page's main world to be visible to site
// scripts, so context isolation is off for guests — but the guest stays
// sandboxed with Node integration disabled, keeping untrusted pages away
// from privileged APIs.
function applyWebviewSpoof(
	webPreferences: Electron.WebPreferences,
	params: {userAgent?: string},
): void {
	params.userAgent = CHROME_UA
	webPreferences.preload = WEBVIEW_PRELOAD
	webPreferences.contextIsolation = false
	webPreferences.sandbox = true
	webPreferences.nodeIntegration = false
}

const hookedSessions = new Set<string>()

function spoofChromeHeaders(session: Electron.Session, key: string): void {
	if (hookedSessions.has(key)) return
	hookedSessions.add(key)
	// Client Hints are the main Electron leak Google checks. Spoofing only
	// `Sec-CH-UA` is not enough: after the server opts in via `Accept-CH`,
	// Chromium also sends high-entropy hints (`Sec-CH-UA-Full-Version-List`,
	// `-Arch`, `-Model`, ...) whose brand lists still contain the embedder
	// brand. Override the whole hint set, dropping originals first
	// (case-insensitively) to avoid duplicate headers in mixed case.
	const overrides: Record<string, string> = {
		'User-Agent': CHROME_UA,
		'Sec-CH-UA': CHROME_SEC_CH_UA,
		'Sec-CH-UA-Mobile': '?0',
		'Sec-CH-UA-Platform': '"Windows"',
		'Sec-CH-UA-Arch': '"x86"',
		'Sec-CH-UA-Bitness': '"64"',
		'Sec-CH-UA-Model': '""',
		'Sec-CH-UA-Platform-Version': '"15.0.0"',
		'Sec-CH-UA-Full-Version-List': CHROME_SEC_CH_UA_FULL,
		'Sec-CH-UA-WoW64': '?0',
		'Sec-CH-UA-Form-Factors': '"Desktop"',
	}
	const overrideKeys = new Set(Object.keys(overrides).map(k => k.toLowerCase()))
	session.webRequest.onBeforeSendHeaders((details, callback) => {
		const original = details.requestHeaders as Record<string, string>
		const headers: Record<string, string> = {}
		for (const [name, value] of Object.entries(original)) {
			if (!overrideKeys.has(name.toLowerCase())) {
				headers[name] = value
			}
		}
		Object.assign(headers, overrides)
		callback({requestHeaders: headers})
	})
}

let win: BrowserWindow | null
let tray: Tray | null
let currentHotkey: string
let currentAlwaysOnTopHotkey: string
let forceQuitting = false

function updateLaunchAtLogin(enabled: boolean): void {
	app.setLoginItemSettings({
		openAtLogin: enabled,
	})
}

function broadcastSettingsUpdated(): void {
	if (win && !win.isDestroyed()) {
		win.webContents.send('settings:updated')
	}
}

function applyAlwaysOnTop(enabled: boolean): void {
	if (win && !win.isDestroyed()) {
		win.setAlwaysOnTop(enabled)
	}
	const currentSettings = getSettings()
	saveSettings({...currentSettings, alwaysOnTop: enabled})
	buildTrayMenu()
	broadcastSettingsUpdated()
}

function handleLocalShortcut(
	event: Event,
	input: Electron.Input,
	sourceContents?: Electron.WebContents,
): void {
	if (!win || win.isDestroyed() || !win.isFocused()) return
	if (sourceContents && sourceContents.hostWebContents !== win.webContents) {
		return
	}
	const shortcut = getSettings().paletteShortcut
	if (!shortcut?.trim()) return
	if (
		matchesInputEvent(input as ShortcutInputEvent, shortcut, process.platform)
	) {
		event.preventDefault()
		win.webContents.send('palette:toggle')
	}
}

function registerHotkey(hotkey: string): void {
	if (currentHotkey) {
		globalShortcut.unregister(currentHotkey)
	}
	if (!hotkey.trim()) {
		currentHotkey = ''
		return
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
		currentHotkey = ''
	} else {
		currentHotkey = hotkey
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
		applyAlwaysOnTop(!currentSettings.alwaysOnTop)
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

	// Enforce the clean Chrome UA on every attached <webview> guest, so the
	// renderer can't accidentally fall back to the default Electron UA.
	// Enforce the Chrome masquerade on every attached <webview> guest, so a
	// Google popup or a re-created guest can't fall back to Electron defaults.
	win.webContents.on(
		'will-attach-webview',
		(_event, webPreferences, params) => {
			applyWebviewSpoof(webPreferences, params as {userAgent?: string})
		},
	)

	if (!settings.startMinimized) {
		win.show()
	}

	// Save window bounds on close
	win.on('close', (event: Event) => {
		const currentSettings = getSettings()
		if (win && !win.isDestroyed() && !win.isMinimized()) {
			const bounds = win.getBounds()
			saveSettings({...currentSettings, windowBounds: bounds})
		}
		if (!forceQuitting && currentSettings.minimizeToTray) {
			event.preventDefault()
			win?.hide()
		}
	})

	win.webContents.on('before-input-event', (event, input) => {
		handleLocalShortcut(event, input)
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
				win?.show()
				win?.focus()
				win?.webContents.send('settings:toggle')
			},
		},
		{
			label: 'Show',
			click: () => {
				win?.show()
				win?.focus()
			},
		},
		{type: 'separator'},
		{
			label: `${settings.alwaysOnTop ? '✓ ' : ''}Always on Top`,
			click: () => {
				const currentSettings = getSettings()
				applyAlwaysOnTop(!currentSettings.alwaysOnTop)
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

// Spoof headers as soon as any webview session is created (covers the
// `persist:octodock` partition used by the <webview>).
app.on('web-contents-created', (_event, contents) => {
	if (contents.getType() === 'webview') {
		contents.setUserAgent(CHROME_UA)
		spoofChromeHeaders(
			contents.session,
			contents.session.storagePath || 'webview',
		)
		contents.on('before-input-event', (event, input) => {
			handleLocalShortcut(event, input, contents)
		})
	}
})

app.whenReady().then(() => {
	// Also hook the persistent partition directly so headers are spoofed even
	// before the first webview guest attaches.
	try {
		const {session} = require('electron') as typeof import('electron')
		spoofChromeHeaders(
			session.fromPartition('persist:octodock'),
			'persist:octodock',
		)
	} catch {
		// Non-fatal: the web-contents-created hook above still covers guests.
	}
	const settings = getSettings()
	registerHotkey(settings.hotkey)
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

	ipcMain.handle('settings:set', (_event, rawSettings: unknown) => {
		const sanitized = sanitizeSettings(rawSettings)
		saveSettings(sanitized)
		registerHotkey(sanitized.hotkey)
		registerAlwaysOnTopHotkey(sanitized.alwaysOnTopHotkey)
		updateLaunchAtLogin(sanitized.launchAtLogin)
		buildTrayMenu()
		broadcastSettingsUpdated()
		return sanitized
	})

	ipcMain.on('settings:updated', () => {
		const updatedSettings = getSettings()
		registerHotkey(updatedSettings.hotkey)
		registerAlwaysOnTopHotkey(updatedSettings.alwaysOnTopHotkey)
		updateLaunchAtLogin(updatedSettings.launchAtLogin)
		buildTrayMenu()
	})

	ipcMain.on('webview:url-changed', (_event, url: string) => {
		if (!url || url === 'about:blank') return
		const currentSettings = getSettings()
		if (currentSettings.lastActiveUrl === url) return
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
			const trimmed = hotkey.trim()
			if (!trimmed) return false
			if (
				(currentHotkey &&
					trimmed.toLowerCase() === currentHotkey.toLowerCase()) ||
				(currentAlwaysOnTopHotkey &&
					trimmed.toLowerCase() === currentAlwaysOnTopHotkey.toLowerCase())
			) {
				return true
			}
			try {
				const registered = globalShortcut.register(trimmed, () => {})
				if (registered) {
					globalShortcut.unregister(trimmed)
				}
				return registered
			} catch {
				return false
			}
		},
	)

	ipcMain.handle(
		'settings:validate-local-shortcut',
		(_event, shortcut: string): boolean => {
			return isValidAccelerator(shortcut)
		},
	)

	ipcMain.on('settings:toggle-always-on-top', () => {
		const currentSettings = getSettings()
		applyAlwaysOnTop(!currentSettings.alwaysOnTop)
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
			registerAlwaysOnTopHotkey(sanitized.alwaysOnTopHotkey)
			updateLaunchAtLogin(sanitized.launchAtLogin)
			win?.setAlwaysOnTop(sanitized.alwaysOnTop)
			win?.setOpacity(sanitized.opacity)
			buildTrayMenu()
			broadcastSettingsUpdated()
			return true
		} catch {
			return false
		}
	})

	ipcMain.handle('cookies:import-chrome-google', async () => {
		return importChromeGoogleCookies()
	})

	ipcMain.handle('cookies:import-text', async (_event, text: unknown) => {
		return importCookieText(typeof text === 'string' ? text : '')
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

app.on('will-quit', () => {
	globalShortcut.unregisterAll()
})
