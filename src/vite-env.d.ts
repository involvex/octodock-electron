/// <reference types="vite/client" />

interface WebviewElement extends HTMLElement {
	getURL(): string
	getTitle(): string
	goBack(): void
	goForward(): void
	reload(): void
	setZoomLevel(level: number): void
	getZoomLevel(): number
	executeJavaScript(code: string): Promise<unknown>
	addEventListener(
		type: 'will-navigate',
		listener: (e: Event & {url: string; preventDefault: () => void}) => void,
	): void
	addEventListener(type: 'did-finish-load', listener: () => void): void
	addEventListener(type: 'did-fail-load', listener: (e: Event) => void): void
	addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject,
	): void
}

interface Window {
	ipcRenderer: import('electron').IpcRenderer
	toggleSettingsPanel?: () => void
}
