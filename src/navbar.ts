function getFaviconUrl(pageUrl: string): string {
	try {
		const url = new URL(pageUrl)
		return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=32`
	} catch {
		return ''
	}
}

let currentNavigateUrl: ((url: string) => void) | null = null

export const initNavbar = async () => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	const settings = await window.ipcRenderer.invoke('settings:get')

	renderNavbar(app, settings)

	window.ipcRenderer.on('settings:updated', async () => {
		const updatedSettings = await window.ipcRenderer.invoke('settings:get')
		renderNavbar(app, updatedSettings)
	})

	window.ipcRenderer.on('navigate-to', (_event, url: string) => {
		currentNavigateUrl?.(url)
	})
}

function renderNavbar(
	app: HTMLDivElement,
	settings: {
		urls: Array<{name: string; url: string; icon?: string}>
		hotkey: string
		navPosition: 'top' | 'left'
		showNavControls: boolean
		lastActiveUrl: string
	},
): void {
	const urlsHtml = settings.urls
		.map((entry: {name: string; url: string; icon?: string}, i: number) => {
			const hasName = entry.name.trim().length > 0
			const faviconUrl = entry.icon || getFaviconUrl(entry.url)

			if (!hasName && faviconUrl) {
				return `
						<button id="nav-url-${i}" type="button" class="nav-btn nav-btn--icon-only" title="${escapeHtml(entry.url)}">
							<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />
						</button>
					`
			}
			const label = hasName ? escapeHtml(entry.name) : escapeHtml(entry.url)
			if (faviconUrl) {
				return `
						<button id="nav-url-${i}" type="button" class="nav-btn">
							<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />
							<span class="nav-label">${label}</span>
						</button>
					`
			}
			return `<button id="nav-url-${i}" type="button" class="nav-btn">${label}</button>`
		})
		.join('')

	const navControlsHtml = settings.showNavControls
		? `
	<div class="nav-controls">
		<button id="nav-back" type="button" class="nav-ctrl-btn" title="Back">◀</button>
		<button id="nav-forward" type="button" class="nav-ctrl-btn" title="Forward">▶</button>
		<button id="nav-reload" type="button" class="nav-ctrl-btn" title="Reload">↻</button>
	</div>
`
		: ''

	app.innerHTML = `
		<nav id="navbar" data-position="${settings.navPosition}">
			${urlsHtml}
			${navControlsHtml}
			<button id="nav-settings" type="button" class="nav-btn nav-settings-btn" title="Settings">⚙</button>
		</nav>
		<main id="content">
			<webview
				id="content-view"
				src="${settings.lastActiveUrl || settings.urls[0]?.url || 'https://github.com'}"
				allowpopups
			></webview>
		</main>
	`

	document.getElementById('nav-settings')?.addEventListener('click', () => {
		;(window as any).toggleSettingsPanel?.()
	})

	const webview = document.getElementById('content-view') as HTMLElement | null
	if (!webview) return

	webview.addEventListener('did-fail-load', _e => {
		console.error('Webview failed to load:', (webview as any).getURL())
	})

	webview.addEventListener('did-finish-load', () => {
		const url = (webview as any).getURL()
		console.log('Webview finished loading:', url)
		window.ipcRenderer.send('webview:url-changed', url)
	})

	const navigate = (url: string) => {
		webview.setAttribute('src', url)
	}

	currentNavigateUrl = navigate

	settings.urls.forEach(
		(entry: {name: string; url: string; icon?: string}, i: number) => {
			document.getElementById(`nav-url-${i}`)?.addEventListener('click', () => {
				navigate(entry.url)
			})
		},
	)

	if (settings.showNavControls) {
		document.getElementById('nav-back')?.addEventListener('click', () => {
			;(webview as any).goBack?.()
		})
		document.getElementById('nav-forward')?.addEventListener('click', () => {
			;(webview as any).goForward?.()
		})
		document.getElementById('nav-reload')?.addEventListener('click', () => {
			;(webview as any).reload?.()
		})
	}

	document.addEventListener('keydown', (e: KeyboardEvent) => {
		if (!webview) return
		const mod = e.ctrlKey || e.metaKey

		if (mod && e.key === 'r') {
			e.preventDefault()
			;(webview as any).reload?.()
		}

		if (e.altKey && e.key === 'ArrowLeft') {
			e.preventDefault()
			;(webview as any).goBack?.()
		}

		if (e.altKey && e.key === 'ArrowRight') {
			e.preventDefault()
			;(webview as any).goForward?.()
		}

		if (mod && e.key >= '1' && e.key <= '9') {
			const index = parseInt(e.key) - 1
			if (index < settings.urls.length) {
				e.preventDefault()
				navigate(settings.urls[index].url)
			}
		}
	})
}

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}
