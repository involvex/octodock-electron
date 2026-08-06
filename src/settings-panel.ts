import {escapeHtml, debounce} from './utils.ts'

let panelVisible = false
let panelElement: HTMLElement | null = null

function showToast(message: string): void {
	const existing = document.getElementById('settings-toast')
	if (existing) existing.remove()
	const toast = document.createElement('div')
	toast.id = 'settings-toast'
	toast.className = 'settings-toast'
	toast.textContent = message
	document.body.appendChild(toast)
	setTimeout(() => toast.remove(), 3000)
}

async function saveSettingsSafe(settings: unknown): Promise<boolean> {
	try {
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
		return true
	} catch {
		showToast('Failed to save settings')
		return false
	}
}

export const initSettingsPanel = () => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	if (!app) return

	panelElement = document.createElement('div')
	panelElement.id = 'settings-panel'
	panelElement.classList.add('settings-panel')
	app.appendChild(panelElement)

	const backdrop = document.createElement('div')
	backdrop.id = 'settings-panel-backdrop'
	backdrop.classList.add('settings-panel__backdrop')
	app.appendChild(backdrop)

	backdrop.addEventListener('click', () => {
		togglePanel()
	})

	window.toggleSettingsPanel = togglePanel
	window.ipcRenderer.on('settings:toggle', togglePanel)
}

function togglePanel(): void {
	panelVisible = !panelVisible
	console.log('Settings panel toggle:', panelVisible)
	if (!panelElement) return
	panelElement.classList.toggle('settings-panel--visible', panelVisible)
	document
		.getElementById('settings-panel-backdrop')
		?.classList.toggle('settings-panel__backdrop--visible', panelVisible)
	if (panelVisible) {
		renderPanel()
	}
}

async function renderPanel(): Promise<void> {
	if (!panelElement) return
	const settings = await window.ipcRenderer.invoke('settings:get')

	panelElement.innerHTML = `
		<div class="settings-panel__header">
			<h2>Settings</h2>
			<button id="settings-close" type="button" class="settings-panel__close">&times;</button>
		</div>
		<div class="settings-panel__section">
			<h3>Navigation URLs</h3>
			<div id="settings-urls"></div>
			<button id="settings-add-url" type="button">+ Add URL</button>
		</div>
		<div class="settings-panel__section">
			<h3>Global Hotkey</h3>
			<input type="text" id="settings-hotkey" value="${escapeHtml(settings.hotkey)}" placeholder="CmdOrCtrl+Shift+s" />
		</div>
		<div class="settings-panel__section">
			<h3>Command Palette Shortcut</h3>
			<input type="text" id="settings-palette-shortcut" value="${escapeHtml(settings.paletteShortcut || 'CmdOrCtrl+Shift+P')}" placeholder="CmdOrCtrl+Shift+P" />
			<p class="settings-hint">Press this shortcut to open the command palette</p>
		</div>
		<div class="settings-panel__section">
			<h3>Search Engine</h3>
			<select id="settings-search-engine">
				<option value="google" ${settings.searchEngine?.provider === 'google' ? 'selected' : ''}>Google</option>
				<option value="bing" ${settings.searchEngine?.provider === 'bing' ? 'selected' : ''}>Bing</option>
				<option value="duckduckgo" ${settings.searchEngine?.provider === 'duckduckgo' ? 'selected' : ''}>DuckDuckGo</option>
				<option value="custom" ${settings.searchEngine?.provider === 'custom' ? 'selected' : ''}>Custom</option>
			</select>
			<div id="settings-custom-search-template" style="display: ${settings.searchEngine?.provider === 'custom' ? 'block' : 'none'};">
				<input type="text" id="settings-custom-template" value="${escapeHtml(settings.searchEngine?.customTemplate || '')}" placeholder="https://example.com/search?q=QUERY" />
				<p class="settings-hint">Use QUERY as placeholder for the search term</p>
			</div>
		</div>
		<div class="settings-panel__section">
			<h3>Tray</h3>
			<label>
				<input type="checkbox" id="settings-show-url-in-tray" ${settings.showPagesInTray ? 'checked' : ''} />
				Show pages in tray menu
			</label>
		</div>
		<div class="settings-panel__section">
			<h3>Navigation</h3>
			<label>
				<input type="radio" id="settings-nav-top" name="navPosition" value="top" ${settings.navPosition === 'top' ? 'checked' : ''} />
				Top bar
			</label>
			<label>
				<input type="radio" id="settings-nav-left" name="navPosition" value="left" ${settings.navPosition === 'left' ? 'checked' : ''} />
				Left sidebar
			</label>
		</div>
		<div class="settings-panel__section">
			<h3>Startup</h3>
			<label>
				<input type="checkbox" id="settings-launch-login" ${settings.launchAtLogin ? 'checked' : ''} />
				Launch at login
			</label>
			<label>
				<input type="checkbox" id="settings-start-minimized" ${settings.startMinimized ? 'checked' : ''} />
				Start minimized
			</label>
		</div>
		<div class="settings-panel__section">
			<h3>Behavior</h3>
			<label>
				<input type="checkbox" id="settings-minimize-tray" ${settings.minimizeToTray ? 'checked' : ''} />
				Minimize to tray on close
			</label>
			<label>
				<input type="checkbox" id="settings-show-nav-controls" ${settings.showNavControls ? 'checked' : ''} />
				Show navigation controls (back/forward/reload)
			</label>
			<label>
				<input type="checkbox" id="settings-show-address-bar" ${settings.showAddressBar ? 'checked' : ''} />
				Show address bar
			</label>
		</div>
		<div class="settings-panel__section settings-panel__about">
			<h3>About</h3>
			<p class="settings-about-text">OctoDock v0.1.0</p>
			<p class="settings-about-text">A desktop web dock for quick access to your favorite services.</p>
		</div>
		<div class="settings-panel__section">
			<button id="settings-reset" type="button" class="settings-reset-btn">Reset to Defaults</button>
		</div>
	`

	document.getElementById('settings-close')?.addEventListener('click', () => {
		togglePanel()
	})

	renderUrlList(settings.urls)

	document
		.getElementById('settings-add-url')
		?.addEventListener('click', async () => {
			settings.urls.push({name: '', url: '', icon: undefined})
			await saveSettingsSafe(settings)
			renderUrlList(settings.urls)
		})

	document
		.getElementById('settings-hotkey')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.hotkey = target.value
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-palette-shortcut')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			const valid = await window.ipcRenderer.invoke(
				'settings:validate-hotkey',
				target.value,
			)
			if (!valid && target.value.trim()) {
				target.style.borderColor = '#ff6b6b'
				return
			}
			target.style.borderColor = ''
			settings.paletteShortcut = target.value
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-search-engine')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLSelectElement
			const customDiv = document.getElementById(
				'settings-custom-search-template',
			)
			if (customDiv) {
				customDiv.style.display = target.value === 'custom' ? 'block' : 'none'
			}
			settings.searchEngine = {
				...settings.searchEngine,
				provider: target.value as 'google' | 'bing' | 'duckduckgo' | 'custom',
			}
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-custom-template')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.searchEngine = {
				...settings.searchEngine,
				customTemplate: target.value,
			}
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-show-url-in-tray')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.showPagesInTray = target.checked
			await saveSettingsSafe(settings)
		})

	document.querySelectorAll('input[name="navPosition"]').forEach(radio => {
		radio.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.navPosition = target.value as 'top' | 'left'
			await saveSettingsSafe(settings)
		})
	})

	document
		.getElementById('settings-launch-login')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.launchAtLogin = target.checked
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-start-minimized')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.startMinimized = target.checked
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-minimize-tray')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.minimizeToTray = target.checked
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-show-nav-controls')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.showNavControls = target.checked
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-show-address-bar')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.showAddressBar = target.checked
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-reset')
		?.addEventListener('click', async () => {
			if (confirm('Reset all settings to defaults? This cannot be undone.')) {
				const defaultSettings = {
					windowBounds: {width: 800, height: 600, x: 100, y: 100},
					urls: [
						{name: 'GitHub', url: 'https://github.com'},
						{name: 'NPM', url: 'https://www.npmjs.com/'},
					],
					hotkey: 'CmdOrCtrl+Shift+s',
					showPagesInTray: true,
					navPosition: 'top' as const,
					launchAtLogin: false,
					startMinimized: false,
					minimizeToTray: false,
					showNavControls: true,
					showAddressBar: false,
					lastActiveUrl: '',
					alwaysOnTop: false,
					searchEngine: {provider: 'google' as const},
					paletteShortcut: 'CmdOrCtrl+Shift+P',
				}
				await saveSettingsSafe(defaultSettings)
				renderPanel()
			}
		})
}

async function renderUrlList(
	urls: Array<{name: string; url: string; icon?: string}>,
): Promise<void> {
	const container = document.getElementById('settings-urls')
	if (!container) return

	let draggedIndex = -1

	container.innerHTML = ''
	container.addEventListener('dragover', (e: DragEvent) => {
		e.preventDefault()
		if (draggedIndex === -1) return
		const rows = [...container.querySelectorAll('.settings-url-row')]
		rows.forEach(r => r.classList.remove('settings-url-row--drop-target'))
		const target = (e.target as HTMLElement).closest(
			'.settings-url-row',
		) as HTMLElement | null
		if (!target) return
		const targetIndex = Number(target.dataset.index)
		if (targetIndex === draggedIndex) return
		target.classList.add('settings-url-row--drop-target')
	})

	container.addEventListener('dragend', () => {
		draggedIndex = -1
		container.querySelectorAll('.settings-url-row').forEach(r => {
			r.classList.remove(
				'settings-url-row--dragging',
				'settings-url-row--drop-target',
			)
		})
	})

	urls.forEach((entry, index) => {
		const row = document.createElement('div')
		row.classList.add('settings-url-row')
		row.draggable = true
		row.dataset.index = String(index)
		row.innerHTML = `
			<button type="button" class="settings-url-drag" aria-label="Drag to reorder" title="Drag to reorder">≡</button>
			<input type="text" class="settings-url-icon" value="${escapeHtml(entry.icon || '')}" placeholder="Icon URL (optional)" style="max-width: 120px;" />
			<input type="text" class="settings-url-name" value="${escapeHtml(entry.name)}" placeholder="Name" />
			<input type="text" class="settings-url-value" value="${escapeHtml(entry.url)}" placeholder="https://example.com" />
			<button type="button" class="settings-url-delete">&times;</button>
		`

		const dragHandle =
			row.querySelector<HTMLButtonElement>('.settings-url-drag')!
		const iconInput = row.querySelector<HTMLInputElement>('.settings-url-icon')!
		const nameInput = row.querySelector<HTMLInputElement>('.settings-url-name')!
		const urlInput = row.querySelector<HTMLInputElement>('.settings-url-value')!
		const deleteBtn = row.querySelector<HTMLButtonElement>(
			'.settings-url-delete',
		)!

		dragHandle.addEventListener('mousedown', () => {
			row.draggable = true
		})
		dragHandle.addEventListener('mouseup', () => {
			row.draggable = false
		})

		row.addEventListener('dragstart', e => {
			draggedIndex = index
			row.classList.add('settings-url-row--dragging')
			e.dataTransfer?.setData('text/plain', String(index))
			e.dataTransfer!.effectAllowed = 'move'
		})

		row.addEventListener('dragend', () => {
			draggedIndex = -1
			container.querySelectorAll('.settings-url-row').forEach(r => {
				r.classList.remove(
					'settings-url-row--dragging',
					'settings-url-row--drop-target',
				)
			})
		})

		row.addEventListener('drop', e => {
			e.preventDefault()
			if (draggedIndex === -1 || draggedIndex === index) return
			const resolve = async () => {
				const [item] = urls.splice(draggedIndex, 1)
				urls.splice(index, 0, item)
				const settings = await window.ipcRenderer.invoke('settings:get')
				settings.urls = urls
				await saveSettingsSafe(settings)
				draggedIndex = -1
				renderUrlList(urls)
			}
			void resolve()
		})

		const updateEntry = async () => {
			entry.name = nameInput.value
			entry.url = urlInput.value
			entry.icon = iconInput.value || undefined
			const settings = await window.ipcRenderer.invoke('settings:get')
			settings.urls = urls
			await saveSettingsSafe(settings)
		}

		const debouncedUpdate = debounce(updateEntry, 300)

		urlInput.addEventListener('input', () => {
			const value = urlInput.value.trim()
			if (value && !/^https?:\/\//i.test(value)) {
				urlInput.classList.add('settings-input--error')
			} else {
				urlInput.classList.remove('settings-input--error')
			}
			debouncedUpdate()
		})

		urlInput.addEventListener('blur', async () => {
			const validated = await window.ipcRenderer.invoke(
				'settings:validate-url',
				urlInput.value,
			)
			if (validated !== urlInput.value) {
				urlInput.value = validated
				urlInput.classList.remove('settings-input--error')
				entry.url = validated
				const settings = await window.ipcRenderer.invoke('settings:get')
				settings.urls = urls
				await saveSettingsSafe(settings)
			}
		})

		iconInput.addEventListener('input', debouncedUpdate)
		nameInput.addEventListener('input', debouncedUpdate)

		deleteBtn.addEventListener('click', async () => {
			urls.splice(index, 1)
			const settings = await window.ipcRenderer.invoke('settings:get')
			settings.urls = urls
			await saveSettingsSafe(settings)
			renderUrlList(urls)
		})

		container.appendChild(row)
	})
}
