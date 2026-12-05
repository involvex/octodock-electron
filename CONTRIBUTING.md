# Contributing to OctoDock

Thank you for your interest in contributing to OctoDock! This document covers everything you need to know to get started.

---

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Workflow](#development-workflow)
4. [Coding Standards](#coding-standards)
5. [Architecture Guidelines](#architecture-guidelines)
6. [Testing](#testing)
7. [Pull Requests](#pull-requests)
8. [Release Process](#release-process)

---

## Code of Conduct

Be respectful and constructive. Treat everyone with kindness. Harassment, discrimination, or hostile behavior of any kind will not be tolerated.

---

## Getting Started

### Prerequisites

| Tool        | Minimum Version | Purpose                   |
| ----------- | --------------- | ------------------------- |
| **Bun**     | 1.3.0           | Package manager & scripts |
| **Node.js** | 18.x            | Electron runtime support  |
| **Git**     | 2.30+           | Source control            |

> **Note:** Do **not** use npm, yarn, or pnpm. This project uses Bun exclusively.

### Clone and Install

```bash
git clone https://github.com/involvex/octodock-electron
cd octodock-electron
bun install
```

### Verify Your Setup

```bash
bun run typecheck     # Should pass with no errors
bun run format        # Formats all files
bun run lint          # Runs ESLint (may show warnings)
bun run dev           # Starts the development server + Electron
```

---

## Development Workflow

1. **Create a feature branch** from `main`:

   ```bash
   git checkout -b feat/your-feature-name
   ```

2. **Make your changes** following the guidelines in this document.

3. **Run all checks** before committing:

   ```bash
   bun run format      # Format code with Prettier
   bun run typecheck   # Type-check with tsc --noEmit
   bun run lint        # Lint with ESLint
   ```

4. **Test your changes** in the dev server (`bun run dev`). For renderer-only changes you can use the Vite dev server directly.

5. **Commit** with a clear, conventional commit message:

   ```
   feat: add search bar to command palette
   fix: correct window bounds persistence after resize
   docs: update IPC channel reference
   chore: bump electron-builder to 26.x
   ```

6. **Push and open a PR:**

   ```bash
   git push origin feat/your-feature-name
   gh pr create --title "feat: ..." --body "..."
   ```

### Branch Naming Convention

| Type              | Example                   |
| ----------------- | ------------------------- |
| Feature           | `feat/command-palette`    |
| Bug fix           | `fix/window-bounds-typo`  |
| Documentation     | `docs/ipc-reference`      |
| Refactor          | `refactor/settings-store` |
| Chore/maintenance | `chore/bun-1.4-upgrade`   |

---

## Coding Standards

### Code Style

This project uses **Prettier** with `@involvex/prettier-config`. The key conventions are:

| Convention      | Setting            |
| --------------- | ------------------ |
| Indentation     | Tabs               |
| Semicolons      | None               |
| Trailing commas | ES5 (or all)       |
| Print width     | 80 chars (default) |
| Quote style     | Single quotes      |

Always run `bun run format` before committing. The `prebuild` script also enforces this.

### TypeScript

- **Strict mode** is enabled (`tsconfig.json`).
- `noUnusedLocals: true` — remove unused variables.
- `noUnusedParameters: true` — prefix unused parameters with `_`.
- `noFallthroughCasesInSwitch: true` — no accidental fallthrough.
- Use `type` imports for types that don't need runtime resolution: `import type {BrowserWindow} from 'electron'`.
- Prefer explicit return types on exported functions.

### File Organization

```
electron/        → Main process only
src/             → Renderer process only
public/          → Static assets (copied as-is)
docs/            → Developer documentation
```

- Keep main-process and renderer-process code strictly separated.
- Use relative imports within the same directory (e.g., `./settings.ts`).
- Renderer code is **vanilla TypeScript** — no React, Vue, or other frameworks.

### Security

- **Never** enable `nodeIntegration: true` in the renderer.
- **Always** use `contextBridge.exposeInMainWorld` to expose APIs — see `preload.ts`.
- **Validate all IPC input** on the main process side. Never trust data from the renderer.
- The `<webview>` tag is enabled but be aware of [security implications](https://www.electronjs.org/docs/latest/api/webview-tag). Do not inject untrusted content into the webview's `src`.
- Sanitize any HTML you generate in the renderer (use `escapeHtml` from `src/utils.ts`).

---

## Architecture Guidelines

### Main Process (`electron/main.ts`)

The main process is responsible for:

- Creating and managing the `BrowserWindow`
- Setting up the system tray with a context menu
- Registering and re-registering global hotkeys
- Handling launch-at-login settings
- All IPC `ipcMain.handle` / `ipcMain.on` handlers
- Persisting and loading settings from disk (`electron/settings.ts`)

**Guidelines:**

- Keep IPC handlers in `main.ts`. If the number grows, consider splitting into feature modules.
- Use `ipcMain.handle` for request/response patterns (returns a value).
- Use `ipcMain.on` for fire-and-forget events (no return value).
- Always call `getSettings()` inside handlers to read the latest persisted state — the settings object is not cached in the main process.

### Preload Script (`electron/preload.ts`)

The preload script exposes a minimal IPC bridge:

```typescript
contextBridge.exposeInMainWorld('ipcRenderer', {
	on,
	off,
	send,
	invoke,
})
```

- All four methods pass through to Electron's `ipcRenderer`.
- Channel names are plain strings — see [docs/IPC.md](docs/IPC.md) for the canonical list.
- Do **not** expose individual handler methods (e.g., `getSettings`) from the preload. Instead, call `invoke('settings:get')` from the renderer.

### Renderer Process (`src/`)

The renderer is a vanilla TypeScript SPA with no framework. Key modules:

| File                     | Responsibility                                      |
| ------------------------ | --------------------------------------------------- |
| `src/main.ts`            | Entry point — initializes navbar, settings, palette |
| `src/navbar.ts`          | Renders the nav bar, webview, and address bar       |
| `src/command-palette.ts` | Command palette with fuzzy search                   |
| `src/settings-panel.ts`  | Settings UI with form handling                      |
| `src/utils.ts`           | Shared utilities (`escapeHtml`, `debounce`)         |
| `src/style.css`          | All application styles (dark/light themes)          |

**Guidelines:**

- Call IPC via `window.ipcRenderer.invoke(...)` for request/response.
- Call IPC via `window.ipcRenderer.send(...)` for fire-and-forget events.
- Listen for main→renderer events via `window.ipcRenderer.on(...)`.
- Use `escapeHtml()` on any user-provided string before inserting into DOM via `innerHTML`.
- The webview element is typed via `WebviewElement` in `src/vite-env.d.ts`.

### Settings (`electron/settings.ts`)

Settings are persisted as JSON in the OS user-data directory:

- **macOS:** `~/Library/Application Support/OctoDock/settings.json`
- **Windows:** `%APPDATA%\OctoDock\settings.json`
- **Linux:** `$XDG_CONFIG_HOME/Octodock/settings.json`

The `saveSettings()` function writes atomically (temp file → rename) and creates a `.bak` backup before overwriting. See [docs/SETTINGS.md](docs/SETTINGS.md) for the full schema.

---

## Testing

> **Status: Tests are not yet implemented.** This project does not currently have a test suite.

The plan is to use Bun's built-in test runner. When tests are added:

```bash
bun test               # Run all tests
bun test --watch       # Watch mode
```

### What Needs Testing

- `electron/settings.ts` — `buildSearchUrl`, `validateUrl`, `getSettings` fallback logic
- `src/utils.ts` — `escapeHtml`, `debounce`
- `src/command-palette.ts` — `fuzzyScore` scoring algorithm

Contributions that add tests alongside new features are highly encouraged.

---

## Pull Requests

### Before Submitting

1. ✅ Code passes `bun run typecheck`
2. ✅ Code is formatted (`bun run format`)
3. ✅ Code passes `bun run lint` (or all lint warnings are addressed)
4. ✅ Changes are covered by documentation updates if they affect user-facing behavior
5. ✅ Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)

### PR Checklist

- [ ] I have read and followed the Contributing guidelines
- [ ] My code passes typecheck and lint
- [ ] I have added or updated documentation as needed
- [ ] My changes work in both development and production builds
- [ ] I have tested on at least one platform

### Review Process

- PRs are reviewed by at least one maintainer.
- CI will run typecheck, lint, and build on all changes.
- PRs must pass all CI checks before merging.
- If changes are requested, update the PR and re-request review (do not open a new PR).

---

## Release Process

Releases are managed by maintainers. The general flow:

1. Bump the version with `bun run bump-version <major|minor|patch>` (updates `package.json`).
2. Commit the version bump and any release-note updates.
3. Tag the release (`git tag vX.Y.Z`) and push the tag (`git push origin vX.Y.Z`).
4. The **Release** workflow (`.github/workflows/release.yml`) runs quality checks, builds installers on Ubuntu / Windows / macOS, and publishes a GitHub Release with the artifacts.
5. Builds are currently **unsigned** — macOS Gatekeeper and Windows SmartScreen may warn on first launch.
6. Auto-update (`electron-updater`) reads GitHub Releases (`latest.yml` / `latest-mac.yml` / `latest-linux.yml`). Trust model while unsigned: HTTPS GitHub assets + SHA-512 from the update manifests; Windows Authenticode checks are skipped until signing lands. **macOS auto-update requires a signed app** — the `zip` target is published so the feed is ready once signing/notarization is added.

### Supported Platforms

| Platform | Target         | Architecture |
| -------- | -------------- | ------------ |
| macOS    | DMG + ZIP      | host arch    |
| Windows  | NSIS Installer | x64, arm64   |
| Linux    | AppImage       | x64, arm64   |

---

## License

MIT. By contributing, you agree that your contributions will be licensed under the MIT License.
