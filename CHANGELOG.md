# Changelog

All notable changes to OctoDock are documented in this file.

## [0.3.0] — 2026-12-26

### Added

- Google Session import from desktop Chrome on Windows, plus a Cookie-Editor / cookie-header paste fallback for Keep, Gmail, and Drive
- Chrome User-Agent, Client Hints, and guest preload spoofing so Google and similar sites treat the webview as Chrome
- Imported Google cookies are stored in the `persist:octodock` webview session so they survive restarts

### Changed

- Command palette shortcut is now app-focused and no longer registers as an OS-wide global hotkey
- Linux AppImage artifacts include the architecture in the filename (`x64` / `arm64`)
- Settings updates patch the navbar in place instead of rebuilding the whole renderer DOM

### Fixed

- Removed leftover Google guest fingerprint diagnostics from page-load logging

## [0.2.2] — 2026-12-20

### Fixed

- Spoof a Chrome User-Agent on the webview so WhatsApp Web no longer shows the "update Chrome" block page
- Persist webview storage in a dedicated partition so WhatsApp and other sites keep their login

### Notes

- Dependency bumps, including Electron 45

## [0.2.1] — 2026-12-05

### Fixed

- Include macOS zip artifacts in the Release workflow so `latest-mac.yml` can resolve updates

## [0.2.0] — 2026-12-05

### Added

- Auto-update via `electron-updater` against GitHub Releases (confirm before download and restart)
- Settings toggle for automatic update checks (default on)
- Tray, About, and command-palette “Check for Updates” actions
- Dynamic About version from `app.getVersion()`
- macOS `zip` target alongside DMG for a valid `latest-mac.yml` feed
- Builder `publish` config embedding the GitHub update feed in packaged apps

### Notes

- Builds remain unsigned; Windows Authenticode verification is skipped until signing lands
- macOS in-app updates require a signed app; Windows/Linux updates work with the unsigned feed trust model

## [0.1.0] — 2026-12-05

First public GitHub Release. Builds are currently unsigned.

### Added

- Tag-triggered Release workflow that publishes macOS DMG, Windows NSIS, and Linux AppImage installers
- Always-on-top button, hotkey, and mouse back/forward navigation
- Settings toggles for sidebar hover expand, tab visibility, and per-URL tray visibility
- Full settings panel, navigation controls, tabs, command palette, and address bar
- CI pipeline for lint, typecheck, tests, and multi-platform builds

### Fixed

- Docs and badges now point at `involvex/octodock-electron` and `ci.yml`
- CI builds use `--publish never` so push builds do not attempt publishing

### Notes

- macOS Gatekeeper and Windows SmartScreen may warn on first launch (unsigned builds)
- Optional follow-ups: Sentry (#36), auto-update (#37)
