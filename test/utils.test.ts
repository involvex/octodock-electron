import {describe, expect, test} from 'bun:test'
import {
	debounce,
	escapeHtml,
	getFaviconUrl,
	looksLikeUrl,
} from '../src/utils.ts'

describe('escapeHtml', () => {
	test('escapes ampersands', () => {
		expect(escapeHtml('a & b')).toBe('a &amp; b')
	})

	test('escapes less-than signs', () => {
		expect(escapeHtml('a < b')).toBe('a &lt; b')
	})

	test('escapes greater-than signs', () => {
		expect(escapeHtml('a > b')).toBe('a &gt; b')
	})

	test('escapes double quotes', () => {
		expect(escapeHtml('a "b" c')).toBe('a &quot;b&quot; c')
	})

	test('escapes all special chars at once', () => {
		expect(escapeHtml('<script>alert("xss")</script>')).toBe(
			'&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;',
		)
	})

	test('returns empty string for empty input', () => {
		expect(escapeHtml('')).toBe('')
	})

	test('leaves plain text unchanged', () => {
		expect(escapeHtml('hello world')).toBe('hello world')
	})
})

describe('debounce', () => {
	test('delays function execution', async () => {
		let count = 0
		const fn = debounce(() => {
			count++
		}, 10)

		fn()
		fn()
		fn()

		expect(count).toBe(0)
		await new Promise(r => setTimeout(r, 20))
		expect(count).toBe(1)
	})

	test('passes arguments to the debounced function', async () => {
		let result = ''
		const fn = debounce((a: string, b: string) => {
			result = a + b
		}, 10)

		fn('hello', ' world')
		await new Promise(r => setTimeout(r, 20))
		expect(result).toBe('hello world')
	})

	test('resets timer on each call', async () => {
		let count = 0
		const fn = debounce(() => {
			count++
		}, 15)

		fn()
		await new Promise(r => setTimeout(r, 5))
		fn()
		await new Promise(r => setTimeout(r, 5))
		fn()

		expect(count).toBe(0)
		await new Promise(r => setTimeout(r, 20))
		expect(count).toBe(1)
	})
})

describe('getFaviconUrl', () => {
	test('returns favicon URL for valid http/https URLs', () => {
		expect(getFaviconUrl('https://github.com/involvex')).toBe(
			'https://www.google.com/s2/favicons?domain=github.com&sz=32',
		)
	})

	test('returns empty string for invalid or non-http URLs', () => {
		expect(getFaviconUrl('')).toBe('')
		expect(getFaviconUrl('not a url')).toBe('')
		expect(getFaviconUrl('file:///etc/passwd')).toBe('')
	})
})

describe('looksLikeUrl', () => {
	test('recognizes URLs and domains', () => {
		expect(looksLikeUrl('https://github.com')).toBe(true)
		expect(looksLikeUrl('github.com')).toBe(true)
		expect(looksLikeUrl('localhost:3000/app')).toBe(true)
	})

	test('rejects plain search phrases', () => {
		expect(looksLikeUrl('settings')).toBe(false)
		expect(looksLikeUrl('search cats')).toBe(false)
		expect(looksLikeUrl('')).toBe(false)
	})
})
