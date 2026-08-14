import { createRequire as e } from "node:module";
import t from "node:path";
import { app as n } from "electron";
import r from "node:fs";
import { fileURLToPath as i } from "node:url";
//#region electron/settings-utils.ts
var a = {
	google: "https://www.google.com/search?q=QUERY",
	bing: "https://www.bing.com/search?q=QUERY",
	duckduckgo: "https://duckduckgo.com/?q=QUERY",
	custom: ""
};
function o(e, t) {
	return (e.provider === "custom" ? e.customTemplate || a.google : a[e.provider]).split("QUERY").join(encodeURIComponent(t));
}
function s(e) {
	let t = e.trim();
	return t && !t.match(/^https?:\/\//i) && (t = `https://${t}`), t;
}
//#endregion
//#region electron/settings.ts
var c = {
	windowBounds: {
		width: 800,
		height: 600,
		x: 100,
		y: 100
	},
	urls: [{
		name: "GitHub",
		url: "https://github.com",
		showInTray: !0
	}, {
		name: "NPM",
		url: "https://www.npmjs.com/",
		showInTray: !0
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
	showTabs: !1,
	paletteShortcut: "CmdOrCtrl+Shift+P",
	theme: "system",
	opacity: 1,
	zoomLevels: {},
	buttonSize: "md",
	sidebarMode: "compact",
	compactHoverExpand: !0,
	scrollPositions: {},
	customCss: "",
	navigateAllowlist: !1,
	cspHeader: "",
	customTrayIcon: "",
	alwaysOnTopHotkey: ""
};
function l() {
	return t.join(n.getPath("userData"), "settings.json");
}
function u() {
	let e = l();
	if (!r.existsSync(e)) return d(c), c;
	try {
		let t = r.readFileSync(e, "utf-8"), n = JSON.parse(t);
		return {
			windowBounds: {
				...c.windowBounds,
				...n.windowBounds
			},
			urls: (n.urls ?? c.urls).map((e) => ({
				...e,
				showInTray: e.showInTray ?? !0
			})),
			hotkey: n.hotkey ?? c.hotkey,
			showPagesInTray: n.showPagesInTray ?? c.showPagesInTray,
			navPosition: n.navPosition ?? c.navPosition,
			launchAtLogin: n.launchAtLogin ?? c.launchAtLogin,
			startMinimized: n.startMinimized ?? c.startMinimized,
			minimizeToTray: n.minimizeToTray ?? c.minimizeToTray,
			showNavControls: n.showNavControls ?? c.showNavControls,
			showAddressBar: n.showAddressBar ?? c.showAddressBar,
			lastActiveUrl: n.lastActiveUrl ?? c.lastActiveUrl,
			alwaysOnTop: n.alwaysOnTop ?? c.alwaysOnTop,
			searchEngine: n.searchEngine ?? c.searchEngine,
			showTabs: n.showTabs ?? c.showTabs,
			paletteShortcut: n.paletteShortcut ?? c.paletteShortcut,
			theme: n.theme ?? c.theme,
			opacity: n.opacity ?? c.opacity,
			zoomLevels: n.zoomLevels ?? c.zoomLevels,
			buttonSize: n.buttonSize ?? c.buttonSize,
			sidebarMode: n.sidebarMode ?? c.sidebarMode,
			compactHoverExpand: n.compactHoverExpand ?? c.compactHoverExpand,
			scrollPositions: n.scrollPositions ?? c.scrollPositions,
			customCss: n.customCss ?? c.customCss,
			navigateAllowlist: n.navigateAllowlist ?? c.navigateAllowlist,
			cspHeader: n.cspHeader ?? c.cspHeader,
			customTrayIcon: n.customTrayIcon ?? c.customTrayIcon,
			alwaysOnTopHotkey: n.alwaysOnTopHotkey ?? c.alwaysOnTopHotkey
		};
	} catch {
		return c;
	}
}
function d(e) {
	let t = l(), n = t + ".tmp", i = t + ".bak";
	try {
		r.existsSync(t) && r.copyFileSync(t, i);
	} catch {}
	r.writeFileSync(n, JSON.stringify(e, null, 2), "utf-8"), r.renameSync(n, t);
}
function f(e) {
	let t = e ?? {};
	return {
		windowBounds: {
			...c.windowBounds,
			...t.windowBounds
		},
		urls: (t.urls ?? c.urls).map((e) => ({
			...e,
			showInTray: e.showInTray ?? !0
		})),
		hotkey: t.hotkey ?? c.hotkey,
		showPagesInTray: t.showPagesInTray ?? c.showPagesInTray,
		navPosition: t.navPosition ?? c.navPosition,
		launchAtLogin: t.launchAtLogin ?? c.launchAtLogin,
		startMinimized: t.startMinimized ?? c.startMinimized,
		minimizeToTray: t.minimizeToTray ?? c.minimizeToTray,
		showNavControls: t.showNavControls ?? c.showNavControls,
		showAddressBar: t.showAddressBar ?? c.showAddressBar,
		lastActiveUrl: t.lastActiveUrl ?? c.lastActiveUrl,
		alwaysOnTop: t.alwaysOnTop ?? c.alwaysOnTop,
		searchEngine: t.searchEngine ?? c.searchEngine,
		showTabs: t.showTabs ?? c.showTabs,
		paletteShortcut: t.paletteShortcut ?? c.paletteShortcut,
		theme: t.theme ?? c.theme,
		opacity: t.opacity ?? c.opacity,
		zoomLevels: t.zoomLevels ?? c.zoomLevels,
		buttonSize: t.buttonSize ?? c.buttonSize,
		sidebarMode: t.sidebarMode ?? c.sidebarMode,
		compactHoverExpand: t.compactHoverExpand ?? c.compactHoverExpand,
		scrollPositions: t.scrollPositions ?? c.scrollPositions,
		customCss: t.customCss ?? c.customCss,
		navigateAllowlist: t.navigateAllowlist ?? c.navigateAllowlist,
		cspHeader: t.cspHeader ?? c.cspHeader,
		customTrayIcon: t.customTrayIcon ?? c.customTrayIcon,
		alwaysOnTopHotkey: t.alwaysOnTopHotkey ?? c.alwaysOnTopHotkey
	};
}
//#endregion
//#region electron/main.ts
var { app: p, BrowserWindow: m, Tray: h, Menu: g, nativeImage: _, globalShortcut: v, ipcMain: y, dialog: b } = e(import.meta.url)("electron"), x = t.dirname(i(import.meta.url));
process.env.APP_ROOT = t.join(x, "..");
var S = process.env.VITE_DEV_SERVER_URL, C = t.join(process.env.APP_ROOT, "dist-electron"), w = t.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = S ? t.join(process.env.APP_ROOT, "public") : w;
var T, E, D, O, k, A = !1;
function j(e) {
	p.setLoginItemSettings({
		openAtLogin: e,
		openAsHidden: e
	});
}
function M(e) {
	D && v.unregister(D), v.register(e, () => {
		T && (T.isVisible() ? T.hide() : T.show());
	}) ? D = e : console.error("Failed to register global shortcut", e);
}
function N(e) {
	O && v.unregister(O), e.trim() && (v.register(e, () => {
		T && (T.isVisible() || T.show(), T.webContents.send("palette:toggle"));
	}) ? O = e : console.error("Failed to register palette shortcut", e));
}
function P(e) {
	if (k && v.unregister(k), !e.trim()) {
		k = "";
		return;
	}
	v.register(e, () => {
		if (!T) return;
		let e = u(), t = !e.alwaysOnTop;
		T.setAlwaysOnTop(t), d({
			...e,
			alwaysOnTop: t
		}), I();
	}) ? k = e : (console.error("Failed to register always-on-top hotkey", e), k = "");
}
function F() {
	let e = u();
	D = e.hotkey, T = new m({
		icon: t.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		show: !1,
		webPreferences: {
			preload: t.join(x, "preload.mjs"),
			webviewTag: !0
		}
	}), T.setBounds(e.windowBounds), T.setAlwaysOnTop(e.alwaysOnTop), T.setOpacity(e.opacity), e.startMinimized || T.show(), T.on("close", (t) => {
		let n = T?.getBounds() ?? e.windowBounds, r = u();
		d({
			...r,
			windowBounds: n
		}), !A && r.minimizeToTray && (t.preventDefault(), T?.hide());
	}), T.webContents.on("before-input-event", (e, t) => {
		let n = t;
		n.type === "mouseDown" && n.button === 3 ? T?.webContents.send("webview:go-back") : n.type === "mouseDown" && n.button === 4 && T?.webContents.send("webview:go-forward");
	}), T.webContents.on("did-finish-load", () => {
		T?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), S && T?.webContents.openDevTools();
	}), S ? T.loadURL(S) : T.loadFile(t.join(w, "index.html"));
}
function I() {
	let e = u(), t = [
		{
			label: "Settings",
			click: () => {
				T?.webContents.send("settings:toggle");
			}
		},
		{
			label: "Show",
			click: () => {
				T?.show();
			}
		},
		{ type: "separator" },
		{
			label: `${e.alwaysOnTop ? "✓ " : ""}Always on Top`,
			click: () => {
				let e = u(), t = !e.alwaysOnTop;
				T?.setAlwaysOnTop(t), d({
					...e,
					alwaysOnTop: t
				}), I();
			}
		}
	];
	if (e.showPagesInTray) {
		let n = e.urls.filter((e) => e.showInTray);
		n.length > 0 && (t.push({ type: "separator" }), n.forEach((e) => {
			t.push({
				label: e.name || e.url,
				click: () => {
					T?.show(), T?.webContents.send("navigate-to", e.url);
				}
			});
		}), t.push({ type: "separator" }));
	}
	t.push({
		label: "Quit",
		click: () => {
			A = !0, p.quit();
		}
	});
	let n = g.buildFromTemplate(t);
	E?.setContextMenu(n);
}
function L() {
	let e = t.join(process.env.VITE_PUBLIC, "icon.ico");
	E = new h(_.createFromPath(e)), E.setToolTip("OctoDock"), I(), E.on("click", () => {
		T?.show();
	});
}
p.on("window-all-closed", () => {
	process.platform !== "darwin" && (p.quit(), T = null);
}), p.on("activate", () => {
	m.getAllWindows().length === 0 && F();
}), p.whenReady().then(() => {
	let e = u();
	M(e.hotkey), N(e.paletteShortcut || "CmdOrCtrl+Shift+P"), P(e.alwaysOnTopHotkey), F(), L(), j(e.launchAtLogin), y.handle("settings:get", () => u()), y.handle("settings:set", (e, t) => (d(t), M(t.hotkey), N(t.paletteShortcut), P(t.alwaysOnTopHotkey), j(t.launchAtLogin), t)), y.on("settings:updated", () => {
		let e = u();
		M(e.hotkey), N(e.paletteShortcut), P(e.alwaysOnTopHotkey), j(e.launchAtLogin), I();
	}), y.on("webview:url-changed", (e, t) => {
		let n = u();
		n.lastActiveUrl = t, d(n);
	}), y.handle("settings:validate-url", (e, t) => s(t)), y.handle("settings:get-last-url", () => {
		let e = u();
		return e.lastActiveUrl || e.urls[0]?.url || "https://github.com";
	}), y.handle("url:build-search", (e, t) => o(u().searchEngine, t)), y.handle("settings:validate-hotkey", (e, t) => {
		if (!t.trim()) return !1;
		try {
			let e = v.register(t, () => {});
			return e && v.unregister(t), e;
		} catch {
			return !1;
		}
	}), y.on("settings:toggle-always-on-top", () => {
		let e = u(), t = !e.alwaysOnTop;
		T?.setAlwaysOnTop(t), d({
			...e,
			alwaysOnTop: t
		}), I();
	}), y.on("settings:set-opacity", (e, t) => {
		T?.setOpacity(t);
	}), y.handle("settings:export", async () => {
		let e = await b.showSaveDialog(T, {
			title: "Export Settings",
			defaultPath: "octodock-settings.json",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}]
		});
		if (e.canceled || !e.filePath) return !1;
		try {
			let t = u();
			return r.writeFileSync(e.filePath, JSON.stringify(t, null, 2), "utf-8"), !0;
		} catch {
			return !1;
		}
	}), y.handle("settings:open-file", async (e, t) => {
		let n = await b.showOpenDialog(T, t);
		return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
	}), y.handle("settings:import", async () => {
		let e = await b.showOpenDialog(T, {
			title: "Import Settings",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}],
			properties: ["openFile"]
		});
		if (e.canceled || !e.filePaths.length) return !1;
		try {
			let t = r.readFileSync(e.filePaths[0], "utf-8"), n = f(JSON.parse(t));
			return d(n), M(n.hotkey), N(n.paletteShortcut), P(n.alwaysOnTopHotkey), j(n.launchAtLogin), T?.setAlwaysOnTop(n.alwaysOnTop), T?.setOpacity(n.opacity), I(), T?.webContents.send("settings:updated"), !0;
		} catch {
			return !1;
		}
	}), y.on("settings:set-tray-icon", (e, n) => {
		if (E) if (n && r.existsSync(n)) {
			let e = _.createFromPath(n);
			E.setImage(e);
		} else {
			let e = _.createFromPath(t.join(process.env.VITE_PUBLIC, "icon.ico"));
			E.setImage(e);
		}
	}), y.on("settings:set-csp", (e, t) => {
		!T || !t.trim() || T.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
			e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
		});
	});
}), y.handle("settings:open-file", async (e, t) => {
	let n = await b.showOpenDialog(T, t);
	return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
}), y.on("settings:set-tray-icon", (e, n) => {
	if (E) if (n && r.existsSync(n)) {
		let e = _.createFromPath(n);
		E.setImage(e);
	} else {
		let e = _.createFromPath(t.join(process.env.VITE_PUBLIC, "icon.ico"));
		E.setImage(e);
	}
}), y.on("settings:set-csp", (e, t) => {
	!T || !t.trim() || T.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
		e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
	});
}), p.on("will-quit", () => {
	v.unregisterAll();
});
//#endregion
export { C as MAIN_DIST, w as RENDERER_DIST, S as VITE_DEV_SERVER_URL };
