export const initNavbar = async () => {
	const app = document.querySelector<HTMLDivElement>('#app')!
	const settings = await window.ipcRenderer.invoke('settings:get')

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
		console.log('Webview finished loading:', (webview as any).getURL())
	})

	const navigate = (url: string) => {
		webview.setAttribute('src', url)
	}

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
