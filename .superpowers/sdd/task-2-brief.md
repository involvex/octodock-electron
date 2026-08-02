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
