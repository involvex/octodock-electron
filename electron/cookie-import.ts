import {execFileSync} from 'node:child_process'
import {createDecipheriv} from 'node:crypto'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import os from 'node:os'
import path from 'node:path'

const require = createRequire(import.meta.url)
const {session} = require('electron') as typeof import('electron')

import type {Session} from 'electron'

export interface ChromeCookieImportResult {
	ok: boolean
	imported: number
	total: number
	error?: string
}

export interface CookieTextImportResult {
	ok: boolean
	imported: number
	total: number
	error?: string
}

type CookieSameSite = 'unspecified' | 'no_restriction' | 'lax' | 'strict'

interface CookieToSet {
	domain: string
	name: string
	value: string
	cookiePath: string
	secure: boolean
	httpOnly: boolean
	expirationDate: number | undefined
	sameSite: CookieSameSite
}

interface CookieRow {
	hostKey: string
	name: string
	value: string
	encryptedValue: Buffer
	cookiePath: string
	expiresUtc: number
	isSecure: boolean
	isHttpOnly: boolean
	sameSite: number
}

interface SqliteStatement {
	all(
		...params: Array<string | number | bigint | Buffer | null>
	): Array<Record<string, unknown>>
}

interface SqliteDatabase {
	prepare(sql: string): SqliteStatement
	close(): void
}

function toNumber(value: unknown, fallback: number): number {
	if (typeof value === 'number' && Number.isFinite(value)) return value
	if (typeof value === 'bigint') return Number(value)
	return fallback
}

function asBytes(value: unknown): Buffer | null {
	if (value === null || value === undefined) return Buffer.alloc(0)
	if (value instanceof Buffer) return value
	// node:sqlite returns BLOB columns as plain Uint8Array, which is not an
	// instanceof Buffer — normalize instead of rejecting the row.
	if (value instanceof Uint8Array) return Buffer.from(value)
	return null
}

function asCookieRow(value: unknown): CookieRow | null {
	if (typeof value !== 'object' || value === null) return null
	const row = value as Record<string, unknown>
	if (typeof row.host_key !== 'string') return null
	if (typeof row.name !== 'string') return null
	if (typeof row.value !== 'string') return null
	if (typeof row.path !== 'string') return null
	const encryptedValue = asBytes(row.encrypted_value)
	if (encryptedValue === null) return null
	if (!row.value && encryptedValue.length === 0) return null
	// Chrome stores expiry as microseconds since 1601 — beyond
	// Number.MAX_SAFE_INTEGER, so the query casts it to TEXT. Parse via
	// BigInt; microsecond rounding is irrelevant for an expiry timestamp.
	let expiresUtc: number
	if (typeof row.expires_utc === 'string' && row.expires_utc.length > 0) {
		try {
			expiresUtc = Number(BigInt(row.expires_utc))
		} catch {
			expiresUtc = 0
		}
	} else {
		expiresUtc = toNumber(row.expires_utc, 0)
	}
	return {
		hostKey: row.host_key,
		name: row.name,
		value: row.value,
		encryptedValue,
		cookiePath: row.path,
		expiresUtc,
		isSecure: toNumber(row.is_secure, 0) === 1,
		isHttpOnly: toNumber(row.is_httponly, 0) === 1,
		sameSite: toNumber(row.samesite, -1),
	}
}

// DPAPI-unprotect a blob for the current Windows user via PowerShell, so no
// native modules are needed. Returns the raw unprotected bytes.
function dpapiUnprotect(blob: Buffer): Buffer {
	const b64 = blob.toString('base64')
	const script = `Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String('${b64}'); $u=[Security.Cryptography.ProtectedData]::Unprotect($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Convert]::ToBase64String($u)`
	const out = execFileSync(
		'powershell.exe',
		[
			'-NoProfile',
			'-NonInteractive',
			'-ExecutionPolicy',
			'Bypass',
			'-Command',
			script,
		],
		{encoding: 'utf8', windowsHide: true},
	)
	return Buffer.from(out.trim(), 'base64')
}

function decryptAesGcm(encrypted: Buffer, key: Buffer): string | null {
	try {
		const prefix = encrypted.subarray(0, 3).toString('ascii')
		if (prefix !== 'v10' && prefix !== 'v11') return null
		if (encrypted.length < 3 + 12 + 16) return null
		const nonce = encrypted.subarray(3, 15)
		const payload = encrypted.subarray(15)
		const ciphertext = payload.subarray(0, payload.length - 16)
		const tag = payload.subarray(payload.length - 16)
		const decipher = createDecipheriv('aes-256-gcm', key, nonce)
		decipher.setAuthTag(tag)
		return Buffer.concat([
			decipher.update(ciphertext),
			decipher.final(),
		]).toString('utf8')
	} catch {
		return null
	}
}

function mapSameSite(value: number): CookieSameSite {
	if (value === 0) return 'no_restriction'
	if (value === 1) return 'lax'
	if (value === 2) return 'strict'
	return 'unspecified'
}

async function setResolvedCookie(
	ses: Session,
	cookie: CookieToSet,
): Promise<string | null> {
	const host = cookie.domain.startsWith('.')
		? cookie.domain.slice(1)
		: cookie.domain
	try {
		await ses.cookies.set({
			url: `https://${host}/`,
			name: cookie.name,
			value: cookie.value,
			domain: cookie.domain,
			path: cookie.cookiePath || '/',
			secure: cookie.secure,
			httpOnly: cookie.httpOnly,
			expirationDate: cookie.expirationDate,
			sameSite: cookie.sameSite,
		})
		return null
	} catch (error: unknown) {
		return error instanceof Error ? error.message : 'Unknown set error'
	}
}

function mapEditorSameSite(value: unknown): CookieSameSite {
	if (typeof value !== 'string') return 'unspecified'
	const normalized = value.toLowerCase()
	if (
		normalized === 'no_restriction' ||
		normalized === 'none' ||
		normalized === 'no restriction'
	) {
		return 'no_restriction'
	}
	if (normalized === 'lax') return 'lax'
	if (normalized === 'strict') return 'strict'
	return 'unspecified'
}

function parseEditorJson(trimmed: string): CookieToSet[] {
	let parsed: unknown
	try {
		parsed = JSON.parse(trimmed)
	} catch {
		return []
	}
	if (!Array.isArray(parsed)) return []
	const out: CookieToSet[] = []
	for (const entry of parsed) {
		if (typeof entry !== 'object' || entry === null) continue
		const fields = entry as Record<string, unknown>
		if (typeof fields.name !== 'string' || fields.name.length === 0) continue
		if (typeof fields.value !== 'string') continue
		out.push({
			domain:
				typeof fields.domain === 'string' && fields.domain.length > 0
					? fields.domain
					: '.google.com',
			name: fields.name,
			value: fields.value,
			cookiePath:
				typeof fields.path === 'string' && fields.path.length > 0
					? fields.path
					: '/',
			secure: fields.secure === true,
			httpOnly: fields.httpOnly === true,
			expirationDate:
				typeof fields.expirationDate === 'number' &&
				Number.isFinite(fields.expirationDate)
					? fields.expirationDate
					: undefined,
			sameSite: mapEditorSameSite(fields.sameSite),
		})
	}
	return out
}

function parseHeaderString(trimmed: string): CookieToSet[] {
	const out: CookieToSet[] = []
	for (const part of trimmed.split(';')) {
		const separator = part.indexOf('=')
		if (separator <= 0) continue
		const name = part.slice(0, separator).trim()
		const value = part.slice(separator + 1).trim()
		if (!name || !value) continue
		// Skip stray attributes if a full Set-Cookie line was pasted.
		if (
			/^(expires|max-age|domain|path|samesite|secure|httponly)$/i.test(name)
		) {
			continue
		}
		out.push({
			domain: '.google.com',
			name,
			value,
			cookiePath: '/',
			secure: true,
			httpOnly: false,
			expirationDate: undefined,
			sameSite: 'unspecified',
		})
	}
	return out
}

// Accepts a Cookie-Editor JSON export or a pasted `name=value; …` header
// string and imports it into OctoDock's webview session.
export function importCookieText(
	text: string,
): Promise<CookieTextImportResult> {
	return (async (): Promise<CookieTextImportResult> => {
		const trimmed = text.trim()
		const cookies =
			trimmed.length === 0
				? []
				: trimmed.startsWith('[')
					? parseEditorJson(trimmed)
					: parseHeaderString(trimmed)
		if (cookies.length === 0) {
			return {
				ok: false,
				imported: 0,
				total: 0,
				error: 'No cookies found — paste a Cookie-Editor JSON export',
			}
		}
		const ses = session.fromPartition('persist:octodock')
		let imported = 0
		for (const cookie of cookies) {
			if (
				cookie.expirationDate !== undefined &&
				cookie.expirationDate <= Date.now() / 1000
			) {
				continue
			}
			const error = await setResolvedCookie(ses, cookie)
			if (error === null) imported += 1
		}
		if (imported === 0) {
			return {
				ok: false,
				imported: 0,
				total: cookies.length,
				error: 'No cookies could be set',
			}
		}
		return {ok: true, imported, total: cookies.length}
	})().catch((error: unknown) => {
		return {
			ok: false,
			imported: 0,
			total: 0,
			error: error instanceof Error ? error.message : 'Import failed',
		}
	})
}

function findChromeUserData(): string | null {
	const localAppData = process.env.LOCALAPPDATA
	if (!localAppData) return null
	const userData = path.join(localAppData, 'Google', 'Chrome', 'User Data')
	try {
		if (!fs.statSync(userData).isDirectory()) return null
	} catch {
		return null
	}
	return userData
}

function findCookiesDbs(
	userData: string,
): Array<{profile: string; dbPath: string}> {
	const found: Array<{profile: string; dbPath: string}> = []
	let entries: string[]
	try {
		entries = fs.readdirSync(userData)
	} catch {
		return found
	}
	for (const entry of entries) {
		if (entry !== 'Default' && !entry.startsWith('Profile ')) continue
		for (const candidate of ['Network/Cookies', 'Cookies']) {
			const dbPath = path.join(userData, entry, candidate)
			try {
				if (fs.statSync(dbPath).isFile()) {
					found.push({profile: entry, dbPath})
					break
				}
			} catch {
				// Try the next candidate.
			}
		}
	}
	return found
}

function loadAesKey(userData: string): Buffer {
	const raw = fs.readFileSync(path.join(userData, 'Local State'), 'utf8')
	const parsed = JSON.parse(raw) as {
		os_crypt?: {encrypted_key?: unknown}
	}
	const encryptedKey = parsed.os_crypt?.encrypted_key
	if (typeof encryptedKey !== 'string' || encryptedKey.length === 0) {
		throw new Error('Chrome encryption key not found in Local State')
	}
	const wrapped = Buffer.from(encryptedKey, 'base64')
	// "DPAPI" prefix, remainder is the DPAPI blob holding the AES key.
	return dpapiUnprotect(wrapped.subarray(5))
}

function openCookiesDb(dbPath: string): SqliteDatabase {
	const sqliteModule = require('node:sqlite') as {
		DatabaseSync?: new (
			dbPath: string,
			options?: {readOnly?: boolean; open?: boolean},
		) => SqliteDatabase
	}
	const DatabaseSync = sqliteModule.DatabaseSync
	if (typeof DatabaseSync !== 'function') {
		throw new Error('SQLite engine is unavailable in this runtime')
	}
	return new DatabaseSync(dbPath, {readOnly: true, open: true})
}

// Copies the logged-in Google session from desktop Chrome into OctoDock's
// webview partition, bypassing the accounts.google.com browser check.
export function importChromeGoogleCookies(): Promise<ChromeCookieImportResult> {
	return (async (): Promise<ChromeCookieImportResult> => {
		if (process.platform !== 'win32') {
			return {
				ok: false,
				imported: 0,
				total: 0,
				error: 'Chrome import is currently supported on Windows only',
			}
		}
		const userData = findChromeUserData()
		if (!userData) {
			return {
				ok: false,
				imported: 0,
				total: 0,
				error: 'Desktop Chrome profile not found',
			}
		}
		const dbCandidates = findCookiesDbs(userData)
		if (dbCandidates.length === 0) {
			return {
				ok: false,
				imported: 0,
				total: 0,
				error: 'Chrome cookie store not found',
			}
		}
		const key = loadAesKey(userData)
		const ses = session.fromPartition('persist:octodock')
		let imported = 0
		let total = 0
		let decryptFailed = 0
		let expiredSkipped = 0
		let setFailed = 0
		let firstSetError: string | null = null
		const checkedProfiles: string[] = []
		for (const {profile, dbPath} of dbCandidates) {
			checkedProfiles.push(profile)
			const tmpPath = path.join(
				os.tmpdir(),
				`octodock-chrome-cookies-${process.pid}-${profile.replace(/\W+/g, '_')}.db`,
			)
			fs.copyFileSync(dbPath, tmpPath)
			const db = openCookiesDb(tmpPath)
			try {
				const rows = db
					.prepare(
						'SELECT host_key, name, value, encrypted_value, path, CAST(expires_utc AS TEXT) AS expires_utc, is_secure, is_httponly, samesite FROM cookies WHERE host_key = ? OR host_key LIKE ?',
					)
					.all('.google.com', '%.google.com')
				total += rows.length
				for (const raw of rows) {
					const row = asCookieRow(raw)
					if (!row || !row.name) continue
					let value = row.value
					if (!value) {
						const decrypted = decryptAesGcm(row.encryptedValue, key)
						if (decrypted === null) {
							decryptFailed += 1
							continue
						}
						value = decrypted
					}
					if (!value) continue
					// Skip already-expired cookies (Chrome epoch: microseconds since 1601).
					let expirationDate: number | undefined
					if (row.expiresUtc > 0) {
						expirationDate = Math.floor(row.expiresUtc / 1000000) - 11644473600
						if (expirationDate <= Date.now() / 1000) {
							expiredSkipped += 1
							continue
						}
					}
					const error = await setResolvedCookie(ses, {
						domain: row.hostKey,
						name: row.name,
						value,
						cookiePath: row.cookiePath,
						secure: row.isSecure,
						httpOnly: row.isHttpOnly,
						expirationDate,
						sameSite: mapSameSite(row.sameSite),
					})
					if (error === null) {
						imported += 1
					} else {
						// A single rejected cookie must not abort the whole import,
						// but the first reason is recorded for diagnostics.
						setFailed += 1
						if (firstSetError === null) {
							firstSetError = error
						}
					}
				}
			} finally {
				try {
					db.close()
				} catch {
					// Ignore close errors; the temp copy is removed below regardless.
				}
				try {
					fs.rmSync(tmpPath, {force: true})
				} catch {
					// Best effort temp cleanup.
				}
			}
		}
		console.log(
			`[octodock] Chrome import: profiles [${checkedProfiles.join(', ')}], ${total} Google cookie(s) found, ${imported} imported (${decryptFailed} undecryptable, ${expiredSkipped} expired, ${setFailed} rejected${firstSetError ? `, first error: ${firstSetError}` : ''})`,
		)
		if (imported === 0) {
			return {
				ok: false,
				imported: 0,
				total,
				error:
					total === 0
						? `No Google cookies in Chrome profiles (${checkedProfiles.join(', ')}) — sign in to Google in Chrome first`
						: `Found ${total} Google cookie(s) but none usable (${decryptFailed} undecryptable, ${expiredSkipped} expired, ${setFailed} rejected${firstSetError ? `: ${firstSetError}` : ''})`,
			}
		}
		return {ok: true, imported, total}
	})().catch((error: unknown) => {
		return {
			ok: false,
			imported: 0,
			total: 0,
			error: error instanceof Error ? error.message : 'Import failed',
		}
	})
}
