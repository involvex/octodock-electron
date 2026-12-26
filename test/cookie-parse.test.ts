import {describe, expect, test} from 'bun:test'
import {
	parseCookieText,
	parseEditorJson,
	parseHeaderString,
} from '../electron/cookie-parse.ts'

describe('parseEditorJson', () => {
	test('parses a Cookie-Editor JSON export', () => {
		const cookies = parseEditorJson(
			JSON.stringify([
				{
					name: 'SID',
					value: 'abc',
					domain: '.google.com',
					path: '/',
					secure: true,
					httpOnly: true,
					expirationDate: 1893456000,
					sameSite: 'no_restriction',
				},
			]),
		)
		expect(cookies).toEqual([
			{
				domain: '.google.com',
				name: 'SID',
				value: 'abc',
				cookiePath: '/',
				secure: true,
				httpOnly: true,
				expirationDate: 1893456000,
				sameSite: 'no_restriction',
			},
		])
	})

	test('defaults missing domain and path to Google cookies', () => {
		const cookies = parseEditorJson(
			JSON.stringify([{name: 'HSID', value: 'xyz'}]),
		)
		expect(cookies).toHaveLength(1)
		expect(cookies[0]?.domain).toBe('.google.com')
		expect(cookies[0]?.cookiePath).toBe('/')
		expect(cookies[0]?.sameSite).toBe('unspecified')
	})

	test('skips entries without a name or string value', () => {
		const cookies = parseEditorJson(
			JSON.stringify([
				{name: '', value: 'x'},
				{name: 'SID', value: 1},
				{value: 'only-value'},
				null,
				{name: 'SSID', value: 'ok'},
			]),
		)
		expect(cookies.map(cookie => cookie.name)).toEqual(['SSID'])
	})

	test('returns an empty list for invalid JSON or a non-array', () => {
		expect(parseEditorJson('not json')).toEqual([])
		expect(parseEditorJson('{"name":"SID"}')).toEqual([])
	})
})

describe('parseHeaderString', () => {
	test('parses a name=value cookie header', () => {
		const cookies = parseHeaderString('SID=abc; HSID=xyz')
		expect(cookies).toEqual([
			{
				domain: '.google.com',
				name: 'SID',
				value: 'abc',
				cookiePath: '/',
				secure: true,
				httpOnly: false,
				expirationDate: undefined,
				sameSite: 'unspecified',
			},
			{
				domain: '.google.com',
				name: 'HSID',
				value: 'xyz',
				cookiePath: '/',
				secure: true,
				httpOnly: false,
				expirationDate: undefined,
				sameSite: 'unspecified',
			},
		])
	})

	test('skips Set-Cookie attributes and empty pairs', () => {
		const cookies = parseHeaderString(
			'SID=abc; Path=/; Domain=.google.com; Secure; HttpOnly; SameSite=None; Max-Age=3600; =bad; empty=',
		)
		expect(cookies.map(cookie => cookie.name)).toEqual(['SID'])
	})
})

describe('parseCookieText', () => {
	test('routes JSON arrays to the Cookie-Editor parser', () => {
		const cookies = parseCookieText(
			'  [{"name":"SID","value":"abc","sameSite":"lax"}]  ',
		)
		expect(cookies).toHaveLength(1)
		expect(cookies[0]?.sameSite).toBe('lax')
	})

	test('routes header strings to the header parser', () => {
		const cookies = parseCookieText('SID=abc; HSID=xyz')
		expect(cookies.map(cookie => cookie.name)).toEqual(['SID', 'HSID'])
	})

	test('returns an empty list for blank input', () => {
		expect(parseCookieText('   ')).toEqual([])
	})
})
