import path from 'node:path'
import {app} from 'electron'
import fs from 'node:fs'

export interface WindowBounds {
	width: number
	height: number
	x: number
	y: number
}

export interface NavUrl {
	name: string
	url: string
	icon?: string
}

export interface Settings {
	windowBounds: WindowBounds
	urls: NavUrl[]
	hotkey: string
	showPagesInTray: boolean
	navPosition: 'top' | 'left'
	launchAtLogin: boolean
	startMinimized: boolean
	minimizeToTray: boolean
	showNavControls: boolean
	lastActiveUrl: string
	alwaysOnTop: boolean
}

const DEFAULT_SETTINGS: Settings = {
	windowBounds: {width: 800, height: 600, x: 100, y: 100},
	urls: [
		{name: 'GitHub', url: 'https://github.com'},
		{name: 'NPM', url: 'https://www.npmjs.com/'},
	],
	hotkey: 'CmdOrCtrl+Shift+s',
	showPagesInTray: true,
	navPosition: 'top',
	launchAtLogin: false,
	startMinimized: false,
	minimizeToTray: false,
	showNavControls: true,
	lastActiveUrl: '',
	alwaysOnTop: false,
}

function getSettingsPath(): string {
	return path.join(app.getPath('userData'), 'settings.json')
}

export function getSettings(): Settings {
	const settingsPath = getSettingsPath()
	if (!fs.existsSync(settingsPath)) {
		saveSettings(DEFAULT_SETTINGS)
		return DEFAULT_SETTINGS
	}
	try {
		const raw = fs.readFileSync(settingsPath, 'utf-8')
		const parsed = JSON.parse(raw) as Settings
		return {
			windowBounds: {...DEFAULT_SETTINGS.windowBounds, ...parsed.windowBounds},
			urls: parsed.urls ?? DEFAULT_SETTINGS.urls,
			hotkey: parsed.hotkey ?? DEFAULT_SETTINGS.hotkey,
			showPagesInTray:
				parsed.showPagesInTray ?? DEFAULT_SETTINGS.showPagesInTray,
			navPosition: parsed.navPosition ?? DEFAULT_SETTINGS.navPosition,
			launchAtLogin: parsed.launchAtLogin ?? DEFAULT_SETTINGS.launchAtLogin,
			startMinimized: parsed.startMinimized ?? DEFAULT_SETTINGS.startMinimized,
			minimizeToTray: parsed.minimizeToTray ?? DEFAULT_SETTINGS.minimizeToTray,
			showNavControls:
				parsed.showNavControls ?? DEFAULT_SETTINGS.showNavControls,
			lastActiveUrl: parsed.lastActiveUrl ?? DEFAULT_SETTINGS.lastActiveUrl,
			alwaysOnTop: parsed.alwaysOnTop ?? DEFAULT_SETTINGS.alwaysOnTop,
		}
	} catch {
		return DEFAULT_SETTINGS
	}
}

export function backupSettings(): void {
	const settingsPath = getSettingsPath()
	const backupPath = settingsPath + '.bak'
	try {
		if (fs.existsSync(settingsPath)) {
			fs.copyFileSync(settingsPath, backupPath)
		}
	} catch {
		// Backup failure is non-fatal
	}
}

export function validateUrl(url: string): string {
	let normalized = url.trim()
	if (normalized && !normalized.match(/^https?:\/\//i)) {
		normalized = `https://${normalized}`
	}
	return normalized
}

export function saveSettings(settings: Settings): void {
	backupSettings()
	const settingsPath = getSettingsPath()
	fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
}

export function getDefaultSettings(): Settings {
	return DEFAULT_SETTINGS
}
