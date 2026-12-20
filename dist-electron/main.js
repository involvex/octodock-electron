import e from "node:fs";
import { createRequire as t } from "node:module";
import n from "node:path";
import { fileURLToPath as r } from "node:url";
import { execFileSync as i } from "node:child_process";
import { createDecipheriv as a } from "node:crypto";
import o from "node:os";
import { app as s } from "electron";
// electron/cookie-import.ts
var c = t(import.meta.url), { session: l } = c("electron");
function u(e, t) {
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
	else i = u(n.expires_utc, 0);
	return {
		hostKey: n.host_key,
		name: n.name,
		value: n.value,
		encryptedValue: r,
		cookiePath: n.path,
		expiresUtc: i,
		isSecure: u(n.is_secure, 0) === 1,
		isHttpOnly: u(n.is_httponly, 0) === 1,
		sameSite: u(n.samesite, -1)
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
async function d(e, t) {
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
function f(e) {
	if (typeof e != "string") return "unspecified";
	let t = e.toLowerCase();
	return t === "no_restriction" || t === "none" || t === "no restriction" ? "no_restriction" : t === "lax" ? "lax" : t === "strict" ? "strict" : "unspecified";
}
function p(e) {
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
			sameSite: f(t.sameSite)
		});
	}
	return n;
}
function m(e) {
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
function h(e) {
	return (async () => {
		let t = e.trim(), n = t.length === 0 ? [] : t.startsWith("[") ? p(t) : m(t);
		if (n.length === 0) return {
			ok: !1,
			imported: 0,
			total: 0,
			error: "No cookies found — paste a Cookie-Editor JSON export"
		};
		let r = l.fromPartition("persist:octodock"), i = 0;
		for (let e of n) e.expirationDate !== void 0 && e.expirationDate <= Date.now() / 1e3 || await d(r, e) === null && (i += 1);
		return i === 0 ? {
			ok: !1,
			imported: 0,
			total: n.length,
			error: "No cookies could be set"
		} : {
			ok: !0,
			imported: i,
			total: n.length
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
	let t = c("node:sqlite").DatabaseSync;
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
		let i = ie(t), a = l.fromPartition("persist:octodock"), s = 0, c = 0, u = 0, f = 0, p = 0, m = null, h = [];
		for (let { profile: t, dbPath: l } of r) {
			h.push(t);
			let r = n.join(o.tmpdir(), `octodock-chrome-cookies-${process.pid}-${t.replace(/\W+/g, "_")}.db`);
			e.copyFileSync(l, r);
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
							u += 1;
							continue;
						}
						n = t;
					}
					if (!n) continue;
					if (e.expiresUtc > 0 && (r = Math.floor(e.expiresUtc / 1e6) - 0x2b6109100) <= Date.now() / 1e3) {
						f += 1;
						continue;
					}
					let o = await d(a, {
						domain: e.hostKey,
						name: e.name,
						value: n,
						cookiePath: e.cookiePath,
						secure: e.isSecure,
						httpOnly: e.isHttpOnly,
						expirationDate: r,
						sameSite: ne(e.sameSite)
					});
					o === null ? s += 1 : (p += 1, m === null && (m = o));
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
		return console.log(`[octodock] Chrome import: profiles [${h.join(", ")}], ${c} Google cookie(s) found, ${s} imported (${u} undecryptable, ${f} expired, ${p} rejected${m ? `, first error: ${m}` : ""})`), s === 0 ? {
			ok: !1,
			imported: 0,
			total: c,
			error: c === 0 ? `No Google cookies in Chrome profiles (${h.join(", ")}) — sign in to Google in Chrome first` : `Found ${c} Google cookie(s) but none usable (${u} undecryptable, ${f} expired, ${p} rejected${m ? `: ${m}` : ""})`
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
function et(e) {
	let t = e.trim().toLowerCase();
	return se[t] ?? t;
}
function tt(e) {
	return de.test(e) || le.has(e) || ue.test(e);
}
function nt(e) {
	return e ? e.startsWith("Key") && e.length === 4 ? e[3].toLowerCase() : e.startsWith("Digit") && e.length === 6 ? e[5] : ce[e] ?? null : null;
}
function v(e, t = "win32") {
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
			let t = et(e);
			if (!tt(t)) return null;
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
function rt(e, t, n = "win32") {
	if (e.type !== "keyDown" || e.isAutoRepeat) return !1;
	let r = v(t, n);
	return !r || !!e.control !== r.control || !!e.meta !== r.meta || !!e.alt !== r.alt || !!e.shift !== r.shift ? !1 : et(e.key) === r.key || nt(e.code) === r.key;
}
// electron/settings.ts
var y = {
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
function b() {
	return n.join(s.getPath("userData"), "settings.json");
}
function x() {
	let t = b();
	if (!e.existsSync(t)) return S(y), y;
	try {
		let n = e.readFileSync(t, "utf-8"), r = JSON.parse(n);
		return {
			windowBounds: {
				...y.windowBounds,
				...r.windowBounds
			},
			urls: (r.urls ?? y.urls).map((e) => ({
				...e,
				showInTray: e.showInTray ?? !0
			})),
			hotkey: r.hotkey ?? y.hotkey,
			showPagesInTray: r.showPagesInTray ?? y.showPagesInTray,
			navPosition: r.navPosition ?? y.navPosition,
			launchAtLogin: r.launchAtLogin ?? y.launchAtLogin,
			startMinimized: r.startMinimized ?? y.startMinimized,
			minimizeToTray: r.minimizeToTray ?? y.minimizeToTray,
			showNavControls: r.showNavControls ?? y.showNavControls,
			showAddressBar: r.showAddressBar ?? y.showAddressBar,
			lastActiveUrl: r.lastActiveUrl ?? y.lastActiveUrl,
			alwaysOnTop: r.alwaysOnTop ?? y.alwaysOnTop,
			searchEngine: r.searchEngine ?? y.searchEngine,
			showTabs: r.showTabs ?? y.showTabs,
			paletteShortcut: r.paletteShortcut ?? y.paletteShortcut,
			theme: r.theme ?? y.theme,
			opacity: r.opacity ?? y.opacity,
			zoomLevels: r.zoomLevels ?? y.zoomLevels,
			buttonSize: r.buttonSize ?? y.buttonSize,
			sidebarMode: r.sidebarMode ?? y.sidebarMode,
			compactHoverExpand: r.compactHoverExpand ?? y.compactHoverExpand,
			scrollPositions: r.scrollPositions ?? y.scrollPositions,
			customCss: r.customCss ?? y.customCss,
			navigateAllowlist: r.navigateAllowlist ?? y.navigateAllowlist,
			cspHeader: r.cspHeader ?? y.cspHeader,
			customTrayIcon: r.customTrayIcon ?? y.customTrayIcon,
			alwaysOnTopHotkey: r.alwaysOnTopHotkey ?? y.alwaysOnTopHotkey,
			autoCheckUpdates: r.autoCheckUpdates ?? y.autoCheckUpdates
		};
	} catch {
		return y;
	}
}
function S(t) {
	let n = b(), r = n + ".tmp", i = n + ".bak";
	try {
		e.existsSync(n) && e.copyFileSync(n, i);
	} catch {}
	e.writeFileSync(r, JSON.stringify(t, null, 2), "utf-8"), e.renameSync(r, n);
}
function it(e) {
	let t = e ?? {};
	return {
		windowBounds: {
			...y.windowBounds,
			...t.windowBounds
		},
		urls: (t.urls ?? y.urls).map((e) => ({
			...e,
			showInTray: e.showInTray ?? !0
		})),
		hotkey: t.hotkey ?? y.hotkey,
		showPagesInTray: t.showPagesInTray ?? y.showPagesInTray,
		navPosition: t.navPosition ?? y.navPosition,
		launchAtLogin: t.launchAtLogin ?? y.launchAtLogin,
		startMinimized: t.startMinimized ?? y.startMinimized,
		minimizeToTray: t.minimizeToTray ?? y.minimizeToTray,
		showNavControls: t.showNavControls ?? y.showNavControls,
		showAddressBar: t.showAddressBar ?? y.showAddressBar,
		lastActiveUrl: t.lastActiveUrl ?? y.lastActiveUrl,
		alwaysOnTop: t.alwaysOnTop ?? y.alwaysOnTop,
		searchEngine: t.searchEngine ?? y.searchEngine,
		showTabs: t.showTabs ?? y.showTabs,
		paletteShortcut: t.paletteShortcut ?? y.paletteShortcut,
		theme: t.theme ?? y.theme,
		opacity: t.opacity ?? y.opacity,
		zoomLevels: t.zoomLevels ?? y.zoomLevels,
		buttonSize: t.buttonSize ?? y.buttonSize,
		sidebarMode: t.sidebarMode ?? y.sidebarMode,
		compactHoverExpand: t.compactHoverExpand ?? y.compactHoverExpand,
		scrollPositions: t.scrollPositions ?? y.scrollPositions,
		customCss: t.customCss ?? y.customCss,
		navigateAllowlist: t.navigateAllowlist ?? y.navigateAllowlist,
		cspHeader: t.cspHeader ?? y.cspHeader,
		customTrayIcon: t.customTrayIcon ?? y.customTrayIcon,
		alwaysOnTopHotkey: t.alwaysOnTopHotkey ?? y.alwaysOnTopHotkey,
		autoCheckUpdates: t.autoCheckUpdates ?? y.autoCheckUpdates
	};
}
// electron/updater.ts
var at = t(import.meta.url), { app: ot, dialog: st } = at("electron"), { autoUpdater: C, NsisUpdater: ct } = at("electron-updater"), w = !1, T = !1, E = !0, D = () => null, O = () => {};
async function k(e) {
	let t = D();
	return t ? st.showMessageBox(t, e) : st.showMessageBox(e);
}
function A() {
	w || (w = !0, C.autoDownload = !1, C.autoInstallOnAppQuit = !0, C instanceof ct && (C.verifyUpdateCodeSignature = async () => null), C.on("error", (e) => {
		T = !1, console.error("[updater]", e), E || k({
			type: "error",
			title: "Update Error",
			message: "Could not check for updates.",
			detail: e.message
		});
	}), C.on("update-available", (e) => {
		T = !1, lt(e);
	}), C.on("update-not-available", () => {
		T = !1, E || k({
			type: "info",
			title: "No Updates",
			message: "You are running the latest version of OctoDock."
		});
	}), C.on("update-downloaded", (e) => {
		ut(e);
	}));
}
async function lt(e) {
	if ((await k({
		type: "info",
		title: "Update Available",
		message: `OctoDock ${e.version} is available.`,
		detail: "Download and install this update?",
		buttons: ["Download", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0) try {
		await C.downloadUpdate();
	} catch (e) {
		console.error("[updater] download failed", e), k({
			type: "error",
			title: "Download Failed",
			message: "Could not download the update.",
			detail: e instanceof Error ? e.message : String(e)
		});
	}
}
async function ut(e) {
	(await k({
		type: "info",
		title: "Update Ready",
		message: `OctoDock ${e.version} has been downloaded.`,
		detail: "Restart now to install the update?",
		buttons: ["Restart", "Later"],
		defaultId: 0,
		cancelId: 1
	})).response === 0 && (O(), C.quitAndInstall(!1, !0));
}
async function j(e) {
	if (!ot.isPackaged) e?.silent || k({
		type: "info",
		title: "Updates",
		message: "Update checks are only available in packaged builds."
	});
	else if (A(), !T) {
		T = !0, E = e?.silent ?? !1;
		try {
			await C.checkForUpdates();
		} catch (e) {
			T = !1, console.error("[updater] check failed", e), E || k({
				type: "error",
				title: "Update Error",
				message: "Could not check for updates.",
				detail: e instanceof Error ? e.message : String(e)
			});
		}
	}
}
// electron/main.ts
var M = t(import.meta.url), { app: N, BrowserWindow: P, Tray: dt, Menu: en, nativeImage: F, globalShortcut: I, ipcMain: L, dialog: R } = M("electron"), tn = n.dirname(r(import.meta.url));
process.env.APP_ROOT = n.join(tn, "..");
var z = process.env.VITE_DEV_SERVER_URL, nn = n.join(process.env.APP_ROOT, "dist-electron"), B = n.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = z ? n.join(process.env.APP_ROOT, "public") : B;
function V() {
	return process.versions.chrome ?? "144.0.0.0";
}
var H = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome ?? "144.0.0.0"} Safari/537.36`, rn = function() {
	let e = V().split(".")[0];
	return `"Chromium";v="${e}", "Google Chrome";v="${e}", "Not-A.Brand";v="99"`;
}(), an = function() {
	let e = V();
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
	N.setLoginItemSettings({ openAtLogin: e });
}
function Y() {
	U && !U.isDestroyed() && U.webContents.send("settings:updated");
}
function X(e) {
	U && !U.isDestroyed() && U.setAlwaysOnTop(e), S({
		...x(),
		alwaysOnTop: e
	}), $(), Y();
}
function ln(e, t, n) {
	if (!U || U.isDestroyed() || !U.isFocused() || n && n.hostWebContents !== U.webContents) return;
	let r = x().paletteShortcut;
	r?.trim() && rt(t, r, process.platform) && (e.preventDefault(), U.webContents.send("palette:toggle"));
}
function Z(e) {
	G && I.unregister(G), e.trim() ? I.register(e, () => {
		U && (U.isVisible() ? U.hide() : U.show());
	}) ? G = e : (console.error("Failed to register global shortcut", e), G = "") : G = "";
}
function Q(e) {
	K && I.unregister(K), e.trim() ? I.register(e, () => {
		U && X(!x().alwaysOnTop);
	}) ? K = e : (console.error("Failed to register always-on-top hotkey", e), K = "") : K = "";
}
function un() {
	let e = x();
	G = e.hotkey, (U = new P({
		icon: n.join(process.env.VITE_PUBLIC, "icon.ico"),
		autoHideMenuBar: !0,
		show: !1,
		webPreferences: {
			preload: n.join(tn, "preload.mjs"),
			webviewTag: !0
		}
	})).setBounds(e.windowBounds), U.setAlwaysOnTop(e.alwaysOnTop), U.setOpacity(e.opacity), U.webContents.on("will-attach-webview", (e, t, n) => {
		(function(e, t) {
			t.userAgent = H, e.preload = on, e.contextIsolation = !1, e.sandbox = !0, e.nodeIntegration = !1;
		})(t, n);
	}), e.startMinimized || U.show(), U.on("close", (e) => {
		let t = x();
		if (U && !U.isDestroyed() && !U.isMinimized()) {
			let e = U.getBounds();
			S({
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
		U?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), z && U?.webContents.openDevTools();
	}), z ? U.loadURL(z) : U.loadFile(n.join(B, "index.html"));
}
function $() {
	let e = x(), t = [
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
				X(!x().alwaysOnTop);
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
			j({ silent: !1 });
		}
	}, {
		label: "Quit",
		click: () => {
			q = !0, N.quit();
		}
	});
	let n = en.buildFromTemplate(t);
	W?.setContextMenu(n);
}
N.on("window-all-closed", () => {
	process.platform !== "darwin" && (N.quit(), U = null);
}), N.on("activate", () => {
	P.getAllWindows().length === 0 && un();
}), N.on("web-contents-created", (e, t) => {
	t.getType() === "webview" && (t.setUserAgent(H), cn(t.session, t.session.storagePath || "webview"), t.on("before-input-event", (e, n) => {
		ln(e, n, t);
	}));
}), N.whenReady().then(() => {
	try {
		let { session: e } = M("electron");
		cn(e.fromPartition("persist:octodock"), "persist:octodock");
	} catch {}
	let t = x();
	Z(t.hotkey), Q(t.alwaysOnTopHotkey), un(), function() {
		let e = n.join(process.env.VITE_PUBLIC, "icon.ico");
		(W = new dt(F.createFromPath(e))).setToolTip("OctoDock"), $(), W.on("click", () => {
			U?.show();
		});
	}(), J(t.launchAtLogin), function(e, t) {
		D = e, O = t, ot.isPackaged && (A(), x().autoCheckUpdates && setTimeout(() => {
			j({ silent: !0 });
		}, 5e3));
	}(() => U, () => {
		q = !0;
	}), L.handle("app:get-version", () => N.getVersion()), L.handle("updates:check", async () => {
		await j({ silent: !1 });
	}), L.handle("settings:get", () => x()), L.handle("settings:set", (e, t) => {
		let n = it(t);
		return S(n), Z(n.hotkey), Q(n.alwaysOnTopHotkey), J(n.launchAtLogin), $(), Y(), n;
	}), L.on("settings:updated", () => {
		let e = x();
		Z(e.hotkey), Q(e.alwaysOnTopHotkey), J(e.launchAtLogin), $();
	}), L.on("webview:url-changed", (e, t) => {
		if (!t || t === "about:blank") return;
		let n = x();
		n.lastActiveUrl !== t && (n.lastActiveUrl = t, S(n));
	}), L.handle("settings:validate-url", (e, t) => function(e) {
		let t = e.trim();
		return t && !t.match(/^https?:\/\//i) && (t = `https://${t}`), t;
	}(t)), L.handle("settings:get-last-url", () => {
		let e = x();
		return e.lastActiveUrl || e.urls[0]?.url || "https://github.com";
	}), L.handle("url:build-search", (e, t) => function(e, t) {
		return (e.provider === "custom" ? e.customTemplate || _.google : _[e.provider]).split("QUERY").join(encodeURIComponent(t));
	}(x().searchEngine, t)), L.handle("settings:validate-hotkey", (e, t) => {
		let n = t.trim();
		if (!n) return !1;
		if (G && n.toLowerCase() === G.toLowerCase() || K && n.toLowerCase() === K.toLowerCase()) return !0;
		try {
			let e = I.register(n, () => {});
			return e && I.unregister(n), e;
		} catch {
			return !1;
		}
	}), L.handle("settings:validate-local-shortcut", (e, t) => function(e) {
		return v(e) !== null;
	}(t)), L.on("settings:toggle-always-on-top", () => {
		X(!x().alwaysOnTop);
	}), L.on("settings:set-opacity", (e, t) => {
		U?.setOpacity(t);
	}), L.handle("settings:export", async () => {
		let t = await R.showSaveDialog(U, {
			title: "Export Settings",
			defaultPath: "octodock-settings.json",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}]
		});
		if (t.canceled || !t.filePath) return !1;
		try {
			let n = x();
			return e.writeFileSync(t.filePath, JSON.stringify(n, null, 2), "utf-8"), !0;
		} catch {
			return !1;
		}
	}), L.handle("settings:open-file", async (e, t) => {
		let n = await R.showOpenDialog(U, t);
		return n.canceled || !n.filePaths.length ? null : n.filePaths[0];
	}), L.handle("settings:import", async () => {
		let t = await R.showOpenDialog(U, {
			title: "Import Settings",
			filters: [{
				name: "JSON",
				extensions: ["json"]
			}],
			properties: ["openFile"]
		});
		if (t.canceled || !t.filePaths.length) return !1;
		try {
			let n = e.readFileSync(t.filePaths[0], "utf-8"), r = it(JSON.parse(n));
			return S(r), Z(r.hotkey), Q(r.alwaysOnTopHotkey), J(r.launchAtLogin), U?.setAlwaysOnTop(r.alwaysOnTop), U?.setOpacity(r.opacity), $(), Y(), !0;
		} catch {
			return !1;
		}
	}), L.handle("cookies:import-chrome-google", async () => oe()), L.handle("cookies:import-text", async (e, t) => h(typeof t == "string" ? t : "")), L.on("settings:set-tray-icon", (t, r) => {
		if (W) {
			if (r && e.existsSync(r)) {
				let e = F.createFromPath(r);
				W.setImage(e);
			} else {
				let e = F.createFromPath(n.join(process.env.VITE_PUBLIC, "icon.ico"));
				W.setImage(e);
			}
		}
	}), L.on("settings:set-csp", (e, t) => {
		U && t.trim() && U.webContents.session.webRequest.onHeadersReceived({ urls: ["*://*/*"] }, (e, n) => {
			e.responseHeaders && (e.responseHeaders["Content-Security-Policy"] = [t]), n({ responseHeaders: e.responseHeaders });
		});
	});
}), N.on("will-quit", () => {
	I.unregisterAll();
});
export { nn as MAIN_DIST, B as RENDERER_DIST, z as VITE_DEV_SERVER_URL };
