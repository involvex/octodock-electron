import prettier from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'
import globals from 'globals'
import js from '@eslint/js'

export default tseslint.config(
	// Global ignores
	{
		ignores: [
			'dist/**',
			'dist-electron/**',
			'release/**',
			'node_modules/**',
			'*.config.js',
			'*.config.mjs',
		],
	},

	// Base recommended rules
	js.configs.recommended,

	// TypeScript recommended rules
	...tseslint.configs.recommended,

	// Project-specific configuration
	{
		files: ['**/*.{ts,tsx,js,jsx}'],
		languageOptions: {
			ecmaVersion: 2020,
			sourceType: 'module',
			globals: {
				...globals.browser,
				...globals.node,
			},
			parserOptions: {
				ecmaVersion: 'latest',
			},
		},
		rules: {
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
			],
			'@typescript-eslint/no-explicit-any': 'warn',
			'no-console': ['warn', {allow: ['warn', 'error', 'log']}],
		},
	},

	// Prettier compatibility (must be last to override other formatting rules)
	prettier,
)
