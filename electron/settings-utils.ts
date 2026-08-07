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
