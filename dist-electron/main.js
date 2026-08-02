import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
//#region electron/main.ts
var { app, BrowserWindow: BrowserWindowConstructor, Tray: TrayConstructor, Menu, nativeImage } = createRequire(import.meta.url)("electron");
var __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname, "..");
var VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
var MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
var RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
var win;
var tray;
function createWindow() {
	win = new BrowserWindowConstructor({
		icon: path.join(process.env.VITE_PUBLIC, "icon.ico"),
		webPreferences: {
			preload: path.join(__dirname, "preload.mjs"),
			webviewTag: true
		}
	});
	win.maximize();
	win.on("close", (event) => {
		event.preventDefault();
		win?.hide();
	});
	win.webContents.on("did-finish-load", () => {
		win?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
	});
	if (VITE_DEV_SERVER_URL) win.loadURL(VITE_DEV_SERVER_URL);
	else win.loadFile(path.join(RENDERER_DIST, "index.html"));
}
function createTray() {
	const iconPath = path.join(process.env.VITE_PUBLIC, "icon.ico");
	tray = new TrayConstructor(nativeImage.createFromPath(iconPath));
	tray.setToolTip("OctoDock");
	const contextMenu = Menu.buildFromTemplate([{
		label: "Show",
		click: () => {
			win?.show();
		}
	}, {
		label: "Quit",
		click: () => {
			app.quit();
		}
	}]);
	tray.setContextMenu(contextMenu);
	tray.on("click", () => {
		win?.show();
	});
}
app.on("window-all-closed", () => {
	if (process.platform !== "darwin") {
		app.quit();
		win = null;
	}
});
app.on("activate", () => {
	if (BrowserWindowConstructor.getAllWindows().length === 0) createWindow();
});
app.whenReady().then(() => {
	createWindow();
	createTray();
});
//#endregion
export { MAIN_DIST, RENDERER_DIST, VITE_DEV_SERVER_URL };
