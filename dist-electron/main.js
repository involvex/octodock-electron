import e from "node:fs";
import { createRequire as t } from "node:module";
import n from "node:path";
import { fileURLToPath as r } from "node:url";
import { app as i } from "electron";
// electron/settings-utils.ts
var a = {
	google: "https://www.google.com/search?q=QUERY",
	bing: "https://www.bing.com/search?q=QUERY",
	duckduckgo: "https://duckduckgo.com/?q=QUERY",
	custom: ""
}, o = {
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
function s() {
	return n.join(i.getPath("userData"), "settings.json");
}
function c() {
	let t = s();
	if (!e.existsSync(t)) return l(o), o;
	try {
		let n = e.readFileSync(t, "utf-8"), r = JSON.parse(n);
		return {
			windowBounds: {
				...o.windowBounds,
				...r.windowBounds
			},
			urls: (r.urls ?? o.urls).map((e) => ({
				...e,
				showInTray: e.showInTray ?? !0
			})),
			hotkey: r.hotkey ?? o.hotkey,
			showPagesInTray: r.showPagesInTray ?? o.showPagesInTray,
			navPosition: r.navPosition ?? o.navPosition,
			launchAtLogin: r.launchAtLogin ?? o.launchAtLogin,
			startMinimized: r.startMinimized ?? o.startMinimized,
			minimizeToTray: r.minimizeToTray ?? o.minimizeToTray,
			showNavControls: r.showNavControls ?? o.showNavControls,
			showAddressBar: r.showAddressBar ?? o.showAddressBar,
			lastActiveUrl: r.lastActiveUrl ?? o.lastActiveUrl,
			alwaysOnTop: r.alwaysOnTop ?? o.alwaysOnTop,
			searchEngine: r.searchEngine ?? o.searchEngine,
			showTabs: r.showTabs ?? o.showTabs,
			paletteShortcut: r.paletteShortcut ?? o.paletteShortcut,
			theme: r.theme ?? o.theme,
			opacity: r.opacity ?? o.opacity,
			zoomLevels: r.zoomLevels ?? o.zoomLevels,
			buttonSize: r.buttonSize ?? o.buttonSize,
			sidebarMode: r.sidebarMode ?? o.sidebarMode,
			compactHoverExpand: r.compactHoverExpand ?? o.compactHoverExpand,
			scrollPositions: r.scrollPositions ?? o.scrollPositions,
			customCss: r.customCss ?? o.customCss,
			navigateAllowlist: r.navigateAllowlist ?? o.navigateAllowlist,
			cspHeader: r.cspHeader ?? o.cspHeader,
			customTrayIcon: r.customTrayIcon ?? o.customTrayIcon,
			alwaysOnTopHotkey: r.alwaysOnTopHotkey ?? o.alwaysOnTopHotkey,
			autoCheckUpdates: r.autoCheckUpdates ?? o.autoCheckUpdates
		};
	} catch {
		return o;
	}
}
function l(t) {
	let n = s(), r = n + ".tmp", i = n + ".bak";
	try {
		e.existsSync(n) && e.copyFileSync(n, i);
	} catch {}
	e.writeFileSync(r, JSON.stringify(t, null, 2), "utf-8"), e.renameSync(r, n);
}
function u(e) {
	let t = e ?? {};
	return {
		windowBounds: {
			...o.windowBounds,
			...t.windowBounds
		},
		urls: (t.urls ?? o.urls).map((e) => ({
			...e,
			showInTray: e.showInTray ?? !0
		})),
		hotkey: t.hotkey ?? o.hotkey,
		showPagesInTray: t.showPagesInTray ?? o.showPagesInTray,
		navPosition: t.navPosition ?? o.navPosition,
		launchAtLogin: t.launchAtLogin ?? o.launchAtLogin,
		startMinimized: t.startMinimized ?? o.startMinimized,
		minimizeToTray: t.minimizeToTray ?? o.minimizeToTray,
		showNavControls: t.showNavControls ?? o.showNavControls,
		showAddressBar: t.showAddressBar ?? o.showAddressBar,
		lastActiveUrl: t.lastActiveUrl ?? o.lastActiveUrl,
		alwaysOnTop: t.alwaysOnTop ?? o.alwaysOnTop,
		searchEngine: t.searchEngine ?? o.searchEngine,
		showTabs: t.showTabs ?? o.showTabs,
		paletteShortcut: t.paletteShortcut ?? o.paletteShortcut,
		theme: t.theme ?? o.theme,
		opacity: t.opacity ?? o.opacity,
		zoomLevels: t.zoomLevels ?? o.zoomLevels,
		buttonSize: t.buttonSize ?? o.buttonSize,
		sidebarMode: t.sidebarMode ?? o.sidebarMode,
		compactHoverExpand: t.compactHoverExpand ?? o.compactHoverExpand,
		scrollPositions: t.scrollPositions ?? o.scrollPositions,
		customCss: t.customCss ?? o.customCss,
		navigateAllowlist: t.navigateAllowlist ?? o.navigateAllowlist,
		cspHeader: t.cspHeader ?? o.cspHeader,
		customTrayIcon: t.customTrayIcon ?? o.customTrayIcon,
		alwaysOnTopHotkey: t.alwaysOnTopHotkey ?? o.alwaysOnTopHotkey,
		autoCheckUpdates: t.autoCheckUpdates ?? o.autoCheckUpdates
	};
}
// electron/updater.ts
var d = t(import.meta.url), { app: f, dialog: p } = d("electron"), { autoUpdater: m, NsisUpdater: h } = d("electron-updater"), g = !1, _ = !1, v = !0, y = () => null, b = () => {};
async function x(e) {
	let t = y();
	return t ? p.showMessageBox(t, e) : p.showMessageBox(e);
}
function S() {
	g || (g = !0, m.autoDownload = !1, m.autoInstallOnAppQuit = !0, m instanceof h && (m.verifyUpdateCodeSignature = async () => null), m.on("error", (e) => {
		_ = !1, console.error("[updater]", e), v || x({
			type: "error",
			title: "Update Error",
			message: "Could not check for updates.",
			detail: e.message
		});
	}), m.on("update-available", (e) => {
		_ = !1, C(e);
	}), m.on("update-not-available", () => {
		_ = !1, v || x({
			type: "info",
			title: "No Updates",
			message: "You are running the latest version of OctoDock."
		});
	}), m.on("update-downloaded", (e) => {
		w(e);
	}));
}
async function C(e) {
	if ((await x({
		type: "info",
		title: "Update Available",
		message: `OctoDock ${e.version} is available.`,
		detail: "Download and install this update?",
		buttons: ["Download", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0) try {
		await m.downloadUpdate();
	} catch (e) {
		console.error("[updater] download failed", e), x({
			type: "error",
			title: "Download Failed",
			message: "Could not download the update.",
			detail: e instanceof Error ? e.message : String(e)
		});
	}
}
async function w(e) {
	(await x({
		type: "info",
		title: "Update Ready",
		message: `OctoDock ${e.version} has been downloaded.`,
		detail: "Restart now to install the update?",
		buttons: ["Restart", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0 && (b(), m.quitAndInstall(!1, !0));
}
async function T(e) {
	if (!f.isPackaged) e?.silent || x({
		type: "info",
		title: "Updates",
		message: "Update checks are only available in packaged builds."
	});
	else if (S(), !_) {
		_ = !0, v = e?.silent ?? !1;
		try {
			await m.checkForUpdates();
		} catch (e) {
			_ = !1, console.error("[updater] check failed", e), v || x({
				type: "error",
				title: "Update Error",
				message: "Could not check for updates.",
				detail: e instanceof Error ? e.message : String(e)
			});
		}
	}
}
// electron/main.ts
var { app: E, BrowserWindow: D, Tray: O, Menu: k, nativeImage: A, globalShortcut: j, ipcMain: M, dialog: N } = t(import.meta.url)("electron"), P = n.dirname(r(import.meta.url));
process.env.APP_ROOT = n.join(P, "..");
var F = process.env.VITE_DEV_SERVER_URL, I = n.join(process.env.APP_ROOT, "dist-electron"), L = n.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = F ? n.join(process.env.APP_ROOT, "public") : L;
var R, z, B, V, H, U = !1;
function W(e) {
	E.setLoginItemSettings({ openAtLogin: e });
}
function G(e) {
	B && j.unregister(B), j.register(e, () => {
		R && (R.isVisible() ? R.hide() : R.show());
	}) ? B = e : console.error("Failed to register global shortcut", e);
}
function K(e) {
	V && j.unregister(V), e.trim() && (j.register(e, () => {
		R && (R.isVisible() || R.show(), R.webContents.send("palette:toggle"));
	}) ? V = e : console.error("Failed to register palette shortcut", e));
}
function q(e) {
	H && j.unregister(H), e.trim() ? j.register(e, () => {
		if (!R) return;
		let e = c(), t = !e.alwaysOnTop;
		R.setAlwaysOnTop(t), l({
			...e,
			alwaysOnTop: t
		}), Y();
	}) ? H = e : (console.error("Failed to register always-on-top hotkey", e), H = "") : H = "";
}
function J() {
	let e = c();
	B = e.hotkey, (R = new D({
		icon: n.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		show: !1,
		webPreferences: {
			preload: n.join(P, "preload.mjs"),
			webviewTag: !0
		}
	})).setBounds(e.windowBounds), R.setAlwaysOnTop(e.alwaysOnTop), R.setOpacity(e.opacity), e.startMinimized || R.show(), R.on("close", (t) => {
		let n = R?.getBounds() ?? e.windowBounds, r = c();
		l({
			...r,
			windowBounds: n
		}), !U && r.minimizeToTray && (t.preventDefault(), R?.hide());
	}), R.webContents.on("before-input-event", (e, t) => {
		let n = t;
		n.type === "mouseDown" && n.button === 3 ? R?.webContents.send("webview:go-back") : n.type === "mouseDown" && n.button === 4 && R?.webContents.send("webview:go-forward");
	}), R.webContents.on("did-finish-load", () => {
		R?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), F && R?.webContents.openDevTools();
	}), F ? R.loadURL(F) : R.loadFile(n.join(L, "index.html"));
}
function Y() {
	let e = c(), t = [
		{
			label: "Settings",
			click: () => {
				R?.webContents.send("settings:toggle");
			}
		},
		{
			label: "Show",
			click: () => {
				R?.show();
			}
		},
		{ type: "separator" },
		{
			label: `${e.alwaysOnTop ? "✓ " : ""}Always on Top`,
			click: () => {
				let e = c(), t = !e.alwaysOnTop;
				R?.setAlwaysOnTop(t), l({
					...e,
					alwaysOnTop: t
				}), Y();
			}
		}
	];
	if (e.showPagesInTray) {
		let n = e.urls.filter((e) => e.showInTray);
		n.length > 0 && (t.push({ type: "separator" }), n.forEach((e) => {
			t.push({
				label: e.name || e.url,
				click: () => {
					R?.show(), R?.webContents.send("navigate-to", e.url);
				}
			});
		}), t.push({ type: "separator" }));
	}
	t.push({ type: "separator" }, {
		label: "Check for Updates",
		click: () => {
			T({ silent: !1 });
		}
	}, {
		label: "Quit",
		click: () => {
			U = !0, E.quit();
		}
	});
	let n = k.buildFromTemplate(t);
	z?.setContextMenu(n);
}
E.on("window-all-closed", () => {
	process.platform !== "darwin" && (E.quit(), R = null);
}), E.on("activate", () => {
	D.getAllWindows().length === 0 && J();
}), E.whenReady().then(() => {
	let t = c();
	G(t.hotkey), K(t.paletteShortcut || "CmdOrCtrl+Shift+P"), q(t.alwaysOnTopHotkey), J(), function() {
		let e = n.join(process.env.VITE_PUBLIC, "icon.ico");
		(z = new O(A.createFromPath(e))).setToolTip("OctoDock"), Y(), z.on("click", () => {
			R?.show();
		});
	}(), W(t.launchAtLogin), function(e, t) {
		y = e, b = t, f.isPackaged && (S(), c().autoCheckUpdates && setTimeout(() => {
			T({ silent: !0 });
		}, 5e3));
	}(() => R, () => {
		U = !0;
	}), M.handle("app:get-version", () => E.getVersion()), M.handle("updates:check", async () => {
		await T({ silent: !1 });
	}), M.handle("settings:get", () => c()), M.handle("settings:set", (e, t) => (l(t), G(t.hotkey), K(t.paletteShortcut), q(t.alwaysOnTopHotkey), W(t.launchAtLogin), t)), M.on("settings:updated", () => {
		let e = c();
		G(e.hotkey), K(e.paletteShortcut), q(e.alwaysOnTopHotkey), W(e.launchAtLogin), Y();
	}), M.on("webview:url-changed", (e, t) => {
		let n = c();
		n.lastActiveUrl = t, l(n);
	}), M.handle("settings:validate-url", (e, t) => function(e) {
		let t = e.trim();
		return t && !t.match(/^https?:\/\//i) && (t = `https://${t}`), t;
	}(t)), M.handle("settings:get-last-url", () => {
		let e = c();
		return e.lastActiveUrl || e.urls[0]?.url || "https://github.com";
	}), M.handle("url:build-search", (e, t) => function(e, t) {
		return (e.provider === "custom" ? e.customTemplate || a.google : a[e.provider]).split("QUERY").join(encodeURIComponent(t));
	}(c().searchEngine, t)), M.handle("settings:validate-hotkey", (e, t) => {
		if (!t.trim()) return !1;
		try {
			let e = j.register(t, () => {});
			return e && j.unregister(t), e;
		} catch {
			return !1;
		}
	}), M.on("settings:toggle-always-on-top", () => {
		let e = c(), t = !e.alwaysOnTop;
		R?.setAlwaysOnTop(t), l({
			...e,
			alwaysOnTop: t
		}), Y();
	}), M.on("settings:set-opacity", (e, t) => {
		R?.setOpacity(t);
	}), M.handle("settings:export", async () => {
		let t = await N.showSaveDialog(R, {
			title: "Export Settings",
			defaultPath: "octodock-settings.json",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}]
		});
		if (t.canceled || !t.filePath) return !1;
		try {
			let n = c();
			return e.writeFileSync(t.filePath, JSON.stringify(n, null, 2), "utf-8"), !0;
		} catch {
			return !1;
		}
	}), M.handle("settings:open-file", async (e, t) => {
		let n = await N.showOpenDialog(R, t);
		return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
	}), M.handle("settings:import", async () => {
		let t = await N.showOpenDialog(R, {
			title: "Import Settings",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}],
			properties: ["openFile"]
		});
		if (t.canceled || !t.filePaths.length) return !1;
		try {
			let n = e.readFileSync(t.filePaths[0], "utf-8"), r = u(JSON.parse(n));
			return l(r), G(r.hotkey), K(r.paletteShortcut), q(r.alwaysOnTopHotkey), W(r.launchAtLogin), R?.setAlwaysOnTop(r.alwaysOnTop), R?.setOpacity(r.opacity), Y(), R?.webContents.send("settings:updated"), !0;
		} catch {
			return !1;
		}
	}), M.on("settings:set-tray-icon", (t, r) => {
		if (z) {
			if (r && e.existsSync(r)) {
				let e = A.createFromPath(r);
				z.setImage(e);
			} else {
				let e = A.createFromPath(n.join(process.env.VITE_PUBLIC, "icon.ico"));
				z.setImage(e);
			}
		}
	}), M.on("settings:set-csp", (e, t) => {
		R && t.trim() && R.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
			e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
		});
	});
}), M.handle("settings:open-file", async (e, t) => {
	let n = await N.showOpenDialog(R, t);
	return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
}), M.on("settings:set-tray-icon", (t, r) => {
	if (z) {
		if (r && e.existsSync(r)) {
			let e = A.createFromPath(r);
			z.setImage(e);
		} else {
			let e = A.createFromPath(n.join(process.env.VITE_PUBLIC, "icon.ico"));
			z.setImage(e);
		}
	}
}), M.on("settings:set-csp", (e, t) => {
	R && t.trim() && R.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
		e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
	});
}), E.on("will-quit", () => {
	j.unregisterAll();
});
export { I as MAIN_DIST, L as RENDERER_DIST, F as VITE_DEV_SERVER_URL };
