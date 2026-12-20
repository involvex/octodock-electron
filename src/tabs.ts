import {CHROME_UA} from './navbar.ts'
import {escapeHtml} from './utils.ts'

export interface Tab {
	id: string
	url: string
	title: string
}

const tabs: Tab[] = []
let activeTabId: string | null = null
let tabBarElement: HTMLElement | null = null
let contentContainer: HTMLElement | null = null
const webviewInstances = new Map<string, WebviewElement>()

function generateTabId(): string {
	return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function initTabs(
	app: HTMLDivElement,
	initialUrls: Array<{name: string; url: string}>,
): void {
	tabs.length = 0
	webviewInstances.clear()

	initialUrls.forEach(u => {
		tabs.push({id: generateTabId(), url: u.url, title: u.name || u.url})
	})

	if (tabs.length === 0) {
		tabs.push({
			id: generateTabId(),
			url: 'https://github.com',
			title: 'New Tab',
		})
	}

	activeTabId = tabs[0].id
	renderTabs(app)
}

function renderTabs(app: HTMLDivElement): void {
	const existingTabBar = document.getElementById('tab-bar')
	if (existingTabBar) existingTabBar.remove()

	const existingContent = document.getElementById('tab-content-container')
	if (existingContent) existingContent.remove()

	tabBarElement = document.createElement('div')
	tabBarElement.id = 'tab-bar'
	tabBarElement.className = 'tab-bar'

	contentContainer = document.createElement('div')
	contentContainer.id = 'tab-content-container'
	contentContainer.className = 'tab-content-container'

	app.appendChild(tabBarElement)
	app.appendChild(contentContainer)

	tabs.forEach(tab => {
		tabBarElement?.appendChild(createTabButton(tab))
		createTabWebview(tab)
	})

	renderAddTabButton()
	doSetActiveTab(activeTabId!)
}

function createTabButton(tab: Tab): HTMLElement {
	const btn = document.createElement('div')
	btn.className = 'tab-btn'
	btn.dataset.tabId = tab.id

	btn.innerHTML = `
		<span class="tab-title">${escapeHtml(tab.title)}</span>
		<button class="tab-close" title="Close tab">&times;</button>
	`

	btn.addEventListener('click', e => {
		if ((e.target as HTMLElement).classList.contains('tab-close')) return
		doSetActiveTab(tab.id)
	})

	const closeBtn = btn.querySelector('.tab-close') as HTMLElement
	closeBtn.addEventListener('click', e => {
		e.stopPropagation()
		closeTab(tab.id)
	})

	return btn
}

function renderAddTabButton(): void {
	if (!tabBarElement) return

	const addBtn = document.createElement('button')
	addBtn.className = 'tab-add-btn'
	addBtn.title = 'New Tab'
	addBtn.textContent = '+'

	addBtn.addEventListener('click', () => {
		addTab('https://github.com', 'New Tab')
	})

	tabBarElement.appendChild(addBtn)
}

function createTabWebview(tab: Tab): WebviewElement | null {
	if (!contentContainer) return null

	const webview = document.createElement('webview') as WebviewElement
	webview.id = `webview-${tab.id}`
	webview.className = 'tab-webview'
	webview.setAttribute('src', tab.url)
	webview.setAttribute('useragent', CHROME_UA)
	webview.setAttribute('partition', 'persist:octodock')
	webview.setAttribute('allowpopups', '')
	webview.style.display = 'none'

	contentContainer.appendChild(webview)
	webviewInstances.set(tab.id, webview)

	webview.addEventListener('did-finish-load', () => {
		const url = webview.getURL()
		const title = webview.getTitle()
		const t = tabs.find(tb => tb.id === tab.id)
		if (t) {
			t.url = url
			if (title) t.title = title
			updateTabButton(tab.id)
		}
	})

	return webview
}

function updateTabButton(tabId: string): void {
	const tab = tabs.find(t => t.id === tabId)
	const btn = tabBarElement?.querySelector<HTMLElement>(
		`[data-tab-id="${tabId}"]`,
	)
	if (!tab || !btn) return

	const titleEl = btn.querySelector('.tab-title')
	if (titleEl) titleEl.textContent = tab.title
}

function doSetActiveTab(tabId: string): void {
	activeTabId = tabId

	webviewInstances.forEach((webview, id) => {
		webview.style.display = id === tabId ? 'flex' : 'none'
	})

	const buttons = tabBarElement?.querySelectorAll('.tab-btn')
	buttons?.forEach(btn => {
		btn.classList.toggle(
			'tab-btn--active',
			btn.getAttribute('data-tab-id') === tabId,
		)
	})
}

export function addTab(url: string, title: string): void {
	const tab: Tab = {id: generateTabId(), url, title}
	tabs.push(tab)

	const addBtn = tabBarElement?.querySelector('.tab-add-btn')
	const btn = createTabButton(tab)

	if (addBtn) {
		tabBarElement?.insertBefore(btn, addBtn)
	} else {
		tabBarElement?.appendChild(btn)
	}

	createTabWebview(tab)
	doSetActiveTab(tab.id)
}

export function closeTab(tabId: string): void {
	const index = tabs.findIndex(t => t.id === tabId)
	if (index === -1) return

	tabs.splice(index, 1)

	const btn = tabBarElement?.querySelector(`[data-tab-id="${tabId}"]`)
	btn?.remove()

	const webview = webviewInstances.get(tabId)
	webview?.remove()
	webviewInstances.delete(tabId)

	if (activeTabId === tabId) {
		if (tabs.length > 0) {
			doSetActiveTab(tabs[Math.min(index, tabs.length - 1)].id)
		} else {
			addTab('https://github.com', 'New Tab')
		}
	}
}

export function setActiveTabUrl(url: string): void {
	const tab = tabs.find(t => t.id === activeTabId)
	if (tab) {
		tab.url = url
		const webview = webviewInstances.get(tab.id)
		if (webview) webview.setAttribute('src', url)
	}
}

export function getActiveTab(): Tab | null {
	return tabs.find(t => t.id === activeTabId) ?? null
}

export function getTabs(): Tab[] {
	return [...tabs]
}
