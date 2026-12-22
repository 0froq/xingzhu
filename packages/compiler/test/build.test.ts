import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createFont } from 'fonteditor-core'
import { describe, expect, it } from 'vitest'
import { buildFont, buildWoff2 } from '../src/index'
import type { Scheme } from '@froq/xingzhu-core'

const fixture = readFileSync(fileURLToPath(new URL('./fixtures/mini.ttf', import.meta.url)))

const scheme: Scheme = {
  id: 'test',
  name: 'test',
  chars: {
    你: { code: 'rx', parts: ['亻', '小'], decomposition: [] },
    好: { code: 'ao', parts: ['女', '子'], decomposition: [] },
  },
}

function parseFont(bytes: Uint8Array) {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  return createFont(buffer, { type: 'ttf', hinting: false }).get() as any
}

function unicodeSet(font: any): Set<number> {
  const set = new Set<number>()
  for (const glyph of font.glyf) {
    for (const cp of glyph.unicode ?? []) set.add(cp)
  }
  return set
}

function glyphFor(font: any, ch: string): any {
  return font.glyf.find((glyph: any) => glyph.unicode?.includes(ch.codePointAt(0)!))
}

describe('buildFont', () => {
  it('builds an annotated TTF and keeps metrics in inside mode', () => {
    const base = parseFont(new Uint8Array(fixture))
    const result = buildFont({ base: fixture, scheme, mode: 'parts', family: 'Test Xingzhu' })

    expect(result.family).toBe('Test Xingzhu')
    expect(result.annotated).toBe(2)
    expect(result.skipped).toBe(0)
    expect(result.warnings).toEqual([])
    expect(result.glyphCount).toBe(base.glyf.length)

    const out = parseFont(result.buffer)
    expect(out.hhea.ascent).toBe(base.hhea.ascent)
    expect(out.name.fontFamily).toBe('Test Xingzhu')

    const unicodes = unicodeSet(out)
    expect(unicodes.has('你'.codePointAt(0)!)).toBe(true)
    expect(unicodes.has('A'.codePointAt(0)!)).toBe(true)

    const baseGlyph = glyphFor(base, '你')
    const outGlyph = glyphFor(out, '你')
    expect(outGlyph.yMax).toBeGreaterThan(baseGlyph.yMax)
  })

  it('raises vertical metrics in above mode', () => {
    const base = parseFont(new Uint8Array(fixture))
    const result = buildFont({
      base: fixture,
      scheme,
      mode: 'parts',
      family: 'Test Above',
      layout: { placement: 'above' },
    })
    const out = parseFont(result.buffer)

    expect(out.hhea.ascent).toBeGreaterThan(base.hhea.ascent)
    expect(out['OS/2'].usWinAscent).toBeGreaterThanOrEqual(out.hhea.ascent)
    expect(out.head.yMax).toBeGreaterThan(base.head.yMax)
  })

  it('drops unused glyphs with subset', () => {
    const result = buildFont({
      base: fixture,
      scheme: { id: 'one', name: 'one', chars: { 你: scheme.chars['你']! } },
      mode: 'parts',
      family: 'Test Subset',
      subset: true,
    })
    const out = parseFont(result.buffer)
    const unicodes = unicodeSet(out)

    expect(result.glyphCount).toBeLessThan(parseFont(new Uint8Array(fixture)).glyf.length)
    expect(unicodes.has('你'.codePointAt(0)!)).toBe(true)
    expect(unicodes.has('亻'.codePointAt(0)!)).toBe(true)
    expect(unicodes.has('小'.codePointAt(0)!)).toBe(true)
    expect(unicodes.has('好'.codePointAt(0)!)).toBe(false)
    expect(unicodes.has('A'.codePointAt(0)!)).toBe(true)
  })

  it('skips characters missing from the base font', () => {
    const result = buildFont({
      base: fixture,
      scheme: { id: 'missing', name: 'missing', chars: { 龘: { code: 'aa', parts: [], decomposition: [] } } },
      mode: 'code',
    })
    expect(result.annotated).toBe(0)
    expect(result.skipped).toBe(1)
  })

  it('encodes the built font as WOFF2', async () => {
    const result = await buildWoff2({ base: fixture, scheme, mode: 'parts', family: 'Test Woff2' })
    expect(result.annotated).toBe(2)
    expect(String.fromCharCode(...result.buffer.subarray(0, 4))).toBe('wOF2')
  })
})
