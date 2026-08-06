# Development Guide

A practical, step-by-step guide for developing OctoDock locally.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Setup](#setup)
3. [Development Commands](#development-commands)
4. [Project Layout](#project-layout)
5. [Adding a New Feature](#adding-a-new-feature)
6. [Development Tips](#development-tips)
7. [Debugging](#debugging)
8. [Common Issues](#common-issues)

---

## Prerequisites

| Tool        | Version  | Install Link                          |
| ----------- | -------- | ------------------------------------- |
| **Bun**     | >= 1.3.0 | [bun.sh](https://bun.sh/docs/install) |
| **Node.js** | >= 18.x  | [nodejs.org](https://nodejs.org/)     |
| **Git**     | >= 2.30  | [git-scm.com](https://git-scm.com/)   |

> **Important:** Use **Bun** for all package management and scripts. Do not use npm, yarn, or pnpm.

---

## Setup

```bash
git clone https://github.com/involuxyz/octodock-electron-vite
cd octodock-electron-vite
bun install
bun run dev
```

The dev command chain is:

```
bun run dev  →  tsc  →  vite build  →  vite (dev server + Electron)
```

- `tsc` — type-checks the TypeScript (emits are ignored in dev; Vite handles bundling).
- `vite build` — bundles the renderer and compiles main/preload into `dist/` and `dist-electron/`.
- `vite` — starts the Vite dev server with HMR, then launches Electron pointed at the dev server.

In development, the Electron window loads from `http://localhost:5173` (Vite dev server). DevTools open automatically.

---

## Development Commands

### Core Commands

```bash
bun run dev        # Start development server + Electron (with DevTools)
bun run build      # Production build (format → tsc → vite build → electron-builder)
bun run preview    # Preview the production Vite build in a browser
bun run typecheck  # Type-check without emitting (tsc --noEmit)
bun run format     # Format all files with Prettier
bun run lint       # Run ESLint
bun run lint:fix   # Auto-fix ESLint issues
```

### Build Chain Details

The `dev` and `build` scripts both run `tsc` first. While Vite handles bundling, `tsc` is kept in the chain primarily for:

1. **Type checking** — catches type errors before Vite bundles.
2. **ESM compatibility** — ensures the TypeScript is transpilable.

In the `build` script, the chain is:

```
prebuild:    bun run format   (ensures code is formatted before release)
build:       tsc              (type-check)
             vite build       (bundle renderer + compile main/preload)
             electron-builder  (package app for target platforms)
```

### Environment Variables

| Variable              | Set by               | Description                                                                             |
| --------------------- | -------------------- | --------------------------------------------------------------------------------------- |
| `VITE_DEV_SERVER_URL` | vite-plugin-electron | The Vite dev server URL (e.g., `http://localhost:5173`) — set automatically in dev mode |
| `APP_ROOT`            | `main.ts` at runtime | Project root directory                                                                  |
| `VITE_PUBLIC`         | `main.ts` at runtime | Path to `public/` (dev) or `dist/` (prod)                                               |

You generally don't need to set these manually — they're configured in `main.ts` and by the Vite plugin.

---

## Project Layout

```
octodock-electron-vite/
├── electron/                 # ← Main process (TypeScript → dist-electron/)
│   ├── main.ts               # Entry: window, tray, IPC handlers, shortcuts
│   ├── preload.ts            # contextBridge — exposes window.ipcRenderer
│   ├── settings.ts           # Settings schema, defaults, persistence (fs)
│   └── electron-env.d.ts     # Type declarations
│
├── src/                      # ← Renderer process (TypeScript → dist/)
│   ├── main.ts               # Entry: initializes navbar, settings, palette
│   ├── navbar.ts             # Nav bar + webview rendering, keyboard shortcuts
│   ├── command-palette.ts    # Command palette with fuzzy search
│   ├── settings-panel.ts     # Settings panel UI + form handling
│   ├── utils.ts              # escapeHtml(), debounce()
│   ├── style.css             # All application styles
│   └── vite-env.d.ts         # Type declarations (WebviewElement, Window)
│
├── public/                   # ← Static assets (copied to dist/)
│   ├── icon.ico              # Windows app icon
│   ├── icon.png              # Cross-platform icon
│   └── *.svg                 # SVG assets
│
├── index.html                # HTML entry point
├── vite.config.ts            # Vite + electron-vite plugin config
├── tsconfig.json             # TypeScript config (strict mode)
├── eslint.config.js          # ESLint flat config (if present)
├── electron-builder.json5    # Packaging config
├── package.json
├── bun.lock                  # Bun lockfile
├── AGENTS.md                 # AI agent instructions
└── docs/                     # Developer documentation
    ├── ARCHITECTURE.md
    ├── SETTINGS.md
    ├── IPC.md
    └── DEVELOPMENT.md        ← you are here
```

---

## Adding a New Feature

Here's the general workflow, using "add a new settings field" as an example:

### 1. Define the Setting

In `electron/settings.ts`:

```typescript
export interface Settings {
	// ... existing fields
	myNewFeature: boolean // ← add the field
}
```

Add a default in `DEFAULT_SETTINGS`:

```typescript
const DEFAULT_SETTINGS: Settings = {
	// ... existing defaults
	myNewFeature: false,
}
```

Add a fallback in `getSettings()`:

```typescript
return {
	// ... existing fallbacks
	myNewFeature: parsed.myNewFeature ?? DEFAULT_SETTINGS.myNewFeature,
}
```

### 2. Handle the Setting in the Main Process

If the setting affects the main process (hotkeys, launch-at-login, etc.), update the relevant handler in `electron/main.ts`.

### 3. Add UI in the Renderer

In `src/settings-panel.ts`, add a form control inside `renderPanel()`:

```typescript
<div class="settings-panel__section">
  <h3>My Feature</h3>
  <label>
    <input type="checkbox" id="settings-my-feature" ${settings.myNewFeature ? 'checked' : ''} />
    Enable my feature
  </label>
</div>
```

Add an event listener:

```typescript
document
	.getElementById('settings-my-feature')
	?.addEventListener('change', async e => {
		const target = e.target as HTMLInputElement
		settings.myNewFeature = target.checked
		await saveSettingsSafe(settings)
	})
```

### 4. Use the Setting in the Renderer

In the relevant renderer module (e.g., `navbar.ts`), access the setting:

```typescript
const settings = await window.ipcRenderer.invoke('settings:get')
if (settings.myNewFeature) {
	// do something
}
```

### 5. Verify

```bash
bun run format      # Format
bun run typecheck   # Type-check
bun run lint        # Lint
bun run dev         # Test in dev server
```

---

## Development Tips

### Hot Reloading

- **Renderer:** Vite provides HMR for `src/` and `index.html`. Save a file and the renderer updates automatically.
- **Main process:** Changes to `electron/main.ts` are picked up by the Vite plugin's watch mode. The Electron app will restart automatically when main process files change.
- **Preload:** Changes to `electron/preload.ts` also trigger a restart (since the preload is bundled by Vite, not HMR'd at runtime).

### DevTools

DevTools open automatically in development mode (see `main.ts` `did-finish-load` handler):

```typescript
win.webContents.on('did-finish-load', () => {
	win?.webContents.send('main-process-message', new Date().toLocaleString())
	if (VITE_DEV_SERVER_URL) {
		win?.webContents.openDevTools() // ← opens DevTools in dev mode
	}
})
```

To open DevTools manually:

- **Renderer:** Right-click → "Inspect" or `Ctrl+Shift+I`.
- **Main process:** Run Electron with `electron --inspect`:

```bash
# In a separate terminal, after starting the dev server:
bun run electron:start
# Or launch directly:
electron dist-electron/main.js --inspect
```

### Console Logging

- **Renderer logs** appear in the DevTools Console.
- **Main process logs** appear in the terminal where you started `bun run dev`.

---

## Debugging

### Debugging the Main Process

1. Set `DEBUG=electron:*` in your terminal for verbose Electron logs:

   ```bash
   $env:DEBUG = "electron:*"
   bun run dev
   ```

2. For Node.js-level debugging, use:
   ```bash
   # Use --inspect flag with Electron
   ```

fiber debug

````

3. Common main-process log locations:
- Terminal output from `bun run dev`.
- `console.log` and `console.error` calls in `electron/main.ts`.

### Debugging the Renderer Process

1. Open the **DevTools** (auto-opens in dev mode, or right-click → "Inspect").
2. Check the **Console** tab for errors.
3. Use `window.ipcRenderer` in the Console to test IPC calls:
```javascript
// In the DevTools Console:
await window.ipcRenderer.invoke('settings:get')
````

4. Use `window.toggleSettingsPanel()` to toggle the settings panel from the console.

### Debugging the Webview

The `<webview>` tag is a separate process. To debug its contents:

1. Right-click inside the webview and select "Inspect" — this opens a DevTools for the webview's page context.
2. Note: some devtools features may be limited due to webview security restrictions.

### Debugging IPC

The `main-process-message` channel sends a timestamp on every webContents load. You can listen for it:

```javascript
window.ipcRenderer.on('main-process-message', (_event, message) => {
	console.log('IPC bridge working:', message)
})
```

---

## Common Issues

### "Electron failed to install correctly"

Ensure you're using Node.js >= 18 and that `bun install` completed without errors. If Electron's binary didn't download:

```bash
# Clear Electron cache and reinstall
Remove-Item -Recurse -Force "$env:USERPROFILE\AppData\Local\electron"
bun install
```

### TypeScript errors on `WebviewElement`

The `WebviewElement` interface is declared in `src/vite-env.d.ts`. Make sure your tsconfig includes `src`:

```json
{
	"include": ["src", "electron"]
}
```

### Lint errors after `bun install`

The ESLint config may not have been installed. Install dev dependencies:

```bash
bun install
```

If `eslint.config.js` doesn't exist yet (was planned but not committed), create it following the pattern in the [planning docs](docs/superpowers/plans/).

### Settings not persisting

Settings are stored in the OS user data directory. Check the path:

- **macOS:** `~/Library/Application Support/OctoDock/settings.json`
- **Windows:** `%APPDATA%\OctoDock\settings.json`
- **Linux:** `$XDG_CONFIG_HOME/Octodock/settings.json`

If the file is corrupted, delete it (or rename to `settings.json.bak`) and restart the app — defaults will be regenerated.

### Dev server not reachable

If Electron can't connect to the Vite dev server:

1. Ensure the dev server started successfully (check terminal output for `➜  Local:   http://localhost:5173/`).
2. Check that `VITE_DEV_SERVER_URL` is set correctly — it's set automatically by `vite-plugin-electron`, but you can verify in the terminal.
3. Restart the dev server: stop all processes and run `bun run dev` again.

### Build fails after adding new dependencies

Electron's main process uses CommonJS's `require` (via `createRequire`), not ESM `import`. If you add a dependency, make sure:

1. It's installed: `bun add <package>`.
2. It's a pure ESM or dual-package module compatible with Electron's Node.js version.
3. If it has native bindings, ensure it's compatible with your target architecture.

---

## Recommended Workflow

For a smooth development experience:

1. **Always** run `bun run format` before writing commits.
2. **Always** run `bun run typecheck` — it's fast and catches type errors early.
3. **Use the command palette** (`Ctrl+Shift+P` at runtime) to test search and navigation.
4. **Test settings** — open the settings panel, change a few settings, close and reopen the app to verify persistence.
5. **Check both themes** — toggle your OS between light/dark mode to verify the app adapts.
6. **Verify webview behavior** — try loading a page that fails (e.g., a URL that doesn't exist) to test the error overlay.

---

## Where to Make Changes

| What you're changing       | File(s) to modify                                           |
| -------------------------- | ----------------------------------------------------------- |
| Window, tray, IPC handlers | `electron/main.ts`                                          |
| Settings schema & defaults | `electron/settings.ts`                                      |
| IPC bridge (exposed API)   | `electron/preload.ts`                                       |
| Navbar, webview, keyboard  | `src/navbar.ts`                                             |
| Command palette            | `src/command-palette.ts`                                    |
| Settings panel UI          | `src/settings-panel.ts`                                     |
| Shared utilities           | `src/utils.ts`                                              |
| Styles & layout            | `src/style.css`                                             |
| Types                      | `electron/electron-env.d.ts`, `src/vite-env.d.ts`           |
| Build config               | `vite.config.ts`, `tsconfig.json`, `electron-builder.json5` |
