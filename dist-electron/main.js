import { createRequire as e } from "node:module";
import { fileURLToPath as t } from "node:url";
import n from "node:path";
//#region electron/main.ts
var { app: r, BrowserWindow: i, Tray: a, Menu: o, nativeImage: s } = e(import.meta.url)("electron"), c = n.dirname(t(import.meta.url));
process.env.APP_ROOT = n.join(c, "..");
var l = process.env.VITE_DEV_SERVER_URL, u = n.join(process.env.APP_ROOT, "dist-electron"), d = n.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = l ? n.join(process.env.APP_ROOT, "public") : d;
var f, p;
function m() {
	f = new i({
		icon: n.join(process.env.VITE_PUBLIC, "icon.ico"),
		webPreferences: {
			preload: n.join(c, "preload.mjs"),
			webviewTag: !0
		}
	}), f.maximize(), f.on("close", (e) => {
		e.preventDefault(), f?.hide();
	}), f.webContents.on("did-finish-load", () => {
		f?.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
	}), l ? f.loadURL(l) : f.loadFile(n.join(d, "index.html"));
}
function h() {
	let e = n.join(process.env.VITE_PUBLIC, "icon.ico");
	p = new a(s.createFromPath(e)), p.setToolTip("OctoDock");
	let t = o.buildFromTemplate([{
		label: "Show",
		click: () => {
			f?.show();
		}
	}, {
		label: "Quit",
		click: () => {
			r.quit();
		}
	}]);
	p.setContextMenu(t), p.on("click", () => {
		f?.show();
	});
}
r.on("window-all-closed", () => {
	process.platform !== "darwin" && (r.quit(), f = null);
}), r.on("activate", () => {
	i.getAllWindows().length === 0 && m();
}), r.whenReady().then(() => {
	m(), h();
});
//#endregion
export { u as MAIN_DIST, d as RENDERER_DIST, l as VITE_DEV_SERVER_URL };
