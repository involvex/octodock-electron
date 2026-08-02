## Task 1: Add Sidebar/Top Nav Position Setting

**Files:**

- Modify: `electron/settings.ts`
- Modify: `src/navbar.ts`
- Modify: `src/style.css`
- Modify: `src/settings-panel.ts`

**Interfaces:**

- Consumes: existing `Settings` type from `electron/settings.ts`
- Produces: updated `Settings.navPosition: 'top' | 'left'`, updated navbar DOM structure, updated CSS

- [ ] **Step 1: Add `navPosition` to Settings type and defaults**

In `electron/settings.ts`, update the `Settings` interface to add `navPosition`:

```ts
export interface Settings {
	windowBounds: WindowBounds
	urls: NavUrl[]
	hotkey: string
	showPagesInTray: boolean
	navPosition: 'top' | 'left'
}
```

Update `DEFAULT_SETTINGS`:

```ts
const DEFAULT_SETTINGS: Settings = {
	windowBounds: {width: 800, height: 600, x: 100, y: 100},
	urls: [
		{name: 'GitHub', url: 'https://github.com'},
		{name: 'NPM', url: 'https://www.npmjs.com/'},
	],
	hotkey: 'CmdOrCtrl+Shift+s',
	showPagesInTray: true,
	navPosition: 'top',
}
```

Update the `getSettings` function to include the new field with fallback:

```ts
export function getSettings(): Settings {
	const settingsPath = getSettingsPath()
	if (!fs.existsSync(settingsPath)) {
		saveSettings(DEFAULT_SETTINGS)
		return DEFAULT_SETTINGS
	}
	try {
		const raw = fs.readFileSync(settingsPath, 'utf-8')
		const parsed = JSON.parse(raw) as Settings
		return {
			windowBounds: {...DEFAULT_SETTINGS.windowBounds, ...parsed.windowBounds},
			urls: parsed.urls ?? DEFAULT_SETTINGS.urls,
			hotkey: parsed.hotkey ?? DEFAULT_SETTINGS.hotkey,
			showPagesInTray:
				parsed.showPagesInTray ?? DEFAULT_SETTINGS.showPagesInTray,
			navPosition: parsed.navPosition ?? DEFAULT_SETTINGS.navPosition,
		}
	} catch {
		return DEFAULT_SETTINGS
	}
}
```

- [ ] **Step 2: Update navbar rendering to support sidebar mode**

In `src/navbar.ts`, update the `renderNavbar` function to accept `navPosition` and render the nav with a data attribute:

```ts
function renderNavbar(
	app: HTMLDivElement,
	settings: {
		urls: Array<{name: string; url: string; icon?: string}>
		hotkey: string
		navPosition: 'top' | 'left'
	},
): void {
	const isSidebar = settings.navPosition === 'left'

	const urlsHtml = settings.urls
		.map((entry: {name: string; url: string; icon?: string}, i: number) => {
			const hasName = entry.name.trim().length > 0
			if (!hasName && entry.icon) {
				return `
						<button id="nav-url-${i}" type="button" class="nav-btn nav-btn--icon-only" title="${escapeHtml(entry.url)}">
							<img src="${escapeHtml(entry.icon)}" alt="" class="nav-icon" />
						</button>
					`
			}
			const label = hasName ? escapeHtml(entry.name) : escapeHtml(entry.url)
			if (entry.icon) {
				return `
						<button id="nav-url-${i}" type="button" class="nav-btn">
							<img src="${escapeHtml(entry.icon)}" alt="" class="nav-icon" />
							<span class="nav-label">${label}</span>
						</button>
					`
			}
			return `<button id="nav-url-${i}" type="button" class="nav-btn">${label}</button>`
		})
		.join('')

	app.innerHTML = `
		<nav id="navbar" data-position="${settings.navPosition}">
			${urlsHtml}
			<button id="nav-settings" type="button" class="nav-btn nav-settings-btn" title="Settings">⚙</button>
		</nav>
		<main id="content">
			<webview
				id="content-view"
				src="${settings.urls[0]?.url || 'https://github.com'}"
				allowpopups
			></webview>
		</main>
	`

	// ... rest of event listeners unchanged
}
```

- [ ] **Step 3: Update the type signature of `renderNavbar` call site**

In `src/navbar.ts`, update the `initNavbar` function's IPC listener type:

```ts
window.ipcRenderer.on('settings:updated', async () => {
	const updatedSettings = await window.ipcRenderer.invoke('settings:get')
	renderNavbar(app, updatedSettings)
})
```

(The types will flow through from the settings:get return value.)

- [ ] **Step 4: Add sidebar CSS styles**

In `src/style.css`, update `#app` to support both layouts and add sidebar-specific styles:

```css
#app {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
}

#app:has(nav#navbar[data-position='left']) {
	flex-direction: row;
}

nav#navbar[data-position='top'] {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	gap: 0.5rem;
	padding: 0.5rem 1rem;
	background-color: #242424;
	z-index: 10;
	flex-wrap: wrap;
}

nav#navbar[data-position='left'] {
	flex-shrink: 0;
	display: flex;
	flex-direction: column;
	align-items: stretch;
	gap: 0.25rem;
	padding: 0.5rem;
	background-color: #242424;
	z-index: 10;
	width: 48px;
	overflow-y: auto;
	overflow-x: hidden;
}

/* Nav button base */
.nav-btn {
	border-radius: 8px;
	border: 1px solid transparent;
	padding: 0.5rem 0.75rem;
	font-size: 0.85rem;
	font-weight: 500;
	font-family: inherit;
	background-color: #1a1a1a;
	cursor: pointer;
	transition: border-color 0.25s;
	display: flex;
	align-items: center;
	gap: 0.4rem;
	white-space: nowrap;
	text-overflow: ellipsis;
	overflow: hidden;
}

.nav-btn:hover {
	border-color: #646cff;
}

.nav-btn:focus,
.nav-btn:focus-visible {
	outline: 4px auto -webkit-focus-ring-color;
}

/* Icon-only button (sidebar compact) */
.nav-btn--icon-only {
	justify-content: center;
	padding: 0.5rem;
}

/* Sidebar icon-only override */
nav#navbar[data-position='left'] .nav-btn {
	justify-content: center;
	padding: 0.5rem;
}

nav#navbar[data-position='left'] .nav-btn .nav-label {
	display: none;
}

nav#navbar[data-position='left'] .nav-btn:hover .nav-label {
	display: none;
}

/* Top bar keeps labels visible */
nav#navbar[data-position='top'] .nav-btn .nav-label {
	display: inline;
}

/* Settings button in sidebar */
nav#navbar[data-position='left'] .nav-settings-btn {
	margin-top: auto;
}

/* Nav icon image */
.nav-icon {
	width: 16px;
	height: 16px;
	flex-shrink: 0;
	object-fit: contain;
	border-radius: 2px;
}
```

- [ ] **Step 5: Add navPosition toggle to settings panel**

In `src/settings-panel.ts`, add a new section to the settings panel HTML in `renderPanel()`:

After the "Tray" section, add:

```ts
<div class="settings-panel__section">
	<h3>Navigation</h3>
	<label>
		<input type="radio" id="settings-nav-top" name="navPosition" value="top" ${settings.navPosition === 'top' ? 'checked' : ''} />
		Top bar
	</label>
	<label>
		<input type="radio" id="settings-nav-left" name="navPosition" value="left" ${settings.navPosition === 'left' ? 'checked' : ''} />
		Left sidebar
	</label>
</div>
```

Add event listener after the existing listeners:

```ts
document.querySelectorAll('input[name="navPosition"]').forEach(radio => {
	radio.addEventListener('change', async e => {
		const target = e.target as HTMLInputElement
		settings.navPosition = target.value as 'top' | 'left'
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
	})
})
```

- [ ] **Step 6: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add electron/settings.ts src/navbar.ts src/style.css src/settings-panel.ts
git commit -m "feat: add switchable sidebar/top navigation bar position"
```

---

## Task 2: Add Favicon Icon Support to Pages
