import { createFont, woff2 } from 'fonteditor-core'
import type { TTF } from 'fonteditor-core'
import { ABOVE_LAYOUT, DEFAULT_LAYOUT, planAnnotation } from '@froq/xingzhu-core'
import type { AnnotationMode, AnnotationPlacement, LayoutOptions, Scheme } from '@froq/xingzhu-core'

export interface BuildOptions {
  /** Base font bytes: TTF (OTF is read and written back as TTF by fonteditor-core). */
  base: ArrayBuffer | Uint8Array
  baseType?: 'ttf' | 'otf' | 'woff'
  scheme: Scheme
  mode?: AnnotationMode
  family?: string
  style?: string
  layout?: Partial<LayoutOptions>
  /** Restrict annotation to these characters (useful for previews). */
  chars?: string[]
  /** Keep only annotated chars, their token chars and ASCII. */
  subset?: boolean
}

export interface BuildResult {
  buffer: Uint8Array
  family: string
  annotated: number
  skipped: number
  glyphCount: number
  warnings: string[]
}

interface GlyphSnapshot {
  contours: TTF.Contour[]
  advanceWidth: number
}

interface FontName {
  fontFamily?: string
  fontSubFamily?: string
  uniqueSubFamily?: string
  fullName?: string
  postScriptName?: string
  [key: string]: unknown
}

function detectType(bytes: Uint8Array): 'ttf' | 'otf' | 'woff' {
  const tag = String.fromCharCode(...bytes.subarray(0, 4))
  if (tag === 'OTTO') return 'otf'
  if (tag === 'wOFF') return 'woff'
  return 'ttf'
}

const KEPT_TABLES = new Set(['OS/2', 'cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post'])

function readSfntTables(bytes: Uint8Array): string[] {
  if (bytes.length < 12) return []
  const tag = String.fromCharCode(...bytes.subarray(0, 4))
  const isSfnt = tag === 'OTTO' || tag === 'true' || tag === 'typ1'
    || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0)
  if (!isSfnt) return []
  const numTables = (bytes[4]! << 8) | bytes[5]!
  const tags: string[] = []
  for (let i = 0; i < numTables; i++) {
    const offset = 12 + i * 16
    if (offset + 4 > bytes.length) break
    tags.push(String.fromCharCode(...bytes.subarray(offset, offset + 4)))
  }
  return tags
}

function collectWarnings(bytes: Uint8Array): string[] {
  const tables = readSfntTables(bytes)
  if (!tables.length) return []
  const warnings: string[] = []
  if (tables.includes('fvar')) {
    warnings.push('输入字体是可变字体（包含 fvar 表），当前编译器只支持静态字体，会按默认实例处理。')
  }
  if (tables.includes('CFF ') || tables.includes('CFF2')) {
    warnings.push('OTF/CFF 字体会转换为 TTF 输出。')
  }
  const dropped = tables.filter(table => !KEPT_TABLES.has(table) && table !== 'CFF ' && table !== 'CFF2' && table !== 'DSIG')
  if (dropped.length) {
    warnings.push(`输入字体包含当前编译器不会保留的表：${dropped.join('、')}。`)
  }
  return warnings
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

function cloneContours(contours: TTF.Contour[] | undefined): TTF.Contour[] {
  return (contours ?? []).map(c => c.map(p => ({ x: p.x, y: p.y, onCurve: Boolean(p.onCurve) })))
}

function sanitizePS(family: string, style: string): string {
  const fam = family.replace(/[^A-Za-z0-9]/g, '') || 'Xingzhu'
  const st = style.replace(/[^A-Za-z0-9]/g, '') || 'Regular'
  return `${fam}-${st}`
}

function baseFamilyOf(name: FontName): string {
  return name.fontFamily || 'Font'
}

function transformContours(contours: TTF.Contour[], scale: number, dx: number, dy: number): TTF.Contour[] {
  return contours.map(c => c.map(p => ({
    x: Math.round(p.x * scale + dx),
    y: Math.round(p.y * scale + dy),
    onCurve: Boolean(p.onCurve),
  })))
}

export function buildFont(options: BuildOptions): BuildResult {
  const mode = options.mode ?? 'parts'
  const placement: AnnotationPlacement = options.layout?.placement ?? DEFAULT_LAYOUT.placement ?? 'inside'
  const layout: LayoutOptions = {
    ...(placement === 'above' ? ABOVE_LAYOUT : DEFAULT_LAYOUT),
    ...options.layout,
  }
  const baseBytes = options.base instanceof Uint8Array ? options.base : new Uint8Array(options.base)
  const type = options.baseType ?? detectType(baseBytes)
  const warnings = collectWarnings(baseBytes)

  const targetChars = options.chars?.length
    ? options.chars.filter(ch => [...ch].length === 1)
    : Object.keys(options.scheme.chars)

  let subsetUnicodes: number[] | undefined
  if (options.subset) {
    const set = new Set<number>()
    for (let cp = 0x20; cp < 0x7F; cp++) set.add(cp)
    for (const ch of targetChars) {
      const info = options.scheme.chars[ch]
      if (!info) continue
      set.add(ch.codePointAt(0)!)
      const plan = planAnnotation(info, mode)
      for (const tok of [...plan.primary, ...plan.fallback]) {
        const cp = tok.codePointAt(0)
        if (cp !== undefined && [...tok].length === 1) set.add(cp)
      }
    }
    subsetUnicodes = [...set]
  }

  const font = createFont(toArrayBuffer(baseBytes), {
    type,
    hinting: false,
    compound2simple: true,
    subset: subsetUnicodes,
  })
  const ttf = font.get()
  const upm = ((ttf.head as unknown as { unitsPerEm?: number; unitsPerE?: number }).unitsPerEm
    ?? (ttf.head as unknown as { unitsPerE: number }).unitsPerE) || 1000

  const byUnicode = new Map<number, TTF.Glyph>()
  for (const glyph of ttf.glyf) {
    for (const cp of glyph.unicode ?? []) byUnicode.set(cp, glyph)
  }

  // Snapshot original outlines before mutating any glyph: annotation tokens are
  // characters from the same font and must not pick up annotations recursively.
  const snapshots = new Map<number, GlyphSnapshot>()
  const snap = (cp: number): void => {
    if (snapshots.has(cp)) return
    const glyph = byUnicode.get(cp)
    if (glyph) snapshots.set(cp, { contours: cloneContours(glyph.contours), advanceWidth: glyph.advanceWidth })
  }

  const plans = new Map<string, ReturnType<typeof planAnnotation>>()
  for (const ch of targetChars) {
    const info = options.scheme.chars[ch]
    if (!info) continue
    const cp = ch.codePointAt(0)!
    snap(cp)
    const plan = planAnnotation(info, mode)
    plans.set(ch, plan)
    for (const tok of [...plan.primary, ...plan.fallback]) {
      if ([...tok].length === 1) snap(tok.codePointAt(0)!)
    }
  }

  const resolveTokens = (ch: string): string[] => {
    const plan = plans.get(ch)
    if (!plan) return []
    for (const list of [plan.primary, plan.fallback]) {
      if (list.length && list.every(tok => [...tok].length === 1 && byUnicode.has(tok.codePointAt(0)!))) {
        return list
      }
    }
    return []
  }

  let annotated = 0
  let skipped = 0
  let maxAnnotatedY = -Infinity
  for (const ch of targetChars) {
    if (!plans.has(ch)) continue
    const cp = ch.codePointAt(0)!
    const glyph = byUnicode.get(cp)
    const source = snapshots.get(cp)
    if (!glyph || !source) {
      skipped++
      continue
    }
    const tokens = resolveTokens(ch)
    if (!tokens.length) {
      skipped++
      continue
    }
    const adv = source.advanceWidth
    const s = layout.baseScale
    const dx = (adv - adv * s) / 2
    let contours = transformContours(source.contours, s, dx, layout.baseShift * upm)

    const annScale = tokens.length > 2 ? layout.annScale * 2 / tokens.length : layout.annScale
    const gaps = layout.gap * upm
    const widths = tokens.map(tok => (snapshots.get(tok.codePointAt(0)!)?.advanceWidth ?? upm) * annScale)
    const total = widths.reduce((a, b) => a + b, 0) + gaps * (tokens.length - 1)
    let x = (adv - total) / 2
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!
      const snapTok = snapshots.get(tok.codePointAt(0)!)!
      contours = contours.concat(transformContours(snapTok.contours, annScale, x, layout.annY * upm))
      x += widths[i]! + gaps
    }

    const xs = contours.flat().map(p => p.x)
    const ys = contours.flat().map(p => p.y)
    glyph.contours = contours
    glyph.xMin = Math.min(...xs)
    glyph.xMax = Math.max(...xs)
    glyph.yMin = Math.min(...ys)
    glyph.yMax = Math.max(...ys)
    glyph.leftSideBearing = glyph.xMin
    maxAnnotatedY = Math.max(maxAnnotatedY, glyph.yMax)
    annotated++
  }

  if (placement === 'above' && annotated > 0) {
    const requiredAscent = Math.ceil(maxAnnotatedY + upm * 0.01)
    if (requiredAscent > ttf.hhea.ascent) ttf.hhea.ascent = requiredAscent
    const os2 = ttf['OS/2']
    if (os2) {
      if (requiredAscent > os2.usWinAscent) os2.usWinAscent = requiredAscent
      if (os2.fsSelection & 0x80) os2.sTypoAscender = Math.max(os2.sTypoAscender, requiredAscent)
    }
    if (requiredAscent > ttf.head.yMax) ttf.head.yMax = requiredAscent
  }

  const name = ttf.name as unknown as FontName
  const family = options.family || `Xingzhu ${baseFamilyOf(name)}`
  const style = options.style || 'Regular'
  const fullName = style === 'Regular' ? family : `${family} ${style}`
  name.fontFamily = family
  name.fontSubFamily = style
  name.fullName = fullName
  name.postScriptName = sanitizePS(family, style)
  name.uniqueSubFamily = `${family};xingzhu`

  // fonteditor-core writes TTF bytes for both TTF and converted OTF input.
  const output = font.write({ type: 'ttf', hinting: false }) as unknown
  const bytes = output instanceof Uint8Array ? output : new Uint8Array(output as ArrayBuffer)
  return { buffer: bytes, family, annotated, skipped, glyphCount: ttf.glyf.length, warnings }
}

/** Convert TTF bytes to WOFF2. In the browser, pass the public URL of woff2.wasm. */
export async function toWoff2(ttf: Uint8Array, wasmUrl?: string): Promise<Uint8Array> {
  await woff2.init(wasmUrl)
  return woff2.encode(toArrayBuffer(ttf))
}

/** Build an annotated font and encode it as WOFF2. */
export async function buildWoff2(options: BuildOptions, wasmUrl?: string): Promise<BuildResult> {
  const result = buildFont(options)
  return { ...result, buffer: await toWoff2(result.buffer, wasmUrl) }
}
