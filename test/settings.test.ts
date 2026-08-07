import {buildSearchUrl, validateUrl} from '../electron/settings-utils.ts'
import {describe, expect, test} from 'bun:test'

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
