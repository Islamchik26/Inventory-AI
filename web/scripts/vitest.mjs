// Runs Vitest from the real-cased project path.
// On Windows a shell can hand Node a lowercase drive letter (c:\ vs C:\). Vitest then loads two copies of
// itself and every test fails with "failed to find the current suite". Normalizing the path avoids that.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const webDir = realpathSync.native(join(dirname(fileURLToPath(import.meta.url)), '..'))
const bin = realpathSync.native(join(webDir, 'node_modules', 'vitest', 'vitest.mjs'))
const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd: webDir, stdio: 'inherit' })
process.exit(result.status ?? 1)
