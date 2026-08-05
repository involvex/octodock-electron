/// <reference types="vite/client" />

interface WebviewElement extends HTMLElement {
	getURL(): string
	goBack(): void
	goForward(): void
	reload(): void
}

interface Window {
	ipcRenderer: import('electron').IpcRenderer
	toggleSettingsPanel?: () => void
}
