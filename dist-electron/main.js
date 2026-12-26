import e from "node:fs";
import { createRequire as t } from "node:module";
import n from "node:path";
import { fileURLToPath as r } from "node:url";
import { execFileSync as i } from "node:child_process";
import { createDecipheriv as a } from "node:crypto";
import o from "node:os";
import { app as s } from "electron";
// electron/cookie-parse.ts
function c(e) {
	if (typeof e != "string") return "unspecified";
	let t = e.toLowerCase();
	return t === "no_restriction" || t === "none" || t === "no restriction" ? "no_restriction" : t === "lax" ? "lax" : t === "strict" ? "strict" : "unspecified";
}
function l(e) {
	let t;
	try {
		t = JSON.parse(e);
	} catch {
		return [];
	}
	if (!Array.isArray(t)) return [];
	let n = [];
	for (let e of t) {
		if (typeof e != "object" || !e) continue;
		let t = e;
		typeof t.name == "string" && t.name.length !== 0 && typeof t.value == "string" && n.push({
			domain: typeof t.domain == "string" && t.domain.length > 0 ? t.domain : ".google.com",
			name: t.name,
			value: t.value,
			cookiePath: typeof t.path == "string" && t.path.length > 0 ? t.path : "/",
			secure: t.secure === !0,
			httpOnly: t.httpOnly === !0,
			expirationDate: typeof t.expirationDate == "number" && Number.isFinite(t.expirationDate) ? t.expirationDate : void 0,
			sameSite: c(t.sameSite)
		});
	}
	return n;
}
function u(e) {
	let t = [];
	for (let n of e.split(";")) {
		let e = n.indexOf("=");
		if (e <= 0) continue;
		let r = n.slice(0, e).trim(), i = n.slice(e + 1).trim();
		r && i && (/^(expires|max-age|domain|path|samesite|secure|httponly)$/i.test(r) || t.push({
			domain: ".google.com",
			name: r,
			value: i,
			cookiePath: "/",
			secure: !0,
			httpOnly: !1,
			expirationDate: void 0,
			sameSite: "unspecified"
		}));
	}
	return t;
}
// electron/cookie-import.ts
var d = t(import.meta.url), { session: f } = d("electron");
function p(e, t) {
	return typeof e == "number" && Number.isFinite(e) ? e : typeof e == "bigint" ? Number(e) : t;
}
function ee(e) {
	var t;
	if (typeof e != "object" || !e) return null;
	let n = e;
	if (typeof n.host_key != "string" || typeof n.name != "string" || typeof n.value != "string" || typeof n.path != "string") return null;
	let r = (t = n.encrypted_value) == null ? Buffer.alloc(0) : t instanceof Buffer ? t : t instanceof Uint8Array ? Buffer.from(t) : null, i;
	if (r === null || !n.value && r.length === 0) return null;
	if (typeof n.expires_utc == "string" && n.expires_utc.length > 0) try {
		i = Number(BigInt(n.expires_utc));
	} catch {
		i = 0;
	}
	else i = p(n.expires_utc, 0);
	return {
		hostKey: n.host_key,
		name: n.name,
		value: n.value,
		encryptedValue: r,
		cookiePath: n.path,
		expiresUtc: i,
		isSecure: p(n.is_secure, 0) === 1,
		isHttpOnly: p(n.is_httponly, 0) === 1,
		sameSite: p(n.samesite, -1)
	};
}
function te(e, t) {
	try {
		let n = e.subarray(0, 3).toString("ascii");
		if (n !== "v10" && n !== "v11" || e.length < 31) return null;
		let r = e.subarray(3, 15), i = e.subarray(15), o = i.subarray(0, i.length - 16), s = i.subarray(i.length - 16), c = a("aes-256-gcm", t, r);
		return c.setAuthTag(s), Buffer.concat([c.update(o), c.final()]).toString("utf8");
	} catch {
		return null;
	}
}
function ne(e) {
	return e === 0 ? "no_restriction" : e === 1 ? "lax" : e === 2 ? "strict" : "unspecified";
}
async function m(e, t) {
	let n = t.domain.startsWith(".") ? t.domain.slice(1) : t.domain;
	try {
		return await e.cookies.set({
			url: `https://${n}/`,
			name: t.name,
			value: t.value,
			domain: t.domain,
			path: t.cookiePath || "/",
			secure: t.secure,
			httpOnly: t.httpOnly,
			expirationDate: t.expirationDate,
			sameSite: t.sameSite
		}), null;
	} catch (e) {
		return e instanceof Error ? e.message : "Unknown set error";
	}
}
function h(e) {
	return (async () => {
		let t = function(e) {
			let t = e.trim();
			return t.length === 0 ? [] : t.startsWith("[") ? l(t) : u(t);
		}(e);
		if (t.length === 0) return {
			ok: !1,
			imported: 0,
			total: 0,
			error: "No cookies found — paste a Cookie-Editor JSON export"
		};
		let n = f.fromPartition("persist:octodock"), r = 0;
		for (let e of t) e.expirationDate !== void 0 && e.expirationDate <= Date.now() / 1e3 || await m(n, e) === null && (r += 1);
		return r === 0 ? {
			ok: !1,
			imported: 0,
			total: t.length,
			error: "No cookies could be set"
		} : {
			ok: !0,
			imported: r,
			total: t.length
		};
	})().catch((e) => ({
		ok: !1,
		imported: 0,
		total: 0,
		error: e instanceof Error ? e.message : "Import failed"
	}));
}
function g() {
	let t = process.env.LOCALAPPDATA;
	if (!t) return null;
	let r = n.join(t, "Google", "Chrome", "User Data");
	try {
		if (!e.statSync(r).isDirectory()) return null;
	} catch {
		return null;
	}
	return r;
}
function re(t) {
	let r = [], i;
	try {
		i = e.readdirSync(t);
	} catch {
		return r;
	}
	for (let a of i) if (a === "Default" || a.startsWith("Profile ")) for (let i of ["Network/Cookies", "Cookies"]) {
		let o = n.join(t, a, i);
		try {
			if (e.statSync(o).isFile()) {
				r.push({
					profile: a,
					dbPath: o
				});
				break;
			}
		} catch {}
	}
	return r;
}
function ie(t) {
	let r = e.readFileSync(n.join(t, "Local State"), "utf8"), a = JSON.parse(r).os_crypt?.encrypted_key;
	if (typeof a != "string" || a.length === 0) throw Error("Chrome encryption key not found in Local State");
	return function(e) {
		let t = `Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String('${e.toString("base64")}'); $u=[Security.Cryptography.ProtectedData]::Unprotect($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Convert]::ToBase64String($u)`, n = i("powershell.exe", [
			"-NoProfile",
			"-NonInteractive",
			"-ExecutionPolicy",
			"Bypass",
			"-Command",
			t
		], {
			encoding: "utf8",
			windowsHide: !0
		});
		return Buffer.from(n.trim(), "base64");
	}(Buffer.from(a, "base64").subarray(5));
}
function ae(e) {
	let t = d("node:sqlite").DatabaseSync;
	if (typeof t != "function") throw Error("SQLite engine is unavailable in this runtime");
	return new t(e, {
		readOnly: !0,
		open: !0
	});
}
function oe() {
	return (async () => {
		if (process.platform !== "win32") return {
			ok: !1,
			imported: 0,
			total: 0,
			error: "Chrome import is currently supported on Windows only"
		};
		let t = g();
		if (!t) return {
			ok: !1,
			imported: 0,
			total: 0,
			error: "Desktop Chrome profile not found"
		};
		let r = re(t);
		if (r.length === 0) return {
			ok: !1,
			imported: 0,
			total: 0,
			error: "Chrome cookie store not found"
		};
		let i = ie(t), a = f.fromPartition("persist:octodock"), s = 0, c = 0, l = 0, u = 0, d = 0, p = null, h = [];
		for (let { profile: t, dbPath: f } of r) {
			h.push(t);
			let r = n.join(o.tmpdir(), `octodock-chrome-cookies-${process.pid}-${t.replace(/\W+/g, "_")}.db`);
			e.copyFileSync(f, r);
			let g = ae(r);
			try {
				let e = g.prepare("SELECT host_key, name, value, encrypted_value, path, CAST(expires_utc AS TEXT) AS expires_utc, is_secure, is_httponly, samesite FROM cookies WHERE host_key = ? OR host_key LIKE ?").all(".google.com", "%.google.com");
				c += e.length;
				for (let t of e) {
					let e = ee(t);
					if (!e || !e.name) continue;
					let n = e.value, r;
					if (!n) {
						let t = te(e.encryptedValue, i);
						if (t === null) {
							l += 1;
							continue;
						}
						n = t;
					}
					if (!n) continue;
					if (e.expiresUtc > 0 && (r = Math.floor(e.expiresUtc / 1e6) - 0x2b6109100) <= Date.now() / 1e3) {
						u += 1;
						continue;
					}
					let o = await m(a, {
						domain: e.hostKey,
						name: e.name,
						value: n,
						cookiePath: e.cookiePath,
						secure: e.isSecure,
						httpOnly: e.isHttpOnly,
						expirationDate: r,
						sameSite: ne(e.sameSite)
					});
					o === null ? s += 1 : (d += 1, p === null && (p = o));
				}
			} finally {
				try {
					g.close();
				} catch {}
				try {
					e.rmSync(r, { force: !0 });
				} catch {}
			}
		}
		return console.log(`[octodock] Chrome import: profiles [${h.join(", ")}], ${c} Google cookie(s) found, ${s} imported (${l} undecryptable, ${u} expired, ${d} rejected${p ? `, first error: ${p}` : ""})`), s === 0 ? {
			ok: !1,
			imported: 0,
			total: c,
			error: c === 0 ? `No Google cookies in Chrome profiles (${h.join(", ")}) — sign in to Google in Chrome first` : `Found ${c} Google cookie(s) but none usable (${l} undecryptable, ${u} expired, ${d} rejected${p ? `: ${p}` : ""})`
		} : {
			ok: !0,
			imported: s,
			total: c
		};
	})().catch((e) => ({
		ok: !1,
		imported: 0,
		total: 0,
		error: e instanceof Error ? e.message : "Import failed"
	}));
}
// electron/settings-utils.ts
var _ = {
	google: "https://www.google.com/search?q=QUERY",
	bing: "https://www.bing.com/search?q=QUERY",
	duckduckgo: "https://duckduckgo.com/?q=QUERY",
	custom: ""
}, se = {
	return: "enter",
	esc: "escape",
	up: "arrowup",
	down: "arrowdown",
	left: "arrowleft",
	right: "arrowright",
	plus: "+",
	space: " ",
	spacebar: " "
}, ce = {
	Slash: "/",
	Backquote: "`",
	Minus: "-",
	Equal: "=",
	BracketLeft: "[",
	BracketRight: "]",
	Backslash: "\\",
	Semicolon: ";",
	Quote: "'",
	Comma: ",",
	Period: ".",
	Space: " "
}, le = /* @__PURE__ */ new Set([
	" ",
	"enter",
	"tab",
	"escape",
	"backspace",
	"delete",
	"insert",
	"home",
	"end",
	"pageup",
	"pagedown",
	"arrowup",
	"arrowdown",
	"arrowleft",
	"arrowright",
	"capslock",
	"numlock",
	"scrolllock",
	"+"
]), ue = /^f([1-9]|1\d|2[0-4])$/, de = /^[a-z0-9`\-=[\]\\;',./]$/;
function v(e) {
	let t = e.trim().toLowerCase();
	return se[t] ?? t;
}
function et(e) {
	return de.test(e) || le.has(e) || ue.test(e);
}
function tt(e) {
	return e ? e.startsWith("Key") && e.length === 4 ? e[3].toLowerCase() : e.startsWith("Digit") && e.length === 6 ? e[5] : ce[e] ?? null : null;
}
function y(e, t = "win32") {
	let n = e.trim();
	if (!n) return null;
	let r = n.split("+").map((e) => e.trim());
	if (r.some((e) => e.length === 0)) return null;
	let i = t === "darwin", a = !1, o = !1, s = !1, c = !1, l = null;
	for (let e of r) switch (e.toLowerCase()) {
		case "cmdorctrl":
		case "commandorcontrol":
			i ? o = !0 : a = !0;
			break;
		case "ctrl":
		case "control":
			a = !0;
			break;
		case "cmd":
		case "command":
		case "meta":
		case "super":
			o = !0;
			break;
		case "alt":
		case "option":
		case "altgr":
			s = !0;
			break;
		case "shift":
			c = !0;
			break;
		default: {
			if (l !== null) return null;
			let t = v(e);
			if (!et(t)) return null;
			l = t;
		}
	}
	return !l || !(a || o || s || c) && !ue.test(l) ? null : {
		control: a,
		meta: o,
		alt: s,
		shift: c,
		key: l
	};
}
function nt(e, t, n = "win32") {
	if (e.type !== "keyDown" || e.isAutoRepeat) return !1;
	let r = y(t, n);
	return !r || !!e.control !== r.control || !!e.meta !== r.meta || !!e.alt !== r.alt || !!e.shift !== r.shift ? !1 : v(e.key) === r.key || tt(e.code) === r.key;
}
// electron/settings.ts
var b = {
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
function x() {
	return n.join(s.getPath("userData"), "settings.json");
}
function S() {
	let t = x();
	if (!e.existsSync(t)) return C(b), b;
	try {
		let n = e.readFileSync(t, "utf-8"), r = JSON.parse(n);
		return {
			windowBounds: {
				...b.windowBounds,
				...r.windowBounds
			},
			urls: (r.urls ?? b.urls).map((e) => ({
				...e,
				showInTray: e.showInTray ?? !0
			})),
			hotkey: r.hotkey ?? b.hotkey,
			showPagesInTray: r.showPagesInTray ?? b.showPagesInTray,
			navPosition: r.navPosition ?? b.navPosition,
			launchAtLogin: r.launchAtLogin ?? b.launchAtLogin,
			startMinimized: r.startMinimized ?? b.startMinimized,
			minimizeToTray: r.minimizeToTray ?? b.minimizeToTray,
			showNavControls: r.showNavControls ?? b.showNavControls,
			showAddressBar: r.showAddressBar ?? b.showAddressBar,
			lastActiveUrl: r.lastActiveUrl ?? b.lastActiveUrl,
			alwaysOnTop: r.alwaysOnTop ?? b.alwaysOnTop,
			searchEngine: r.searchEngine ?? b.searchEngine,
			showTabs: r.showTabs ?? b.showTabs,
			paletteShortcut: r.paletteShortcut ?? b.paletteShortcut,
			theme: r.theme ?? b.theme,
			opacity: r.opacity ?? b.opacity,
			zoomLevels: r.zoomLevels ?? b.zoomLevels,
			buttonSize: r.buttonSize ?? b.buttonSize,
			sidebarMode: r.sidebarMode ?? b.sidebarMode,
			compactHoverExpand: r.compactHoverExpand ?? b.compactHoverExpand,
			scrollPositions: r.scrollPositions ?? b.scrollPositions,
			customCss: r.customCss ?? b.customCss,
			navigateAllowlist: r.navigateAllowlist ?? b.navigateAllowlist,
			cspHeader: r.cspHeader ?? b.cspHeader,
			customTrayIcon: r.customTrayIcon ?? b.customTrayIcon,
			alwaysOnTopHotkey: r.alwaysOnTopHotkey ?? b.alwaysOnTopHotkey,
			autoCheckUpdates: r.autoCheckUpdates ?? b.autoCheckUpdates
		};
	} catch {
		return b;
	}
}
function C(t) {
	let n = x(), r = n + ".tmp", i = n + ".bak";
	try {
		e.existsSync(n) && e.copyFileSync(n, i);
	} catch {}
	e.writeFileSync(r, JSON.stringify(t, null, 2), "utf-8"), e.renameSync(r, n);
}
function rt(e) {
	let t = e ?? {};
	return {
		windowBounds: {
			...b.windowBounds,
			...t.windowBounds
		},
		urls: (t.urls ?? b.urls).map((e) => ({
			...e,
			showInTray: e.showInTray ?? !0
		})),
		hotkey: t.hotkey ?? b.hotkey,
		showPagesInTray: t.showPagesInTray ?? b.showPagesInTray,
		navPosition: t.navPosition ?? b.navPosition,
		launchAtLogin: t.launchAtLogin ?? b.launchAtLogin,
		startMinimized: t.startMinimized ?? b.startMinimized,
		minimizeToTray: t.minimizeToTray ?? b.minimizeToTray,
		showNavControls: t.showNavControls ?? b.showNavControls,
		showAddressBar: t.showAddressBar ?? b.showAddressBar,
		lastActiveUrl: t.lastActiveUrl ?? b.lastActiveUrl,
		alwaysOnTop: t.alwaysOnTop ?? b.alwaysOnTop,
		searchEngine: t.searchEngine ?? b.searchEngine,
		showTabs: t.showTabs ?? b.showTabs,
		paletteShortcut: t.paletteShortcut ?? b.paletteShortcut,
		theme: t.theme ?? b.theme,
		opacity: t.opacity ?? b.opacity,
		zoomLevels: t.zoomLevels ?? b.zoomLevels,
		buttonSize: t.buttonSize ?? b.buttonSize,
		sidebarMode: t.sidebarMode ?? b.sidebarMode,
		compactHoverExpand: t.compactHoverExpand ?? b.compactHoverExpand,
		scrollPositions: t.scrollPositions ?? b.scrollPositions,
		customCss: t.customCss ?? b.customCss,
		navigateAllowlist: t.navigateAllowlist ?? b.navigateAllowlist,
		cspHeader: t.cspHeader ?? b.cspHeader,
		customTrayIcon: t.customTrayIcon ?? b.customTrayIcon,
		alwaysOnTopHotkey: t.alwaysOnTopHotkey ?? b.alwaysOnTopHotkey,
		autoCheckUpdates: t.autoCheckUpdates ?? b.autoCheckUpdates
	};
}
// electron/updater.ts
var it = t(import.meta.url), { app: at, dialog: ot } = it("electron"), { autoUpdater: w, NsisUpdater: st } = it("electron-updater"), T = !1, E = !1, D = !0, O = () => null, k = () => {};
async function A(e) {
	let t = O();
	return t ? ot.showMessageBox(t, e) : ot.showMessageBox(e);
}
function j() {
	T || (T = !0, w.autoDownload = !1, w.autoInstallOnAppQuit = !0, w instanceof st && (w.verifyUpdateCodeSignature = async () => null), w.on("error", (e) => {
		E = !1, console.error("[updater]", e), D || A({
			type: "error",
			title: "Update Error",
			message: "Could not check for updates.",
			detail: e.message
		});
	}), w.on("update-available", (e) => {
		E = !1, ct(e);
	}), w.on("update-not-available", () => {
		E = !1, D || A({
			type: "info",
			title: "No Updates",
			message: "You are running the latest version of OctoDock."
		});
	}), w.on("update-downloaded", (e) => {
		lt(e);
	}));
}
async function ct(e) {
	if ((await A({
		type: "info",
		title: "Update Available",
		message: `OctoDock ${e.version} is available.`,
		detail: "Download and install this update?",
		buttons: ["Download", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0) try {
		await w.downloadUpdate();
	} catch (e) {
		console.error("[updater] download failed", e), A({
			type: "error",
			title: "Download Failed",
			message: "Could not download the update.",
			detail: e instanceof Error ? e.message : String(e)
		});
	}
}
async function lt(e) {
	(await A({
		type: "info",
		title: "Update Ready",
		message: `OctoDock ${e.version} has been downloaded.`,
		detail: "Restart now to install the update?",
		buttons: ["Restart", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0 && (k(), w.quitAndInstall(!1, !0));
}
async function M(e) {
	if (!at.isPackaged) e?.silent || A({
		type: "info",
		title: "Updates",
		message: "Update checks are only available in packaged builds."
	});
	else if (j(), !E) {
		E = !0, D = e?.silent ?? !1;
		try {
			await w.checkForUpdates();
		} catch (e) {
			E = !1, console.error("[updater] check failed", e), D || A({
				type: "error",
				title: "Update Error",
				message: "Could not check for updates.",
				detail: e instanceof Error ? e.message : String(e)
			});
		}
	}
}
// electron/main.ts
var N = t(import.meta.url), { app: P, BrowserWindow: F, Tray: ut, Menu: dt, nativeImage: I, globalShortcut: L, ipcMain: R, dialog: z } = N("electron"), en = n.dirname(r(import.meta.url));
process.env.APP_ROOT = n.join(en, "..");
var B = process.env.VITE_DEV_SERVER_URL, tn = n.join(process.env.APP_ROOT, "dist-electron"), V = n.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = B ? n.join(process.env.APP_ROOT, "public") : V;
function nn() {
	return process.versions.chrome ?? "144.0.0.0";
}
var H = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome ?? "144.0.0.0"} Safari/537.36`, rn = function() {
	let e = nn().split(".")[0];
	return `"Chromium";v="${e}", "Google Chrome";v="${e}", "Not-A.Brand";v="99"`;
}(), an = function() {
	let e = nn();
	return `"Chromium";v="${e}", "Google Chrome";v="${e}", "Not-A.Brand";v="99.0.0.0"`;
}(), on = n.join(process.env.VITE_PUBLIC, "webview-preload.js"), sn = /* @__PURE__ */ new Set();
function cn(e, t) {
	if (sn.has(t)) return;
	sn.add(t);
	let n = {
		"User-Agent": H,
		"Sec-CH-UA": rn,
		"Sec-CH-UA-Mobile": "?0",
		"Sec-CH-UA-Platform": "\"Windows\"",
		"Sec-CH-UA-Arch": "\"x86\"",
		"Sec-CH-UA-Bitness": "\"64\"",
		"Sec-CH-UA-Model": "\"\"",
		"Sec-CH-UA-Platform-Version": "\"15.0.0\"",
		"Sec-CH-UA-Full-Version-List": an,
		"Sec-CH-UA-WoW64": "?0",
		"Sec-CH-UA-Form-Factors": "\"Desktop\""
	}, r = new Set(Object.keys(n).map((e) => e.toLowerCase()));
	e.webRequest.onBeforeSendHeaders((e, t) => {
		let i = e.requestHeaders, a = {};
		for (let [e, t] of Object.entries(i)) r.has(e.toLowerCase()) || (a[e] = t);
		Object.assign(a, n), t({ requestHeaders: a });
	});
}
var U, W, G, K, q = !1;
function J(e) {
	P.setLoginItemSettings({ openAtLogin: e });
}
function Y() {
	U && !U.isDestroyed() && U.webContents.send("settings:updated");
}
function X(e) {
	U && !U.isDestroyed() && U.setAlwaysOnTop(e), C({
		...S(),
		alwaysOnTop: e
	}), $(), Y();
}
function ln(e, t, n) {
	if (!U || U.isDestroyed() || !U.isFocused() || n && n.hostWebContents !== U.webContents) return;
	let r = S().paletteShortcut;
	r?.trim() && nt(t, r, process.platform) && (e.preventDefault(), U.webContents.send("palette:toggle"));
}
function Z(e) {
	G && L.unregister(G), e.trim() ? L.register(e, () => {
		U && (U.isVisible() ? U.hide() : U.show());
	}) ? G = e : (console.error("Failed to register global shortcut", e), G = "") : G = "";
}
function Q(e) {
	K && L.unregister(K), e.trim() ? L.register(e, () => {
		U && X(!S().alwaysOnTop);
	}) ? K = e : (console.error("Failed to register always-on-top hotkey", e), K = "") : K = "";
}
function un() {
	let e = S();
	G = e.hotkey, (U = new F({
		icon: n.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		show: !1,
		webPreferences: {
			preload: n.join(en, "preload.mjs"),
			webviewTag: !0
		}
	})).setBounds(e.windowBounds), U.setAlwaysOnTop(e.alwaysOnTop), U.setOpacity(e.opacity), U.webContents.on("will-attach-webview", (e, t, n) => {
		(function(e, t) {
			t.userAgent = H, e.preload = on, e.contextIsolation = !1, e.sandbox = !0, e.nodeIntegration = !1;
		})(t, n);
	}), e.startMinimized || U.show(), U.on("close", (e) => {
		let t = S();
		if (U && !U.isDestroyed() && !U.isMinimized()) {
			let e = U.getBounds();
			C({
				...t,
				windowBounds: e
			});
		}
		!q && t.minimizeToTray && (e.preventDefault(), U?.hide());
	}), U.webContents.on("before-input-event", (e, t) => {
		ln(e, t);
		let n = t;
		n.type === "mouseDown" && n.button === 3 ? U?.webContents.send("webview:go-back") : n.type === "mouseDown" && n.button === 4 && U?.webContents.send("webview:go-forward");
	}), U.webContents.on("did-finish-load", () => {
		U?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), B && U?.webContents.openDevTools();
	}), B ? U.loadURL(B) : U.loadFile(n.join(V, "index.html"));
}
function $() {
	let e = S(), t = [
		{
			label: "Settings",
			click: () => {
				U?.show(), U?.focus(), U?.webContents.send("settings:toggle");
			}
		},
		{
			label: "Show",
			click: () => {
				U?.show(), U?.focus();
			}
		},
		{ type: "separator" },
		{
			label: `${e.alwaysOnTop ? "✓ " : ""}Always on Top`,
			click: () => {
				X(!S().alwaysOnTop);
			}
		}
	];
	if (e.showPagesInTray) {
		let n = e.urls.filter((e) => e.showInTray);
		n.length > 0 && (t.push({ type: "separator" }), n.forEach((e) => {
			t.push({
				label: e.name || e.url,
				click: () => {
					U?.show(), U?.webContents.send("navigate-to", e.url);
				}
			});
		}), t.push({ type: "separator" }));
	}
	t.push({ type: "separator" }, {
		label: "Check for Updates",
		click: () => {
			M({ silent: !1 });
		}
	}, {
		label: "Quit",
		click: () => {
			q = !0, P.quit();
		}
	});
	let n = dt.buildFromTemplate(t);
	W?.setContextMenu(n);
}
P.on("window-all-closed", () => {
	process.platform !== "darwin" && (P.quit(), U = null);
}), P.on("activate", () => {
	F.getAllWindows().length === 0 && un();
}), P.on("web-contents-created", (e, t) => {
	t.getType() === "webview" && (t.setUserAgent(H), cn(t.session, t.session.storagePath || "webview"), t.on("before-input-event", (e, n) => {
		ln(e, n, t);
	}));
}), P.whenReady().then(() => {
	try {
		let { session: e } = N("electron");
		cn(e.fromPartition("persist:octodock"), "persist:octodock");
	} catch {}
	let t = S();
	Z(t.hotkey), Q(t.alwaysOnTopHotkey), un(), function() {
		let e = n.join(process.env.VITE_PUBLIC, "icon.ico");
		(W = new ut(I.createFromPath(e))).setToolTip("OctoDock"), $(), W.on("click", () => {
			U?.show();
		});
	}(), J(t.launchAtLogin), function(e, t) {
		O = e, k = t, at.isPackaged && (j(), S().autoCheckUpdates && setTimeout(() => {
			M({ silent: !0 });
		}, 5e3));
	}(() => U, () => {
		q = !0;
	}), R.handle("app:get-version", () => P.getVersion()), R.handle("updates:check", async () => {
		await M({ silent: !1 });
	}), R.handle("settings:get", () => S()), R.handle("settings:set", (e, t) => {
		let n = rt(t);
		return C(n), Z(n.hotkey), Q(n.alwaysOnTopHotkey), J(n.launchAtLogin), $(), Y(), n;
	}), R.on("settings:updated", () => {
		let e = S();
		Z(e.hotkey), Q(e.alwaysOnTopHotkey), J(e.launchAtLogin), $();
	}), R.on("webview:url-changed", (e, t) => {
		if (!t || t === "about:blank") return;
		let n = S();
		n.lastActiveUrl !== t && (n.lastActiveUrl = t, C(n));
	}), R.handle("settings:validate-url", (e, t) => function(e) {
		let t = e.trim();
		return t && !t.match(/^https?:\/\//i) && (t = `https://${t}`), t;
	}(t)), R.handle("settings:get-last-url", () => {
		let e = S();
		return e.lastActiveUrl || e.urls[0]?.url || "https://github.com";
	}), R.handle("url:build-search", (e, t) => function(e, t) {
		return (e.provider === "custom" ? e.customTemplate || _.google : _[e.provider]).split("QUERY").join(encodeURIComponent(t));
	}(S().searchEngine, t)), R.handle("settings:validate-hotkey", (e, t) => {
		let n = t.trim();
		if (!n) return !1;
		if (G && n.toLowerCase() === G.toLowerCase() || K && n.toLowerCase() === K.toLowerCase()) return !0;
		try {
			let e = L.register(n, () => {});
			return e && L.unregister(n), e;
		} catch {
			return !1;
		}
	}), R.handle("settings:validate-local-shortcut", (e, t) => function(e) {
		return y(e) !== null;
	}(t)), R.on("settings:toggle-always-on-top", () => {
		X(!S().alwaysOnTop);
	}), R.on("settings:set-opacity", (e, t) => {
		U?.setOpacity(t);
	}), R.handle("settings:export", async () => {
		let t = await z.showSaveDialog(U, {
			title: "Export Settings",
			defaultPath: "octodock-settings.json",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}]
		});
		if (t.canceled || !t.filePath) return !1;
		try {
			let n = S();
			return e.writeFileSync(t.filePath, JSON.stringify(n, null, 2), "utf-8"), !0;
		} catch {
			return !1;
		}
	}), R.handle("settings:open-file", async (e, t) => {
		let n = await z.showOpenDialog(U, t);
		return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
	}), R.handle("settings:import", async () => {
		let t = await z.showOpenDialog(U, {
			title: "Import Settings",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}],
			properties: ["openFile"]
		});
		if (t.canceled || !t.filePaths.length) return !1;
		try {
			let n = e.readFileSync(t.filePaths[0], "utf-8"), r = rt(JSON.parse(n));
			return C(r), Z(r.hotkey), Q(r.alwaysOnTopHotkey), J(r.launchAtLogin), U?.setAlwaysOnTop(r.alwaysOnTop), U?.setOpacity(r.opacity), $(), Y(), !0;
		} catch {
			return !1;
		}
	}), R.handle("cookies:import-chrome-google", async () => oe()), R.handle("cookies:import-text", async (e, t) => h(typeof t == "string" ? t : "")), R.on("settings:set-tray-icon", (t, r) => {
		if (W) {
			if (r && e.existsSync(r)) {
				let e = I.createFromPath(r);
				W.setImage(e);
			} else {
				let e = I.createFromPath(n.join(process.env.VITE_PUBLIC, "icon.ico"));
				W.setImage(e);
			}
		}
	}), R.on("settings:set-csp", (e, t) => {
		U && t.trim() && U.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
			e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
		});
	});
}), P.on("will-quit", () => {
	L.unregisterAll();
});
export { tn as MAIN_DIST, V as RENDERER_DIST, B as VITE_DEV_SERVER_URL };
