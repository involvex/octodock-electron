import {initCommandPalette} from './command-palette.ts'
import {initSettingsPanel} from './settings-panel.ts'
import {initTabs, setActiveTabUrl} from './tabs.ts'
import {initNavbar} from './navbar.ts'
import './style.css'

await initNavbar()

const settings = await window.ipcRenderer.invoke('settings:get')
const appEl = document.querySelector<HTMLDivElement>('#app')!
initTabs(appEl, settings.urls || [])

initSettingsPanel()

await initCommandPalette((url: string) => {
	setActiveTabUrl(url)
})

window.ipcRenderer.on('main-process-message', (_event, message) => {
	console.log(message)
})

window.ipcRenderer.on('settings:updated', () => {
	console.log('Settings updated')
})
