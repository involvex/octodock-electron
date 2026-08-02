import { createRequire } from "node:module";
import path from "node:path";
import { app } from "electron";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
//#region electron/settings.ts
var DEFAULT_SETTINGS = {
	windowBounds: {
		width: 800,
		height: 600,
		x: 100,
		y: 100
	},
	urls: [{
		name: "GitHub",
		url: "https://github.com"
	}, {
		name: "NPM",
		url: "https://www.npmjs.com/"
	}]
};
function getSettingsPath() {
	return path.join(app.getPath("userData"), "settings.json");
}
function getSettings() {
	const settingsPath = getSettingsPath();
	if (!fs.existsSync(settingsPath)) {
		saveSettings(DEFAULT_SETTINGS);
		return DEFAULT_SETTINGS;
	}
	try {
		const raw = fs.readFileSync(settingsPath, "utf-8");
		const parsed = JSON.parse(raw);
		return {
			windowBounds: {
				...DEFAULT_SETTINGS.windowBounds,
				...parsed.windowBounds
			},
			urls: parsed.urls ?? DEFAULT_SETTINGS.urls
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}
function saveSettings(settings) {
	const settingsPath = getSettingsPath();
	fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), "utf-8");
}
//#endregion
//#region electron/main.ts
var { app: app$1, BrowserWindow: BrowserWindowConstructor, Tray: TrayConstructor, Menu, nativeImage, globalShortcut, ipcMain } = createRequire(import.meta.url)("electron");
var __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname, "..");
var VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
var MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
var RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
var win;
var tray;
function createWindow() {
	const settings = getSettings();
	win = new BrowserWindowConstructor({
		icon: path.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: true,
		webPreferences: {
			preload: path.join(__dirname, "preload.mjs"),
			webviewTag: true
		}
	});
	win.setBounds(settings.windowBounds);
	win.on("close", (event) => {
		event.preventDefault();
		const bounds = win?.getBounds() ?? settings.windowBounds;
		saveSettings({
			...settings,
			windowBounds: bounds
		});
		win?.hide();
	});
	win.webContents.on("did-finish-load", () => {
		win?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
		if (VITE_DEV_SERVER_URL) win?.webContents.openDevTools();
	});
	if (VITE_DEV_SERVER_URL) win.loadURL(VITE_DEV_SERVER_URL);
	else win.loadFile(path.join(RENDERER_DIST, "index.html"));
}
function createTray() {
	const iconPath = path.join(process.env.VITE_PUBLIC, "icon.ico");
	tray = new TrayConstructor(nativeImage.createFromPath(iconPath));
	tray.setToolTip("OctoDock");
	const contextMenu = Menu.buildFromTemplate([
		{
			label: "Settings",
			click: () => {
				win?.webContents.send("settings:toggle");
			}
		},
		{
			label: "Show",
			click: () => {
				win?.show();
			}
		},
		{
			label: "Quit",
			click: () => {
				app$1.quit();
			}
		}
	]);
	tray.setContextMenu(contextMenu);
	tray.on("click", () => {
		win?.show();
	});
}
app$1.on("window-all-closed", () => {
	if (process.platform !== "darwin") {
		app$1.quit();
		win = null;
	}
});
app$1.on("activate", () => {
	if (BrowserWindowConstructor.getAllWindows().length === 0) createWindow();
});
app$1.whenReady().then(() => {
	if (!globalShortcut.register("CmdOrCtrl+Shift+m", () => {
		win?.webContents.send("settings:toggle");
	})) console.error("Failed to register global shortcut CmdOrCtrl+Shift+m");
	createWindow();
	createTray();
	ipcMain.handle("settings:get", () => {
		return getSettings();
	});
	ipcMain.handle("settings:set", (_event, settings) => {
		saveSettings(settings);
		return settings;
	});
});
app$1.on("will-quit", () => {
	globalShortcut.unregisterAll();
});
//#endregion
export { MAIN_DIST, RENDERER_DIST, VITE_DEV_SERVER_URL };
