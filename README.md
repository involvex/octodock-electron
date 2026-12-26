# OctoDock

> A desktop web dock for quick access to your favorite services.

[![Build Status](https://github.com/involvex/octodock-electron/actions/workflows/ci.yml/badge.svg)](https://github.com/involvex/octodock-electron/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

## Overview

OctoDock is a lightweight desktop application built with **Electron**, **Vite**, and **TypeScript** that sits in your system tray and gives you instant access to your favorite web services. It provides a dock-style navigation bar, a command palette, a settings panel, and a full-screen webview-based browser window.

![OctoDock Screenshot](public/icon.png)

### Key Features

- **System tray integration** — Launch, hide, and quit from the tray icon
- **Global hotkey** — Toggle the window visibility with a configurable shortcut (`Ctrl+Shift+S` by default)
- **Command palette** — Quick access to bookmarks, navigation, search, and settings via `Ctrl+Shift+P` (only while OctoDock is focused)
- **Navigation bar** — Horizontal top bar or vertical left sidebar with favicon icons
- **Back / Forward / Reload controls** — Navigate webview history with buttons or keyboard shortcuts
- **Address bar** — Optional URL input for navigating to arbitrary addresses
- **Persistent settings** — Window bounds, bookmarks, hotkeys, and last-visited URL are saved locally
- **Launch at login** — Optional auto-start when the system boots
- **Always on top** — Pin the window above all others
- **Search integration** — Search via Google, Bing, DuckDuckGo, or a custom provider from the command palette
- **Google Session import** — Copy a logged-in Google session from desktop Chrome (Windows) or paste a Cookie-Editor export so Keep, Gmail, and Drive can stay signed in
- **Cross-platform** — Builds for macOS (DMG), Windows (NSIS), and Linux (AppImage)

---

## Installation

### Prerequisites

- **Bun** >= 1.3.0 (package manager and runtime)
- **Node.js** >= 18 (for Electron compatibility)
- On Linux: `libfuse2` and other [Electron dependencies](https://www.electronjs.org/docs/latest/tutorial/linux-building)
- On macOS: Xcode Command Line Tools

### From a Release

Download the latest installer from the [Releases](https://github.com/involvex/octodock-electron/releases) page:

| Platform | Format                  |
| -------- | ----------------------- |
| macOS    | `.dmg`                  |
| Windows  | `.exe` (NSIS installer) |
| Linux    | `.AppImage`             |

### Build from Source

```bash
git clone https://github.com/involvex/octodock-electron
cd octodock-electron
bun install
bun run dev
```

### Package for Distribution

```bash
bun run build
```

This runs Prettier formatting, TypeScript compilation, Vite build, and `electron-builder` to produce installers in the `release/` directory.

---

## Usage

### Getting Started

1. Launch OctoDock (from the start menu, Applications folder, or terminal).
2. The app window appears — navigate using the navbar buttons or the command palette (`Ctrl+Shift+P`).
3. Click the gear icon (⚙) in the navbar or type "Settings" in the command palette to open the settings panel.
4. Configure your bookmarks, hotkeys, startup behavior, and more.
5. To reuse a Google login (Keep, Gmail, Drive), open Settings → **Google Session**. On Windows you can import from desktop Chrome; otherwise paste a Cookie-Editor export. Recent Chrome versions may block automatic import — use the paste box instead.

### Keyboard Shortcuts

| Shortcut          | Action                                                         |
| ----------------- | -------------------------------------------------------------- |
| `Ctrl+Shift+S`    | Toggle window visibility (global, configurable)                |
| `Ctrl+Shift+P`    | Open command palette (while OctoDock is focused, configurable) |
| `Ctrl+R`          | Reload the current webview page                                |
| `Alt+←` / `Alt+→` | Navigate back / forward in webview history                     |
| `Ctrl+1`–`Ctrl+9` | Switch to the corresponding bookmarked URL                     |
| `Ctrl+L`          | Focus the address bar                                          |

### Command Palette Commands

Type `Ctrl+Shift+P` and then:

| Command              | Description                                  |
| -------------------- | -------------------------------------------- |
| Settings             | Open the settings panel                      |
| Reload Page          | Reload the current webview                   |
| Go Back              | Navigate back in history                     |
| Go Forward           | Navigate forward in history                  |
| Toggle Always on Top | Pin/unpin the window                         |
| `search <query>`     | Search the configured engine for query       |
| Bookmark entries     | Jump to any configured bookmark              |
| Open URL...          | Type a URL or domain directly in the palette |

### Settings

All settings are stored in a JSON file at the OS-specific user data path:

- **macOS:** `~/Library/Application Support/OctoDock/settings.json`
- **Windows:** `%APPDATA%\OctoDock\settings.json`
- **Linux:** `$XDG_CONFIG_HOME/Octodock/settings.json`

You can also edit settings directly in the in-app Settings panel. See [docs/SETTINGS.md](docs/SETTINGS.md) for the full settings reference.

---

## Project Structure

```
octodock-electron/
├── electron/                 # Electron main process
│   ├── main.ts              # Main process entry (window, tray, IPC)
│   ├── preload.ts           # Preload (contextBridge) — IPC bridge
│   ├── settings.ts          # Settings schema, defaults, persistence
│   ├── cookie-import.ts     # Chrome / pasted Google cookie import
│   ├── cookie-parse.ts      # Cookie-Editor JSON and header parsers
│   └── electron-env.d.ts    # Type declarations for Electron env
├── src/                      # Renderer process
│   ├── main.ts              # Renderer entry — initializes navbar, settings, palette
│   ├── navbar.ts            # Navigation bar rendering and webview interaction
│   ├── command-palette.ts   # Fuzzy-search command palette UI
│   ├── settings-panel.ts    # Settings panel UI and form handling
│   ├── utils.ts             # Shared utilities (escapeHtml, debounce)
│   ├── style.css            # All application styles (dark/light theme)
│   └── vite-env.d.ts        # Vite type declarations
├── public/                   # Static assets
│   ├── icon.ico             # Windows icon
│   ├── icon.png             # App icon for dock/tray
│   ├── webview-preload.js   # Guest Chrome spoof preload
│   └── *.svg                # SVG logos
├── index.html              # HTML entry point
├── vite.config.ts          # Vite + electron-vite plugin config
├── tsconfig.json           # TypeScript config (strict mode)
├── eslint.config.js        # ESLint flat config
├── electron-builder.json5  # Packaging configuration
├── package.json
├── bun.lock                # Bun lockfile
└── AGENTS.md              # AI agent instructions
```

### Build Outputs

| Directory        | Contents                           |
| ---------------- | ---------------------------------- |
| `dist/`          | Rendered HTML/CSS/JS (Vite output) |
| `dist-electron/` | Compiled main.js and preload.mjs   |
| `release/`       | Packaged installers (`{version}/`) |

---

## Development

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for a complete development guide, and [AGENTS.md](AGENTS.md) for AI agent instructions.

### Quick Start

```bash
bun install        # Install dependencies
bun run dev        # Start development server
bun run typecheck  # Type-check without emitting
bun run format     # Format with Prettier
bun run lint       # Run ESLint
bun run build      # Production build
```

---

## Architecture

OctoDock follows the standard Electron multi-process architecture:

- **Main process** (`electron/main.ts`) manages the BrowserWindow, system tray, global shortcuts, and IPC handlers.
- **Preload script** (`electron/preload.ts`) uses `contextBridge` to safely expose `ipcRenderer` to the renderer — no `nodeIntegration` is enabled in the renderer.
- **Renderer process** (`src/`) is a vanilla TypeScript app (no framework) that renders the navbar, webview, command palette, and settings panel, and communicates with the main process via the exposed IPC bridge.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full architectural deep-dive.

---

## IPC Channels

All inter-process communication is defined as typed string constants. See [docs/IPC.md](docs/IPC.md) for the complete reference of channels, their direction (main ↔ renderer), and payload types.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to set up your development environment, run tests, and submit pull requests.

### License

MIT — see [LICENSE](LICENSE) if present, otherwise this header.

### Acknowledgements

- Built with [Electron](https://www.electronjs.org/), [Vite](https://vitejs.dev/), and [TypeScript](https://www.typescriptlang.org/)
- Packaging via [electron-builder](https://www.electron.build/)
- Favicons served via [Google S2](https://www.google.com/s2/favicons)
- Code formatting via [Prettier](https://prettier.io/) with [@involvex/prettier-config](https://www.npmjs.com/package/@involvex/prettier-config)
