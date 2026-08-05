export function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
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
