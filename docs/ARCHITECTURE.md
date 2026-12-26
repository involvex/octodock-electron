# Architecture

This document provides a deep-dive into the OctoDock architecture, covering the Electron multi-process model, the IPC communication layer, settings persistence, and the renderer process structure.

---

## Table of Contents

1. [Electron Multi-Process Model](#electron-multi-process-model)
2. [Main Process](#main-process)
3. [Preload Script](#preload-script)
4. [Renderer Process](#renderer-process)
5. [Settings System](#settings-system)
6. [Build System](#build-system)
7. [Data Flow Diagrams](#data-flow-diagrams)

---

## Electron Multi-Process Model

OctoDock uses Electron's standard three-process architecture:

```
┌─────────────────────────────────────────────────────────────┐
│                          Main Process                         │
│  (electron/main.ts) — OS-level, lifecycle, IPC handlers      │
│                                                             │
│  ┌───────────┐    ┌──────────────────────────────────────┐  │
│  │  IPC      │    │  contextBridge Bridge                │  │
│  │  Handler  │◄──►│  (electron/preload.ts)               │  │
│  └───────────┘    └──────────────────────────────────────┘  │
└─────────────────────────────┬─────────────────────────────┘
                              │ contextBridge context
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Renderer Process                         │
│  (src/*.ts, index.html) — DOM, webview, UI logic              │
│                                                             │
│  src/main.ts              src/navbar.ts                     │
│  src/command-palette.ts   src/settings-panel.ts              │
│  src/utils.ts             src/style.css                      │
└─────────────────────────────────────────────────────────────┘
```

### Process Responsibilities

| Process      | Responsible For                                     | Key Files                      |
| ------------ | --------------------------------------------------- | ------------------------------ |
| **Main**     | Window/tray lifecycle, hotkeys, native OS APIs, IPC | `electron/main.ts`             |
| **Preload**  | Safe IPC bridge via `contextBridge`                 | `electron/preload.ts`          |
| **Renderer** | UI rendering, webview navigation, settings panel    | `src/main.ts`, `src/navbar.ts` |

---

## Main Process

**File:** `electron/main.ts`

The main process is the entry point defined in `package.json` (`"main": "dist-electron/main.js"`). It is compiled from TypeScript by the Vite plugin's electron build step.

### Core Responsibilities

#### 1. Application Lifecycle

```typescript
app.whenReady().then(() => {
	/* ... */
})
app.on('window-all-closed', () => {
	/* macOS behavior */
})
app.on('activate', () => {
	/* re-create window on dock click */
})
app.on('will-quit', () => {
	globalShortcut.unregisterAll()
})
```

On macOS, the app stays active when all windows are closed (standard behavior). On Windows/Linux, it quits.

#### 2. Window Management

`createWindow()` creates the `BrowserWindow` with:

- **Icon**: Loaded from `VITE_PUBLIC/icon.ico` (production) or `public/icon.ico` (dev).
- **`autoHideMenuBar: true`** — hides the default Electron menu bar.
- **`show: false`** initially, then conditionally shown based on `startMinimized` setting.
- **`webviewTag: true`** — enables the `<webview>` tag in the renderer.
- **Bounds**: Restored from saved settings via `win.setBounds(settings.windowBounds)`.
- **Always-on-top**: Set from settings via `win.setAlwaysOnTop(settings.alwaysOnTop)`.

The `close` event handler:

- Saves the current window bounds.
- If `minimizeToTray` is enabled (and not force-quitting), calls `event.preventDefault()` and `win.hide()`.

#### 3. System Tray

`createTray()` creates a `Tray` with:

- A tooltip ("OctoDock").
- A context menu built by `buildTrayMenu()`.
- A click handler that shows the window.

The tray context menu includes:

- **Settings** — sends `settings:toggle` IPC event.
- **Show** — calls `win.show()`.
- **Always on Top** — toggles the window's always-on-top flag and saves settings.
- **Page bookmarks** — dynamically built from `settings.urls` (when `showPagesInTray` is true).
- **Quit** — sets `forceQuitting = true` and calls `app.quit()`.

#### 4. Global Shortcuts

- **Hotkey** (`CmdOrCtrl+Shift+S` by default): Toggles window visibility. Registered with `globalShortcut.register()` and re-registered whenever settings change.
- **Always-on-top hotkey:** Optional global shortcut, also registered with `globalShortcut`.
- **Palette shortcut** (`CmdOrCtrl+Shift+P` by default): App-focused only. Handled in `before-input-event` on the main window and attached `<webview>` guests, gated on `win.isFocused()`, then `palette:toggle` is sent. It is not an OS-wide `globalShortcut`.

#### 5. IPC Handlers

| Channel                         | Type   | Direction       | Description                            |
| ------------------------------- | ------ | --------------- | -------------------------------------- |
| `settings:get`                  | handle | Renderer → Main | Returns the full `Settings` object     |
| `settings:set`                  | handle | Renderer → Main | Saves settings, re-registers hotkeys   |
| `settings:updated`              | on     | Renderer → Main | Re-reads settings, rebuilds tray menu  |
| `settings:validate-url`         | handle | Renderer → Main | Normalizes a URL (adds `https://`)     |
| `settings:get-last-url`         | handle | Renderer → Main | Returns last URL or first bookmark URL |
| `settings:validate-hotkey`      | handle | Renderer → Main | Validates an accelerator string        |
| `settings:toggle-always-on-top` | on     | Renderer → Main | Toggles always-on-top flag             |
| `webview:url-changed`           | on     | Renderer → Main | Persists the last active URL           |
| `url:build-search`              | handle | Renderer → Main | Builds a search engine URL             |
| `cookies:import-chrome-google`  | handle | Renderer → Main | Imports Google cookies from Chrome     |
| `cookies:import-text`           | handle | Renderer → Main | Imports pasted Cookie-Editor cookies   |
| `palette:toggle`                | send   | Main → Renderer | Sent by the focused palette shortcut   |
| `settings:toggle`               | send   | Main → Renderer | Sent by tray "Settings" menu item      |
| `navigate-to`                   | send   | Main → Renderer | Sent by tray bookmark clicks           |
| `main-process-message`          | send   | Main → Renderer | Test/diagnostic message (timestamp)    |

---

## Preload Script

**File:** `electron/preload.ts`

The preload script runs in the renderer process before any page script loads. It uses `contextBridge.exposeInMainWorld` to expose a safe, typed API to `window.ipcRenderer`.

### Exposed API

```typescript
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(channel, listener)     // Subscribe to events
  off(channel, listener)    // Unsubscribe
  send(channel, ...args)     // Fire-and-forget to main
  invoke(channel, ...args)   // Request-response to main (returns Promise)
})
```

**Security notes:**

- No arguments are filtered or validated in the bridge — any channel can be used. Security is enforced by the handler implementations in `main.ts`.
- `nodeIntegration` is **not** enabled in the renderer. All Node.js/Electron APIs available to the renderer are limited to what's exposed through this bridge.
- The `webviewTag: true` web preference is set, which allows the `<webview>` tag to be used (necessary for embedded browsing).

### Type Declarations

The `Window.ipcRenderer` type is declared in two places:

- `electron/electron-env.d.ts` — for the main process.
- `src/vite-env.d.ts` — for the renderer process.

---

## Renderer Process

**Entry point:** `src/main.ts`

The renderer is a vanilla TypeScript single-page application (no React, Vue, or Angular). It's loaded either from the Vite dev server (`VITE_DEV_SERVER_URL`) in development or from `dist/index.html` in production.

### Module Overview

#### `src/main.ts` — Entry Point

Initializes all subsystems in order:

1. `initNavbar()` — Renders the navbar, webview, and address bar; wires up event listeners.
2. `initSettingsPanel()` — Creates the settings panel element and registers the `window.toggleSettingsPanel` function.
3. `initCommandPalette(navigateCallback)` — Creates the command palette and registers the `palette:toggle` IPC listener.
4. Registers listeners for `main-process-message` and `settings:updated`.

The `navigate` callback passed to the command palette interacts with the webview's `src` attribute:

```typescript
const webview = document.getElementById('content-view') as WebviewElement | null
webview?.setAttribute?.('src', url)
```

#### `src/navbar.ts` — Navigation Bar

Renders the DOM structure for:

- **Address bar** (optional, controlled by `showAddressBar` setting).
- **Navigation buttons** (URLs with icons, optional name labels).
- **Nav controls** (Back, Forward, Reload — optional, `showNavControls` setting).
- **Settings button** (⚙, always visible).
- **Webview** element with error overlay.

Event handling includes:

- Webview `did-fail-load` and `did-finish-load` events.
- Click handlers on all nav buttons.
- Address bar `keydown` for Enter-to-navigate.
- `before-input-event` listener on the webview for keyboard shortcuts (Ctrl+R, Ctrl+L, Alt+←/→, Ctrl+1–9).
- `navigate-to` IPC listener (from tray menu).

#### `src/command-palette.ts` — Command Palette

A fuzzy-search command palette that:

- Builds a list of `CommandItem` objects (Settings, Reload, Back, Forward, Always-on-Top, bookmarks, Open URL, Search).
- Filters items using a custom `fuzzyScore()` algorithm.
- Supports `search <query>` syntax to trigger the configured search engine.
- Supports `g <query>` and `find <query>` as search aliases.
- Keyboard navigation: Up/Down arrows, Enter to execute, Escape to close.
- Opened via the focused `paletteShortcut` (`Ctrl+Shift+P` by default). The shortcut does not fire when another app is focused.

The palette caches settings on open and refreshes when `settings:updated` is received.

#### `src/settings-panel.ts` — Settings UI

A slide-in panel (380px wide, right-aligned) that renders form controls for every setting:

- **Navigation URLs** — editable list with name, URL, and optional icon fields; debounced save on edit.
- **Global Hotkey** — text input for the window toggle shortcut.
- **Command Palette Shortcut** — syntax-validated as a local accelerator; it only triggers while OctoDock is focused.
- **Google Session** — Import from Chrome (Windows) or paste a Cookie-Editor export / cookie header.
- **Search Engine** — dropdown (Google, Bing, DuckDuckGo, Custom) with optional custom template.
- **Tray** — checkbox for showing pages in the tray menu.
- **Navigation** — radio buttons for top bar or left sidebar layout.
- **Startup** — checkboxes for launch-at-login and start-minimized.
- **Behavior** — checkboxes for minimize-to-tray, nav controls, address bar.
- **About** — app name and description.
- **Reset to Defaults** — confirmation dialog that restores all settings.

Saves are debounced (300ms for URL fields) and fire both `settings:set` (handle) and `settings:updated` (send) IPC calls.

#### `src/utils.ts` — Shared Utilities

```typescript
escapeHtml(str: string): string    // XSS-safe HTML escaping
debounce<T>(fn: T, delay: number): T  // Debounced function wrapper
```

These are used by `navbar.ts`, `command-palette.ts`, and `settings-panel.ts`.

### Styling

**File:** `src/style.css`

All styles are in a single CSS file with a dark default theme and a `prefers-color-scheme: light` override. Key style sections:

| Selector / Component                   | Purpose                                |
| -------------------------------------- | -------------------------------------- |
| `:root`                                | Dark theme base, font variables        |
| `@media (prefers-color-scheme: light)` | Light theme overrides                  |
| `#app`, `#body-row`                    | Layout containers, flexbox grid        |
| `nav#navbar[data-position='top']`      | Horizontal top bar layout              |
| `nav#navbar[data-position='left']`     | Vertical sidebar layout                |
| `.nav-btn`, `.nav-ctrl-btn`            | Button styling (theme-aware)           |
| `.nav-icon`                            | 16×16 favicon image styling            |
| `.settings-panel*`                     | Slide-in settings panel styles         |
| `.cmd-palette*`                        | Command palette overlay styles         |
| `.webview-error*`                      | Error overlay for failed webview loads |
| `.address-bar`                         | Address bar input styling              |
| `.settings-toast`                      | Toast notification animation           |

---

## Settings System

**File:** `electron/settings.ts`

Settings are stored as a JSON file in the OS user data directory and are loaded/saved atomically. The `Settings` interface defines all persisted fields:

```typescript
interface Settings {
	windowBounds: WindowBounds // { width, height, x, y }
	urls: NavUrl[] // [{ name, url, icon? }]
	hotkey: string // Global shortcut to toggle window
	showPagesInTray: boolean // Show bookmarks in tray menu
	navPosition: 'top' | 'left' // Navbar layout
	launchAtLogin: boolean // Auto-start on login
	startMinimized: boolean // Hide window on startup
	minimizeToTray: boolean // Hide to tray instead of closing
	showNavControls: boolean // Show back/forward/reload buttons
	showAddressBar: boolean // Show URL address bar
	lastActiveUrl: string // Last webview URL for restore
	alwaysOnTop: boolean // Window always-on-top
	searchEngine: SearchEngine // { provider, customTemplate? }
	paletteShortcut: string // Command palette shortcut
}
```

### Persistence Strategy

1. **Path:** `path.join(app.getPath('userData'), 'settings.json')`
2. **Atomic writes:** Settings are written to a `.tmp` file, then renamed to the final path (avoids partial writes).
3. **Backup:** Before each save, the current file is copied to `settings.json.bak`.
4. **Fallback:** On any read error (corrupt JSON, etc.), `getSettings()` returns `DEFAULT_SETTINGS` with per-field fallback merging.
5. **No caching:** The main process does not cache settings — `getSettings()` reads from disk every time to always reflect the latest saved state.

### Search Engine Templates

```
google:      https://www.google.com/search?q=QUERY
bing:        https://www.bing.com/search?q=QUERY
duckduckgo:  https://duckduckgo.com/?q=QUERY
custom:      user-provided template (QUERY placeholder replaced)
```

---

## Build System

### Development

```bash
bun run dev
```

This runs: `tsc && vite build && vite`

- `tsc` — compiles TypeScript (mainly for type-checking; the actual bundling is done by Vite).
- `vite build` — builds the renderer into `dist/` and the main/preload into `dist-electron/`.
- `vite` — starts the Vite dev server with hot module replacement.

The `vite-plugin-electron/simple` plugin wires everything together:

- **Main:** `electron/main.ts` → `dist-electron/main.js`
- **Preload:** `electron/preload.ts` → `dist-electron/preload.mjs`
- **Renderer:** `index.html` + `src/*.ts` → `dist/` (served from Vite dev server in dev mode)

### Production

```bash
bun run build
```

This runs: `tsc && vite build && electron-builder`

- `tsc` — type-checking pass.
- `vite build` — production bundle into `dist/` and `dist-electron/`.
- `electron-builder` — packages the app using `electron-builder.json5` config, producing installers in `release/{version}/`.

### Vite Configuration

**File:** `vite.config.ts`

```typescript
import electron from 'vite-plugin-electron/simple'
import {defineConfig} from 'vite'

export default defineConfig({
	plugins: [
		electron({
			main: {entry: 'electron/main.ts'},
			preload: {input: 'electron/preload.ts'},
			renderer: process.env.NODE_ENV === 'test' ? undefined : {},
		}),
	],
})
```

### Packaging Configuration

**File:** `electron-builder.json5`

| Setting              | Value                       |
| -------------------- | --------------------------- |
| `appId`              | `com.involvex.octodock`     |
| `productName`        | `OctoDock`                  |
| `directories.output` | `release/${version}`        |
| `files`              | `['dist', 'dist-electron']` |
| macOS                | DMG, universal binary       |
| Windows              | NSIS installer, x64         |
| Linux                | AppImage, x64               |

---

## Data Flow Diagrams

### Window Show/Hide (Hotkey)

```
User presses hotkey
  → globalShortcut callback (main.ts)
  → win.show() or win.hide()
  → (no IPC needed)
```

### Settings Save

```
User edits setting in renderer
  → window.ipcRenderer.invoke('settings:set', updatedSettings)
  → ipcMain.handle('settings:set', ...) (main.ts)
  → saveSettings() (settings.ts)
  → writes to settings.json (atomic + backup)
  → re-register hotkeys, update launch-at-login
  → returns settings
  → renderer calls window.ipcRenderer.send('settings:updated')
  → ipcMain.on('settings:updated', ...) (main.ts)
  → re-read settings, rebuild tray menu, re-register shortcuts
  → renderer listens for 'settings:updated' (navbar.ts, command-palette.ts)
  → re-renders UI with new settings
```

### Webview Navigation

```
User clicks nav button or uses keyboard shortcut
  → navigate(url) (navbar.ts)
  → webview.setAttribute('src', url)
  → webview loads page
  → 'did-finish-load' → address bar updated, IPC 'webview:url-changed' sent
  → 'did-fail-load' → error overlay shown
```

### Command Palette Navigation

```
User presses Ctrl+Shift+P while OctoDock is focused
  → before-input-event on the window or webview guest (main.ts)
  → win.webContents.send('palette:toggle')
  → renderer listens, calls togglePalette() (command-palette.ts)
  → palette opens, fetches settings, builds command items
  → user types query → fuzzyScore filtering
  → user selects item → item.action() executes
    (e.g., navigate, reload, open settings panel)
```

### App Startup

```
Electron launches
  → app.whenReady()
  → getSettings() → load from settings.json (or defaults)
  → registerHotkey()
  → registerPaletteShortcut()
  → createWindow() → BrowserWindow + loadURL or loadFile
  → createTray() → Tray + buildTrayMenu()
  → updateLaunchAtLogin()
  → IPC handlers registered
```
