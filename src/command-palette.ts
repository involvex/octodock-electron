import {escapeHtml, debounce} from './utils.ts'

interface CommandItem {
	id: string
	label: string
	description?: string
	icon?: string
	action: () => void
	score?: number
}

let paletteVisible = false
let paletteElement: HTMLElement | null = null
let inputElement: HTMLInputElement | null = null
let resultsElement: HTMLElement | null = null
let currentItems: CommandItem[] = []
let selectedIndex = -1
let navigateCallback: ((url: string) => void) | null = null
let settingsCache: {
	urls: Array<{name: string; url: string; icon?: string}>
	hotkey: string
	searchEngine: {provider: string; customTemplate?: string}
	paletteShortcut: string
} | null = null

function fuzzyScore(query: string, text: string): number {
	if (!query.trim()) return 0
	const q = query.toLowerCase()
	const t = text.toLowerCase()
	if (t === q) return 100
	if (t.startsWith(q)) return 90
	if (t.includes(q)) return 80
	let score = 0
	let ti = 0
	for (const c of q) {
		const idx = t.indexOf(c, ti)
		if (idx === -1) return -1
		score += idx === ti ? 10 : 1
		ti = idx + 1
	}
	return score
}

function getSearchEngineName(engine: {
	provider: string
	customTemplate?: string
}): string {
	switch (engine.provider) {
		case 'google':
			return 'Google'
		case 'bing':
			return 'Bing'
		case 'duckduckgo':
			return 'DuckDuckGo'
		case 'custom':
			return 'Custom'
		default:
			return 'Google'
	}
}

function buildCommandItems(): CommandItem[] {
	if (!settingsCache) return []

	const items: CommandItem[] = []

	items.push({
		id: 'settings',
		label: 'Settings',
		description: 'Open settings panel',
		icon: '⚙',
		action: () => {
			togglePalette()
			window.toggleSettingsPanel?.()
		},
	})

	items.push({
		id: 'reload',
		label: 'Reload Page',
		description: 'Reload the current webview',
		icon: '↻',
		action: () => {
			const webviewEl = document.getElementById(
				'content-view',
			) as WebviewElement | null
			webviewEl?.reload?.()
			togglePalette()
		},
	})

	items.push({
		id: 'back',
		label: 'Go Back',
		description: 'Navigate back in history',
		icon: '←',
		action: () => {
			const webviewEl = document.getElementById(
				'content-view',
			) as WebviewElement | null
			webviewEl?.goBack?.()
			togglePalette()
		},
	})

	items.push({
		id: 'forward',
		label: 'Go Forward',
		description: 'Navigate forward in history',
		icon: '→',
		action: () => {
			const webviewEl = document.getElementById(
				'content-view',
			) as WebviewElement | null
			webviewEl?.goForward?.()
			togglePalette()
		},
	})

	items.push({
		id: 'always-on-top',
		label: 'Toggle Always on Top',
		description: 'Toggle window always-on-top state',
		icon: '📌',
		action: () => {
			window.ipcRenderer.send('settings:toggle-always-on-top')
			togglePalette()
		},
	})

	items.push({
		id: 'check-updates',
		label: 'Check for Updates',
		description: 'Check GitHub Releases for a newer version',
		icon: '⬆',
		action: () => {
			void window.ipcRenderer.invoke('updates:check')
			togglePalette()
		},
	})

	settingsCache.urls.forEach((entry, i) => {
		const hasName = entry.name.trim().length > 0
		const label = hasName ? entry.name : entry.url
		const faviconUrl =
			entry.icon ||
			`https://www.google.com/s2/favicons?domain=${new URL(entry.url).hostname}&sz=32`
		items.push({
			id: `bookmark-${i}`,
			label,
			description: entry.url,
			icon: faviconUrl,
			action: () => {
				navigateCallback?.(entry.url)
				togglePalette()
			},
		})
	})

	items.push({
		id: 'open-url',
		label: 'Open URL...',
		description: 'Enter a URL to navigate',
		icon: '🌐',
		action: () => {
			const url = prompt('Enter URL:')
			if (url) {
				const validated = url.trim()
				if (validated && !validated.match(/^https?:\/\//i)) {
					navigateCallback?.(`https://${validated}`)
				} else {
					navigateCallback?.(validated)
				}
			}
			togglePalette()
		},
	})

	return items
}

function filterItems(query: string): CommandItem[] {
	const trimmed = query.trim()
	if (!trimmed) {
		return currentItems.map(item => ({...item, score: 0}))
	}

	const lowerQuery = trimmed.toLowerCase()

	if (
		lowerQuery.startsWith('search ') ||
		lowerQuery.startsWith('g ') ||
		lowerQuery.startsWith('find ')
	) {
		const searchQuery = trimmed.replace(/^(search|g|find)\s+/i, '')
		if (searchQuery) {
			const engineName = getSearchEngineName(
				settingsCache?.searchEngine || {provider: 'google'},
			)
			return [
				{
					id: 'search',
					label: `Search ${engineName} for "${searchQuery}"`,
					description: 'Press Enter to search',
					icon: '🔍',
					action: async () => {
						const searchUrl = await window.ipcRenderer.invoke(
							'url:build-search',
							searchQuery,
						)
						navigateCallback?.(searchUrl)
						togglePalette()
					},
					score: 100,
				},
				...currentItems
					.filter(item => item.id !== 'search')
					.map(item => ({
						...item,
						score: fuzzyScore(
							searchQuery,
							item.label + ' ' + (item.description || ''),
						),
					}))
					.filter(item => item.score !== undefined && item.score > -1)
					.sort((a, b) => (b.score || 0) - (a.score || 0)),
			].flat()
		}
	}

	return currentItems
		.map(item => ({
			...item,
			score: fuzzyScore(trimmed, item.label + ' ' + (item.description || '')),
		}))
		.filter(item => item.score !== undefined && item.score > -1)
		.sort((a, b) => (b.score || 0) - (a.score || 0))
}

function renderResults(items: CommandItem[]): void {
	if (!resultsElement) return

	if (items.length === 0) {
		resultsElement.innerHTML = `
			<div class="cmd-result-item cmd-result-empty">
				<span class="cmd-result-icon">🔍</span>
				<span class="cmd-result-label">No matches found</span>
			</div>
		`
		selectedIndex = -1
		return
	}

	resultsElement.innerHTML = items
		.map((item, index) => {
			const isSelected = index === selectedIndex
			const iconHtml = item.icon?.startsWith('http')
				? `<img src="${escapeHtml(item.icon)}" alt="" class="cmd-result-icon-img" onerror="this.style.display='none'" />`
				: `<span class="cmd-result-icon-text">${item.icon || ''}</span>`
			return `
				<div class="cmd-result-item ${isSelected ? 'cmd-result-selected' : ''}" data-index="${index}" data-id="${item.id}">
					<div class="cmd-result-main">
						${iconHtml}
						<span class="cmd-result-label">${escapeHtml(item.label)}</span>
					</div>
					${item.description ? `<span class="cmd-result-desc">${escapeHtml(item.description)}</span>` : ''}
				</div>
			`
		})
		.join('')

	resultsElement.querySelectorAll('.cmd-result-item').forEach((el, index) => {
		el.addEventListener('click', () => {
			selectedIndex = index
			const item = items[index]
			item?.action()
		})
		el.addEventListener('mouseenter', () => {
			selectedIndex = index
			updateSelection()
		})
	})
}

function updateSelection(): void {
	if (!resultsElement) return
	resultsElement.querySelectorAll('.cmd-result-item').forEach((el, index) => {
		el.classList.toggle('cmd-result-selected', index === selectedIndex)
	})
	const selected = resultsElement.querySelector('.cmd-result-selected')
	if (selected) {
		selected.scrollIntoView({block: 'nearest'})
	}
}

async function refreshItems(): Promise<void> {
	const settings = await window.ipcRenderer.invoke('settings:get')
	settingsCache = {
		urls: settings.urls,
		hotkey: settings.hotkey,
		searchEngine: settings.searchEngine,
		paletteShortcut: settings.paletteShortcut,
	}
	currentItems = buildCommandItems()
	const query = inputElement?.value || ''
	const filtered = filterItems(query)
	renderResults(filtered)
}

async function showPalette(): Promise<void> {
	if (paletteVisible) return
	paletteVisible = true
	paletteElement?.classList.add('cmd-palette--visible')
	inputElement?.focus()
	await refreshItems()
}

function hidePalette(): void {
	if (!paletteVisible) return
	paletteVisible = false
	paletteElement?.classList.remove('cmd-palette--visible')
	if (inputElement) inputElement.value = ''
	selectedIndex = -1
}

export function togglePalette(): void {
	if (paletteVisible) {
		hidePalette()
	} else {
		showPalette()
	}
}

const debouncedRefresh = debounce(async () => {
	if (paletteVisible && inputElement) {
		const query = inputElement.value
		const filtered = filterItems(query)
		renderResults(filtered)
	}
}, 150)

export const initCommandPalette = async (navigate: (url: string) => void) => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	if (!app) return

	navigateCallback = navigate

	const settings = await window.ipcRenderer.invoke('settings:get')
	const shortcutDisplay = settings.paletteShortcut
		.replace('CmdOrCtrl', 'Ctrl')
		.replace('Shift+', 'Shift+')

	paletteElement = document.createElement('div')
	paletteElement.id = 'command-palette'
	paletteElement.className = 'cmd-palette'
	paletteElement.innerHTML = `
		<div class="cmd-palette-overlay"></div>
		<div class="cmd-palette-window">
			<div class="cmd-palette-header">
				<kbd class="cmd-palette-shortcut">${escapeHtml(shortcutDisplay)}</kbd>
				<span class="cmd-palette-title">Command Palette</span>
			</div>
			<input type="text" id="cmd-input" class="cmd-palette-input" placeholder="Type a command or search..." autocomplete="off" spellcheck="false" />
			<div id="cmd-results" class="cmd-palette-results"></div>
		</div>
	`
	app.appendChild(paletteElement)

	inputElement = paletteElement.querySelector('#cmd-input')!
	resultsElement = paletteElement.querySelector('#cmd-results')!

	paletteElement
		.querySelector('.cmd-palette-overlay')
		?.addEventListener('click', hidePalette)

	inputElement.addEventListener('input', () => {
		selectedIndex = -1
		debouncedRefresh()
	})

	inputElement.addEventListener('keydown', e => {
		const items =
			resultsElement?.querySelectorAll(
				'.cmd-result-item:not(.cmd-result-empty)',
			) || []
		const itemCount = items.length

		switch (e.key) {
			case 'Escape':
				e.preventDefault()
				hidePalette()
				break
			case 'ArrowDown':
				e.preventDefault()
				selectedIndex = Math.min(selectedIndex + 1, itemCount - 1)
				updateSelection()
				break
			case 'ArrowUp':
				e.preventDefault()
				selectedIndex = Math.max(selectedIndex - 1, 0)
				updateSelection()
				break
			case 'Enter':
				e.preventDefault()
				if (selectedIndex >= 0 && selectedIndex < itemCount && inputElement) {
					const item = filterItems(inputElement.value)[selectedIndex]
					item?.action()
				}
				break
			case 'Tab':
				e.preventDefault()
				break
		}
	})

	window.ipcRenderer.on('settings:updated', async () => {
		await refreshItems()
	})

	window.ipcRenderer.on('palette:toggle', () => {
		togglePalette()
	})

	const isMac =
		/Mac/.test(navigator.platform) || /Mac/.test(navigator.userAgent)

	const shortcut = settings.paletteShortcut || 'CmdOrCtrl+Shift+P'
	const normalizedShortcut = shortcut.replace(
		'CmdOrCtrl',
		isMac ? 'Meta' : 'Control',
	)

	document.addEventListener('keydown', e => {
		const ctrl = isMac ? e.metaKey : e.ctrlKey
		const shift = e.shiftKey

		const parts = normalizedShortcut.toLowerCase().split('+')
		const needsCtrl =
			parts.includes('ctrl') ||
			parts.includes('control') ||
			parts.includes('meta')
		const needsShift = parts.includes('shift')
		const key = parts[parts.length - 1]

		if (
			needsCtrl &&
			ctrl &&
			needsShift &&
			shift &&
			e.key.toLowerCase() === key
		) {
			e.preventDefault()
			togglePalette()
		}
	})
}
