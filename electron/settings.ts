import {buildSearchUrl, validateUrl} from './settings-utils.ts'
import type {SearchEngine} from './settings-utils.ts'
import path from 'node:path'
import {app} from 'electron'
import fs from 'node:fs'

export type {SearchEngine, SearchProvider} from './settings-utils.ts'
export {buildSearchUrl, validateUrl}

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
	showInTray: boolean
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
	showTabs: boolean
	paletteShortcut: string
	theme: 'light' | 'dark' | 'system'
	opacity: number
	zoomLevels: Record<string, number>
	buttonSize: 'sm' | 'md' | 'lg'
	sidebarMode: 'compact' | 'expanded'
	compactHoverExpand: boolean
	scrollPositions: Record<string, number>
	customCss: string
	navigateAllowlist: boolean
	cspHeader: string
	customTrayIcon: string
	alwaysOnTopHotkey: string
	autoCheckUpdates: boolean
}

const DEFAULT_SETTINGS: Settings = {
	windowBounds: {width: 800, height: 600, x: 100, y: 100},
	urls: [
		{name: 'GitHub', url: 'https://github.com', showInTray: true},
		{name: 'NPM', url: 'https://www.npmjs.com/', showInTray: true},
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
	showTabs: false,
	paletteShortcut: 'CmdOrCtrl+Shift+P',
	theme: 'system',
	opacity: 1,
	zoomLevels: {},
	buttonSize: 'md',
	sidebarMode: 'compact',
	compactHoverExpand: true,
	scrollPositions: {},
	customCss: '',
	navigateAllowlist: false,
	cspHeader: '',
	customTrayIcon: '',
	alwaysOnTopHotkey: '',
	autoCheckUpdates: true,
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
			urls: (parsed.urls ?? DEFAULT_SETTINGS.urls).map(u => ({
				...u,
				showInTray: u.showInTray ?? true,
			})),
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
			showTabs: parsed.showTabs ?? DEFAULT_SETTINGS.showTabs,
			paletteShortcut:
				parsed.paletteShortcut ?? DEFAULT_SETTINGS.paletteShortcut,
			theme: parsed.theme ?? DEFAULT_SETTINGS.theme,
			opacity: parsed.opacity ?? DEFAULT_SETTINGS.opacity,
			zoomLevels: parsed.zoomLevels ?? DEFAULT_SETTINGS.zoomLevels,
			buttonSize: parsed.buttonSize ?? DEFAULT_SETTINGS.buttonSize,
			sidebarMode: parsed.sidebarMode ?? DEFAULT_SETTINGS.sidebarMode,
			compactHoverExpand:
				parsed.compactHoverExpand ?? DEFAULT_SETTINGS.compactHoverExpand,
			scrollPositions:
				parsed.scrollPositions ?? DEFAULT_SETTINGS.scrollPositions,
			customCss: parsed.customCss ?? DEFAULT_SETTINGS.customCss,
			navigateAllowlist:
				parsed.navigateAllowlist ?? DEFAULT_SETTINGS.navigateAllowlist,
			cspHeader: parsed.cspHeader ?? DEFAULT_SETTINGS.cspHeader,
			customTrayIcon: parsed.customTrayIcon ?? DEFAULT_SETTINGS.customTrayIcon,
			alwaysOnTopHotkey:
				parsed.alwaysOnTopHotkey ?? DEFAULT_SETTINGS.alwaysOnTopHotkey,
			autoCheckUpdates:
				parsed.autoCheckUpdates ?? DEFAULT_SETTINGS.autoCheckUpdates,
		}
	} catch {
		return DEFAULT_SETTINGS
	}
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

export function sanitizeSettings(raw: unknown): Settings {
	const parsed = (raw ?? {}) as Partial<Settings>
	return {
		windowBounds: {
			...DEFAULT_SETTINGS.windowBounds,
			...parsed.windowBounds,
		},
		urls: (parsed.urls ?? DEFAULT_SETTINGS.urls).map(u => ({
			...u,
			showInTray: u.showInTray ?? true,
		})),
		hotkey: parsed.hotkey ?? DEFAULT_SETTINGS.hotkey,
		showPagesInTray: parsed.showPagesInTray ?? DEFAULT_SETTINGS.showPagesInTray,
		navPosition: parsed.navPosition ?? DEFAULT_SETTINGS.navPosition,
		launchAtLogin: parsed.launchAtLogin ?? DEFAULT_SETTINGS.launchAtLogin,
		startMinimized: parsed.startMinimized ?? DEFAULT_SETTINGS.startMinimized,
		minimizeToTray: parsed.minimizeToTray ?? DEFAULT_SETTINGS.minimizeToTray,
		showNavControls: parsed.showNavControls ?? DEFAULT_SETTINGS.showNavControls,
		showAddressBar: parsed.showAddressBar ?? DEFAULT_SETTINGS.showAddressBar,
		lastActiveUrl: parsed.lastActiveUrl ?? DEFAULT_SETTINGS.lastActiveUrl,
		alwaysOnTop: parsed.alwaysOnTop ?? DEFAULT_SETTINGS.alwaysOnTop,
		searchEngine: parsed.searchEngine ?? DEFAULT_SETTINGS.searchEngine,
		showTabs: parsed.showTabs ?? DEFAULT_SETTINGS.showTabs,
		paletteShortcut: parsed.paletteShortcut ?? DEFAULT_SETTINGS.paletteShortcut,
		theme: parsed.theme ?? DEFAULT_SETTINGS.theme,
		opacity: parsed.opacity ?? DEFAULT_SETTINGS.opacity,
		zoomLevels: parsed.zoomLevels ?? DEFAULT_SETTINGS.zoomLevels,
		buttonSize: parsed.buttonSize ?? DEFAULT_SETTINGS.buttonSize,
		sidebarMode: parsed.sidebarMode ?? DEFAULT_SETTINGS.sidebarMode,
		compactHoverExpand:
			parsed.compactHoverExpand ?? DEFAULT_SETTINGS.compactHoverExpand,
		scrollPositions: parsed.scrollPositions ?? DEFAULT_SETTINGS.scrollPositions,
		customCss: parsed.customCss ?? DEFAULT_SETTINGS.customCss,
		navigateAllowlist:
			parsed.navigateAllowlist ?? DEFAULT_SETTINGS.navigateAllowlist,
		cspHeader: parsed.cspHeader ?? DEFAULT_SETTINGS.cspHeader,
		customTrayIcon: parsed.customTrayIcon ?? DEFAULT_SETTINGS.customTrayIcon,
		alwaysOnTopHotkey:
			parsed.alwaysOnTopHotkey ?? DEFAULT_SETTINGS.alwaysOnTopHotkey,
		autoCheckUpdates:
			parsed.autoCheckUpdates ?? DEFAULT_SETTINGS.autoCheckUpdates,
	}
}
