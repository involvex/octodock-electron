export function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}

export function getFaviconUrl(pageUrl: string): string {
	try {
		const url = new URL(pageUrl)
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
		return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url.hostname)}&sz=32`
	} catch {
		return ''
	}
}

export function looksLikeUrl(input: string): boolean {
	const trimmed = input.trim()
	if (!trimmed || /\s/.test(trimmed)) return false
	if (/^https?:\/\//i.test(trimmed)) return true
	if (/^localhost(:\d+)?(\/|$)/i.test(trimmed)) return true
	return /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(trimmed)
}

export function debounce<Args extends unknown[]>(
	fn: (...args: Args) => void,
	delay: number,
): (...args: Args) => void {
	let timer: ReturnType<typeof setTimeout>
	return (...args: Args) => {
		clearTimeout(timer)
		timer = setTimeout(() => fn(...args), delay)
	}
}
