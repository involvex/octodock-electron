import {describe, expect, test} from 'bun:test'
import {
	buildSearchUrl,
	formatAccelerator,
	isValidAccelerator,
	matchesInputEvent,
	parseAccelerator,
	validateUrl,
} from '../electron/settings-utils.ts'

describe('validateUrl', () => {
	test('adds https:// prefix when missing', () => {
		expect(validateUrl('example.com')).toBe('https://example.com')
	})

	test('keeps existing https:// prefix', () => {
		expect(validateUrl('https://example.com')).toBe('https://example.com')
	})

	test('keeps existing http:// prefix', () => {
		expect(validateUrl('http://example.com')).toBe('http://example.com')
	})

	test('trims whitespace', () => {
		expect(validateUrl('  example.com  ')).toBe('https://example.com')
	})

	test('returns empty string for empty input', () => {
		expect(validateUrl('')).toBe('')
	})
})

describe('buildSearchUrl', () => {
	test('builds Google search URL', () => {
		const url = buildSearchUrl({provider: 'google'}, 'hello world')
		expect(url).toBe('https://www.google.com/search?q=hello%20world')
	})

	test('builds Bing search URL', () => {
		const url = buildSearchUrl({provider: 'bing'}, 'test query')
		expect(url).toBe('https://www.bing.com/search?q=test%20query')
	})

	test('builds DuckDuckGo search URL', () => {
		const url = buildSearchUrl({provider: 'duckduckgo'}, 'bun test')
		expect(url).toBe('https://duckduckgo.com/?q=bun%20test')
	})

	test('uses custom template', () => {
		const url = buildSearchUrl(
			{provider: 'custom', customTemplate: 'https://example.com?q=QUERY'},
			'search term',
		)
		expect(url).toBe('https://example.com?q=search%20term')
	})

	test('falls back to Google for empty custom template', () => {
		const url = buildSearchUrl({provider: 'custom'}, 'fallback')
		expect(url).toBe('https://www.google.com/search?q=fallback')
	})

	test('encodes special characters', () => {
		const url = buildSearchUrl({provider: 'google'}, 'a&b=c')
		expect(url).toBe('https://www.google.com/search?q=a%26b%3Dc')
	})
})

describe('parseAccelerator', () => {
	test('resolves CmdOrCtrl to control on Windows/Linux', () => {
		expect(parseAccelerator('CmdOrCtrl+Shift+P', 'win32')).toEqual({
			control: true,
			meta: false,
			alt: false,
			shift: true,
			key: 'p',
		})
	})

	test('resolves CmdOrCtrl to meta on macOS', () => {
		expect(parseAccelerator('CmdOrCtrl+Shift+P', 'darwin')).toEqual({
			control: false,
			meta: true,
			alt: false,
			shift: true,
			key: 'p',
		})
	})

	test('supports function keys without modifiers', () => {
		expect(parseAccelerator('F8')).toEqual({
			control: false,
			meta: false,
			alt: false,
			shift: false,
			key: 'f8',
		})
	})

	test('normalizes aliases like Space, Esc, Return, Up', () => {
		expect(parseAccelerator('Alt+Space')?.key).toBe(' ')
		expect(parseAccelerator('Ctrl+Esc')?.key).toBe('escape')
		expect(parseAccelerator('Ctrl+Return')?.key).toBe('enter')
		expect(parseAccelerator('Ctrl+Up')?.key).toBe('arrowup')
	})

	test('rejects bare character keys without modifiers', () => {
		expect(parseAccelerator('p')).toBeNull()
	})

	test('rejects empty, malformed, or multi-key strings', () => {
		expect(parseAccelerator('')).toBeNull()
		expect(parseAccelerator('Ctrl+')).toBeNull()
		expect(parseAccelerator('Ctrl+Shift')).toBeNull()
		expect(parseAccelerator('Ctrl+A+B')).toBeNull()
		expect(parseAccelerator('Ctrl+UnknownKey')).toBeNull()
	})
})

describe('isValidAccelerator', () => {
	test('accepts valid local shortcuts', () => {
		expect(isValidAccelerator('CmdOrCtrl+Shift+P')).toBe(true)
		expect(isValidAccelerator('Ctrl+K')).toBe(true)
		expect(isValidAccelerator('Alt+Space')).toBe(true)
		expect(isValidAccelerator('F12')).toBe(true)
	})

	test('rejects invalid local shortcuts', () => {
		expect(isValidAccelerator('')).toBe(false)
		expect(isValidAccelerator('k')).toBe(false)
		expect(isValidAccelerator('Ctrl+')).toBe(false)
	})
})

describe('matchesInputEvent', () => {
	test('matches exact modifier and key on keyDown', () => {
		expect(
			matchesInputEvent(
				{type: 'keyDown', key: 'P', control: true, shift: true},
				'CmdOrCtrl+Shift+P',
				'win32',
			),
		).toBe(true)
	})

	test('does not match keyUp or auto-repeat events', () => {
		expect(
			matchesInputEvent(
				{type: 'keyUp', key: 'P', control: true, shift: true},
				'CmdOrCtrl+Shift+P',
				'win32',
			),
		).toBe(false)
		expect(
			matchesInputEvent(
				{
					type: 'keyDown',
					key: 'P',
					control: true,
					shift: true,
					isAutoRepeat: true,
				},
				'CmdOrCtrl+Shift+P',
				'win32',
			),
		).toBe(false)
	})

	test('requires exact modifiers', () => {
		expect(
			matchesInputEvent(
				{type: 'keyDown', key: 'K', control: true, shift: true},
				'CmdOrCtrl+K',
				'win32',
			),
		).toBe(false)
	})

	test('falls back to event code for shifted punctuation', () => {
		expect(
			matchesInputEvent(
				{type: 'keyDown', key: '?', code: 'Slash', control: true, shift: true},
				'CmdOrCtrl+Shift+/',
				'win32',
			),
		).toBe(true)
	})

	test('respects macOS Meta modifier for CmdOrCtrl', () => {
		expect(
			matchesInputEvent(
				{type: 'keyDown', key: 'k', meta: true},
				'CmdOrCtrl+K',
				'darwin',
			),
		).toBe(true)
		expect(
			matchesInputEvent(
				{type: 'keyDown', key: 'k', control: true},
				'CmdOrCtrl+K',
				'darwin',
			),
		).toBe(false)
	})
})

describe('formatAccelerator', () => {
	test('formats for Windows/Linux', () => {
		expect(formatAccelerator('CmdOrCtrl+Shift+P', false)).toBe('Ctrl+Shift+P')
		expect(formatAccelerator('Alt+Space', false)).toBe('Alt+Space')
	})

	test('formats for macOS', () => {
		expect(formatAccelerator('CmdOrCtrl+Shift+P', true)).toBe('⇧⌘P')
	})

	test('returns trimmed raw string when invalid', () => {
		expect(formatAccelerator('  custom  ', false)).toBe('custom')
	})
})
