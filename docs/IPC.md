# IPC Channels Reference

This document catalogues all Inter-Process Communication (IPC) channels used between the Electron **main process** and the **renderer process** in OctoDock.

---

## Communication Model

OctoDock uses three IPC patterns via the `contextBridge`-exposed `window.ipcRenderer`:

| Pattern                    | API                  | Direction       | Returns      | Use Case                              |
| -------------------------- | -------------------- | --------------- | ------------ | ------------------------------------- |
| **Invoke**                 | `ipcMain.handle()`   | Renderer → Main | `Promise<T>` | Request/response (get data, save)     |
| **Send (fire-and-forget)** | `ipcMain.on()`       | Renderer → Main | `void`       | Event notification (no return needed) |
| **Send (push)**            | `webContents.send()` | Main → Renderer | `void`       | Push updates to renderer (e.g. menu)  |

The preload script (`electron/preload.ts`) exposes `ipcRenderer` with `.on()`, `.off()`, `.send()`, and `.invoke()` methods that pass through to Electron's native IPC.

---

## Renderer → Main (invoke)

### `settings:get`

- **API:** `ipcMain.handle('settings:get', ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('settings:get')`
- **Returns:** `Settings` (full settings object from disk)
- **Description:** Reads the current settings from disk (always fresh, no caching). Used by the renderer on startup and when re-rendering UI components.
- **Defined in:** `electron/main.ts`

### `settings:set`

- **API:** `ipcMain.handle('settings:set', (_event, settings: unknown) => ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('settings:set', updatedSettings)`
- **Returns:** `Settings` (the sanitized, saved settings object)
- **Description:** Sanitizes and persists settings to disk (atomic write with backup). Re-registers global hotkeys, updates launch-at-login state, rebuilds the tray menu, and broadcasts `settings:updated` to the renderer.
- **Side effects:** Calls `sanitizeSettings()`, `saveSettings()`, `registerHotkey()`, `registerAlwaysOnTopHotkey()`, `updateLaunchAtLogin()`, `buildTrayMenu()`, `broadcastSettingsUpdated()`.
- **Defined in:** `electron/main.ts`

### `settings:validate-url`

- **API:** `ipcMain.handle('settings:validate-url', (_event, url: string) => ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('settings:validate-url', urlString)`
- **Returns:** `string` — the normalized URL
- **Description:** Normalizes a URL by trimming whitespace and prepending `https://` if no protocol is present. Used by the settings panel when validating URL inputs on blur.
- **Defined in:** `electron/main.ts` (delegates to `validateUrl()` in `electron/settings.ts`)

### `settings:validate-hotkey`

- **API:** `ipcMain.handle('settings:validate-hotkey', (_event, hotkey: string): boolean => ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('settings:validate-hotkey', hotkeyString)`
- **Returns:** `boolean` — `true` if the accelerator is valid and available (or matches the currently registered OctoDock global hotkey)
- **Description:** Attempts to register and immediately unregister the given hotkey with `globalShortcut`. Returns `true` if registration succeeded (valid format and not already in use), `false` otherwise.
- **Defined in:** `electron/main.ts`

### `settings:validate-local-shortcut`

- **API:** `ipcMain.handle('settings:validate-local-shortcut', (_event, shortcut: string): boolean => ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('settings:validate-local-shortcut', shortcutString)`
- **Returns:** `boolean` — `true` if the accelerator syntax is valid for an app-focused shortcut (requires a modifier or function key)
- **Description:** Validates local shortcut syntax without registering an OS-wide global shortcut. Used for the command palette shortcut.
- **Defined in:** `electron/main.ts` (delegates to `isValidAccelerator()` in `electron/settings-utils.ts`)

### `settings:get-last-url`

- **API:** `ipcMain.handle('settings:get-last-url', ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('settings:get-last-url')`
- **Returns:** `string` — the URL to load (last active URL, or first bookmark URL, or `https://github.com`)
- **Description:** Returns the most appropriate URL to load in the webview on startup — prefers `lastActiveUrl`, falls back to the first bookmark's URL, and finally defaults to GitHub.
- **Defined in:** `electron/main.ts`

### `url:build-search`

- **API:** `ipcMain.handle('url:build-search', (_event, query: string) => ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('url:build-search', searchQuery)`
- **Returns:** `string` — a fully-formed search engine URL
- **Description:** Takes a search query and builds a URL using the configured search engine template. Replaces the `QUERY` placeholder with the URL-encoded search term.
- **Defined in:** `electron/main.ts` (delegates to `buildSearchUrl()` in `electron/settings.ts`)

### `app:get-version`

- **API:** `ipcMain.handle('app:get-version', ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('app:get-version')`
- **Returns:** `string` — the app version from `package.json` / `app.getVersion()`
- **Description:** Used by the Settings About section to show the running version.
- **Defined in:** `electron/main.ts`

### `updates:check`

- **API:** `ipcMain.handle('updates:check', ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('updates:check')`
- **Returns:** `void` (dialogs are shown from the main process)
- **Description:** Starts a non-silent update check. In packaged builds, prompts to download and then restart when an update is available. In development, shows an info dialog that checks only work when packaged.
- **Side effects:** May download an update and call `quitAndInstall` after confirmation.
- **Defined in:** `electron/main.ts` (delegates to `checkForUpdates()` in `electron/updater.ts`)

### `cookies:import-chrome-google`

- **API:** `ipcMain.handle('cookies:import-chrome-google', ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('cookies:import-chrome-google')`
- **Returns:** `{ ok: boolean, imported: number, total: number, error?: string }`
- **Description:** Reads Google cookies from the local desktop Chrome profile and copies them into OctoDock's `persist:octodock` webview session. Chrome's cookie store is opened read-only via a temp copy. Supported on Windows only. Recent Chrome versions may block this with app-bound encryption; use `cookies:import-text` instead.
- **Defined in:** `electron/main.ts` (delegates to `importChromeGoogleCookies()` in `electron/cookie-import.ts`)

### `cookies:import-text`

- **API:** `ipcMain.handle('cookies:import-text', (_event, text: unknown) => ...)`
- **Calls from renderer:** `await window.ipcRenderer.invoke('cookies:import-text', cookieText)`
- **Returns:** `{ ok: boolean, imported: number, total: number, error?: string }`
- **Description:** Imports a Cookie-Editor JSON array or a `name=value; …` cookie header into the `persist:octodock` session. Non-string payloads are treated as empty input.
- **Defined in:** `electron/main.ts` (delegates to `importCookieText()` in `electron/cookie-import.ts`)

---

## Renderer → Main (send / fire-and-forget)

### `settings:updated`

- **API:** `ipcMain.on('settings:updated', () => ...)`
- **Calls from renderer:** `window.ipcRenderer.send('settings:updated')`
- **Returns:** `void`
- **Description:** A broadcast event fired when settings change. The main process re-reads settings from disk, re-registers global hotkeys, updates launch-at-login, and rebuilds the tray context menu.
- **Side effects:** Calls `registerHotkey()`, `registerAlwaysOnTopHotkey()`, `updateLaunchAtLogin()`, `buildTrayMenu()`.
- **Defined in:** `electron/main.ts`

### `settings:toggle-always-on-top`

- **API:** `ipcMain.on('settings:toggle-always-on-top', () => ...)`
- **Calls from renderer:** `window.ipcRenderer.send('settings:toggle-always-on-top')`
- **Returns:** `void`
- **Description:** Toggles the window's `alwaysOnTop` flag, persists the change, rebuilds the tray menu, and broadcasts `settings:updated` so the navbar pin button stays in sync.
- **Side effects:** Calls `applyAlwaysOnTop()` (`win.setAlwaysOnTop()`, `saveSettings()`, `buildTrayMenu()`, `broadcastSettingsUpdated()`).
- **Defined in:** `electron/main.ts`

### `webview:url-changed`

- **API:** `ipcMain.on('webview:url-changed', (_event, url: string) => ...)`
- **Calls from renderer:** `window.ipcRenderer.send('webview:url-changed', currentUrl)`
- **Returns:** `void`
- **Description:** Fired by the renderer whenever the webview finishes loading a new URL (`did-finish-load` event). The main process persists the URL as `lastActiveUrl` in settings.
- **Side effects:** Calls `saveSettings()` with updated `lastActiveUrl`.
- **Defined in:** `electron/main.ts`

### `webview:go-back`

- **API:** `win?.webContents.send('webview:go-back')`
- **Listened in renderer:** `window.ipcRenderer.on('webview:go-back', () => { webview?.goBack?.() })`
- **Data payload:** None
- **Description:** Sent when the user presses the mouse XButton1 (back button). The renderer calls `goBack()` on the webview to navigate back in history.
- **Source file:** `electron/main.ts` → `win.webContents.on('before-input-event', ...)`
- **Target file:** `src/navbar.ts` → `initNavbar()`

### `webview:go-forward`

- **API:** `win?.webContents.send('webview:go-forward')`
- **Listened in renderer:** `window.ipcRenderer.on('webview:go-forward', () => { webview?.goForward?.() })`
- **Data payload:** None
- **Description:** Sent when the user presses the mouse XButton2 (forward button). The renderer calls `goForward()` on the webview to navigate forward in history.
- **Source file:** `electron/main.ts` → `win.webContents.on('before-input-event', ...)`
- **Target file:** `src/navbar.ts` → `initNavbar()`

---

## Main → Renderer (push)

### `palette:toggle`

- **Source (main):** `win?.webContents.send('palette:toggle')`
- **Listened in renderer:** `window.ipcRenderer.on('palette:toggle', () => togglePalette())`
- **Data payload:** None
- **Description:** Sent by the focused-window `before-input-event` handler (covering both the renderer and embedded `<webview>` guests) when the user presses `paletteShortcut` while OctoDock is focused. Triggers opening or closing the command palette UI in the renderer.
- **Source file:** `electron/main.ts` → `handleLocalShortcut()`
- **Target file:** `src/command-palette.ts` → `initCommandPalette()`

### `settings:toggle`

- **Source (main):** `win?.webContents.send('settings:toggle')`
- **Listened in renderer:** `window.ipcRenderer.on('settings:toggle', togglePanel)`
- **Data payload:** None
- **Description:** Sent when the user clicks "Settings" in the tray context menu. Toggles the settings panel visibility in the renderer.
- **Source file:** `electron/main.ts` → `buildTrayMenu()`
- **Target file:** `src/settings-panel.ts` → `initSettingsPanel()`

### `navigate-to`

- **Source (main):** `win?.webContents.send('navigate-to', url.url)`
- **Listened in renderer:** `window.ipcRenderer.on('navigate-to', (_event, url: string) => { currentNavigateUrl?.(url) })`
- **Data payload:** `string` — the URL to navigate to
- **Description:** Sent when the user clicks a bookmark item in the tray context menu. The renderer calls the stored `navigate` callback to set the webview's `src` attribute.
- **Source file:** `electron/main.ts` → `buildTrayMenu()`
- **Target file:** `src/navbar.ts` → `initNavbar()` (stores `currentNavigateUrl`)

### `main-process-message`

- **Source (main):** `win?.webContents.send('main-process-message', new Date().toLocaleString())`
- **Listened in renderer:** `window.ipcRenderer.on('main-process-message', (_event, message) => { console.log(message) })`
- **Data payload:** `string` — a timestamp string
- **Description:** A test/diagnostic message sent on `did-finish-load` of the webContents. Used to verify the IPC bridge is working. Also triggers DevTools opening in development mode.
- **Source file:** `electron/main.ts` → `win.webContents.on('did-finish-load', ...)`
- **Target file:** `src/main.ts`

---

## Channel Registry

| Channel                            | Type   | Direction    | Payload / Return         |
| ---------------------------------- | ------ | ------------ | ------------------------ |
| `settings:get`                     | handle | R → M        | → `Settings`             |
| `settings:set`                     | handle | R → M        | `Settings` → `Settings`  |
| `settings:validate-url`            | handle | R → M        | `string` → `string`      |
| `settings:validate-hotkey`         | handle | R → M        | `string` → `boolean`     |
| `settings:validate-local-shortcut` | handle | R → M        | `string` → `boolean`     |
| `settings:get-last-url`            | handle | R → M        | → `string`               |
| `url:build-search`                 | handle | R → M        | `string` → `string`      |
| `cookies:import-chrome-google`     | handle | R → M        | → import result          |
| `cookies:import-text`              | handle | R → M        | `string` → import result |
| `settings:updated`                 | on     | R → M (send) | (none)                   |
| `settings:toggle-always-on-top`    | on     | R → M (send) | (none)                   |
| `webview:url-changed`              | on     | R → M (send) | `string`                 |
| `webview:go-back`                  | send   | M → R        | (none)                   |
| `webview:go-forward`               | send   | M → R        | (none)                   |
| `palette:toggle`                   | send   | M → R        | (none)                   |
| `settings:toggle`                  | send   | M → R        | (none)                   |
| `navigate-to`                      | send   | M → R        | `string`                 |
| `main-process-message`             | send   | M → R        | `string`                 |

**Legend:** R = Renderer, M = Main

---

## Best Practices & Conventions

### Naming

- Channels use `module:action` or `module:action-param` naming (e.g., `settings:get`, `settings:validate-url`).
- Direction is always determined by the API used (`handle`/`on` for R→M, `webContents.send` for M→R).

### Type Safety

```typescript
// In settings-panel.ts
const settings = (await window.ipcRenderer.invoke('settings:get')) as Settings

// In main.ts, handlers are typed by TypeScript inference
ipcMain.handle('settings:set', (_event, settings: Settings) => {
	// _event is prefixed with _ to satisfy noUnusedParameters
})
```

### Error Handling

- `invoke` handlers should return the expected type even on error (main.ts handlers don't currently throw — they always return valid data).
- `send` handlers (on events) don't return values; the renderer should not expect a response.
- The renderer should handle `undefined` returns gracefully (e.g., `?.` optional chaining).

### When to Use Which Pattern

| Use case                              | Pattern | Example               |
| ------------------------------------- | ------- | --------------------- |
| Get data from main                    | invoke  | `settings:get`        |
| Save data to main                     | invoke  | `settings:set`        |
| Trigger a side effect (no return)     | send    | `settings:updated`    |
| Notify main of an event               | send    | `webview:url-changed` |
| Push a UI event from main to renderer | send    | `palette:toggle`      |
