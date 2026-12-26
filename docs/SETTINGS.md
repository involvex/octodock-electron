# Settings Reference

OctoDock stores all configuration in a single JSON file (`settings.json`) located in the OS user data directory. This document describes every setting field, its type, default value, and where it can be configured.

---

## Settings File Location

| Platform | Path                                                   |
| -------- | ------------------------------------------------------ |
| macOS    | `~/Library/Application Support/OctoDock/settings.json` |
| Windows  | `%APPDATA%\OctoDock\settings.json`                     |
| Linux    | `$XDG_CONFIG_HOME/Octodock/settings.json`              |

You can also edit most settings through the in-app **Settings panel** (⚙ button in the navbar or "Settings" in the tray menu).

---

## Settings Schema

```typescript
interface Settings {
	windowBounds: WindowBounds
	urls: NavUrl[]
	hotkey: string
	showPagesInTray: boolean
	navPosition: 'top' | 'left'
	launchAtLogin: boolean
	startMinimized: boolean
	autoCheckUpdates: boolean
	minimizeToTray: boolean
	showNavControls: boolean
	showAddressBar: boolean
	lastActiveUrl: string
	alwaysOnTop: boolean
	alwaysOnTopHotkey: string
	searchEngine: SearchEngine
	paletteShortcut: string
}
```

---

## Field Reference

### `windowBounds`

```json
{"width": 800, "height": 600, "x": 100, "y": 100}
```

- **Type:** `WindowBounds` (`{ width, height, x, y }`)
- **Default:** `{ width: 800, height: 600, x: 100, y: 100 }`
- **Description:** The window's size and position. Saved automatically on every window move/resize and on close. Restored when the app launches.
- **Configurable via:** In-app (automatic); not exposed in the settings panel UI.
- **In code:** Read/written in `electron/main.ts` `createWindow()` close handler.

### `urls`

```json
[
	{"name": "GitHub", "url": "https://github.com"},
	{"name": "NPM", "url": "https://www.npmjs.com/"}
]
```

- **Type:** `NavUrl[]` — array of `{ name: string, url: string, icon?: string }`
- **Default:** `[{ name: "GitHub", url: "https://github.com" }, { name: "NPM", url: "https://www.npmjs.com/" }]`
- **Description:** List of bookmarked navigation URLs. Each entry appears as a button in the navbar, an item in the command palette, and (optionally) in the tray menu.
  - `name` — Display label for the nav button. If blank, the URL is used as the label.
  - `url` — The full URL to navigate to (must include `http://` or `https://`).
  - `icon` — Optional icon image URL. If omitted, a favicon is auto-fetched from Google's favicon service for the URL's domain.
- **Configurable via:** Settings panel → "Navigation URLs" section.
- **Validation:** URLs are normalized on blur (auto-prefixed with `https://` if missing scheme).

### `hotkey`

```json
"CmdOrCtrl+Shift+s"
```

- **Type:** `string`
- **Default:** `"CmdOrCtrl+Shift+s"`
- **Description:** The global keyboard shortcut to toggle the OctoDock window visibility. Uses Electron's [accelerator format](https://www.electronjs.org/docs/latest/api/accelerator). `CmdOrCtrl` automatically resolves to `Cmd` on macOS and `Ctrl` on Windows/Linux.
- **Configurable via:** Settings panel → "Global Hotkey" input.
- **Validation:** Validated against `globalShortcut.register()` in the settings panel. Invalid shortcuts show a red border.

### `showPagesInTray`

```json
true
```

- **Type:** `boolean`
- **Default:** `true`
- **Description:** If `true`, bookmarked URLs are listed as individual items in the system tray context menu. Clicking a tray menu item shows the window and navigates the webview to that URL.
- **Configurable via:** Settings panel → "Tray" section.

### `navPosition`

```json
"top"
```

- **Type:** `'top' | 'left'`
- **Default:** `"top"`
- **Description:** Controls the navbar layout:
  - `"top"` — Horizontal bar at the top of the window with icon + label buttons.
  - `"left"` — Vertical sidebar on the left side of the window. In sidebar mode, buttons are icon-only (compact 48px width); labels are hidden and shown via the `title` attribute tooltip.
- **Configurable via:** Settings panel → "Navigation" section (radio buttons: "Top bar" / "Left sidebar").

### `launchAtLogin`

```json
false
```

- **Type:** `boolean`
- **Default:** `false`
- **Description:** If `true`, OctoDock is registered as a login item and starts automatically when the OS user logs in. On startup, the window is hidden (launches to tray).
- **Configurable via:** Settings panel → "Startup" section.
- **Implementation:** Uses `app.setLoginItemSettings({ openAtLogin: enabled, openAsHidden: enabled })`.

### `startMinimized`

```json
false
```

- **Type:** `boolean`
- **Default:** `false`
- **Description:** If `true`, the window is hidden on startup (launches to tray without showing the main window).
- **Configurable via:** Settings panel → "Startup" section.

### `autoCheckUpdates`

```json
true
```

- **Type:** `boolean`
- **Default:** `true`
- **Description:** If `true`, packaged builds check GitHub Releases for a newer version ~5 seconds after launch. Updates are never downloaded without a confirmation dialog.
- **Configurable via:** Settings panel → "Startup" section. Manual checks are available from the tray menu, About section, and command palette.
- **Implementation:** `electron/updater.ts` via `electron-updater` against `involvex/octodock-electron` releases.

### `minimizeToTray`

```json
false
```

- **Type:** `boolean`
- **Default:** `false`
- **Description:** If `true`, closing the window (clicking the X) hides it to the system tray instead of quitting the app. When `false`, closing the window triggers standard close behavior (which on Windows/Linux quits the app; on macOS, the app stays active).
- **Configurable via:** Settings panel → "Behavior" section.

### `showNavControls`

```json
true
```

- **Type:** `boolean`
- **Default:** `true`
- **Description:** If `true`, displays Back (◀), Forward (▶), and Reload (↻) buttons in the navbar. These control the webview's navigation history.
- **Configurable via:** Settings panel → "Behavior" section.

### `showAddressBar`

```json
false
```

- **Type:** `boolean`
- **Default:** `false`
- **Description:** If `true`, displays a URL address bar above the navbar. Pressing Enter navigates to the typed URL. `Ctrl+L` focuses the address bar.
- **Configurable via:** Settings panel → "Behavior" section.

### `lastActiveUrl`

```json
"https://github.com"
```

- **Type:** `string`
- **Default:** `""` (empty string)
- **Description:** The last URL the webview navigated to. Saved whenever the webview fires `did-finish-load`. On startup, if non-empty, this URL is loaded instead of the first bookmark URL.
- **Configurable via:** Automatic (not exposed in settings UI).
- **In code:** Persisted via the `webview:url-changed` IPC handler in `main.ts`.

### `alwaysOnTop`

```json
false
```

- **Type:** `boolean`
- **Default:** `false`
- **Description:** If `true`, the OctoDock window stays above all other non-always-on-top windows.
- **Configurable via:**
  - Settings panel → "Always on Top" toggle (via command palette or tray menu).
  - Tray context menu → "Always on Top" item.
  - Command palette → "Toggle Always on Top".

### `alwaysOnTopHotkey`

```json
""
```

- **Type:** `string`
- **Default:** `""` (empty string)
- **Description:** The global keyboard shortcut to toggle the window's always-on-top state. Uses Electron's [accelerator format](https://www.electronjs.org/docs/latest/api/accelerator). Leave empty to disable.
- **Configurable via:** Settings panel → "Always on Top Hotkey" input.
- **Validation:** Validated against `globalShortcut.register()` in the settings panel. Invalid shortcuts show a red border.

### `searchEngine`

```json
{"provider": "google"}
```

- **Type:** `SearchEngine` (`{ provider: SearchProvider, customTemplate?: string }`)
- **Default:** `{ provider: "google" }`
- **Description:** The search engine used when entering a search query in the command palette (e.g., `search octodock`).
  - `provider` — One of: `"google"`, `"bing"`, `"duckduckgo"`, `"custom"`.
  - `customTemplate` — Required only when `provider` is `"custom"`. A URL template with a `QUERY` placeholder, e.g. `"https://example.com/search?q=QUERY"`.
- **Built-in templates:**
  - Google: `https://www.google.com/search?q=QUERY`
  - Bing: `https://www.bing.com/search?q=QUERY`
  - DuckDuckGo: `https://duckduckgo.com/?q=QUERY`
- **Configurable via:** Settings panel → "Search Engine" section.

### `paletteShortcut`

```json
"CmdOrCtrl+Shift+P"
```

- **Type:** `string`
- **Default:** `"CmdOrCtrl+Shift+P"`
- **Description:** The app-focused keyboard shortcut to open the command palette (only triggers while the OctoDock window or its `<webview>` is focused). Uses Electron's [accelerator format](https://www.electronjs.org/docs/latest/api/accelerator). Leave empty to disable.
- **Configurable via:** Settings panel → "Command Palette Shortcut" input.
- **Validation:** Syntax-validated via `settings:validate-local-shortcut` (`isValidAccelerator()`), so shortcuts used by other apps are allowed.

---

## Google Session import

Google Session is an action in the Settings panel, not a persisted `settings.json` field.

- **Import from Chrome:** Windows-only. Reads Google cookies from the local Chrome profile and writes them into OctoDock's `persist:octodock` webview session. Chrome itself is not modified.
- **Paste cookies:** Accepts a Cookie-Editor JSON export or a `name=value; …` header. Use this on macOS/Linux, or when recent Chrome builds block automatic import with app-bound encryption.
- **After import:** Open Keep, Gmail, or Drive in the dock. Webviews already present Chrome User-Agent and Client Hints so Google treats the guest as Chrome rather than Electron.

---

## Default Settings

```json
{
	"windowBounds": {"width": 800, "height": 600, "x": 100, "y": 100},
	"urls": [
		{"name": "GitHub", "url": "https://github.com", "icon": undefined},
		{"name": "NPM", "url": "https://www.npmjs.com/", "icon": undefined}
	],
	"hotkey": "CmdOrCtrl+Shift+s",
	"showPagesInTray": true,
	"navPosition": "top",
	"launchAtLogin": false,
	"startMinimized": false,
	"autoCheckUpdates": true,
	"minimizeToTray": false,
	"showNavControls": true,
	"showAddressBar": false,
	"lastActiveUrl": "",
	"alwaysOnTop": false,
	"alwaysOnTopHotkey": "",
	"searchEngine": {"provider": "google"},
	"paletteShortcut": "CmdOrCtrl+Shift+P"
}
```

---

## Resetting Settings

To reset all settings to defaults:

1. Open the **Settings panel** (⚙ in the navbar).
2. Scroll to the bottom and click **Reset to Defaults**.
3. Confirm the dialog.

Alternatively, you can manually delete or rename the `settings.json` file in the settings directory, and OctoDock will recreate it with default values on next launch.

---

## Persistence Details

- **Atomicity:** Settings are written to a `.tmp` file first, then atomically renamed to `settings.json` to avoid partial/corrupt writes.
- **Backup:** Before each save, the existing `settings.json` is copied to `settings.json.bak`.
- **Error recovery:** If `settings.json` cannot be parsed, `getSettings()` falls back to `DEFAULT_SETTINGS` with per-field merging from the parsed partial data where possible.
- **No caching:** The main process reads from disk on every `getSettings()` call to ensure it always has the latest values. The renderer caches settings locally and re-fetches when it receives a `settings:updated` event.
