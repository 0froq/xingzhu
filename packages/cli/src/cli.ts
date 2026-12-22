import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildFont, buildWoff2 } from '@froq/xingzhu-compiler'
import { ABOVE_LAYOUT, DEFAULT_LAYOUT, parseAuxScheme } from '@froq/xingzhu-core'
import { loadHeScheme } from '@froq/xingzhu-core/he'
import type { AnnotationMode, AnnotationPlacement, Scheme } from '@froq/xingzhu-core'

const HELP = `Usage: xingzhu build --base <font.ttf> --out <out.ttf> [options]
       xingzhu fetch-data [--out ixdata.json]

Options:
  --scheme he|aux            he: 小鹤查形数据, aux: char=code 码表 (default: he)
  --data <ixdata.json>       ixdata.json for --scheme he, download with fetch-data
  --aux-file <file>          char=内容 map for --scheme aux, e.g. 你=rx or 你=亻 小
  --mode parts|code|both     annotation content (default: parts)
  --family <name>            output font family (default: Xingzhu <BaseFamily>)
  --style <name>             output style (default: Regular)
  --chars <chars>            annotate only these chars (debug)
  --subset                   keep only annotated chars, tokens and ASCII
  --base-scale <n>           base glyph scale (default ${DEFAULT_LAYOUT.baseScale})
  --base-shift <n>           base glyph vertical shift in em (default ${DEFAULT_LAYOUT.baseShift})
  --ann-scale <n>            annotation scale (default ${DEFAULT_LAYOUT.annScale})
  --ann-y <n>                annotation baseline in em (default ${DEFAULT_LAYOUT.annY})
  --gap <n>                  gap between annotation tokens in em (default ${DEFAULT_LAYOUT.gap})
  --placement inside|above   inside shrinks the base glyph; above keeps it and raises metrics (default: inside)
  --format ttf|woff2         output format (default: ttf)
`

function num(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback
  const n = Number(value)
  if (!Number.isFinite(n)) throw new Error(`invalid number: ${value}`)
  return n
}

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      base: { type: 'string' },
      out: { type: 'string' },
      scheme: { type: 'string', default: 'he' },
      data: { type: 'string' },
      'aux-file': { type: 'string' },
      mode: { type: 'string', default: 'parts' },
      family: { type: 'string' },
      style: { type: 'string', default: 'Regular' },
      chars: { type: 'string' },
      subset: { type: 'boolean', default: false },
      'base-scale': { type: 'string' },
      'base-shift': { type: 'string' },
      'ann-scale': { type: 'string' },
      'ann-y': { type: 'string' },
      gap: { type: 'string' },
      placement: { type: 'string' },
      format: { type: 'string', default: 'ttf' },
      help: { type: 'boolean', short: 'h' },
    },
  })

  const command = positionals[0]
  if (values.help || command === 'help' || !command) {
    process.stdout.write(HELP)
    return
  }
  if (command !== 'build' && command !== 'fetch-data') throw new Error(`unknown command: ${command}`)

  if (command === 'fetch-data') {
    const out = resolve(values.out ?? 'ixdata.json')
    const url = 'https://www.flypy.cc/ix/ixdata.json'
    const res = await fetch(url)
    if (!res.ok) throw new Error(`fetch ${url} failed: ${res.status}`)
    const text = await res.text()
    try {
      JSON.parse(text)
    } catch {
      throw new Error(`invalid data from ${url}`)
    }
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, text)
    process.stdout.write(`saved ${out}\n`)
    return
  }

  if (!values.base || !values.out) throw new Error('--base and --out are required')
  let scheme: Scheme
  if (values.scheme === 'he') {
    if (!values.data) throw new Error('--data <ixdata.json> is required for --scheme he, run `xingzhu fetch-data` first')
    scheme = loadHeScheme(readFileSync(resolve(values.data), 'utf8'))
  } else if (values.scheme === 'aux') {
    if (!values['aux-file']) throw new Error('--aux-file is required for --scheme aux')
    scheme = parseAuxScheme(readFileSync(resolve(values['aux-file']), 'utf8'))
  } else {
    throw new Error(`unknown scheme: ${values.scheme}`)
  }

  const base = new Uint8Array(readFileSync(resolve(values.base)))
  const out = resolve(values.out)
  const preset = values.placement === 'above' ? ABOVE_LAYOUT : DEFAULT_LAYOUT
  const format = values.format ?? 'ttf'
  if (format !== 'ttf' && format !== 'woff2') throw new Error(`unknown format: ${format}`)
  const options = {
    base,
    scheme,
    mode: (values.mode as AnnotationMode) ?? 'parts',
    family: values.family,
    style: values.style,
    chars: values.chars ? [...values.chars] : undefined,
    subset: values.subset,
    layout: {
      baseScale: num(values['base-scale'], preset.baseScale),
      baseShift: num(values['base-shift'], preset.baseShift),
      annScale: num(values['ann-scale'], preset.annScale),
      annY: num(values['ann-y'], preset.annY),
      gap: num(values.gap, preset.gap),
      placement: (values.placement as AnnotationPlacement) ?? DEFAULT_LAYOUT.placement,
    },
  }
  const result = format === 'woff2' ? await buildWoff2(options) : buildFont(options)
  for (const warning of result.warnings) process.stderr.write(`warning: ${warning}\n`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, result.buffer)
  process.stdout.write(`annotated ${result.annotated} chars, skipped ${result.skipped}, family=${JSON.stringify(result.family)}, out=${out}\n`)
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
