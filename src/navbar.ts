import {escapeHtml} from './utils.ts'

type BeforeInputPayload = {
	type: string
	key: string
	code: string
	shift: boolean
	control: boolean
	alt: boolean
	meta: boolean
}

interface BeforeInputEvent extends Event {
	input: BeforeInputPayload
}

function getFaviconUrl(pageUrl: string): string {
	try {
		const url = new URL(pageUrl)
		return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=32`
	} catch {
		return ''
	}
}

let currentNavigateUrl: ((url: string) => void) | null = null

// WhatsApp Web (and similar UA-sniffing sites) reject Electron's default
// webview User-Agent (contains `Electron/...`), showing an
// "update Chrome to version 100+" page even though our Chromium is newer.
// Spoof a plain Chrome UA so these sites treat the webview as Chrome.
function getChromeUserAgent(): string {
	const fallback =
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36'
	try {
		const match = navigator.userAgent.match(/Chrome\/(\S+)/)
		if (!match) return fallback
		const chromeVersion = match[1].split(' ')[0]
		return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/537.36`
	} catch {
		return fallback
	}
}

const CHROME_UA = getChromeUserAgent()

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
		paletteShortcut: string
		navPosition: 'top' | 'left'
		showNavControls: boolean
		showAddressBar: boolean
		lastActiveUrl: string
		zoomLevels: Record<string, number>
		buttonSize: 'sm' | 'md' | 'lg'
		sidebarMode: 'compact' | 'expanded'
		compactHoverExpand: boolean
		scrollPositions: Record<string, number>
		alwaysOnTop: boolean
	},
): void {
	const urlsHtml = settings.urls
		.map((entry: {name: string; url: string; icon?: string}, i: number) => {
			const hasName = entry.name.trim().length > 0
			const faviconUrl = entry.icon || getFaviconUrl(entry.url)
			const dataUrl = `data-url="${escapeHtml(entry.url)}"`

			if (!hasName && faviconUrl) {
				return `
						<button id="nav-url-${i}" type="button" class="nav-btn nav-btn--icon-only" title="${escapeHtml(entry.url)}" ${dataUrl}>
							<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />
						</button>
					`
			}
			const label = hasName ? escapeHtml(entry.name) : escapeHtml(entry.url)
			if (faviconUrl) {
				return `
						<button id="nav-url-${i}" type="button" class="nav-btn" ${dataUrl}>
							<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />
							<span class="nav-label">${label}</span>
						</button>
					`
			}
			return `<button id="nav-url-${i}" type="button" class="nav-btn" ${dataUrl}>${label}</button>`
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

	const addressBarHtml = settings.showAddressBar
		? `<div id="address-bar-wrapper"><input type="url" id="address-bar" class="address-bar" placeholder="https://example.com" /></div>`
		: ''

	const initialUrl =
		settings.lastActiveUrl || settings.urls[0]?.url || 'https://github.com'

	app.innerHTML = `
		${addressBarHtml}
		<div id="body-row">
			<nav id="navbar" data-position="${settings.navPosition}" data-button-size="${settings.buttonSize}" data-sidebar-mode="${settings.sidebarMode}" data-hover-expand="${settings.compactHoverExpand ? 'true' : 'false'}">
			${urlsHtml}
			${navControlsHtml}
			<button id="nav-always-on-top" type="button" class="nav-btn nav-btn--icon-only nav-btn--pin ${settings.alwaysOnTop ? 'nav-btn--active' : ''}" title="Toggle Always on Top">📌</button>
			<button id="nav-settings" type="button" class="nav-btn nav-settings-btn" title="Settings">⚙</button>
			</nav>
			<main id="content">
				<div id="webview-error" class="webview-error" hidden>
					<div class="webview-error-content">
						<p class="webview-error-title">Failed to load page</p>
						<p id="webview-error-url" class="webview-error-url"></p>
						<button id="webview-error-retry" type="button" class="webview-error-btn">Retry</button>
					</div>
				</div>
				<webview
					id="content-view"
					src="${initialUrl}"
					useragent="${CHROME_UA}"
					partition="persist:octodock"
					allowpopups
				></webview>
			</main>
		</div>
	`

	document.getElementById('nav-settings')?.addEventListener('click', () => {
		window.toggleSettingsPanel?.()
	})

	document
		.getElementById('nav-always-on-top')
		?.addEventListener('click', () => {
			window.ipcRenderer.send('settings:toggle-always-on-top')
		})

	window.ipcRenderer.on('webview:go-back', () => {
		const webview = document.getElementById(
			'content-view',
		) as WebviewElement | null
		webview?.goBack?.()
	})

	window.ipcRenderer.on('webview:go-forward', () => {
		const webview = document.getElementById(
			'content-view',
		) as WebviewElement | null
		webview?.goForward?.()
	})

	const webview = document.getElementById(
		'content-view',
	) as WebviewElement | null
	const errorOverlay = document.getElementById('webview-error')
	const errorUrl = document.getElementById('webview-error-url')
	const addressBar = document.getElementById(
		'address-bar',
	) as HTMLInputElement | null

	if (!webview) return

	webview.addEventListener('did-fail-load', _e => {
		const url = webview.getURL()
		console.error('Webview failed to load:', url)
		if (errorOverlay) {
			errorOverlay.removeAttribute('hidden')
			if (errorUrl) errorUrl.textContent = url || ''
		}
	})

	webview.addEventListener('did-finish-load', () => {
		const url = webview.getURL()
		console.log('Webview finished loading:', url)
		// Diagnostic: report what Google (or any page) actually sees in the
		// guest's main world — proves whether the preload spoof is active.
		if (/google\.com/.test(url)) {
			webview
				.executeJavaScript(
					`(() => ({spoof: !!window.__octodockSpoof, ua: navigator.userAgent, brands: navigator.userAgentData ? JSON.stringify(navigator.userAgentData.brands) : 'missing', webdriver: navigator.webdriver, plugins: navigator.plugins ? navigator.plugins.length : -1, pdf: !!navigator.pdfViewerEnabled, chrome: typeof window.chrome}))()`,
				)
				.then(fingerprint => {
					console.log('[octodock] guest fingerprint:', fingerprint)
				})
				.catch(() => {})
		}
		if (errorOverlay) errorOverlay.setAttribute('hidden', '')
		if (addressBar) addressBar.value = url
		window.ipcRenderer.send('webview:url-changed', url)

		restoreScrollPosition(url)

		const title = webview.getTitle()
		if (title) {
			const entry = settings.urls.find(u => u.url === url)
			if (entry && !entry.name) {
				const btn = document.querySelector<HTMLElement>(
					`[data-url="${CSS.escape(url)}"]`,
				)
				if (btn) {
					const label = btn.querySelector('.nav-label')
					if (label) label.textContent = title
				}
			}

			updateNotificationBadge(url, title)
		}

		const zoom = webview.getZoomLevel()
		if (zoom !== 0 && settings.zoomLevels[url] !== zoom) {
			settings.zoomLevels[url] = zoom
			window.ipcRenderer.invoke('settings:get').then(s => {
				s.zoomLevels = settings.zoomLevels
				window.ipcRenderer.invoke('settings:set', s)
			})
		}

		injectCustomCss()
	})

	webview.addEventListener(
		'will-navigate',
		async (e: Event & {url: string}) => {
			const s = (await window.ipcRenderer.invoke('settings:get')) as {
				navigateAllowlist: boolean
				urls: Array<{url: string}>
			}
			if (!s.navigateAllowlist) return
			const allowed = s.urls.some((u: {url: string}) => e.url.startsWith(u.url))
			if (!allowed) {
				e.preventDefault()
				console.warn('Blocked navigation to non-bookmarked URL:', e.url)
			}
		},
	)

	const injectCustomCss = async () => {
		const s = await window.ipcRenderer.invoke('settings:get')
		if (s.customCss && s.customCss.trim()) {
			const css = s.customCss.replace(/</g, '&lt;').replace(/>/g, '&gt;')
			await webview.executeJavaScript(`
				(() => {
					const style = document.createElement('style');
					style.id = 'octodock-custom-css';
					style.textContent = ${JSON.stringify(css)};
					document.head.appendChild(style);
				})()
			`)
		}
	}

	document
		.getElementById('webview-error-retry')
		?.addEventListener('click', () => {
			const url = webview.getURL() || webview.getAttribute('src') || ''
			navigate(url)
		})

	function updateNotificationBadge(url: string, title: string): void {
		const badgeMatch = title.match(/^\((\d+)\)/) ?? title.match(/^\[(\d+)\]/)
		const count = badgeMatch ? parseInt(badgeMatch[1]) : 0

		const btn = document.querySelector<HTMLElement>(
			`[data-url="${CSS.escape(url)}"]`,
		)
		if (!btn) return

		let badge = btn.querySelector<HTMLElement>('.nav-badge')
		if (count > 0) {
			if (!badge) {
				badge = document.createElement('span')
				badge.className = 'nav-badge'
				btn.appendChild(badge)
			}
			badge.textContent = count > 99 ? '99+' : String(count)
		} else if (badge) {
			badge.remove()
		}
	}

	const navigate = (url: string) => {
		const prevUrl = webview.getURL()
		if (prevUrl && prevUrl !== url) {
			const currentZoom = webview.getZoomLevel()
			if (currentZoom !== 0) {
				settings.zoomLevels[prevUrl] = currentZoom
			}
			webview
				.executeJavaScript('window.scrollY')
				.then(y => {
					if ((y as number) > 0) {
						settings.scrollPositions[prevUrl] = y as number
					}
				})
				.catch(() => {})
		}
		if (webview.getAttribute('useragent') !== CHROME_UA) {
			webview.setAttribute('useragent', CHROME_UA)
		}
		webview.setAttribute('src', url)
		const savedZoom = settings.zoomLevels[url]
		if (savedZoom) {
			webview.setZoomLevel(savedZoom)
		}
	}

	async function restoreScrollPosition(url: string): Promise<void> {
		const savedY = settings.scrollPositions[url]
		if (savedY && webview) {
			await webview.executeJavaScript(`window.scrollTo(0, ${savedY})`)
		}
	}

	currentNavigateUrl = navigate

	if (addressBar) {
		addressBar.addEventListener('keydown', e => {
			if (e.key === 'Enter') {
				e.preventDefault()
				let url = addressBar.value.trim()
				if (url && !/^https?:\/\//i.test(url)) {
					url = `https://${url}`
					addressBar.value = url
				}
				navigate(url)
			}
		})
	}

	settings.urls.forEach(
		(entry: {name: string; url: string; icon?: string}, i: number) => {
			document.getElementById(`nav-url-${i}`)?.addEventListener('click', () => {
				navigate(entry.url)
			})
		},
	)

	if (settings.showNavControls) {
		document.getElementById('nav-back')?.addEventListener('click', () => {
			webview.goBack?.()
		})
		document.getElementById('nav-forward')?.addEventListener('click', () => {
			webview.goForward?.()
		})
		document.getElementById('nav-reload')?.addEventListener('click', () => {
			webview.reload?.()
		})
	}

	webview.addEventListener('before-input-event', ((event: BeforeInputEvent) => {
		const {key, type, control, meta, alt} = event.input
		if (type !== 'keyDown') return
		const mod = control || meta

		if (mod && key.toLowerCase() === 'r') {
			webview.reload()
		}

		if (mod && key.toLowerCase() === 'l') {
			const bar = document.getElementById(
				'address-bar',
			) as HTMLInputElement | null
			bar?.focus()
			bar?.select()
		}

		if (mod && key === 'ArrowLeft') {
			webview.goBack()
		}

		if (mod && key === 'ArrowRight') {
			webview.goForward()
		}

		if (alt && key === 'ArrowLeft') {
			webview.goBack()
		}

		if (alt && key === 'ArrowRight') {
			webview.goForward()
		}

		if (mod && key >= '1' && key <= '9') {
			const index = parseInt(key) - 1
			if (index < settings.urls.length) {
				navigate(settings.urls[index].url)
			}
		}
	}) as EventListener)
}
