import './style.css'

const DEFAULT_URL = 'https://github.com'

export const initNavbar = () => {
	const app = document.querySelector<HTMLDivElement>('#app')!

	app.innerHTML = `
    <nav id="navbar">
      <button id="nav-github" type="button">GitHub</button>
      <button id="nav-npm" type="button">NPM</button>
    </nav>
    <main id="content">
      <webview id="content-view" src="${DEFAULT_URL}"></webview>
    </main>
  `

	const webview = document.getElementById('content-view') as HTMLElement | null
	if (!webview) return

	const navigate = (url: string) => {
		webview.setAttribute('src', url)
	}

	document.getElementById('nav-github')?.addEventListener('click', () => {
		navigate('https://github.com')
	})

	document.getElementById('nav-npm')?.addEventListener('click', () => {
		navigate('https://www.npmjs.com/')
	})
}
