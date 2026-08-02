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
		}
	} catch {
		return DEFAULT_SETTINGS
	}
}

export function saveSettings(settings: Settings): void {
	const settingsPath = getSettingsPath()
	fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
}

export function getDefaultSettings(): Settings {
	return DEFAULT_SETTINGS
}
