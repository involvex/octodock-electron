# OctoDock — Feature Suggestions

Ideas for improving OctoDock, organized by category and estimated effort.

---

## Navigation & Webview

| #   | Feature                               | Description                                                                                                                             | Effort | Status  |
| --- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------- |
| 1   | **Back / Forward / Refresh buttons**  | Add navigation controls next to the nav bar (or inside the sidebar). Use `webview.goBack()`, `webview.goForward()`, `webview.reload()`. | Small  | ✅ Done |
| 2   | **Address bar**                       | Optional URL input field for navigating to arbitrary URLs without adding them as bookmarks.                                             | Small  | ✅ Done |
| 3   | **Tab system**                        | Allow multiple webview tabs instead of a single page. Each tab remembers its URL and scroll position.                                   | Large  | ✅ Done |
| 4   | **Keyboard shortcuts for navigation** | `Ctrl+1`..`Ctrl+9` to switch between bookmarked URLs. `Ctrl+R` to refresh. `Ctrl+Left/Right` for back/forward.                          | Small  | ✅ Done |
| 5   | **Per-URL zoom memory**               | Remember and restore zoom level per bookmarked URL.                                                                                     | Medium | ✅ Done |
| 6   | **Per-URL scroll position**           | Restore scroll position when switching back to a previously visited bookmark.                                                           | Medium | ✅ Done |
| 7   | **Page title in nav button**          | Optionally show the loaded page's `<title>` as the button label instead of the user-configured name.                                    | Small  | ✅ Done |
| 8   | **Notification badges**               | Detect unread counts or notifications from webview pages and display a badge on the nav button.                                         | Large  | ✅ Done |

---

## Settings & Configuration

| #   | Feature                           | Description                                                                                                    | Effort | Status  |
| --- | --------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ | ------- |
| 9   | **Reset to defaults button**      | Add a "Reset" button in settings that restores all settings to defaults.                                       | Small  | ✅ Done |
| 10  | **Import / Export settings**      | Allow users to export their settings (URLs, hotkey, layout) as a JSON file and import them on another machine. | Small  | ✅ Done |
| 11  | **URL drag-and-drop reordering**  | Let users reorder bookmarked URLs by dragging rows in the settings panel.                                      | Medium | ✅ Done |
| 12  | **URL validation**                | Validate URL input fields, normalize schemes (`https://` prefix), and show inline errors for invalid URLs.     | Small  | ✅ Done |
| 13  | **Hotkey validation**             | Validate the hotkey string against Electron's accelerator format before saving. Show an error if invalid.      | Small  | ✅ Done |
| 14  | **Window opacity / transparency** | Add a setting for window opacity (0.5–1.0) or fully transparent background.                                    | Small  | ✅ Done |
| 15  | **Always on top toggle**          | Add a setting (or tray menu item) to pin the window above all other windows.                                   | Small  | ✅ Done |
| 16  | **Custom tray icon**              | Let users choose a custom icon for the system tray from a file picker or URL.                                  | Medium | ✅ Done |

---

## Startup & Lifecycle

| #   | Feature                          | Description                                                                                                  | Effort | Status  |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------ | ------- |
| 17  | **Launch at login / auto-start** | Add a setting to register the app as a login item (`app.setLoginItemSettings`). Common for dock/tray apps.   | Small  | ✅ Done |
| 18  | **Minimize to tray on close**    | Re-add the option (with a toggle in settings) to hide to tray instead of quitting when the window is closed. | Small  | ✅ Done |
| 19  | **Start minimized**              | Add a setting to start the app minimized to tray without showing the window on launch.                       | Small  | ✅ Done |
| 20  | **Start with last active URL**   | Remember which URL was last active and restore it on next launch instead of always loading the first URL.    | Small  | ✅ Done |

---

## UI & Appearance

| #   | Feature                                | Description                                                                                           | Effort | Status  |
| --- | -------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------ | ------- |
| 21  | **Sidebar icon size option**           | Let users choose between compact (icon-only, 48px) and expanded (icon + label, ~160px) sidebar modes. | Medium | ✅ Done |
| 22  | **Sidebar hover expand**               | In compact sidebar mode, expand to show labels on hover with a smooth animation.                      | Medium | ✅ Done |
| 23  | **Custom CSS / theme**                 | Allow users to inject custom CSS to override the app's appearance.                                    | Medium | ✅ Done |
| 24  | **Light / Dark / System theme toggle** | Add an explicit theme switcher in settings instead of relying only on `prefers-color-scheme`.         | Small  | ✅ Done |
| 25  | **Nav button size settings**           | Let users adjust the size of nav buttons (small / medium / large).                                    | Small  | ✅ Done |
| 26  | **About dialog**                       | Add an "About" menu item in the tray and/or settings panel showing app version, credits, and links.   | Small  | ✅ Done |

---

## Security & Robustness

| #   | Feature                          | Description                                                                                                 | Effort | Status  |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------ | ------- |
| 27  | **Allowlist for navigation**     | Prevent the webview from navigating to URLs not in the bookmarked list (or show a warning).                 | Medium | ✅ Done |
| 28  | **CSP headers**                  | Set a Content Security Policy for the renderer process to restrict what the webview can load.               | Medium | ✅ Done |
| 29  | **Settings file backup**         | Before overwriting `settings.json`, write a `.bak` copy. Corrupted settings files should not brick the app. | Small  | ✅ Done |
| 30  | **Error boundary for webview**   | Show a user-friendly error page when the webview fails to load, instead of a blank white screen.            | Small  | ✅ Done |
| 31  | **Settings save error handling** | Show a notification if `saveSettings` fails (disk full, permissions).                                       | Small  | ✅ Done |
| 32  | **Debounce settings saves**      | Debounce URL input changes (currently saves on every keystroke) to avoid excessive disk writes.             | Small  | ✅ Done |

---

## Developer Experience

| #   | Feature                     | Description                                                                                                             | Effort | Status      |
| --- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------ | ----------- |
| 33  | **Shared utility module**   | Extract duplicated code (`escapeHtml`, favicon helpers) into a shared `src/utils.ts`.                                   | Small  | ✅ Done     |
| 34  | **Unit tests**              | Add a test framework (Bun's built-in test runner) and write tests for `settings.ts`, `getFaviconUrl`, and `escapeHtml`. | Medium | ✅ Done     |
| 35  | **CI/CD pipeline**          | Add GitHub Actions for lint, typecheck, build, and release (auto-publish on tag push).                                  | Medium | ✅ Done     |
| 36  | **Sentry / error tracking** | Integrate Sentry or similar for crash reporting in production builds.                                                   | Medium | ⏳ Optional |
| 37  | **Auto-update**             | Use `electron-updater` to check for and install updates automatically.                                                  | Medium | ⏳ Optional |

---

## Platform & Distribution

| #   | Feature                      | Description                                                                                        | Effort  | Status  |
| --- | ---------------------------- | -------------------------------------------------------------------------------------------------- | ------- | ------- |
| 38  | **ARM64 builds**             | Add ARM64 targets for Windows and Linux (Apple Silicon already covered by universal macOS build).  | Small   | ✅ Done |
| 39  | **Product name consistency** | Fix the lowercase "Octodock" in `electron-builder.json5` to match "OctoDock" used everywhere else. | Trivial | ✅ Done |
| 40  | **Version bump script**      | Add a script to bump `package.json` version and update the `electron-builder` output paths.        | Small   | ✅ Done |

---

## Quick Wins (< 1 hour each)

All quick wins are now complete:

1. ✅ Fix product name inconsistency (#39)
2. ✅ Extract shared `escapeHtml` (#33)
3. ✅ Add URL validation with `https://` prefix auto-add (#12)
4. ✅ Add hotkey validation feedback (#13)
5. ✅ Add "Reset to defaults" button (#9)
6. ✅ Add About dialog (#26)
7. ✅ Add back/forward/refresh buttons (#1)
8. ✅ Add keyboard shortcuts for nav (#4)
9. ✅ Start with last active URL (#20)
10. ✅ Add debounce on settings saves (#32)
11. ✅ Add import/export settings (#10)
12. ✅ Add window opacity slider (#14)
13. ✅ Add light/dark/system theme toggle (#24)
14. ✅ Add per-URL zoom memory (#5)
15. ✅ Add page title in nav button (#7)
16. ✅ Add URL drag-and-drop reordering (#11)
17. ✅ Add nav button size settings (#25)
18. ✅ Add ARM64 builds (#38)
19. ✅ Add version bump script (#40)
20. ✅ Add custom tray icon (#16)
21. ✅ Add allowlist for navigation (#27)
22. ✅ Add CSP headers (#28)
23. ✅ Add custom CSS injection (#23)
24. ✅ Add per-URL scroll position (#6)
25. ✅ Add notification badges (#8)
26. ✅ Add unit tests (#34)
27. ✅ Add CI/CD pipeline (#35)
28. ⏳ Add Sentry error tracking (#36) — optional, requires @sentry/electron
29. ⏳ Add auto-update (#37) — optional, requires electron-updater
30. ✅ Add tab system (#3)
