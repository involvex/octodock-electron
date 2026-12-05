import electron from 'vite-plugin-electron/simple'
import {defineConfig} from 'vite'
import path from 'node:path'

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [
		electron({
			main: {
				entry: 'electron/main.ts',
				vite: {
					build: {
						rollupOptions: {
							external: ['electron-updater'],
						},
					},
				},
			},
			preload: {
				input: path.join(__dirname, 'electron/preload.ts'),
			},
			renderer: process.env.NODE_ENV === 'test' ? undefined : {},
		}),
	],
})
