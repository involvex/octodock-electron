import path from 'node:path'
import {app} from 'electron'
import fs from 'node:fs'

export interface WindowBounds {
	width: number
	height: number
	x: number
	y: number
}

export type SearchProvider = 'google' | 'bing' | 'duckduckgo' | 'custom'

export interface SearchEngine {
	provider: SearchProvider
	customTemplate?: string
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
	showAddressBar: boolean
	lastActiveUrl: string
	alwaysOnTop: boolean
	searchEngine: SearchEngine
	paletteShortcut: string
}

const SEARCH_ENGINE_DEFAULTS: Record<SearchProvider, string> = {
	google: 'https://www.google.com/search?q=QUERY',
	bing: 'https://www.bing.com/search?q=QUERY',
	duckduckgo: 'https://duckduckgo.com/?q=QUERY',
	custom: '',
}

export function buildSearchUrl(engine: SearchEngine, query: string): string {
	const template =
		engine.provider === 'custom'
			? engine.customTemplate || SEARCH_ENGINE_DEFAULTS.google
			: SEARCH_ENGINE_DEFAULTS[engine.provider]
	return template.split('QUERY').join(encodeURIComponent(query))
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
	showAddressBar: false,
	lastActiveUrl: '',
	alwaysOnTop: false,
	searchEngine: {provider: 'google'},
	paletteShortcut: 'CmdOrCtrl+Shift+P',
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
			showAddressBar: parsed.showAddressBar ?? DEFAULT_SETTINGS.showAddressBar,
			lastActiveUrl: parsed.lastActiveUrl ?? DEFAULT_SETTINGS.lastActiveUrl,
			alwaysOnTop: parsed.alwaysOnTop ?? DEFAULT_SETTINGS.alwaysOnTop,
			searchEngine: parsed.searchEngine ?? DEFAULT_SETTINGS.searchEngine,
			paletteShortcut:
				parsed.paletteShortcut ?? DEFAULT_SETTINGS.paletteShortcut,
		}
	} catch {
		return DEFAULT_SETTINGS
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
	const settingsPath = getSettingsPath()
	const tmpPath = settingsPath + '.tmp'
	const bakPath = settingsPath + '.bak'
	try {
		if (fs.existsSync(settingsPath)) {
			fs.copyFileSync(settingsPath, bakPath)
		}
	} catch {
		/* non-fatal */
	}
	fs.writeFileSync(tmpPath, JSON.stringify(settings, null, 2), 'utf-8')
	fs.renameSync(tmpPath, settingsPath)
}

export function getDefaultSettings(): Settings {
	return DEFAULT_SETTINGS
}
