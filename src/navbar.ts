import {escapeHtml, getFaviconUrl} from './utils.ts'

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

interface NavbarSettings {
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
}

let currentNavigateUrl: ((url: string) => void) | null = null
let activeSettings: NavbarSettings | null = null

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

export const CHROME_UA = getChromeUserAgent()

function createBookmarkButton(
	entry: {name: string; url: string; icon?: string},
	index: number,
	onNavigate: (url: string) => void,
): HTMLButtonElement {
	const btn = document.createElement('button')
	btn.id = `nav-url-${index}`
	btn.type = 'button'
	btn.className = 'nav-btn nav-url-item'
	btn.setAttribute('data-url', entry.url)

	const hasName = entry.name.trim().length > 0
	const faviconUrl = entry.icon || getFaviconUrl(entry.url)

	if (!hasName && faviconUrl) {
		btn.classList.add('nav-btn--icon-only')
		btn.title = entry.url
		btn.innerHTML = `<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />`
	} else {
		const label = hasName ? escapeHtml(entry.name) : escapeHtml(entry.url)
		if (faviconUrl) {
			btn.innerHTML = `<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" /><span class="nav-label">${label}</span>`
		} else {
			btn.textContent = hasName ? entry.name : entry.url
		}
	}

	btn.addEventListener('click', () => {
		onNavigate(entry.url)
	})
	return btn
}

function applyNavbarSettings(
	settings: NavbarSettings,
	onNavigate: (url: string) => void,
): void {
	activeSettings = settings

	const addressBarWrapper = document.getElementById('address-bar-wrapper')
	if (addressBarWrapper) {
		addressBarWrapper.style.display = settings.showAddressBar ? '' : 'none'
	}

	const navControls = document.getElementById('nav-controls')
	if (navControls) {
		navControls.style.display = settings.showNavControls ? '' : 'none'
	}

	const pinBtn = document.getElementById('nav-always-on-top')
	if (pinBtn) {
		pinBtn.classList.toggle('nav-btn--active', settings.alwaysOnTop)
	}

	const navbar = document.getElementById('navbar')
	if (!navbar) return

	navbar.setAttribute('data-position', settings.navPosition)
	navbar.setAttribute('data-button-size', settings.buttonSize)
	navbar.setAttribute('data-sidebar-mode', settings.sidebarMode)
	navbar.setAttribute(
		'data-hover-expand',
		settings.compactHoverExpand ? 'true' : 'false',
	)

	navbar.querySelectorAll('.nav-url-item').forEach(el => el.remove())
	const anchor = navControls ?? pinBtn ?? null
	const fragment = document.createDocumentFragment()
	settings.urls.forEach((entry, i) => {
		fragment.appendChild(createBookmarkButton(entry, i, onNavigate))
	})
	navbar.insertBefore(fragment, anchor)
}

export const initNavbar = async () => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	const settings = (await window.ipcRenderer.invoke(
		'settings:get',
	)) as NavbarSettings
	activeSettings = settings

	const initialUrl =
		settings.lastActiveUrl || settings.urls[0]?.url || 'https://github.com'

	app.innerHTML = `
		<div id="address-bar-wrapper"><input type="url" id="address-bar" class="address-bar" placeholder="https://example.com" /></div>
		<div id="body-row">
			<nav id="navbar">
				<div id="nav-controls" class="nav-controls">
					<button id="nav-back" type="button" class="nav-ctrl-btn" title="Back">◀</button>
					<button id="nav-forward" type="button" class="nav-ctrl-btn" title="Forward">▶</button>
					<button id="nav-reload" type="button" class="nav-ctrl-btn" title="Reload">↻</button>
				</div>
				<button id="nav-always-on-top" type="button" class="nav-btn nav-btn--icon-only nav-btn--pin" title="Toggle Always on Top">📌</button>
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
					src="${escapeHtml(initialUrl)}"
					useragent="${escapeHtml(CHROME_UA)}"
					partition="persist:octodock"
					allowpopups
				></webview>
			</main>
		</div>
	`

	const webview = document.getElementById(
		'content-view',
	) as WebviewElement | null
	const errorOverlay = document.getElementById('webview-error')
	const errorUrl = document.getElementById('webview-error-url')
	const addressBar = document.getElementById(
		'address-bar',
	) as HTMLInputElement | null

	if (!webview) return

	const updateNotificationBadge = (url: string, title: string): void => {
		const badgeMatch = title.match(/^\((\d+)\)/) ?? title.match(/^\[(\d+)\]/)
		const count = badgeMatch ? parseInt(badgeMatch[1], 10) : 0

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

	const restoreScrollPosition = async (url: string): Promise<void> => {
		const savedY = activeSettings?.scrollPositions[url]
		if (savedY) {
			await webview.executeJavaScript(`window.scrollTo(0, ${savedY})`)
		}
	}

	const injectCustomCss = async (): Promise<void> => {
		const s = await window.ipcRenderer.invoke('settings:get')
		const css = typeof s.customCss === 'string' ? s.customCss.trim() : ''
		await webview.executeJavaScript(`
			(() => {
				const existing = document.getElementById('octodock-custom-css');
				if (!${JSON.stringify(Boolean(css))}) {
					existing?.remove();
					return;
				}
				const style = existing ?? document.createElement('style');
				style.id = 'octodock-custom-css';
				style.textContent = ${JSON.stringify(css)};
				if (!existing) document.head.appendChild(style);
			})()
		`)
	}

	const navigate = (url: string): void => {
		if (!url) return
		const prevUrl = webview.getURL()
		if (activeSettings && prevUrl && prevUrl !== url) {
			const currentZoom = webview.getZoomLevel()
			if (currentZoom !== 0) {
				activeSettings.zoomLevels[prevUrl] = currentZoom
			}
			const snapshot = activeSettings
			webview
				.executeJavaScript('window.scrollY')
				.then(y => {
					if (typeof y === 'number' && y > 0) {
						snapshot.scrollPositions[prevUrl] = y
					}
				})
				.catch(() => {})
		}
		if (webview.getAttribute('useragent') !== CHROME_UA) {
			webview.setAttribute('useragent', CHROME_UA)
		}
		webview.setAttribute('src', url)
		const savedZoom = activeSettings?.zoomLevels[url]
		if (savedZoom) {
			webview.setZoomLevel(savedZoom)
		}
	}

	currentNavigateUrl = navigate
	applyNavbarSettings(settings, navigate)

	document.getElementById('nav-settings')?.addEventListener('click', () => {
		window.toggleSettingsPanel?.()
	})

	document
		.getElementById('nav-always-on-top')
		?.addEventListener('click', () => {
			window.ipcRenderer.send('settings:toggle-always-on-top')
		})

	document.getElementById('nav-back')?.addEventListener('click', () => {
		webview.goBack?.()
	})
	document.getElementById('nav-forward')?.addEventListener('click', () => {
		webview.goForward?.()
	})
	document.getElementById('nav-reload')?.addEventListener('click', () => {
		webview.reload?.()
	})

	document
		.getElementById('webview-error-retry')
		?.addEventListener('click', () => {
			const url = webview.getURL() || webview.getAttribute('src') || ''
			navigate(url)
		})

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

	webview.addEventListener('did-fail-load', () => {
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

		void restoreScrollPosition(url)

		const title = webview.getTitle()
		if (title && activeSettings) {
			const entry = activeSettings.urls.find(u => u.url === url)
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
		if (
			activeSettings &&
			zoom !== 0 &&
			activeSettings.zoomLevels[url] !== zoom
		) {
			activeSettings.zoomLevels[url] = zoom
			const nextZoomLevels = {...activeSettings.zoomLevels}
			window.ipcRenderer.invoke('settings:get').then(latest => {
				if (latest.zoomLevels?.[url] !== zoom) {
					latest.zoomLevels = {...latest.zoomLevels, ...nextZoomLevels}
					void window.ipcRenderer.invoke('settings:set', latest)
				}
			})
		}

		void injectCustomCss()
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

		if (mod && key >= '1' && key <= '9' && activeSettings) {
			const index = parseInt(key, 10) - 1
			if (index < activeSettings.urls.length) {
				navigate(activeSettings.urls[index].url)
			}
		}
	}) as EventListener)

	window.ipcRenderer.on('webview:go-back', () => {
		webview.goBack?.()
	})

	window.ipcRenderer.on('webview:go-forward', () => {
		webview.goForward?.()
	})

	window.ipcRenderer.on('settings:updated', async () => {
		const updatedSettings = (await window.ipcRenderer.invoke(
			'settings:get',
		)) as NavbarSettings
		applyNavbarSettings(updatedSettings, navigate)
		void injectCustomCss()
	})

	window.ipcRenderer.on('navigate-to', (_event, url: string) => {
		currentNavigateUrl?.(url)
	})
}
