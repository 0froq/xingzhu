import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildFont, toWoff2 } from '../packages/compiler/dist/index.js'
import { loadHeScheme } from '../packages/core/dist/he.js'

const root = resolve(import.meta.dirname, '..')
const cacheDir = resolve(root, '.cache/release-fonts')
const outDir = resolve(root, 'release-fonts')

const sources = [
  {
    id: 'XingzhuWenKai',
    name: '霞鹜文楷',
    file: 'LXGWWenKai-Regular.ttf',
    url: 'https://github.com/lxgw/LxgwWenKai/releases/latest/download/LXGWWenKai-Regular.ttf',
  },
  {
    id: 'XingzhuZhiSong',
    name: '霞鹜新致宋',
    file: 'SimZhiSong.ttf',
    url: 'https://github.com/lxgw/SimXiZhi/releases/latest/download/SimZhiSong.ttf',
  },
  {
    id: 'XingzhuXiHei',
    name: '霞鹜新晰黑',
    file: 'SimXiHei.ttf',
    url: 'https://github.com/lxgw/SimXiZhi/releases/latest/download/SimXiHei.ttf',
  },
]

const modes = [
  { suffix: 'Parts', mode: 'parts' },
  { suffix: 'Code', mode: 'code' },
]

async function ensureSource(source) {
  const path = resolve(cacheDir, source.file)
  if (!existsSync(path)) {
    mkdirSync(cacheDir, { recursive: true })
    const res = await fetch(source.url)
    if (!res.ok) throw new Error(`${source.name}: fetch ${source.url} failed: ${res.status}`)
    writeFileSync(path, new Uint8Array(await res.arrayBuffer()))
  }
  return path
}

const data = readFileSync(resolve(root, 'packages/core/data/ixdata.json'), 'utf8')
const scheme = loadHeScheme(data)
mkdirSync(outDir, { recursive: true })

for (const source of sources) {
  const path = await ensureSource(source)
  const base = new Uint8Array(readFileSync(path))
  for (const { suffix, mode } of modes) {
    const result = buildFont({
      base,
      scheme,
      mode,
      family: `${source.id} ${suffix}`.replace('Xingzhu', 'Xingzhu '),
      style: 'Regular',
      layout: { placement: 'above' },
    })
    const out = resolve(outDir, `${source.id}-${suffix}.ttf`)
    writeFileSync(out, result.buffer)
    const woff2 = await toWoff2(result.buffer)
    const woff2Out = resolve(outDir, `${source.id}-${suffix}.woff2`)
    writeFileSync(woff2Out, woff2)
    console.log(
      `${source.name} ${mode}: annotated=${result.annotated} skipped=${result.skipped} glyphs=${result.glyphCount} bytes=${result.buffer.byteLength} woff2=${woff2.byteLength} -> ${out}`,
    )
  }
}

writeFileSync(resolve(outDir, 'OFL.txt'), readFileSync(resolve(root, 'OFL.txt')))
const licenseRes = await fetch('https://raw.githubusercontent.com/lxgw/SimXiZhi/main/License.txt')
if (!licenseRes.ok) throw new Error(`fetch SimXiZhi license failed: ${licenseRes.status}`)
writeFileSync(resolve(outDir, 'IPA-Font-License-1.0.txt'), await licenseRes.text())
console.log('licenses written')
