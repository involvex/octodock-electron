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
	settings: {urls: Array<{name: string; url: string}>; hotkey: string},
): void {
	const urlsHtml = settings.urls
		.map(
			(entry: {name: string; url: string}, i: number) => `
       <button id="nav-url-${i}" type="button">${escapeHtml(entry.name)}</button>
     `,
		)
		.join('')

	app.innerHTML = `
    <nav id="navbar">
      ${urlsHtml}
      <button id="nav-settings" type="button" title="Settings">⚙</button>
    </nav>
    <main id="content">
		<webview
			id="content-view"
			src="${settings.urls[0]?.url || 'https://github.com'}"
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

	settings.urls.forEach((entry: {name: string; url: string}, i: number) => {
		document.getElementById(`nav-url-${i}`)?.addEventListener('click', () => {
			navigate(entry.url)
		})
	})
}

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}
