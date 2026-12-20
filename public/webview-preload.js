// OctoDock webview preload — runs before page scripts in the <webview> guest.
// Google (accounts.google.com) detects Electron not only via HTTP headers
// but also via JS: `navigator.userAgentData.brands` leaking `Electron/...`,
// an empty `navigator.plugins` list, and a missing `window.chrome`.
// This hides those traces so Google treats the guest as plain Chrome.
// NOTE: main.ts attaches this preload with context isolation disabled for
// guests (sandboxed, no Node), so these definitions land in the page's main
// world where site scripts can see them.
;(() => {
	try {
		window.__octodockSpoof = true
		var ua = navigator.userAgent || ''
		var majorMatch = ua.match(/Chrome\/(\d+)/)
		var major = majorMatch ? majorMatch[1] : '144'
		var fullMatch = ua.match(/Chrome\/([\d.]+)/)
		var fullVersion = fullMatch ? fullMatch[1] : major + '.0.0.0'

		var brands = [
			{brand: 'Chromium', version: major},
			{brand: 'Google Chrome', version: major},
			{brand: 'Not-A.Brand', version: '99'},
		]

		// Full brand versions (short "156" in the low-entropy list, full
		// "156.0.8078.159" here) — must match the Sec-CH-UA-Full-Version-List
		// header or the mismatch itself is a spoof signal.
		var fullBrands = [
			{brand: 'Chromium', version: fullVersion},
			{brand: 'Google Chrome', version: fullVersion},
			{brand: 'Not-A.Brand', version: '99.0.0.0'},
		]

		var highEntropy = {
			architecture: 'x86',
			bitness: '64',
			brands: brands,
			mobile: false,
			model: '',
			platform: 'Windows',
			platformVersion: '15.0.0',
			uaFullVersion: fullVersion,
			fullVersionList: fullBrands,
			wow64: false,
		}

		var userAgentData = {
			brands: brands,
			mobile: false,
			platform: 'Windows',
			getHighEntropyValues: function (hints) {
				if (!Array.isArray(hints)) return Promise.resolve(highEntropy)
				var filtered = {}
				for (var i = 0; i < hints.length; i++) {
					if (hints[i] in highEntropy)
						filtered[hints[i]] = highEntropy[hints[i]]
				}
				return Promise.resolve(filtered)
			},
			toJSON: function () {
				return {brands: brands, mobile: false, platform: 'Windows'}
			},
		}
		userAgentData[Symbol.toStringTag] = 'NavigatorUAData'

		try {
			Object.defineProperty(navigator, 'userAgentData', {
				value: userAgentData,
				configurable: true,
			})
		} catch {
			/* spoof unavailable — page still loads as normal */
		}

		// Automation flag: must be false like in real Chrome.
		try {
			Object.defineProperty(navigator, 'webdriver', {
				value: false,
				configurable: true,
			})
		} catch {
			/* spoof unavailable — page still loads as normal */
		}

		// Real Chrome exposes window.chrome.runtime; Electron guests may not.
		try {
			if (!window.chrome) window.chrome = {}
			if (!window.chrome.runtime) window.chrome.runtime = {}
			if (!window.chrome.app) window.chrome.app = {isInstalled: false}
		} catch {
			/* spoof unavailable — page still loads as normal */
		}

		// Real Chrome ships a built-in PDF viewer; an empty plugin/mime list
		// is a classic headless/automation signal, so expose a minimal list.
		try {
			if (navigator.plugins && navigator.plugins.length === 0) {
				var pdfMime = {
					type: 'application/pdf',
					suffixes: 'pdf',
					description: 'Portable Document Format',
					enabledPlugin: null,
				}
				var pdfPlugin = {
					name: 'Chromium PDF Viewer',
					filename: 'internal-pdf-viewer',
					description: 'Portable Document Format',
					length: 1,
					0: pdfMime,
					item: function (i) {
						return i === 0 ? pdfMime : null
					},
					namedItem: function (name) {
						return name === 'Chromium PDF Viewer' ? pdfMime : null
					},
				}
				pdfMime.enabledPlugin = pdfPlugin
				var pluginArray = {
					length: 1,
					0: pdfPlugin,
					item: function (i) {
						return i === 0 ? pdfPlugin : null
					},
					namedItem: function (name) {
						return name === 'Chromium PDF Viewer' ? pdfPlugin : null
					},
					refresh: function () {},
				}
				pluginArray[Symbol.toStringTag] = 'PluginArray'
				pdfPlugin[Symbol.toStringTag] = 'Plugin'
				var mimeArray = {
					length: 1,
					0: pdfMime,
					item: function (i) {
						return i === 0 ? pdfMime : null
					},
					namedItem: function (name) {
						return name === 'application/pdf' ? pdfMime : null
					},
				}
				mimeArray[Symbol.toStringTag] = 'MimeTypeArray'
				pdfMime[Symbol.toStringTag] = 'MimeType'
				Object.defineProperty(navigator, 'plugins', {
					value: pluginArray,
					configurable: true,
				})
				Object.defineProperty(navigator, 'mimeTypes', {
					value: mimeArray,
					configurable: true,
				})
				Object.defineProperty(navigator, 'pdfViewerEnabled', {
					value: true,
					configurable: true,
				})
			}
		} catch {
			/* spoof unavailable — page still loads as normal */
		}
	} catch {
		// Never break page load if spoofing fails.
	}
})()
