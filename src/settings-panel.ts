let panelVisible = false
let panelElement: HTMLElement | null = null

export const initSettingsPanel = () => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	if (!app) return

	panelElement = document.createElement('div')
	panelElement.id = 'settings-panel'
	panelElement.classList.add('settings-panel')
	app.appendChild(panelElement)

	;(window as any).toggleSettingsPanel = togglePanel
	window.ipcRenderer.on('settings:toggle', togglePanel)
}

function togglePanel(): void {
	panelVisible = !panelVisible
	console.log('Settings panel toggle:', panelVisible)
	if (!panelElement) return
	panelElement.classList.toggle('settings-panel--visible', panelVisible)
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
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
			renderUrlList(settings.urls)
		})

	document
		.getElementById('settings-hotkey')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.hotkey = target.value
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		})

	document
		.getElementById('settings-show-url-in-tray')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.showPagesInTray = target.checked
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		})

	document.querySelectorAll('input[name="navPosition"]').forEach(radio => {
		radio.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.navPosition = target.value as 'top' | 'left'
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		})
	})

	document
		.getElementById('settings-launch-login')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.launchAtLogin = target.checked
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		})

	document
		.getElementById('settings-start-minimized')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.startMinimized = target.checked
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		})

	document
		.getElementById('settings-minimize-tray')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.minimizeToTray = target.checked
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		})

	document
		.getElementById('settings-show-nav-controls')
		?.addEventListener('change', async e => {
			const target = e.target as HTMLInputElement
			settings.showNavControls = target.checked
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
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
					lastActiveUrl: '',
				}
				await window.ipcRenderer.invoke('settings:set', defaultSettings)
				window.ipcRenderer.send('settings:updated')
				renderPanel()
			}
		})
}

async function renderUrlList(
	urls: Array<{name: string; url: string; icon?: string}>,
): Promise<void> {
	const container = document.getElementById('settings-urls')
	if (!container) return

	container.innerHTML = ''
	urls.forEach((entry, index) => {
		const row = document.createElement('div')
		row.classList.add('settings-url-row')
		row.innerHTML = `
			<input type="text" class="settings-url-icon" value="${escapeHtml(entry.icon || '')}" placeholder="Icon URL (optional)" style="max-width: 120px;" />
			<input type="text" class="settings-url-name" value="${escapeHtml(entry.name)}" placeholder="Name" />
			<input type="text" class="settings-url-value" value="${escapeHtml(entry.url)}" placeholder="https://example.com" />
			<button type="button" class="settings-url-delete">&times;</button>
		`

		const iconInput = row.querySelector<HTMLInputElement>('.settings-url-icon')!
		const nameInput = row.querySelector<HTMLInputElement>('.settings-url-name')!
		const urlInput = row.querySelector<HTMLInputElement>('.settings-url-value')!
		const deleteBtn = row.querySelector<HTMLButtonElement>(
			'.settings-url-delete',
		)!

		const updateEntry = async () => {
			entry.name = nameInput.value
			entry.url = urlInput.value
			entry.icon = iconInput.value || undefined
			const settings = await window.ipcRenderer.invoke('settings:get')
			settings.urls = urls
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
		}

		urlInput.addEventListener('blur', async () => {
			const validated = await window.ipcRenderer.invoke(
				'settings:validate-url',
				urlInput.value,
			)
			if (validated !== urlInput.value) {
				urlInput.value = validated
				entry.url = validated
				const settings = await window.ipcRenderer.invoke('settings:get')
				settings.urls = urls
				await window.ipcRenderer.invoke('settings:set', settings)
				window.ipcRenderer.send('settings:updated')
			}
		})
		iconInput.addEventListener('input', updateEntry)
		nameInput.addEventListener('input', updateEntry)
		urlInput.addEventListener('input', updateEntry)
		deleteBtn.addEventListener('click', async () => {
			urls.splice(index, 1)
			const settings = await window.ipcRenderer.invoke('settings:get')
			settings.urls = urls
			await window.ipcRenderer.invoke('settings:set', settings)
			window.ipcRenderer.send('settings:updated')
			renderUrlList(urls)
		})

		container.appendChild(row)
	})
}

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}
