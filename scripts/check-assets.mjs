import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

const expected = [
  'image/scenes/street-closed.webp', 'image/scenes/street-open.webp',
  'image/scenes/interior-counter.webp', 'image/scenes/kitchen.webp',
  'image/scenes/packing.webp', 'image/scenes/pano-interior.webp',
  'image/mascot/walk.webp', 'image/mascot/actions.webp', 'brand/logo.svg',
]

async function inspect(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  for (const entry of entries) {
    const path = join(directory, entry.name)
    try {
      if (entry.isDirectory()) await inspect(path)
      else if (entry.isFile() && (await stat(path)).size > 1_500_000) {
        console.warn(`[assets] Above 1.5 MB: ${path}`)
      }
    } catch (error) {
      console.warn(`[assets] Could not inspect ${path}: ${error.message}`)
    }
  }
}

try {
  for (const file of expected) {
    const path = join('public', file)
    try {
      if (!(await stat(path)).isFile()) console.warn(`[assets] Missing optional asset: ${path}`)
    } catch {
      console.warn(`[assets] Missing optional asset: ${path}`)
    }
  }
  await inspect('public')
} catch (error) {
  console.warn(`[assets] ${error.message}`)
}
