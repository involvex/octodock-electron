# Plan: Always-on-Top Button, Hotkey, and Mouse Navigation

## Summary

Three features for OctoDock:
1. Add an always-on-top toggle button in the navbar
2. Add a configurable global hotkey for toggling always-on-top
3. Fix mouse back/forward (XButton1/XButton2) navigation in the webview

---

## Task 1: Always-on-Top Button in Navbar

**Files:** `src/navbar.ts`, `src/style.css`

### `src/navbar.ts`
- Add `alwaysOnTop: boolean` to the `renderNavbar` settings parameter type
- Add a new button in the navbar HTML, placed next to the settings gear button:
  ```html
  <button id="nav-always-on-top" type="button" class="nav-btn nav-btn--icon-only nav-btn--pin" title="Toggle Always on Top">📌</button>
  ```
- Wire the button click to `window.ipcRenderer.send('settings:toggle-always-on-top')`
- Listen for `settings:updated` to re-render (already handled by existing listener)
- The `renderNavbar` function re-renders the whole navbar on settings updates, so the button state will refresh automatically

### `src/style.css`
- Add `.nav-btn--pin` active state styling:
  ```css
  .nav-btn--pin.nav-btn--active {
    border-color: #646cff;
    color: #646cff;
  }
  ```
- Add light theme variant for the active state

### Notes
- Use the same 📌 icon as the command palette for consistency
- The button should show active styling when `alwaysOnTop` is `true`

---

## Task 2: Configurable Always-on-Top Hotkey

**Files:** `electron/settings.ts`, `electron/main.ts`, `src/settings-panel.ts`, `src/navbar.ts`

### `electron/settings.ts`
- Add `alwaysOnTopHotkey: string` to the `Settings` interface
- Add `alwaysOnTopHotkey: ''` to `DEFAULT_SETTINGS` (empty = no hotkey)
- Add merging logic in `getSettings()`:
  ```ts
  alwaysOnTopHotkey: parsed.alwaysOnTopHotkey ?? DEFAULT_SETTINGS.alwaysOnTopHotkey,
  ```
- Add sanitization in `sanitizeSettings()` with the same default

### `electron/main.ts`
- Add `let currentAlwaysOnTopHotkey: string` variable
- Add `registerAlwaysOnTopHotkey(hotkey: string)` function:
  ```ts
  function registerAlwaysOnTopHotkey(hotkey: string): void {
    if (currentAlwaysOnTopHotkey) {
      globalShortcut.unregister(currentAlwaysOnTopHotkey)
    }
    if (!hotkey.trim()) {
      currentAlwaysOnTopHotkey = ''
      return
    }
    const registered = globalShortcut.register(hotkey, () => {
      if (!win) return
      const currentSettings = getSettings()
      const newValue = !currentSettings.alwaysOnTop
      win.setAlwaysOnTop(newValue)
      saveSettings({...currentSettings, alwaysOnTop: newValue})
      buildTrayMenu()
    })
    if (!registered) {
      console.error('Failed to register always-on-top hotkey', hotkey)
      currentAlwaysOnTopHotkey = ''
    } else {
      currentAlwaysOnTopHotkey = hotkey
    }
  }
  ```
- Call `registerAlwaysOnTopHotkey(settings.alwaysOnTopHotkey)` in `app.whenReady()`
- Call it in the `settings:updated` handler
- Call it in the `settings:set` handler
- Call it in the settings import handler

### `src/settings-panel.ts`
- Add a new settings section in `renderPanel()` after the "Global Hotkey" section:
  ```html
  <div class="settings-panel__section">
    <h3>Always on Top Hotkey</h3>
    <input type="text" id="settings-always-on-top-hotkey" value="${escapeHtml(settings.alwaysOnTopHotkey)}" placeholder="CmdOrCtrl+Shift+T (optional)" />
    <p class="settings-hint">Global shortcut to toggle always-on-top. Leave empty to disable.</p>
  </div>
  ```
- Add a `change` event listener that saves the value via `saveSettingsSafe`
- Validate with `settings:validate-hotkey` if non-empty (same pattern as palette shortcut)

### `src/navbar.ts`
- No changes needed for the hotkey itself (handled in main process via `globalShortcut`)
- The always-on-top button will already be wired up from Task 1

---

## Task 3: Mouse Back/Forward Button Navigation

**Files:** `electron/main.ts`, `src/navbar.ts`

### `electron/main.ts`
- In `app.whenReady()`, add a `before-input-event` listener on `win.webContents`:
  ```ts
  win.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'mouseDown' && input.button === 3) {
      win?.webContents.send('webview:go-back')
    } else if (input.type === 'mouseDown' && input.button === 4) {
      win?.webContents.send('webview:go-forward')
    }
  })
  ```
- Place this after `createWindow()` is called and `win` is assigned

### `src/navbar.ts`
- Add IPC listeners for the new channels:
  ```ts
  window.ipcRenderer.on('webview:go-back', () => {
    const webview = document.getElementById('content-view') as WebviewElement | null
    webview?.goBack?.()
  })
  window.ipcRenderer.on('webview:go-forward', () => {
    const webview = document.getElementById('content-view') as WebviewElement | null
    webview?.goForward?.()
  })
  ```

---

## Task 4: Documentation Updates

**Files:** `docs/IPC.md`, `docs/SETTINGS.md`

### `docs/IPC.md`
- Add two new channels to the "Main → Renderer (push)" section:
  - `webview:go-back` — sent when mouse XButton1 is pressed
  - `webview:go-forward` — sent when mouse XButton2 is pressed
- Update the Channel Registry table

### `docs/SETTINGS.md`
- Add `alwaysOnTopHotkey` field documentation
- Update the settings schema and default settings JSON

---

## Validation

1. `bun run typecheck` — ensure no TypeScript errors
2. `bun run format` — ensure Prettier formatting
3. Manual verification:
   - Click the new always-on-top button in navbar → window stays on top, tray menu updates
   - Set an always-on-top hotkey in settings → press it → window toggles always-on-top
   - Press mouse back/forward buttons while webview is focused → navigates history
   - Settings import/export includes the new `alwaysOnTopHotkey` field

---

## Risks

- **`before-input-event` may not capture mouse events from webview guests** in all Electron versions. If this is the case, an alternative is to listen for `app-command` (Windows-only) or add a `mousedown` listener on the `<webview>` element in the renderer and test whether XButton events bubble through.
- **Hotkey conflicts**: `globalShortcut` registration will fail if the accelerator is already taken. The existing validation in `settings:validate-hotkey` handles this, but we should also handle it gracefully in `registerAlwaysOnTopHotkey` (already done — logs error and leaves hotkey unregistered).
