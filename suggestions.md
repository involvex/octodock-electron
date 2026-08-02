# OctoDock — Feature Suggestions

Ideas for improving OctoDock, organized by category and estimated effort.

---

## Navigation & Webview

| #   | Feature                               | Description                                                                                                                             | Effort |
| --- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | **Back / Forward / Refresh buttons**  | Add navigation controls next to the nav bar (or inside the sidebar). Use `webview.goBack()`, `webview.goForward()`, `webview.reload()`. | Small  |
| 2   | **Address bar**                       | Optional URL input field for navigating to arbitrary URLs without adding them as bookmarks.                                             | Small  |
| 3   | **Tab system**                        | Allow multiple webview tabs instead of a single page. Each tab remembers its URL and scroll position.                                   | Large  |
| 4   | **Keyboard shortcuts for navigation** | `Ctrl+1`..`Ctrl+9` to switch between bookmarked URLs. `Ctrl+R` to refresh. `Ctrl+Left/Right` for back/forward.                          | Small  |
| 5   | **Per-URL zoom memory**               | Remember and restore zoom level per bookmarked URL.                                                                                     | Medium |
| 6   | **Per-URL scroll position**           | Restore scroll position when switching back to a previously visited bookmark.                                                           | Medium |
| 7   | **Page title in nav button**          | Optionally show the loaded page's `<title>` as the button label instead of the user-configured name.                                    | Small  |
| 8   | **Notification badges**               | Detect unread counts or notifications from webview pages and display a badge on the nav button.                                         | Large  |

---

## Settings & Configuration

| #   | Feature                           | Description                                                                                                    | Effort |
| --- | --------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 9   | **Reset to defaults button**      | Add a "Reset" button in settings that restores all settings to defaults.                                       | Small  |
| 10  | **Import / Export settings**      | Allow users to export their settings (URLs, hotkey, layout) as a JSON file and import them on another machine. | Small  |
| 11  | **URL drag-and-drop reordering**  | Let users reorder bookmarked URLs by dragging rows in the settings panel.                                      | Medium |
| 12  | **URL validation**                | Validate URL input fields, normalize schemes (`https://` prefix), and show inline errors for invalid URLs.     | Small  |
| 13  | **Hotkey validation**             | Validate the hotkey string against Electron's accelerator format before saving. Show an error if invalid.      | Small  |
| 14  | **Window opacity / transparency** | Add a setting for window opacity (0.5–1.0) or fully transparent background.                                    | Small  |
| 15  | **Always on top toggle**          | Add a setting (or tray menu item) to pin the window above all other windows.                                   | Small  |
| 16  | **Custom tray icon**              | Let users choose a custom icon for the system tray from a file picker or URL.                                  | Medium |

---

## Startup & Lifecycle

| #   | Feature                          | Description                                                                                                  | Effort |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------ |
| 17  | **Launch at login / auto-start** | Add a setting to register the app as a login item (`app.setLoginItemSettings`). Common for dock/tray apps.   | Small  |
| 18  | **Minimize to tray on close**    | Re-add the option (with a toggle in settings) to hide to tray instead of quitting when the window is closed. | Small  |
| 19  | **Start minimized**              | Add a setting to start the app minimized to tray without showing the window on launch.                       | Small  |
| 20  | **Start with last active URL**   | Remember which URL was last active and restore it on next launch instead of always loading the first URL.    | Small  |

---

## UI & Appearance

| #   | Feature                                | Description                                                                                           | Effort |
| --- | -------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------ |
| 21  | **Sidebar icon size option**           | Let users choose between compact (icon-only, 48px) and expanded (icon + label, ~160px) sidebar modes. | Medium |
| 22  | **Sidebar hover expand**               | In compact sidebar mode, expand to show labels on hover with a smooth animation.                      | Medium |
| 23  | **Custom CSS / theme**                 | Allow users to inject custom CSS to override the app's appearance.                                    | Medium |
| 24  | **Light / Dark / System theme toggle** | Add an explicit theme switcher in settings instead of relying only on `prefers-color-scheme`.         | Small  |
| 25  | **Nav button size settings**           | Let users adjust the size of nav buttons (small / medium / large).                                    | Small  |
| 26  | **About dialog**                       | Add an "About" menu item in the tray and/or settings panel showing app version, credits, and links.   | Small  |

---

## Security & Robustness

| #   | Feature                          | Description                                                                                                 | Effort |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------ |
| 27  | **Allowlist for navigation**     | Prevent the webview from navigating to URLs not in the bookmarked list (or show a warning).                 | Medium |
| 28  | **CSP headers**                  | Set a Content Security Policy for the renderer process to restrict what the webview can load.               | Medium |
| 29  | **Settings file backup**         | Before overwriting `settings.json`, write a `.bak` copy. Corrupted settings files should not brick the app. | Small  |
| 30  | **Error boundary for webview**   | Show a user-friendly error page when the webview fails to load, instead of a blank white screen.            | Small  |
| 31  | **Settings save error handling** | Show a notification if `saveSettings` fails (disk full, permissions).                                       | Small  |
| 32  | **Debounce settings saves**      | Debounce URL input changes (currently saves on every keystroke) to avoid excessive disk writes.             | Small  |

---

## Developer Experience

| #   | Feature                     | Description                                                                                                             | Effort |
| --- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------ |
| 33  | **Shared utility module**   | Extract duplicated code (`escapeHtml`, favicon helpers) into a shared `src/utils.ts`.                                   | Small  |
| 34  | **Unit tests**              | Add a test framework (Bun's built-in test runner) and write tests for `settings.ts`, `getFaviconUrl`, and `escapeHtml`. | Medium |
| 35  | **CI/CD pipeline**          | Add GitHub Actions for lint, typecheck, build, and release (auto-publish on tag push).                                  | Medium |
| 36  | **Sentry / error tracking** | Integrate Sentry or similar for crash reporting in production builds.                                                   | Medium |
| 37  | **Auto-update**             | Use `electron-updater` to check for and install updates automatically.                                                  | Medium |

---

## Platform & Distribution

| #   | Feature                      | Description                                                                                        | Effort  |
| --- | ---------------------------- | -------------------------------------------------------------------------------------------------- | ------- |
| 38  | **ARM64 builds**             | Add ARM64 targets for Windows and Linux (Apple Silicon already covered by universal macOS build).  | Small   |
| 39  | **Product name consistency** | Fix the lowercase "Octodock" in `electron-builder.json5` to match "OctoDock" used everywhere else. | Trivial |
| 40  | **Version bump script**      | Add a script to bump `package.json` version and update the `electron-builder` output paths.        | Small   |

---

## Quick Wins (< 1 hour each)

1. Fix product name inconsistency (#39)
2. Extract shared `escapeHtml` (#33)
3. Add URL validation with `https://` prefix auto-add (#12)
4. Add hotkey validation feedback (#13)
5. Add "Reset to defaults" button (#9)
6. Add About dialog (#26)
7. Add back/forward/refresh buttons (#1)
8. Add keyboard shortcuts for nav (#4)
9. Start with last active URL (#20)
10. Add debounce on settings saves (#32)
