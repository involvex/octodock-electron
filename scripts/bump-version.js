import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgPath = path.join(__dirname, '..', 'package.json')

const bumpType = process.argv[2] ?? 'patch'

const validTypes = ['major', 'minor', 'patch']
if (!validTypes.includes(bumpType)) {
	console.error(`Usage: bump-version <${validTypes.join('|')}>`)
	process.exit(1)
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))
const current = pkg.version
const parts = current.split('.').map(Number)

switch (bumpType) {
	case 'major':
		parts[0]++
		parts[1] = 0
		parts[2] = 0
		break
	case 'minor':
		parts[1]++
		parts[2] = 0
		break
	case 'patch':
		parts[2]++
		break
}

const newVersion = parts.join('.')
pkg.version = newVersion
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf-8')

console.log(`Bumped ${bumpType}: ${current} → ${newVersion}`)
