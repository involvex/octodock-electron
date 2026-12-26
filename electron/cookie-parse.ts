export type CookieSameSite = 'unspecified' | 'no_restriction' | 'lax' | 'strict'

export interface CookieToSet {
	domain: string
	name: string
	value: string
	cookiePath: string
	secure: boolean
	httpOnly: boolean
	expirationDate: number | undefined
	sameSite: CookieSameSite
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

export function parseEditorJson(trimmed: string): CookieToSet[] {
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

export function parseHeaderString(trimmed: string): CookieToSet[] {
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

export function parseCookieText(text: string): CookieToSet[] {
	const trimmed = text.trim()
	if (trimmed.length === 0) return []
	return trimmed.startsWith('[')
		? parseEditorJson(trimmed)
		: parseHeaderString(trimmed)
}
