// Copies ../app_data/* into public/data/ so app_data/ stays the single source of truth.
// Runs automatically before `npm run dev` and `npm run build`.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const webDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(webDir, '..', 'app_data')
const dest = join(webDir, 'public', 'data')

if (!existsSync(src)) {
  console.error(`sync-data: source folder not found: ${src}`)
  process.exit(1)
}

// Start clean so files removed from app_data/ (e.g. the optional intervals file) don't linger.
rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })

const files = readdirSync(src).filter((f) => /\.(csv|json)$/i.test(f))
for (const f of files) cpSync(join(src, f), join(dest, f))
console.log(`sync-data: copied ${files.length} files from app_data/ to public/data/`)
