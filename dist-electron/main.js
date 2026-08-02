import { createRequire as e } from "node:module";
import t from "node:path";
import { app as n } from "electron";
import r from "node:fs";
import { fileURLToPath as i } from "node:url";
//#region electron/settings.ts
var a = {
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
function o() {
	return t.join(n.getPath("userData"), "settings.json");
}
function s() {
	let e = o();
	if (!r.existsSync(e)) return c(a), a;
	try {
		let t = r.readFileSync(e, "utf-8"), n = JSON.parse(t);
		return {
			windowBounds: {
				...a.windowBounds,
				...n.windowBounds
			},
			urls: n.urls ?? a.urls
		};
	} catch {
		return a;
	}
}
function c(e) {
	let t = o();
	r.writeFileSync(t, JSON.stringify(e, null, 2), "utf-8");
}
//#endregion
//#region electron/main.ts
var { app: l, BrowserWindow: u, Tray: d, Menu: f, nativeImage: p, globalShortcut: m, ipcMain: h } = e(import.meta.url)("electron"), g = t.dirname(i(import.meta.url));
process.env.APP_ROOT = t.join(g, "..");
var _ = process.env.VITE_DEV_SERVER_URL, v = t.join(process.env.APP_ROOT, "dist-electron"), y = t.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = _ ? t.join(process.env.APP_ROOT, "public") : y;
var b, x;
function S() {
	let e = s();
	b = new u({
		icon: t.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		webPreferences: {
			preload: t.join(g, "preload.mjs"),
			webviewTag: !0
		}
	}), b.setBounds(e.windowBounds), b.on("close", (t) => {
		t.preventDefault();
		let n = b?.getBounds() ?? e.windowBounds;
		c({
			...e,
			windowBounds: n
		}), b?.hide();
	}), b.webContents.on("did-finish-load", () => {
		b?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), _ && b?.webContents.openDevTools();
	}), _ ? b.loadURL(_) : b.loadFile(t.join(y, "index.html"));
}
function C() {
	let e = t.join(process.env.VITE_PUBLIC, "icon.ico");
	x = new d(p.createFromPath(e)), x.setToolTip("OctoDock");
	let n = f.buildFromTemplate([{
		label: "Show",
		click: () => {
			b?.show();
		}
	}, {
		label: "Quit",
		click: () => {
			l.quit();
		}
	}]);
	x.setContextMenu(n), x.on("click", () => {
		b?.show();
	});
}
l.on("window-all-closed", () => {
	process.platform !== "darwin" && (l.quit(), b = null);
}), l.on("activate", () => {
	u.getAllWindows().length === 0 && S();
}), l.whenReady().then(() => {
	m.register("CmdOrCtrl+,", () => {
		b?.webContents.send("settings:toggle");
	}), S(), C(), h.handle("settings:get", () => s()), h.handle("settings:set", (e, t) => (c(t), t));
}), l.on("will-quit", () => {
	m.unregisterAll();
});
//#endregion
export { v as MAIN_DIST, y as RENDERER_DIST, _ as VITE_DEV_SERVER_URL };
