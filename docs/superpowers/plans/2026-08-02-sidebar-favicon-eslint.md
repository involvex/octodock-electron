# Sidebar Navigation, Favicon Icons & ESLint Configuration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a switchable sidebar navigation mode, favicon icon support for pages (showing icon when name is blank), and a modern ESLint flat-config setup for the OctoDock Electron app.

**Architecture:** Three independent features that can be implemented sequentially:

1. A `navPosition` setting (`'top' | 'left'`) that controls whether the nav renders as a horizontal top bar or vertical left sidebar, with corresponding CSS layout changes.
2. An optional `icon` field on each `NavUrl` entry, with automatic favicon fetching via Google's favicon service as fallback, and icon-only rendering when `name` is blank.
3. ESLint 9 flat config with `typescript-eslint` recommended rules, Prettier compatibility, and a `lint` script.

**Tech Stack:** TypeScript, Electron, Vite, ESLint 9 (flat config), typescript-eslint, Prettier

---

## Global Constraints

- Package manager: **Bun** (>= 1.3.0). Never use npm/yarn/pnpm.
- Shell commands: **PowerShell-compatible** (use `dir` not `ls -la`, `Remove-Item` not `rm`)
- Code style: Tabs for indentation, no semicolons, trailing commas, Prettier with `@involvex/prettier-config`
- TypeScript strict mode enabled, `noUnusedLocals`, `noUnusedParameters`
- Never modify `node_modules/`, `dist/`, or `dist-electron/`
- Run `bun run format` after all file changes
- Run `bun run typecheck` to verify no type errors

---

## File Structure Overview

Files to create:

- `eslint.config.js` — ESLint flat config

Files to modify:

- `electron/settings.ts` — Add `navPosition` and `icon` fields to Settings/NavUrl types
- `src/navbar.ts` — Render sidebar/top nav based on setting; show favicon icons
- `src/style.css` — Add sidebar layout styles and nav icon styles
- `src/settings-panel.ts` — Add navPosition toggle and icon input field to settings UI
- `package.json` — Add ESLint devDependencies and lint scripts

---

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

**Files:**

- Modify: `electron/settings.ts` — Add `icon` field to `NavUrl` interface
- Modify: `src/navbar.ts` — Render favicons, auto-fetch from Google favicon service
- Modify: `src/settings-panel.ts` — Add icon URL input per page entry
- Modify: `src/style.css` — Nav icon styles (already added in Task 1)

**Interfaces:**

- Consumes: `navPosition` setting from Task 1
- Produces: `NavUrl.icon` field, favicon rendering in nav buttons, icon input in settings

- [ ] **Step 1: Add `icon` field to NavUrl interface**

In `electron/settings.ts`, update the `NavUrl` interface:

```ts
export interface NavUrl {
	name: string
	url: string
	icon?: string
}
```

No changes needed to `DEFAULT_SETTINGS` since `icon` is optional.

- [ ] **Step 2: Add favicon helper function and update navbar rendering**

In `src/navbar.ts`, add a helper to generate favicon URLs from page URLs:

```ts
function getFaviconUrl(pageUrl: string): string {
	try {
		const url = new URL(pageUrl)
		return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=32`
	} catch {
		return ''
	}
}
```

Update the `renderNavbar` function's URL mapping to use `icon` or auto-fallback:

```ts
const urlsHtml = settings.urls
	.map((entry: {name: string; url: string; icon?: string}, i: number) => {
		const hasName = entry.name.trim().length > 0
		const faviconUrl = entry.icon || getFaviconUrl(entry.url)

		if (!hasName && faviconUrl) {
			return `
					<button id="nav-url-${i}" type="button" class="nav-btn nav-btn--icon-only" title="${escapeHtml(entry.url)}">
						<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />
					</button>
				`
		}
		const label = hasName ? escapeHtml(entry.name) : escapeHtml(entry.url)
		if (faviconUrl) {
			return `
					<button id="nav-url-${i}" type="button" class="nav-btn">
						<img src="${escapeHtml(faviconUrl)}" alt="" class="nav-icon" onerror="this.style.display='none'" />
						<span class="nav-label">${label}</span>
					</button>
				`
		}
		return `<button id="nav-url-${i}" type="button" class="nav-btn">${label}</button>`
	})
	.join('')
```

- [ ] **Step 3: Add icon URL input to settings panel URL rows**

In `src/settings-panel.ts`, update the `renderUrlList` function to include an icon input field. Change the row HTML:

```ts
row.innerHTML = `
	<input type="text" class="settings-url-icon" value="${escapeHtml(entry.icon || '')}" placeholder="Icon URL (optional)" style="max-width: 120px;" />
	<input type="text" class="settings-url-name" value="${escapeHtml(entry.name)}" placeholder="Name" />
	<input type="text" class="settings-url-value" value="${escapeHtml(entry.url)}" placeholder="https://example.com" />
	<button type="button" class="settings-url-delete">&times;</button>
`
```

Add icon input event listener:

```ts
const iconInput = row.querySelector<HTMLInputElement>('.settings-url-icon')!

iconInput.addEventListener('input', updateEntry)
```

Update the `updateEntry` function to include icon:

```ts
const updateEntry = async () => {
	entry.name = nameInput.value
	entry.url = urlInput.value
	entry.icon = iconInput.value || undefined
	const settings = await window.ipcRenderer.invoke('settings:get')
	settings.urls = urls
	await window.ipcRenderer.invoke('settings:set', settings)
	window.ipcRenderer.send('settings:updated')
}
```

- [ ] **Step 4: Run format and typecheck**

```powershell
bun run format
bun run typecheck
```

- [ ] **Step 5: Commit**

```bash
git add electron/settings.ts src/navbar.ts src/settings-panel.ts
git commit -m "feat: add favicon icon support for navigation pages"
```

---

## Task 3: Set Up ESLint with Flat Config

**Files:**

- Create: `eslint.config.js`
- Modify: `package.json` — Add devDependencies and lint scripts

**Dependencies to install:**

- `eslint` (>= 9.0.0)
- `@eslint/js`
- `typescript-eslint`
- `globals`
- `eslint-config-prettier`

- [ ] **Step 1: Install ESLint dependencies**

```powershell
bun add -D eslint @eslint/js typescript-eslint globals eslint-config-prettier
```

- [ ] **Step 2: Create eslint.config.js**

Create `eslint.config.js` in the project root:

```js
import prettier from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'
import globals from 'globals'
import js from '@eslint/js'

export default tseslint.config(
	// Global ignores
	{
		ignores: [
			'dist/**',
			'dist-electron/**',
			'release/**',
			'node_modules/**',
			'*.config.js',
			'*.config.mjs',
		],
	},

	// Base recommended rules
	js.configs.recommended,

	// TypeScript recommended rules
	...tseslint.configs.recommended,

	// Project-specific configuration
	{
		files: ['**/*.{ts,tsx,js,jsx}'],
		languageOptions: {
			ecmaVersion: 2020,
			sourceType: 'module',
			globals: {
				...globals.browser,
				...globals.node,
			},
			parserOptions: {
				ecmaVersion: 'latest',
			},
		},
		rules: {
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
			],
			'@typescript-eslint/no-explicit-any': 'warn',
			'no-console': ['warn', {allow: ['warn', 'error', 'log']}],
		},
	},

	// Prettier compatibility (must be last to override other formatting rules)
	prettier,
)
```

- [ ] **Step 3: Add lint scripts to package.json**

In `package.json`, add to the `scripts` section:

```json
{
	"scripts": {
		"prebuild": "bun run format",
		"build": "tsc && vite build && electron-builder",
		"dev": "tsc && vite build && vite",
		"format": "prettier . --write",
		"lint": "eslint .",
		"lint:fix": "eslint . --fix",
		"preview": "vite preview",
		"typecheck": "tsc --noEmit"
	}
}
```

- [ ] **Step 4: Run lint to verify configuration works**

```powershell
bun run lint
```

Fix any initial linting errors that are auto-fixable:

```powershell
bun run lint:fix
```

- [ ] **Step 5: Run format to ensure Prettier compatibility**

```powershell
bun run format
```

- [ ] **Step 6: Run typecheck to verify no type errors**

```powershell
bun run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add eslint.config.js package.json bun.lock
git commit -m "chore: add ESLint 9 flat config with typescript-eslint and prettier"
```

---

## Task 4: Final Verification

- [ ] **Step 1: Run full build to verify everything works together**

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

- Navigation bar renders correctly in top mode (default)
- Switching to sidebar mode in settings changes the layout
- Favicon icons appear next to nav buttons
- When name is blank, only the icon is shown (icon-only mode)
- Settings panel shows nav position toggle and icon URL input

- [ ] **Step 3: Final commit if any fixes were needed**

```bash
git add -A
git commit -m "fix: address lint and formatting issues from verification"
```
