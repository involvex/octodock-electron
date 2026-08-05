import {initCommandPalette} from './command-palette.ts'
import {initSettingsPanel} from './settings-panel.ts'
import {initNavbar} from './navbar.ts'
import './style.css'

await initNavbar()
initSettingsPanel()
await initCommandPalette((url: string) => {
	const webview = document.getElementById(
		'content-view',
	) as WebviewElement | null
	webview?.setAttribute?.('src', url)
})

window.ipcRenderer.on('main-process-message', (_event, message) => {
	console.log(message)
})

window.ipcRenderer.on('settings:updated', () => {
	console.log('Settings updated')
})
