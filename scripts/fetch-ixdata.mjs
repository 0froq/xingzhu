import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const URL = 'https://www.flypy.cc/ix/ixdata.json'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = resolve(root, 'packages/core/data/ixdata.json')
const appOut = resolve(root, 'packages/app/public/ixdata.json')
const res = await fetch(URL)
if (!res.ok) throw new Error(`fetch ${URL} failed: ${res.status}`)
const text = await res.text()
const data = JSON.parse(text)
await mkdir(dirname(out), { recursive: true })
await writeFile(out, text)
await mkdir(dirname(appOut), { recursive: true })
await writeFile(appOut, text)
console.log(`wrote ${out} and ${appOut}: ${Object.keys(data).length} chars`)
