import {initSettingsPanel} from './settings-panel.ts'
import {initNavbar} from './navbar.ts'
import './style.css'

await initNavbar()
initSettingsPanel()

window.ipcRenderer.on('main-process-message', (_event, message) => {
	console.log(message)
})

window.ipcRenderer.on('settings:updated', () => {
	console.log('Settings updated')
})
