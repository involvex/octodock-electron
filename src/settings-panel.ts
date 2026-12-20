import {debounce, escapeHtml} from './utils.ts'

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
		return true
	} catch {
		showToast('Failed to save settings')
		return false
	}
}

function applyTheme(theme: 'light' | 'dark' | 'system'): void {
	const resolved =
		theme === 'system'
			? window.matchMedia('(prefers-color-scheme: dark)').matches
				? 'dark'
				: 'light'
			: theme
	document.documentElement.setAttribute('data-theme', resolved)
}

export const initSettingsPanel = () => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	if (!app) return

	window.ipcRenderer.invoke('settings:get').then(settings => {
		applyTheme(settings.theme)
	})

	window.ipcRenderer.on('settings:updated', () => {
		window.ipcRenderer.invoke('settings:get').then(settings => {
			applyTheme(settings.theme)
		})
	})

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
			<input type="text" id="settings-palette-shortcut" value="${escapeHtml(settings.paletteShortcut ?? 'CmdOrCtrl+Shift+P')}" placeholder="CmdOrCtrl+Shift+P" />
			<p class="settings-hint">Only triggers while OctoDock is focused. Leave empty to disable.</p>
		</div>
		<div class="settings-panel__section">
			<h3>Always on Top Hotkey</h3>
			<input type="text" id="settings-always-on-top-hotkey" value="${escapeHtml(settings.alwaysOnTopHotkey)}" placeholder="CmdOrCtrl+Shift+T (optional)" />
			<p class="settings-hint">Global shortcut to toggle always-on-top. Leave empty to disable.</p>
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
			<div class="settings-sidebar-mode">
				<label>
					<input type="radio" id="settings-sidebar-compact" name="sidebarMode" value="compact" ${settings.sidebarMode === 'compact' ? 'checked' : ''} />
					Compact sidebar
				</label>
				<label>
					<input type="radio" id="settings-sidebar-expanded" name="sidebarMode" value="expanded" ${settings.sidebarMode === 'expanded' ? 'checked' : ''} />
					Expanded sidebar
				</label>
			</div>
			<label>
				<input type="checkbox" id="settings-compact-hover-expand" ${settings.compactHoverExpand ? 'checked' : ''} ${settings.sidebarMode !== 'compact' ? 'disabled' : ''} />
				Expand sidebar on hover (compact mode only)
			</label>
			<p class="settings-hint">Compact mode shows icons only. Hover over the sidebar to expand temporarily.</p>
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
			<label>
				<input type="checkbox" id="settings-auto-check-updates" ${settings.autoCheckUpdates ? 'checked' : ''} />
				Automatically check for updates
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
			<label>
				<input type="checkbox" id="settings-show-tabs" ${settings.showTabs ? 'checked' : ''} />
				Show tabs
			</label>
		</div>
		<div class="settings-panel__section">
			<h3>Appearance</h3>
			<label>
				<input type="radio" id="settings-theme-system" name="theme" value="system" ${settings.theme === 'system' ? 'checked' : ''} />
				System
			</label>
			<label>
				<input type="radio" id="settings-theme-light" name="theme" value="light" ${settings.theme === 'light' ? 'checked' : ''} />
				Light
			</label>
			<label>
				<input type="radio" id="settings-theme-dark" name="theme" value="dark" ${settings.theme === 'dark' ? 'checked' : ''} />
				Dark
			</label>
			<div class="settings-opacity-row">
				<label for="settings-opacity">Window opacity</label>
				<input type="range" id="settings-opacity" min="0.5" max="1" step="0.05" value="${settings.opacity}" />
				<span class="settings-opacity-value">${Math.round(settings.opacity * 100)}%</span>
			</div>
			<div class="settings-button-size">
				<label>
					<input type="radio" id="settings-btn-sm" name="buttonSize" value="sm" ${settings.buttonSize === 'sm' ? 'checked' : ''} />
					Small
				</label>
				<label>
					<input type="radio" id="settings-btn-md" name="buttonSize" value="md" ${settings.buttonSize === 'md' ? 'checked' : ''} />
					Medium
				</label>
				<label>
					<input type="radio" id="settings-btn-lg" name="buttonSize" value="lg" ${settings.buttonSize === 'lg' ? 'checked' : ''} />
					Large
				</label>
			</div>
		</div>
		<div class="settings-panel__section">
			<h3>Tray Icon</h3>
			<div class="settings-tray-icon-row">
				<button id="settings-tray-icon" type="button" class="settings-backup-btn">Choose Icon</button>
				<button id="settings-tray-icon-reset" type="button" class="settings-backup-btn">Reset</button>
			</div>
			<p class="settings-hint">Select a custom icon (.png, .ico) for the system tray. Leave empty for default.</p>
		</div>
		<div class="settings-panel__section">
			<h3>Security</h3>
			<label>
				<input type="checkbox" id="settings-allowlist" ${settings.navigateAllowlist ? 'checked' : ''} />
				Restrict navigation to bookmarked URLs
			</label>
			<div class="settings-csp-row">
				<label for="settings-csp">Custom CSP Header</label>
				<input type="text" id="settings-csp" value="${escapeHtml(settings.cspHeader)}" placeholder="default-src 'self'; script-src 'self'" />
				<p class="settings-hint">Content Security Policy header for the webview</p>
			</div>
		</div>
		<div class="settings-panel__section">
			<h3>Custom CSS</h3>
			<textarea id="settings-custom-css" class="settings-custom-css" placeholder="body { background: red; }">${escapeHtml(settings.customCss)}</textarea>
			<p class="settings-hint">CSS injected into every loaded webview page</p>
		</div>
		<div class="settings-panel__section settings-panel__about">
			<h3>About</h3>
			<p class="settings-about-text" id="settings-about-version">OctoDock</p>
			<p class="settings-about-text">A desktop web dock for quick access to your favorite services.</p>
			<button id="settings-check-updates" type="button" class="settings-backup-btn">Check for updates</button>
		</div>
		<div class="settings-panel__section">
			<h3>Google Session</h3>
			<div class="settings-backup-row">
				<button id="settings-import-chrome" type="button" class="settings-backup-btn">Import from Chrome</button>
			</div>
			<p class="settings-hint">Copy your logged-in Google session (Keep, Gmail, Drive) from desktop Chrome into OctoDock. Chrome stays untouched — its cookie store is only read. On recent Chrome versions automatic import is blocked by app-bound encryption — use the manual paste below instead.</p>
			<textarea id="settings-cookie-text" class="settings-custom-css" rows="4" placeholder='Paste a Cookie-Editor export here (JSON array or name=value; …)' spellcheck="false"></textarea>
			<div class="settings-backup-row">
				<button id="settings-import-cookie-text" type="button" class="settings-backup-btn">Import pasted cookies</button>
			</div>
		</div>
		<div class="settings-panel__section">
			<h3>Backup</h3>
			<div class="settings-backup-row">
				<button id="settings-export" type="button" class="settings-backup-btn">Export Settings</button>
				<button id="settings-import" type="button" class="settings-backup-btn">Import Settings</button>
			</div>
			<p class="settings-hint">Export your current settings to a file or import from a previously exported file.</p>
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
			const valid = await window.ipcRenderer.invoke(
				'settings:validate-hotkey',
				target.value,
			)
			if (!valid && target.value.trim()) {
				target.style.borderColor = '#ff6b6b'
				showToast('Invalid or already-in-use global hotkey')
				return
			}
			target.style.borderColor = ''
			settings.hotkey = target.value
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-palette-shortcut')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			const valid = await window.ipcRenderer.invoke(
				'settings:validate-local-shortcut',
				target.value,
			)
			if (!valid && target.value.trim()) {
				target.style.borderColor = '#ff6b6b'
				showToast('Invalid shortcut (include a modifier or function key)')
				return
			}
			target.style.borderColor = ''
			settings.paletteShortcut = target.value
			await saveSettingsSafe(settings)
		})

	document
		.getElementById('settings-always-on-top-hotkey')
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
			settings.alwaysOnTopHotkey = target.value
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
		.getElementById('settings-auto-check-updates')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.autoCheckUpdates = target.checked
			await saveSettingsSafe(settings)
		})

	void window.ipcRenderer.invoke('app:get-version').then((version: string) => {
		const el = document.getElementById('settings-about-version')
		if (el) el.textContent = `OctoDock v${version}`
	})

	document
		.getElementById('settings-check-updates')
		?.addEventListener('click', () => {
			void window.ipcRenderer.invoke('updates:check')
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
		.getElementById('settings-show-tabs')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.showTabs = target.checked
			await saveSettingsSafe(settings)
		})

	document.querySelectorAll('input[name="theme"]').forEach(radio => {
		radio.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.theme = target.value as 'light' | 'dark' | 'system'
			await saveSettingsSafe(settings)
			applyTheme(settings.theme)
		})
	})

	const opacitySlider = document.getElementById(
		'settings-opacity',
	) as HTMLInputElement | null
	const opacityValue = document.querySelector('.settings-opacity-value')
	if (opacitySlider) {
		opacitySlider.addEventListener('input', () => {
			const value = parseFloat(opacitySlider.value)
			if (opacityValue) opacityValue.textContent = `${Math.round(value * 100)}%`
			window.ipcRenderer.send('settings:set-opacity', value)
		})
		opacitySlider.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.opacity = parseFloat(target.value)
			await saveSettingsSafe(settings)
		})
	}

	document.querySelectorAll('input[name="sidebarMode"]').forEach(radio => {
		radio.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.sidebarMode = target.value as 'compact' | 'expanded'
			const hoverExpandCheckbox = document.getElementById(
				'settings-compact-hover-expand',
			) as HTMLInputElement | null
			if (hoverExpandCheckbox) {
				hoverExpandCheckbox.disabled = settings.sidebarMode !== 'compact'
			}
			await saveSettingsSafe(settings)
		})
	})

	document
		.getElementById('settings-compact-hover-expand')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.compactHoverExpand = target.checked
			await saveSettingsSafe(settings)
		})

	document.querySelectorAll('input[name="buttonSize"]').forEach(radio => {
		radio.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.buttonSize = target.value as 'sm' | 'md' | 'lg'
			await saveSettingsSafe(settings)
		})
	})

	document
		.getElementById('settings-export')
		?.addEventListener('click', async () => {
			const success = await window.ipcRenderer.invoke('settings:export')
			if (success) {
				showToast('Settings exported')
			} else {
				showToast('Export canceled')
			}
		})

	document
		.getElementById('settings-import')
		?.addEventListener('click', async () => {
			const success = await window.ipcRenderer.invoke('settings:import')
			if (success) {
				showToast('Settings imported')
				renderPanel()
			} else {
				showToast('Import failed or canceled')
			}
		})

	document
		.getElementById('settings-import-chrome')
		?.addEventListener('click', async () => {
			const button = document.getElementById(
				'settings-import-chrome',
			) as HTMLButtonElement | null
			button?.setAttribute('disabled', '')
			showToast('Reading Chrome cookies…')
			try {
				const result = (await window.ipcRenderer.invoke(
					'cookies:import-chrome-google',
				)) as {
					ok?: boolean
					imported?: number
					error?: string
				} | null
				if (result?.ok) {
					showToast(
						`Imported ${result.imported ?? 0} Google cookies — open Keep or Gmail`,
					)
				} else {
					showToast(`Chrome import failed: ${result?.error ?? 'unknown error'}`)
				}
			} catch {
				showToast('Chrome import failed')
			} finally {
				button?.removeAttribute('disabled')
			}
		})

	document
		.getElementById('settings-import-cookie-text')
		?.addEventListener('click', async () => {
			const area = document.getElementById(
				'settings-cookie-text',
			) as HTMLTextAreaElement | null
			const text = area?.value.trim() ?? ''
			if (!text) {
				showToast('Paste a Cookie-Editor export first')
				return
			}
			try {
				const result = (await window.ipcRenderer.invoke(
					'cookies:import-text',
					text,
				)) as {ok?: boolean; imported?: number; error?: string} | null
				if (result?.ok) {
					showToast(
						`Imported ${result.imported ?? 0} cookies — open Keep or Gmail`,
					)
					if (area) area.value = ''
				} else {
					showToast(`Cookie import failed: ${result?.error ?? 'unknown error'}`)
				}
			} catch {
				showToast('Cookie import failed')
			}
		})

	document
		.getElementById('settings-tray-icon')
		?.addEventListener('click', async () => {
			const result = await window.ipcRenderer.invoke('settings:open-file', {
				title: 'Choose Tray Icon',
				filters: [{name: 'Images', extensions: ['png', 'ico', 'jpg', 'jpeg']}],
				properties: ['openFile'],
			})
			if (result) {
				settings.customTrayIcon = result
				await saveSettingsSafe(settings)
				window.ipcRenderer.send('settings:set-tray-icon', result)
				showToast('Tray icon updated')
			}
		})

	document
		.getElementById('settings-tray-icon-reset')
		?.addEventListener('click', async () => {
			settings.customTrayIcon = ''
			await saveSettingsSafe(settings)
			window.ipcRenderer.send('settings:set-tray-icon', '')
			showToast('Tray icon reset')
		})

	document
		.getElementById('settings-allowlist')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.navigateAllowlist = target.checked
			await saveSettingsSafe(settings)
		})

	const cspInput = document.getElementById(
		'settings-csp',
	) as HTMLInputElement | null
	if (cspInput) {
		cspInput.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.cspHeader = target.value
			await saveSettingsSafe(settings)
			window.ipcRenderer.send('settings:set-csp', target.value)
		})
	}

	const customCss = document.getElementById(
		'settings-custom-css',
	) as HTMLTextAreaElement | null
	if (customCss) {
		customCss.addEventListener('input', () => {
			settings.customCss = customCss.value
		})
		customCss.addEventListener('change', async () => {
			await saveSettingsSafe(settings)
		})
	}

	document
		.getElementById('settings-reset')
		?.addEventListener('click', async () => {
			if (confirm('Reset all settings to defaults? This cannot be undone.')) {
				const defaultSettings = {
					windowBounds: {width: 800, height: 600, x: 100, y: 100},
					urls: [
						{name: 'GitHub', url: 'https://github.com', showInTray: true},
						{name: 'NPM', url: 'https://www.npmjs.com/', showInTray: true},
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
					alwaysOnTopHotkey: '',
					searchEngine: {provider: 'google' as const},
					paletteShortcut: 'CmdOrCtrl+Shift+P',
					theme: 'system' as const,
					opacity: 1,
					zoomLevels: {},
					showTabs: false,
					buttonSize: 'md' as const,
					sidebarMode: 'compact' as const,
					compactHoverExpand: true,
					scrollPositions: {},
					customCss: '',
					navigateAllowlist: false,
					cspHeader: '',
					customTrayIcon: '',
					autoCheckUpdates: true,
				}
				await saveSettingsSafe(defaultSettings)
				renderPanel()
			}
		})
}

async function renderUrlList(
	urls: Array<{name: string; url: string; icon?: string; showInTray: boolean}>,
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
			<input type="checkbox" class="settings-url-tray" ${entry.showInTray ? 'checked' : ''} title="Show in tray menu" />
			<input type="text" class="settings-url-icon" value="${escapeHtml(entry.icon || '')}" placeholder="Icon URL (optional)" style="max-width: 120px;" />
			<input type="text" class="settings-url-name" value="${escapeHtml(entry.name)}" placeholder="Name" />
			<input type="text" class="settings-url-value" value="${escapeHtml(entry.url)}" placeholder="https://example.com" />
			<button type="button" class="settings-url-delete">&times;</button>
		`

		const dragHandle =
			row.querySelector<HTMLButtonElement>('.settings-url-drag')!
		const trayCheck = row.querySelector<HTMLInputElement>('.settings-url-tray')!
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

		trayCheck.addEventListener('change', async () => {
			entry.showInTray = trayCheck.checked
			const settings = await window.ipcRenderer.invoke('settings:get')
			settings.urls = urls
			await saveSettingsSafe(settings)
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
