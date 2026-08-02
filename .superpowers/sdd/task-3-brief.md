## Task 3: Set Up ESLint with Flat Config

**Files:**

- Create: `eslint.config.js`
- Modify: `package.json` — Add devDependencies and lint scripts

**Dependencies to install:**

- `eslint` (>= 9.0.0)
- `@eslint/js`
- `typescript-eslint`
- `globals`
- `eslint-config-prettier`

- [ ] **Step 1: Install ESLint dependencies**

```powershell
bun add -D eslint @eslint/js typescript-eslint globals eslint-config-prettier
```

- [ ] **Step 2: Create eslint.config.js**

Create `eslint.config.js` in the project root:

```js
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
```

- [ ] **Step 3: Add lint scripts to package.json**

In `package.json`, add to the `scripts` section:

```json
{
	"scripts": {
		"prebuild": "bun run format",
		"build": "tsc && vite build && electron-builder",
		"dev": "tsc && vite build && vite",
		"format": "prettier . --write",
		"lint": "eslint .",
		"lint:fix": "eslint . --fix",
		"preview": "vite preview",
		"typecheck": "tsc --noEmit"
	}
}
```

- [ ] **Step 4: Run lint to verify configuration works**

```powershell
bun run lint
```

Fix any initial linting errors that are auto-fixable:

```powershell
bun run lint:fix
```

- [ ] **Step 5: Run format to ensure Prettier compatibility**

```powershell
bun run format
```

- [ ] **Step 6: Run typecheck to verify no type errors**

```powershell
bun run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add eslint.config.js package.json bun.lock
git commit -m "chore: add ESLint 9 flat config with typescript-eslint and prettier"
```

---

## Task 4: Final Verification
