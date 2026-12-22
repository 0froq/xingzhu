import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildFont } from '../packages/compiler/dist/index.js'
import { loadHeScheme } from '../packages/core/dist/he.js'

const root = resolve(import.meta.dirname, '..')
const cacheDir = resolve(root, '.cache/font-matrix')
const chars = [...'你好实事求是形鹤学习输入法']

const fonts = [
  {
    name: 'LXGW WenKai',
    file: 'LXGWWenKai-Regular.ttf',
    url: 'https://github.com/lxgw/LxgwWenKai/releases/latest/download/LXGWWenKai-Regular.ttf',
  },
  {
    name: 'Source Han Serif CN',
    file: 'SourceHanSerifCN-Regular.otf',
    url: 'https://github.com/adobe-fonts/source-han-serif/raw/release/SubsetOTF/CN/SourceHanSerifCN-Regular.otf',
  },
  {
    name: 'Source Han Sans CN',
    file: 'SourceHanSansCN-Regular.otf',
    url: 'https://github.com/adobe-fonts/source-han-sans/raw/release/SubsetOTF/CN/SourceHanSansCN-Regular.otf',
  },
  {
    name: 'Noto Sans SC Variable',
    file: 'NotoSansSC-VF.ttf',
    url: 'https://github.com/notofonts/noto-cjk/raw/main/Sans/Variable/TTF/Subset/NotoSansSC-VF.ttf',
    expectWarning: /可变字体/,
  },
]

async function ensureFont(font) {
  const path = resolve(cacheDir, font.file)
  if (!existsSync(path)) {
    mkdirSync(cacheDir, { recursive: true })
    const res = await fetch(font.url)
    if (!res.ok) throw new Error(`${font.name}: fetch ${font.url} failed: ${res.status}`)
    writeFileSync(path, new Uint8Array(await res.arrayBuffer()))
  }
  return path
}

const data = readFileSync(resolve(root, 'packages/core/data/ixdata.json'), 'utf8')
const scheme = loadHeScheme(data)
const failures = []

for (const font of fonts) {
  try {
    const path = await ensureFont(font)
    const base = new Uint8Array(readFileSync(path))
    const result = buildFont({
      base,
      scheme,
      chars,
      mode: 'parts',
      family: 'Xingzhu Matrix',
      subset: true,
      layout: { placement: 'above' },
    })
    if (result.annotated === 0) throw new Error('no glyphs annotated')
    if (result.buffer[0] !== 0 && result.buffer[0] !== 0x74) throw new Error('output is not a valid sfnt')
    if (font.expectWarning && !result.warnings.some(w => font.expectWarning.test(w))) {
      throw new Error(`expected warning ${font.expectWarning}, got ${JSON.stringify(result.warnings)}`)
    }
    console.log(
      `ok ${font.name}: annotated=${result.annotated} glyphs=${result.glyphCount} warnings=${JSON.stringify(result.warnings)}`,
    )
  } catch (error) {
    failures.push(`${font.name}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

if (failures.length) {
  console.error(`font matrix failed:\n${failures.join('\n')}`)
  process.exit(1)
}
