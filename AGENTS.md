# OctoDock — Agent Instructions

> Comprehensive guide for AI agents working on this Electron application.

---

## Project Overview

**OctoDock** is a desktop web browser/dock application built with Electron, Vite, and TypeScript. It provides a system-tray-integrated browser window with a navigation bar for quick access to web services.

**App ID:** `com.involvex.octodock`

---

## Technology Stack

| Technology                    | Version  | Purpose                        |
| ----------------------------- | -------- | ------------------------------ |
| **Electron**                  | ^43.2.0  | Desktop application framework  |
| **Vite**                      | ^8.2.0   | Build tool and dev server      |
| **TypeScript**                | ^5.2.2   | Type-safe JavaScript           |
| **Bun**                       | >=1.3.0  | Package manager and runtime    |
| **electron-builder**          | ^26.15.3 | App packaging and distribution |
| **vite-plugin-electron**      | ^1.1.0   | Vite-Electron integration      |
| **Prettier**                  | ^3.9.6   | Code formatting                |
| **@involvex/prettier-config** | ^0.0.5   | Shared Prettier configuration  |

---

## Project Structure

```
├── electron/                  # Electron main process
│   ├── main.ts               # Main process entry point
│   ├── preload.ts            # Preload script (contextBridge)
│   ├── settings.ts           # Settings schema, defaults, persistence
│   ├── cookie-import.ts      # Chrome / pasted Google cookie import
│   ├── cookie-parse.ts       # Cookie-Editor JSON and header parsers
│   └── electron-env.d.ts     # Type declarations for Electron env
├── src/                       # Renderer process
│   ├── main.ts               # Renderer entry point
│   ├── navbar.ts             # Navigation bar component
│   ├── style.css             # Application styles
│   └── vite-env.d.ts         # Vite type declarations
├── public/                    # Static assets
│   ├── icon.ico              # Windows icon
│   ├── icon.png              # PNG icon
│   ├── webview-preload.js    # Guest Chrome spoof preload
│   └── *.svg                 # SVG assets
├── dist/                      # Renderer build output
├── dist-electron/             # Electron build output
├── release/                   # Packaged app output
├── index.html                 # HTML entry point
├── package.json
├── tsconfig.json
├── vite.config.ts
├── electron-builder.json5
└── bun.lock
```

---

## Useful Commands

### Development

```bash
# Start development server (compiles TypeScript, builds Vite, launches dev server)
bun run dev
```

### Building

```bash
# Production build (format, typecheck, vite build, electron-builder)
bun run build
```

### Code Quality

```bash
# Format all files with Prettier
bun run format

# Type-check without emitting files
bun run typecheck
```

### Preview

```bash
# Preview production build locally
bun run preview
```

---

## Architecture

### Main Process (`electron/main.ts`)

- Creates and manages the `BrowserWindow`
- Sets up system tray with context menu
- Handles window lifecycle (hide-to-tray on close, quit on tray menu)
- Loads either Vite dev server URL (dev) or `dist/index.html` (production)
- Exports `VITE_DEV_SERVER_URL`, `MAIN_DIST`, and `RENDERER_DIST` constants

### Preload Script (`electron/preload.ts`)

- Uses `contextBridge.exposeInMainWorld` to safely expose `ipcRenderer` methods
- Exposed methods: `on`, `off`, `send`, `invoke`
- Follows Electron security best practices (no `nodeIntegration` in renderer)

### Renderer Process (`src/`)

- Vanilla TypeScript (no React/Vue/Angular framework)
- Initializes navigation bar via `initNavbar()`
- Communicates with main process via `window.ipcRenderer`
- Uses `<webview>` tag for embedded web content

---

## Best Practices & Guidelines

### Code Style

- **Formatter:** Prettier with `@involvex/prettier-config` (configured in `package.json`)
- **Tabs for indentation** (as per the existing codebase)
- **No semicolons** (as per the existing codebase)
- **Trailing commas** where applicable
- Run `bun run format` before committing

### TypeScript

- **Strict mode** is enabled (`tsconfig.json`)
- `noUnusedLocals: true` — Remove unused variables
- `noUnusedParameters: true` — Remove unused function parameters
- `noFallthroughCasesInSwitch: true` — No fallthrough in switch cases
- Target: `ES2020`
- Module: `ESNext` with `bundler` resolution
- Run `bun run typecheck` to verify before committing

### Electron Security

1. **Never enable `nodeIntegration`** in the renderer process
2. **Always use `contextBridge`** to expose APIs from preload to renderer
3. **Validate IPC messages** — Never execute arbitrary code from renderer
4. **Use `webviewTag: true`** only when needed (currently enabled for web content)
5. **Preload script** is the only bridge between main and renderer processes

### IPC Communication

- **Main → Renderer:** Use `win.webContents.send(channel, data)`
- **Renderer → Main:** Use `window.ipcRenderer.send(channel, data)` or `.invoke(channel, data)`
- Define channel names as constants to avoid typos
- Always type-check IPC channel data

### Window Management

- Window starts maximized (`win.maximize()`)
- Closing the window hides it to tray (not destroyed)
- Use tray context menu to show window or quit app
- On macOS, app stays active when all windows are closed (standard macOS behavior)

### File Organization

- **Electron code** goes in `electron/` directory
- **Renderer code** goes in `src/` directory
- **Static assets** go in `public/` directory
- Keep main and renderer processes clearly separated
- Use relative imports within the same directory

### Dependencies

- **Package manager:** Bun (required >= 1.3.0)
- Do NOT use npm, yarn, or pnpm
- Run `bun install` to install dependencies
- Run `bun run build` to verify everything compiles

---

## Build & Distribution

### Output Structure

```
release/
└── {version}/
    ├── OctoDock-Mac-{version}-Installer.dmg
    ├── OctoDock-Windows-{version}-Setup.exe
    └── OctoDock-Linux-{version}.AppImage
```

### Platform Targets

| Platform | Target         | Architecture |
| -------- | -------------- | ------------ |
| macOS    | DMG            | Universal    |
| Windows  | NSIS Installer | x64          |
| Linux    | AppImage       | x64          |

### NSIS Installer Options

- Not one-click (shows installation wizard)
- Per-machine installation disabled
- Allows user to change installation directory
- Does not delete app data on uninstall

---

## Development Workflow

1. **Create a feature branch** from main
2. **Make changes** following the guidelines above
3. **Run `bun run format`** to ensure consistent formatting
4. **Run `bun run typecheck`** to verify no type errors
5. **Run `bun run dev`** to test locally
6. **Run `bun run build`** to verify production build succeeds
7. **Commit** with a clear, descriptive message
8. **Open a pull request** for review

---

## Debugging

### Main Process

- Open DevTools from the app menu or use `--inspect` flag
- Check terminal output for main process logs

### Renderer Process

- Right-click → Inspect to open DevTools
- Check console for renderer process logs
- Use `window.ipcRenderer.on('main-process-message', ...)` for IPC debugging

### Build Issues

1. **Type errors:** Run `bun run typecheck` and fix reported issues
2. **Build fails:** Ensure `bun run format` has been run
3. **Electron-builder fails:** Check `electron-builder.json5` configuration
4. **Dev server issues:** Clear `node_modules` and run `bun install`

---

## Further Documentation

For comprehensive developer documentation, see the [`docs/`](docs/) directory:

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — Deep-dive into the Electron multi-process model, data flow diagrams, and component responsibilities.
- **[docs/IPC.md](docs/IPC.md)** — Complete reference of all IPC channels (direction, payload types, usage examples).
- **[docs/SETTINGS.md](docs/SETTINGS.md)** — Full settings schema with field descriptions, defaults, and file locations.
- **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)** — Practical development setup, common workflows, debugging, and troubleshooting.
- **[CONTRIBUTING.md](../CONTRIBUTING.md)** — Contributor guidelines, coding standards, and PR process.
- **[README.md](../README.md)** — User-facing overview, installation, and usage guide.

---

## Environment Variables

| Variable              | Description                                           |
| --------------------- | ----------------------------------------------------- |
| `VITE_DEV_SERVER_URL` | Set automatically in dev mode by vite-plugin-electron |
| `APP_ROOT`            | Root directory of the application                     |
| `VITE_PUBLIC`         | Path to public assets directory                       |

---

## Notes for AI Agents

- **Always use Bun** for package management and running scripts
- **PowerShell-compatible commands** on Windows (use `dir` not `ls -la`)
- **Never modify** `node_modules/`, `dist/`, or `dist-electron/` directly
- **Preserve the existing code style** — tabs, no semicolons, Prettier config
- **Test changes** with `bun test`, `bun run typecheck`, and `bun run check` before marking complete
- The `<webview>` tag is enabled — be aware of webview security implications
- Guest webviews keep `sandbox: true` and `nodeIntegration: false`; `contextIsolation` is off only so `public/webview-preload.js` can spoof Chrome in the page main world
- Cookie paste parsers live in `electron/cookie-parse.ts` so `bun test` can cover them without loading Electron
- Linux AppImage artifact names must include `${arch}` or x64/arm64 builds collide
- Window close hides to tray — this is intentional behavior, do not change without discussion

## Commands

- `bun install` — install dependencies
- `bun run dev` — start the Vite + Electron dev server
- `bun test` — run unit tests
- `bun run check` — lint fix, format, and typecheck
- `bun run build` — production build and electron-builder packaging

## Layout

- `electron/` — main process, IPC, settings, cookie import
- `src/` — renderer UI (navbar, tabs, palette, settings)
- `public/webview-preload.js` — guest preload copied into `dist/`
- `test/` — Bun unit tests

## Conventions

- Bun only; tabs; no semicolons; Prettier via `@involvex/prettier-config`
- Keep cookie parsing in `electron/cookie-parse.ts` (no Electron import)

## Gotchas

- Automatic Chrome cookie import is Windows-only and often blocked by app-bound encryption; paste import is the fallback
- `paletteShortcut` is focused-only (`before-input-event`), not a global shortcut

## Current work

- Shipping unreleased Google Session work as `v0.3.0`

## Learned preferences

- Prefer completing unreleased `main` work over starting optional themes such as Sentry

## Learned workspace facts

- Latest published release before this batch was `v0.2.2`; cookie import and focused palette hotkey landed on `main` afterward
- `v0.2.2` Linux assets used a single AppImage name without architecture
