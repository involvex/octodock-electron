export type SearchProvider = 'google' | 'bing' | 'duckduckgo' | 'custom'

export interface SearchEngine {
	provider: SearchProvider
	customTemplate?: string
}

const SEARCH_ENGINE_DEFAULTS: Record<SearchProvider, string> = {
	google: 'https://www.google.com/search?q=QUERY',
	bing: 'https://www.bing.com/search?q=QUERY',
	duckduckgo: 'https://duckduckgo.com/?q=QUERY',
	custom: '',
}

export function buildSearchUrl(engine: SearchEngine, query: string): string {
	const template =
		engine.provider === 'custom'
			? engine.customTemplate || SEARCH_ENGINE_DEFAULTS.google
			: SEARCH_ENGINE_DEFAULTS[engine.provider]
	return template.split('QUERY').join(encodeURIComponent(query))
}

export function validateUrl(url: string): string {
	let normalized = url.trim()
	if (normalized && !normalized.match(/^https?:\/\//i)) {
		normalized = `https://${normalized}`
	}
	return normalized
}

export interface ParsedAccelerator {
	control: boolean
	meta: boolean
	alt: boolean
	shift: boolean
	key: string
}

export interface ShortcutInputEvent {
	type: string
	key: string
	code?: string
	control?: boolean
	meta?: boolean
	alt?: boolean
	shift?: boolean
	isAutoRepeat?: boolean
}

const KEY_ALIASES: Record<string, string> = {
	return: 'enter',
	esc: 'escape',
	up: 'arrowup',
	down: 'arrowdown',
	left: 'arrowleft',
	right: 'arrowright',
	plus: '+',
	space: ' ',
	spacebar: ' ',
}

const CODE_TO_KEY: Record<string, string> = {
	Slash: '/',
	Backquote: '`',
	Minus: '-',
	Equal: '=',
	BracketLeft: '[',
	BracketRight: ']',
	Backslash: '\\',
	Semicolon: ';',
	Quote: "'",
	Comma: ',',
	Period: '.',
	Space: ' ',
}

const NAMED_KEYS = new Set([
	' ',
	'enter',
	'tab',
	'escape',
	'backspace',
	'delete',
	'insert',
	'home',
	'end',
	'pageup',
	'pagedown',
	'arrowup',
	'arrowdown',
	'arrowleft',
	'arrowright',
	'capslock',
	'numlock',
	'scrolllock',
	'+',
])

const FUNCTION_KEY_RE = /^f([1-9]|1\d|2[0-4])$/
const SINGLE_KEY_RE = /^[a-z0-9`\-=[\]\\;',./]$/

function normalizeKeyToken(raw: string): string {
	const trimmed = raw.trim().toLowerCase()
	return KEY_ALIASES[trimmed] ?? trimmed
}

function isValidKeyToken(key: string): boolean {
	return (
		SINGLE_KEY_RE.test(key) || NAMED_KEYS.has(key) || FUNCTION_KEY_RE.test(key)
	)
}

function getKeyFromCode(code?: string): string | null {
	if (!code) return null
	if (code.startsWith('Key') && code.length === 4) {
		return code[3].toLowerCase()
	}
	if (code.startsWith('Digit') && code.length === 6) {
		return code[5]
	}
	return CODE_TO_KEY[code] ?? null
}

export function parseAccelerator(
	accelerator: string,
	platform: string = 'win32',
): ParsedAccelerator | null {
	const trimmed = accelerator.trim()
	if (!trimmed) return null

	const rawParts = trimmed.split('+')
	// Support literal trailing `+`? Users can write `Plus` (e.g. `CmdOrCtrl+Plus`).
	const parts = rawParts.map(p => p.trim())
	if (parts.some(p => p.length === 0)) return null

	const isMac = platform === 'darwin'
	let control = false
	let meta = false
	let alt = false
	let shift = false
	let key: string | null = null

	for (const part of parts) {
		const lower = part.toLowerCase()
		switch (lower) {
			case 'cmdorctrl':
			case 'commandorcontrol':
				if (isMac) meta = true
				else control = true
				break
			case 'ctrl':
			case 'control':
				control = true
				break
			case 'cmd':
			case 'command':
			case 'meta':
			case 'super':
				meta = true
				break
			case 'alt':
			case 'option':
			case 'altgr':
				alt = true
				break
			case 'shift':
				shift = true
				break
			default: {
				if (key !== null) return null
				const normalized = normalizeKeyToken(part)
				if (!isValidKeyToken(normalized)) return null
				key = normalized
				break
			}
		}
	}

	if (!key) return null

	const hasModifier = control || meta || alt || shift
	if (!hasModifier && !FUNCTION_KEY_RE.test(key)) return null

	return {control, meta, alt, shift, key}
}

export function isValidAccelerator(accelerator: string): boolean {
	return parseAccelerator(accelerator) !== null
}

export function matchesInputEvent(
	input: ShortcutInputEvent,
	accelerator: string,
	platform: string = 'win32',
): boolean {
	if (input.type !== 'keyDown' || input.isAutoRepeat) return false

	const parsed = parseAccelerator(accelerator, platform)
	if (!parsed) return false

	if (
		Boolean(input.control) !== parsed.control ||
		Boolean(input.meta) !== parsed.meta ||
		Boolean(input.alt) !== parsed.alt ||
		Boolean(input.shift) !== parsed.shift
	) {
		return false
	}

	const normalizedInputKey = normalizeKeyToken(input.key)
	if (normalizedInputKey === parsed.key) return true

	const codeKey = getKeyFromCode(input.code)
	return codeKey === parsed.key
}

export function formatAccelerator(accelerator: string, isMac: boolean): string {
	const parsed = parseAccelerator(accelerator, isMac ? 'darwin' : 'win32')
	if (!parsed) return accelerator.trim()

	const keyLabel =
		parsed.key === ' '
			? 'Space'
			: parsed.key.length === 1
				? parsed.key.toUpperCase()
				: parsed.key.replace(/^arrow/, '')

	const displayKey =
		keyLabel.length > 1
			? keyLabel[0].toUpperCase() + keyLabel.slice(1)
			: keyLabel

	if (isMac) {
		let out = ''
		if (parsed.control) out += '⌃'
		if (parsed.alt) out += '⌥'
		if (parsed.shift) out += '⇧'
		if (parsed.meta) out += '⌘'
		return out + displayKey
	}

	const parts: string[] = []
	if (parsed.control) parts.push('Ctrl')
	if (parsed.meta) parts.push('Meta')
	if (parsed.alt) parts.push('Alt')
	if (parsed.shift) parts.push('Shift')
	parts.push(displayKey)
	return parts.join('+')
}
