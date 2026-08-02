# High-Priority Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 8 high-impact features that make OctoDock a more complete, polished dock/tray application.

**Architecture:** All features touch the same small set of files (`settings.ts`, `main.ts`, `navbar.ts`, `settings-panel.ts`, `style.css`). Tasks are ordered so each builds on the previous without conflicts — settings changes come first, then main process changes, then renderer changes.

**Tech Stack:** TypeScript, Electron, Vite

---

## Global Constraints

- Package manager: **Bun** (>= 1.3.0). Never use npm/yarn/pnpm.
- Shell commands: **PowerShell-compatible** (use `dir` not `ls -la`, `Remove-Item` not `rm`)
- Code style: Tabs for indentation, no semicolons, trailing commas, Prettier with `@involvex/prettier-config`
- TypeScript strict mode, `noUnusedLocals`, `noUnusedParameters`
- Never modify `node_modules/`, `dist/`, or `dist-electron/`
- Run `bun run format` after all file changes
- Run `bun run typecheck` to verify no type errors

---

## File Structure Overview

Files to modify:

- `electron/settings.ts` — New settings fields, backup function, validation
- `electron/main.ts` — Launch at login, tray "About" menu, close-to-tray option, last URL restore
- `electron/preload.ts` — No changes needed (IPC bridge already sufficient)
- `src/navbar.ts` — Back/Forward/Refresh buttons, keyboard shortcuts, last active URL tracking
- `src/settings-panel.ts` — New settings UI sections (startup, navigation controls, about)
- `src/style.css` — Navigation control button styles

---

## Task 1: Expand Settings Model & Add Backup

**Files:**

- Modify: `electron/settings.ts`

**Interfaces:**

- Consumes: existing `Settings` type
- Produces: updated `Settings` with 5 new fields, `backupSettings()` function, `validateUrl()` helper

- [ ] **Step 1: Add new fields to Settings interface**

Add these fields to the `Settings` interface:

```ts
export interface Settings {
	windowBounds: WindowBounds
	urls: NavUrl[]
	hotkey: string
	showPagesInTray: boolean
	navPosition: 'top' | 'left'
	launchAtLogin: boolean
	startMinimized: boolean
	minimizeToTray: boolean
	showNavControls: boolean
	lastActiveUrl: string
}
```

- [ ] **Step 2: Update DEFAULT_SETTINGS**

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
	launchAtLogin: false,
	startMinimized: false,
	minimizeToTray: false,
	showNavControls: true,
	lastActiveUrl: '',
}
```

- [ ] **Step 3: Update getSettings() with new field fallbacks**

Add to the return object in `getSettings()`:

```ts
launchAtLogin: parsed.launchAtLogin ?? DEFAULT_SETTINGS.launchAtLogin,
startMinimized: parsed.startMinimized ?? DEFAULT_SETTINGS.startMinimized,
minimizeToTray: parsed.minimizeToTray ?? DEFAULT_SETTINGS.minimizeToTray,
showNavControls: parsed.showNavControls ?? DEFAULT_SETTINGS.showNavControls,
lastActiveUrl: parsed.lastActiveUrl ?? DEFAULT_SETTINGS.lastActiveUrl,
```

- [ ] **Step 4: Add backupSettings() function**

```ts
export function backupSettings(): void {
	const settingsPath = getSettingsPath()
	const backupPath = settingsPath + '.bak'
	try {
		if (fs.existsSync(settingsPath)) {
			fs.copyFileSync(settingsPath, backupPath)
		}
	} catch {
		// Backup failure is non-fatal
	}
}
```

- [ ] **Step 5: Add validateUrl() helper**

```ts
export function validateUrl(url: string): string {
	let normalized = url.trim()
	if (normalized && !normalized.match(/^https?:\/\//i)) {
		normalized = `https://${normalized}`
	}
	return normalized
}
```

- [ ] **Step 6: Call backupSettings() at start of saveSettings()**

```ts
export function saveSettings(settings: Settings): void {
	backupSettings()
	const settingsPath = getSettingsPath()
	fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
}
```

- [ ] **Step 7: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 8: Commit**

```bash
git add electron/settings.ts
git commit -m "feat: expand settings model with startup, tray, nav control, and backup fields"
```

---

## Task 2: Launch at Login & Start Minimized

**Files:**

- Modify: `electron/main.ts`

**Interfaces:**

- Consumes: `Settings.launchAtLogin`, `Settings.startMinimized` from Task 1
- Produces: login item registration, minimized start behavior

- [ ] **Step 1: Add updateLaunchAtLogin() helper**

```ts
function updateLaunchAtLogin(enabled: boolean): void {
	app.setLoginItemSettings({
		openAtLogin: enabled,
		openAsHidden: enabled,
	})
}
```

- [ ] **Step 2: Register launch at login in app.whenReady()**

After `createTray()`, add:

```ts
updateLaunchAtLogin(settings.launchAtLogin)
```

- [ ] **Step 3: Handle startMinimized in createWindow()**

At the end of `createWindow()`, before the function closes:

```ts
if (settings.startMinimized) {
	win.hide()
} else {
	win.show()
}
```

Also update the `BrowserWindowConstructor` call — change nothing about `show` default (it defaults to `true`), but we'll hide after creation:

Actually, simpler approach — pass `show: false` to BrowserWindowConstructor and let the ready-to-show event show it:

```ts
win = new BrowserWindowConstructor({
	icon: path.join(process.env.VITE_PUBLIC, 'icon.ico'),
	autoHideMenuBar: true,
	show: false,
	webPreferences: {
		preload: path.join(__dirname, 'preload.mjs'),
		webviewTag: true,
	},
})
```

Then after `win.setBounds(settings.windowBounds)`:

```ts
if (!settings.startMinimized) {
	win.show()
}
```

- [ ] **Step 4: Update settings:set handler to apply launchAtLogin**

```ts
ipcMain.handle('settings:set', (_event, settings: Settings) => {
	saveSettings(settings)
	registerHotkey(settings.hotkey)
	updateLaunchAtLogin(settings.launchAtLogin)
	return settings
})
```

- [ ] **Step 5: Update settings:updated handler**

```ts
ipcMain.on('settings:updated', () => {
	const updatedSettings = getSettings()
	registerHotkey(updatedSettings.hotkey)
	updateLaunchAtLogin(updatedSettings.launchAtLogin)
	buildTrayMenu()
})
```

- [ ] **Step 6: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add electron/main.ts
git commit -m "feat: add launch at login and start minimized options"
```

---

## Task 3: Minimize to Tray & Last Active URL

**Files:**

- Modify: `electron/main.ts`

**Interfaces:**

- Consumes: `Settings.minimizeToTray`, `Settings.lastActiveUrl` from Task 1
- Produces: close behavior toggle, last URL persistence

- [ ] **Step 1: Update close handler for minimizeToTray**

Replace the current close handler:

```ts
win.on('close', () => {
	const bounds = win?.getBounds() ?? settings.windowBounds
	const currentSettings = getSettings()
	saveSettings({...currentSettings, windowBounds: bounds})
	if (currentSettings.minimizeToTray) {
		event.preventDefault?.()
		win?.hide()
	}
})
```

Wait — the `close` event no longer receives an `Event` parameter (we removed it earlier). We need to restore it:

Update the import:

```ts
import type {BrowserWindow, Tray, Event} from 'electron'
```

Update the close handler:

```ts
win.on('close', (event: Event) => {
	const bounds = win?.getBounds() ?? settings.windowBounds
	const currentSettings = getSettings()
	saveSettings({...currentSettings, windowBounds: bounds})
	if (currentSettings.minimizeToTray) {
		event.preventDefault()
		win?.hide()
	}
})
```

- [ ] **Step 2: Add IPC listener for lastActiveUrl**

In `app.whenReady()`, add a new IPC handler:

```ts
ipcMain.on('webview:url-changed', (_event, url: string) => {
	const currentSettings = getSettings()
	currentSettings.lastActiveUrl = url
	saveSettings(currentSettings)
})
```

- [ ] **Step 3: Pass lastActiveUrl to renderer**

Add a new IPC handler:

```ts
ipcMain.handle('settings:get-last-url', () => {
	const settings = getSettings()
	return settings.lastActiveUrl || settings.urls[0]?.url || 'https://github.com'
})
```

- [ ] **Step 4: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 5: Commit**

```bash
git add electron/main.ts
git commit -m "feat: add minimize to tray option and last active URL persistence"
```

---

## Task 4: Back/Forward/Refresh Navigation Controls

**Files:**

- Modify: `src/navbar.ts`
- Modify: `src/style.css`

**Interfaces:**

- Consumes: `Settings.showNavControls`, `Settings.lastActiveUrl`
- Produces: navigation control buttons, keyboard shortcuts, restored last URL

- [ ] **Step 1: Add nav controls HTML to renderNavbar**

In `src/navbar.ts`, update the `renderNavbar` function. After the nav buttons and before the settings button, add control buttons when `showNavControls` is enabled:

```ts
const navControlsHtml = settings.showNavControls
	? `
	<div class="nav-controls">
		<button id="nav-back" type="button" class="nav-ctrl-btn" title="Back">◀</button>
		<button id="nav-forward" type="button" class="nav-ctrl-btn" title="Forward">▶</button>
		<button id="nav-reload" type="button" class="nav-ctrl-btn" title="Reload">↻</button>
	</div>
`
	: ''
```

Insert `navControlsHtml}` before the settings button in the nav HTML.

- [ ] **Step 2: Use lastActiveUrl for initial webview src**

Change the webview `src` attribute:

```html
<webview
	id="content-view"
	src="${settings.lastActiveUrl || settings.urls[0]?.url || 'https://github.com'}"
	allowpopups
></webview>
```

- [ ] **Step 3: Add event listeners for nav controls**

After the existing webview event listeners, add:

```ts
if (settings.showNavControls) {
	document.getElementById('nav-back')?.addEventListener('click', () => {
		;(webview as any).goBack?.()
	})
	document.getElementById('nav-forward')?.addEventListener('click', () => {
		;(webview as any).goForward?.()
	})
	document.getElementById('nav-reload')?.addEventListener('click', () => {
		;(webview as any).reload?.()
	})
}
```

- [ ] **Step 4: Add keyboard shortcuts**

After the nav control listeners, add:

```ts
document.addEventListener('keydown', (e: KeyboardEvent) => {
	if (!webview) return
	const mod = e.ctrlKey || e.metaKey

	// Ctrl+R / Cmd+R — reload
	if (mod && e.key === 'r') {
		e.preventDefault()
		;(webview as any).reload?.()
	}

	// Alt+Left — back
	if (e.altKey && e.key === 'ArrowLeft') {
		e.preventDefault()
		;(webview as any).goBack?.()
	}

	// Alt+Right — forward
	if (e.altKey && e.key === 'ArrowRight') {
		e.preventDefault()
		;(webview as any).goForward?.()
	}

	// Ctrl+1..9 — switch to bookmark by index
	if (mod && e.key >= '1' && e.key <= '9') {
		const index = parseInt(e.key) - 1
		if (index < settings.urls.length) {
			e.preventDefault()
			navigate(settings.urls[index].url)
		}
	}
})
```

- [ ] **Step 5: Add CSS for nav controls**

In `src/style.css`, add:

```css
/* Navigation controls */
.nav-controls {
	display: flex;
	align-items: center;
	gap: 0.25rem;
	margin-left: 0.5rem;
	padding-left: 0.5rem;
	border-left: 1px solid #333;
}

.nav-ctrl-btn {
	border-radius: 6px;
	border: 1px solid transparent;
	padding: 0.35rem 0.5rem;
	font-size: 0.8rem;
	font-weight: 500;
	font-family: inherit;
	background-color: #1a1a1a;
	cursor: pointer;
	transition: border-color 0.25s;
	display: flex;
	align-items: center;
	justify-content: center;
	min-width: 28px;
	height: 28px;
}

.nav-ctrl-btn:hover {
	border-color: #646cff;
}

/* Sidebar: controls stack vertically */
nav#navbar[data-position='left'] .nav-controls {
	flex-direction: column;
	margin-left: 0;
	margin-top: 0.5rem;
	padding-left: 0;
	padding-top: 0.5rem;
	border-left: none;
	border-top: 1px solid #333;
}
```

- [ ] **Step 6: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/navbar.ts src/style.css
git commit -m "feat: add back/forward/reload navigation controls with keyboard shortcuts"
```

---

## Task 5: Settings UI for New Options

**Files:**

- Modify: `src/settings-panel.ts`
- Modify: `src/style.css`

**Interfaces:**

- Consumes: all new Settings fields from Tasks 1-4
- Produces: UI controls for launch at login, start minimized, minimize to tray, show nav controls, reset to defaults, about section

- [ ] **Step 1: Add Startup section to settings panel**

In `renderPanel()`, after the "Navigation" section, add:

```ts
<div class="settings-panel__section">
	<h3>Startup</h3>
	<label>
		<input type="checkbox" id="settings-launch-login" ${settings.launchAtLogin ? 'checked' : ''} />
		Launch at login
	</label>
	<label>
		<input type="checkbox" id="settings-start-minimized" ${settings.startMinimized ? 'checked' : ''} />
		Start minimized
	</label>
</div>
```

- [ ] **Step 2: Add Behavior section**

After Startup section:

```ts
<div class="settings-panel__section">
	<h3>Behavior</h3>
	<label>
		<input type="checkbox" id="settings-minimize-tray" ${settings.minimizeToTray ? 'checked' : ''} />
		Minimize to tray on close
	</label>
	<label>
		<input type="checkbox" id="settings-show-nav-controls" ${settings.showNavControls ? 'checked' : ''} />
		Show navigation controls (back/forward/reload)
	</label>
</div>
```

- [ ] **Step 3: Add About section**

After Behavior section:

```ts
<div class="settings-panel__section settings-panel__about">
	<h3>About</h3>
	<p class="settings-about-text">OctoDock v0.1.0</p>
	<p class="settings-about-text">A desktop web dock for quick access to your favorite services.</p>
</div>
```

- [ ] **Step 4: Add Reset to defaults button**

After About section, before the closing `</div>` of the panel:

```ts
<div class="settings-panel__section">
	<button id="settings-reset" type="button" class="settings-reset-btn">Reset to Defaults</button>
</div>
```

- [ ] **Step 5: Wire up event listeners**

Add after the existing event listeners:

```ts
document
	.getElementById('settings-launch-login')
	?.addEventListener('change', async e => {
		const target = e.target as HTMLInputElement
		settings.launchAtLogin = target.checked
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
	})

document
	.getElementById('settings-start-minimized')
	?.addEventListener('change', async e => {
		const target = e.target as HTMLInputElement
		settings.startMinimized = target.checked
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
	})

document
	.getElementById('settings-minimize-tray')
	?.addEventListener('change', async e => {
		const target = e.target as HTMLInputElement
		settings.minimizeToTray = target.checked
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
	})

document
	.getElementById('settings-show-nav-controls')
	?.addEventListener('change', async e => {
		const target = e.target as HTMLInputElement
		settings.showNavControls = target.checked
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
	})

document
	.getElementById('settings-reset')
	?.addEventListener('click', async () => {
		if (confirm('Reset all settings to defaults? This cannot be undone.')) {
			const defaults = await window.ipcRenderer.invoke('settings:get')
			// Get defaults from main process
			const defaultSettings = {
				windowBounds: {width: 800, height: 600, x: 100, y: 100},
				urls: [
					{name: 'GitHub', url: 'https://github.com'},
					{name: 'NPM', url: 'https://www.npmjs.com/'},
				],
				hotkey: 'CmdOrCtrl+Shift+s',
				showPagesInTray: true,
				navPosition: 'top' as const,
				launchAtLogin: false,
				startMinimized: false,
				minimizeToTray: false,
				showNavControls: true,
				lastActiveUrl: '',
			}
			await window.ipcRenderer.invoke('settings:set', defaultSettings)
			window.ipcRenderer.send('settings:updated')
			renderPanel()
		}
	})
```

- [ ] **Step 6: Add CSS for about and reset sections**

In `src/style.css`, add:

```css
.settings-panel__about {
	opacity: 0.7;
}

.settings-about-text {
	margin: 0.25rem 0;
	font-size: 0.85rem;
	color: rgba(255, 255, 255, 0.6);
}

.settings-reset-btn {
	width: 100%;
	padding: 0.5rem;
	background-color: #3a2020;
	color: #ff6b6b;
	border: 1px solid #553333;
	border-radius: 6px;
	cursor: pointer;
	font-size: 0.85rem;
	font-family: inherit;
	transition: background-color 0.2s;
}

.settings-reset-btn:hover {
	background-color: #4a2020;
	border-color: #ff6b6b;
}
```

- [ ] **Step 7: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 8: Commit**

```bash
git add src/settings-panel.ts src/style.css
git commit -m "feat: add settings UI for startup, behavior, about, and reset to defaults"
```

---

## Task 6: URL Validation

**Files:**

- Modify: `src/settings-panel.ts`

**Interfaces:**

- Consumes: `validateUrl()` from Task 1 (exposed via IPC)
- Produces: auto-normalized URLs on input blur

- [ ] **Step 1: Add IPC handler for URL validation**

In `electron/main.ts`, add:

```ts
ipcMain.handle('settings:validate-url', (_event, url: string) => {
	return validateUrl(url)
})
```

Import `validateUrl` from settings.ts.

- [ ] **Step 2: Apply validation on URL input blur**

In `src/settings-panel.ts`, in the `renderUrlList` function, add a blur listener to the URL input:

```ts
urlInput.addEventListener('blur', async () => {
	const validated = await window.ipcRenderer.invoke(
		'settings:validate-url',
		urlInput.value,
	)
	if (validated !== urlInput.value) {
		urlInput.value = validated
		entry.url = validated
		const settings = await window.ipcRenderer.invoke('settings:get')
		settings.urls = urls
		await window.ipcRenderer.invoke('settings:set', settings)
		window.ipcRenderer.send('settings:updated')
	}
})
```

- [ ] **Step 3: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 4: Commit**

```bash
git add electron/main.ts src/settings-panel.ts
git commit -m "feat: add URL validation with auto https:// prefix"
```

---

## Task 7: Final Verification

- [ ] **Step 1: Run full verification**

```powershell
bun run format
bun run typecheck
bun run lint
```

- [ ] **Step 2: Start dev server to manually verify**

```powershell
bun run dev
```

Verify:

- Navigation controls appear (back/forward/reload buttons)
- Clicking back/forward/reload works on the webview
- Alt+Left/Right keyboard shortcuts work
- Ctrl+R reloads the page
- Ctrl+1 switches to first bookmark
- Settings panel shows all new sections (Startup, Behavior, About)
- "Launch at login" checkbox toggles correctly
- "Start minimized" checkbox saves
- "Minimize to tray on close" checkbox saves
- "Show navigation controls" checkbox hides/shows the controls
- "Reset to defaults" button works
- About section shows app info
- Last active URL is restored on next launch
- URL input auto-adds https:// on blur

- [ ] **Step 3: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: address issues from final verification"
```
