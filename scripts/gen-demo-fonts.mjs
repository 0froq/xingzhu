import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { loadHeScheme, planAnnotation } from '../packages/core/dist/index.js'

const require = createRequire(new URL('../packages/compiler/package.json', import.meta.url))
const { createFont } = require('fonteditor-core')

const basePath = process.argv[2] || resolve(homedir(), 'Library/Fonts/LXGWWenKai-Regular.ttf')
const publicDir = resolve(import.meta.dirname, '../packages/app/public')
const baseBytes = new Uint8Array(readFileSync(basePath))

// Built-in base for the studio: LXGW WenKai subset with every 小鹤查形 char,
// its annotation tokens and ASCII, so the browser can build without an upload.
const scheme = loadHeScheme()
const unicodes = new Set()
for (let cp = 0x20; cp < 0x7f; cp++) unicodes.add(cp)
for (const [ch, info] of Object.entries(scheme.chars)) {
  unicodes.add(ch.codePointAt(0))
  const plan = planAnnotation(info, 'parts')
  for (const tok of [...plan.primary, ...plan.fallback]) {
    if ([...tok].length === 1) unicodes.add(tok.codePointAt(0))
  }
}

const baseFont = createFont(baseBytes.buffer.slice(baseBytes.byteOffset, baseBytes.byteOffset + baseBytes.byteLength), {
  type: 'ttf',
  hinting: false,
  compound2simple: true,
  subset: [...unicodes],
})
const baseOut = baseFont.write({ type: 'ttf', hinting: false })
writeFileSync(resolve(publicDir, 'builtin-wenkai.ttf'), Buffer.from(baseOut))
console.log(`builtin-wenkai.ttf: ${unicodes.size} codepoints, ${baseOut.byteLength ?? baseOut.length} bytes`)
