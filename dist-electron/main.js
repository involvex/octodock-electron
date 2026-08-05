import { createRequire as e } from "node:module";
import t from "node:path";
import { app as n } from "electron";
import r from "node:fs";
import { fileURLToPath as i } from "node:url";
//#region electron/settings.ts
var a = {
	google: "https://www.google.com/search?q=QUERY",
	bing: "https://www.bing.com/search?q=QUERY",
	duckduckgo: "https://duckduckgo.com/?q=QUERY",
	custom: ""
};
function o(e, t) {
	return (e.provider === "custom" ? e.customTemplate || a.google : a[e.provider]).split("QUERY").join(encodeURIComponent(t));
}
var s = {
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
	}],
	hotkey: "CmdOrCtrl+Shift+s",
	showPagesInTray: !0,
	navPosition: "top",
	launchAtLogin: !1,
	startMinimized: !1,
	minimizeToTray: !1,
	showNavControls: !0,
	showAddressBar: !1,
	lastActiveUrl: "",
	alwaysOnTop: !1,
	searchEngine: { provider: "google" },
	paletteShortcut: "CmdOrCtrl+Shift+P"
};
function c() {
	return t.join(n.getPath("userData"), "settings.json");
}
function l() {
	let e = c();
	if (!r.existsSync(e)) return d(s), s;
	try {
		let t = r.readFileSync(e, "utf-8"), n = JSON.parse(t);
		return {
			windowBounds: {
				...s.windowBounds,
				...n.windowBounds
			},
			urls: n.urls ?? s.urls,
			hotkey: n.hotkey ?? s.hotkey,
			showPagesInTray: n.showPagesInTray ?? s.showPagesInTray,
			navPosition: n.navPosition ?? s.navPosition,
			launchAtLogin: n.launchAtLogin ?? s.launchAtLogin,
			startMinimized: n.startMinimized ?? s.startMinimized,
			minimizeToTray: n.minimizeToTray ?? s.minimizeToTray,
			showNavControls: n.showNavControls ?? s.showNavControls,
			showAddressBar: n.showAddressBar ?? s.showAddressBar,
			lastActiveUrl: n.lastActiveUrl ?? s.lastActiveUrl,
			alwaysOnTop: n.alwaysOnTop ?? s.alwaysOnTop,
			searchEngine: n.searchEngine ?? s.searchEngine,
			paletteShortcut: n.paletteShortcut ?? s.paletteShortcut
		};
	} catch {
		return s;
	}
}
function u(e) {
	let t = e.trim();
	return t && !t.match(/^https?:\/\//i) && (t = `https://${t}`), t;
}
function d(e) {
	let t = c(), n = t + ".tmp", i = t + ".bak";
	try {
		r.existsSync(t) && r.copyFileSync(t, i);
	} catch {}
	r.writeFileSync(n, JSON.stringify(e, null, 2), "utf-8"), r.renameSync(n, t);
}
//#endregion
//#region electron/main.ts
var { app: f, BrowserWindow: p, Tray: m, Menu: h, nativeImage: g, globalShortcut: _, ipcMain: v } = e(import.meta.url)("electron"), y = t.dirname(i(import.meta.url));
process.env.APP_ROOT = t.join(y, "..");
var b = process.env.VITE_DEV_SERVER_URL, x = t.join(process.env.APP_ROOT, "dist-electron"), S = t.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = b ? t.join(process.env.APP_ROOT, "public") : S;
var C, w, T, E, D = !1;
function O(e) {
	f.setLoginItemSettings({
		openAtLogin: e,
		openAsHidden: e
	});
}
function k(e) {
	T && _.unregister(T), _.register(e, () => {
		C && (C.isVisible() ? C.hide() : C.show());
	}) ? T = e : console.error("Failed to register global shortcut", e);
}
function A(e) {
	E && _.unregister(E), e.trim() && (_.register(e, () => {
		C && (C.isVisible() || C.show(), C.webContents.send("palette:toggle"));
	}) ? E = e : console.error("Failed to register palette shortcut", e));
}
function j() {
	let e = l();
	T = e.hotkey, C = new p({
		icon: t.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		show: !1,
		webPreferences: {
			preload: t.join(y, "preload.mjs"),
			webviewTag: !0
		}
	}), C.setBounds(e.windowBounds), C.setAlwaysOnTop(e.alwaysOnTop), e.startMinimized || C.show(), C.on("close", (t) => {
		let n = C?.getBounds() ?? e.windowBounds, r = l();
		d({
			...r,
			windowBounds: n
		}), !D && r.minimizeToTray && (t.preventDefault(), C?.hide());
	}), C.webContents.on("did-finish-load", () => {
		C?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), b && C?.webContents.openDevTools();
	}), b ? C.loadURL(b) : C.loadFile(t.join(S, "index.html"));
}
function M() {
	let e = l(), t = [
		{
			label: "Settings",
			click: () => {
				C?.webContents.send("settings:toggle");
			}
		},
		{
			label: "Show",
			click: () => {
				C?.show();
			}
		},
		{ type: "separator" },
		{
			label: `${e.alwaysOnTop ? "✓ " : ""}Always on Top`,
			click: () => {
				let e = l(), t = !e.alwaysOnTop;
				C?.setAlwaysOnTop(t), d({
					...e,
					alwaysOnTop: t
				}), M();
			}
		}
	];
	e.showPagesInTray && (t.push({ type: "separator" }), e.urls.forEach((e) => {
		t.push({
			label: e.name || e.url,
			click: () => {
				C?.show(), C?.webContents.send("navigate-to", e.url);
			}
		});
	}), t.push({ type: "separator" })), t.push({
		label: "Quit",
		click: () => {
			D = !0, f.quit();
		}
	});
	let n = h.buildFromTemplate(t);
	w?.setContextMenu(n);
}
function N() {
	let e = t.join(process.env.VITE_PUBLIC, "icon.ico");
	w = new m(g.createFromPath(e)), w.setToolTip("OctoDock"), M(), w.on("click", () => {
		C?.show();
	});
}
f.on("window-all-closed", () => {
	process.platform !== "darwin" && (f.quit(), C = null);
}), f.on("activate", () => {
	p.getAllWindows().length === 0 && j();
}), f.whenReady().then(() => {
	let e = l();
	k(e.hotkey), A(e.paletteShortcut || "CmdOrCtrl+Shift+P"), j(), N(), O(e.launchAtLogin), v.handle("settings:get", () => l()), v.handle("settings:set", (e, t) => (d(t), k(t.hotkey), A(t.paletteShortcut), O(t.launchAtLogin), t)), v.on("settings:updated", () => {
		let e = l();
		k(e.hotkey), A(e.paletteShortcut), O(e.launchAtLogin), M();
	}), v.on("webview:url-changed", (e, t) => {
		let n = l();
		n.lastActiveUrl = t, d(n);
	}), v.handle("settings:validate-url", (e, t) => u(t)), v.handle("settings:get-last-url", () => {
		let e = l();
		return e.lastActiveUrl || e.urls[0]?.url || "https://github.com";
	}), v.handle("url:build-search", (e, t) => o(l().searchEngine, t)), v.handle("settings:validate-hotkey", (e, t) => {
		if (!t.trim()) return !1;
		try {
			let e = _.register(t, () => {});
			return e && _.unregister(t), e;
		} catch {
			return !1;
		}
	}), v.on("settings:toggle-always-on-top", () => {
		let e = l(), t = !e.alwaysOnTop;
		C?.setAlwaysOnTop(t), d({
			...e,
			alwaysOnTop: t
		}), M();
	});
}), f.on("will-quit", () => {
	_.unregisterAll();
});
//#endregion
export { x as MAIN_DIST, S as RENDERER_DIST, b as VITE_DEV_SERVER_URL };
