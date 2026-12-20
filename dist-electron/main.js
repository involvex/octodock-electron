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
	alwaysOnTopHotkey: "",
	autoCheckUpdates: !0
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
			alwaysOnTopHotkey: n.alwaysOnTopHotkey ?? c.alwaysOnTopHotkey,
			autoCheckUpdates: n.autoCheckUpdates ?? c.autoCheckUpdates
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
		alwaysOnTopHotkey: t.alwaysOnTopHotkey ?? c.alwaysOnTopHotkey,
		autoCheckUpdates: t.autoCheckUpdates ?? c.autoCheckUpdates
	};
}
//#endregion
//#region electron/updater.ts
var p = e(import.meta.url), { app: m, dialog: h } = p("electron"), { autoUpdater: g, NsisUpdater: _ } = p("electron-updater"), v = !1, y = !1, b = !0, x = () => null, S = () => {};
async function C(e) {
	let t = x();
	return t ? h.showMessageBox(t, e) : h.showMessageBox(e);
}
function w() {
	v || (v = !0, g.autoDownload = !1, g.autoInstallOnAppQuit = !0, g instanceof _ && (g.verifyUpdateCodeSignature = async () => null), g.on("error", (e) => {
		y = !1, console.error("[updater]", e), b || C({
			type: "error",
			title: "Update Error",
			message: "Could not check for updates.",
			detail: e.message
		});
	}), g.on("update-available", (e) => {
		y = !1, T(e);
	}), g.on("update-not-available", () => {
		y = !1, b || C({
			type: "info",
			title: "No Updates",
			message: "You are running the latest version of OctoDock."
		});
	}), g.on("update-downloaded", (e) => {
		E(e);
	}));
}
async function T(e) {
	if ((await C({
		type: "info",
		title: "Update Available",
		message: `OctoDock ${e.version} is available.`,
		detail: "Download and install this update?",
		buttons: ["Download", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0) try {
		await g.downloadUpdate();
	} catch (e) {
		console.error("[updater] download failed", e), C({
			type: "error",
			title: "Download Failed",
			message: "Could not download the update.",
			detail: e instanceof Error ? e.message : String(e)
		});
	}
}
async function E(e) {
	(await C({
		type: "info",
		title: "Update Ready",
		message: `OctoDock ${e.version} has been downloaded.`,
		detail: "Restart now to install the update?",
		buttons: ["Restart", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0 && (S(), g.quitAndInstall(!1, !0));
}
async function D(e) {
	if (!m.isPackaged) {
		e?.silent || C({
			type: "info",
			title: "Updates",
			message: "Update checks are only available in packaged builds."
		});
		return;
	}
	if (w(), !y) {
		y = !0, b = e?.silent ?? !1;
		try {
			await g.checkForUpdates();
		} catch (e) {
			y = !1, console.error("[updater] check failed", e), b || C({
				type: "error",
				title: "Update Error",
				message: "Could not check for updates.",
				detail: e instanceof Error ? e.message : String(e)
			});
		}
	}
}
function O(e, t) {
	x = e, S = t, m.isPackaged && (w(), u().autoCheckUpdates && setTimeout(() => {
		D({ silent: !0 });
	}, 5e3));
}
//#endregion
//#region electron/main.ts
var { app: k, BrowserWindow: A, Tray: j, Menu: M, nativeImage: N, globalShortcut: P, ipcMain: F, dialog: I } = e(import.meta.url)("electron"), L = t.dirname(i(import.meta.url));
process.env.APP_ROOT = t.join(L, "..");
var R = process.env.VITE_DEV_SERVER_URL, z = t.join(process.env.APP_ROOT, "dist-electron"), B = t.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = R ? t.join(process.env.APP_ROOT, "public") : B;
var V, H, U, W, G, K = !1;
function q(e) {
	k.setLoginItemSettings({
		openAtLogin: e,
		openAsHidden: e
	});
}
function J(e) {
	U && P.unregister(U), P.register(e, () => {
		V && (V.isVisible() ? V.hide() : V.show());
	}) ? U = e : console.error("Failed to register global shortcut", e);
}
function Y(e) {
	W && P.unregister(W), e.trim() && (P.register(e, () => {
		V && (V.isVisible() || V.show(), V.webContents.send("palette:toggle"));
	}) ? W = e : console.error("Failed to register palette shortcut", e));
}
function X(e) {
	if (G && P.unregister(G), !e.trim()) {
		G = "";
		return;
	}
	P.register(e, () => {
		if (!V) return;
		let e = u(), t = !e.alwaysOnTop;
		V.setAlwaysOnTop(t), d({
			...e,
			alwaysOnTop: t
		}), Q();
	}) ? G = e : (console.error("Failed to register always-on-top hotkey", e), G = "");
}
function Z() {
	let e = u();
	U = e.hotkey, V = new A({
		icon: t.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		show: !1,
		webPreferences: {
			preload: t.join(L, "preload.mjs"),
			webviewTag: !0
		}
	}), V.setBounds(e.windowBounds), V.setAlwaysOnTop(e.alwaysOnTop), V.setOpacity(e.opacity), e.startMinimized || V.show(), V.on("close", (t) => {
		let n = V?.getBounds() ?? e.windowBounds, r = u();
		d({
			...r,
			windowBounds: n
		}), !K && r.minimizeToTray && (t.preventDefault(), V?.hide());
	}), V.webContents.on("before-input-event", (e, t) => {
		let n = t;
		n.type === "mouseDown" && n.button === 3 ? V?.webContents.send("webview:go-back") : n.type === "mouseDown" && n.button === 4 && V?.webContents.send("webview:go-forward");
	}), V.webContents.on("did-finish-load", () => {
		V?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), R && V?.webContents.openDevTools();
	}), R ? V.loadURL(R) : V.loadFile(t.join(B, "index.html"));
}
function Q() {
	let e = u(), t = [
		{
			label: "Settings",
			click: () => {
				V?.webContents.send("settings:toggle");
			}
		},
		{
			label: "Show",
			click: () => {
				V?.show();
			}
		},
		{ type: "separator" },
		{
			label: `${e.alwaysOnTop ? "✓ " : ""}Always on Top`,
			click: () => {
				let e = u(), t = !e.alwaysOnTop;
				V?.setAlwaysOnTop(t), d({
					...e,
					alwaysOnTop: t
				}), Q();
			}
		}
	];
	if (e.showPagesInTray) {
		let n = e.urls.filter((e) => e.showInTray);
		n.length > 0 && (t.push({ type: "separator" }), n.forEach((e) => {
			t.push({
				label: e.name || e.url,
				click: () => {
					V?.show(), V?.webContents.send("navigate-to", e.url);
				}
			});
		}), t.push({ type: "separator" }));
	}
	t.push({ type: "separator" }, {
		label: "Check for Updates",
		click: () => {
			D({ silent: !1 });
		}
	}, {
		label: "Quit",
		click: () => {
			K = !0, k.quit();
		}
	});
	let n = M.buildFromTemplate(t);
	H?.setContextMenu(n);
}
function $() {
	let e = t.join(process.env.VITE_PUBLIC, "icon.ico");
	H = new j(N.createFromPath(e)), H.setToolTip("OctoDock"), Q(), H.on("click", () => {
		V?.show();
	});
}
k.on("window-all-closed", () => {
	process.platform !== "darwin" && (k.quit(), V = null);
}), k.on("activate", () => {
	A.getAllWindows().length === 0 && Z();
}), k.whenReady().then(() => {
	let e = u();
	J(e.hotkey), Y(e.paletteShortcut || "CmdOrCtrl+Shift+P"), X(e.alwaysOnTopHotkey), Z(), $(), q(e.launchAtLogin), O(() => V, () => {
		K = !0;
	}), F.handle("app:get-version", () => k.getVersion()), F.handle("updates:check", async () => {
		await D({ silent: !1 });
	}), F.handle("settings:get", () => u()), F.handle("settings:set", (e, t) => (d(t), J(t.hotkey), Y(t.paletteShortcut), X(t.alwaysOnTopHotkey), q(t.launchAtLogin), t)), F.on("settings:updated", () => {
		let e = u();
		J(e.hotkey), Y(e.paletteShortcut), X(e.alwaysOnTopHotkey), q(e.launchAtLogin), Q();
	}), F.on("webview:url-changed", (e, t) => {
		let n = u();
		n.lastActiveUrl = t, d(n);
	}), F.handle("settings:validate-url", (e, t) => s(t)), F.handle("settings:get-last-url", () => {
		let e = u();
		return e.lastActiveUrl || e.urls[0]?.url || "https://github.com";
	}), F.handle("url:build-search", (e, t) => o(u().searchEngine, t)), F.handle("settings:validate-hotkey", (e, t) => {
		if (!t.trim()) return !1;
		try {
			let e = P.register(t, () => {});
			return e && P.unregister(t), e;
		} catch {
			return !1;
		}
	}), F.on("settings:toggle-always-on-top", () => {
		let e = u(), t = !e.alwaysOnTop;
		V?.setAlwaysOnTop(t), d({
			...e,
			alwaysOnTop: t
		}), Q();
	}), F.on("settings:set-opacity", (e, t) => {
		V?.setOpacity(t);
	}), F.handle("settings:export", async () => {
		let e = await I.showSaveDialog(V, {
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
	}), F.handle("settings:open-file", async (e, t) => {
		let n = await I.showOpenDialog(V, t);
		return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
	}), F.handle("settings:import", async () => {
		let e = await I.showOpenDialog(V, {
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
			return d(n), J(n.hotkey), Y(n.paletteShortcut), X(n.alwaysOnTopHotkey), q(n.launchAtLogin), V?.setAlwaysOnTop(n.alwaysOnTop), V?.setOpacity(n.opacity), Q(), V?.webContents.send("settings:updated"), !0;
		} catch {
			return !1;
		}
	}), F.on("settings:set-tray-icon", (e, n) => {
		if (H) if (n && r.existsSync(n)) {
			let e = N.createFromPath(n);
			H.setImage(e);
		} else {
			let e = N.createFromPath(t.join(process.env.VITE_PUBLIC, "icon.ico"));
			H.setImage(e);
		}
	}), F.on("settings:set-csp", (e, t) => {
		!V || !t.trim() || V.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
			e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
		});
	});
}), F.handle("settings:open-file", async (e, t) => {
	let n = await I.showOpenDialog(V, t);
	return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
}), F.on("settings:set-tray-icon", (e, n) => {
	if (H) if (n && r.existsSync(n)) {
		let e = N.createFromPath(n);
		H.setImage(e);
	} else {
		let e = N.createFromPath(t.join(process.env.VITE_PUBLIC, "icon.ico"));
		H.setImage(e);
	}
}), F.on("settings:set-csp", (e, t) => {
	!V || !t.trim() || V.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
		e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
	});
}), k.on("will-quit", () => {
	P.unregisterAll();
});
//#endregion
export { z as MAIN_DIST, B as RENDERER_DIST, R as VITE_DEV_SERVER_URL };
