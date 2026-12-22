import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { planAnnotation, parseAuxScheme, schemeChars } from '../src/schemes'
import { loadHeScheme } from '../src/he'

describe('parseAuxScheme', () => {
  it('parses char=code lines and keeps the first duplicate', () => {
    const scheme = parseAuxScheme('你=rx\n好=ao\nbad\n=xx\n多=abc\n多=zzz\n')
    expect(Object.keys(scheme.chars)).toEqual(['你', '好', '多'])
    expect(scheme.chars['你']).toEqual({ code: 'rx', parts: [], decomposition: [] })
    expect(scheme.chars['好']?.code).toBe('ao')
    expect(scheme.chars['多']?.code).toBe('abc')
    expect(schemeChars(scheme)).toEqual(['你', '好', '多'])
  })

  it('ignores multi-character keys and empty codes', () => {
    const scheme = parseAuxScheme('你好=rx\n好=\n')
    expect(scheme.chars).toEqual({})
  })

  it('accepts component tokens separated by spaces', () => {
    const scheme = parseAuxScheme('你=亻 小\n')
    expect(planAnnotation(scheme.chars['你']!, 'parts')).toEqual({ primary: ['亻', '小'], fallback: [] })
  })
})

describe('planAnnotation', () => {
  const withParts = { code: 'rx', parts: ['亻', '小'], decomposition: [] }
  const invalidParts = { code: 'rx', parts: ['亻小'], decomposition: [] }

  it('uses parts first and falls back to code in parts mode', () => {
    expect(planAnnotation(withParts, 'parts')).toEqual({ primary: ['亻', '小'], fallback: ['r', 'x'] })
  })

  it('falls back to code when parts are not single characters', () => {
    expect(planAnnotation(invalidParts, 'parts')).toEqual({ primary: ['r', 'x'], fallback: [] })
  })

  it('uses code only in code mode', () => {
    expect(planAnnotation(withParts, 'code')).toEqual({ primary: ['r', 'x'], fallback: [] })
  })

  it('combines parts and code in both mode', () => {
    expect(planAnnotation(withParts, 'both')).toEqual({
      primary: ['亻', '小', 'r', 'x'],
      fallback: ['r', 'x'],
    })
  })
})

describe('loadHeScheme', () => {
  it('loads the official dataset and exposes parts for 形', () => {
    const raw = readFileSync(fileURLToPath(new URL('../data/ixdata.json', import.meta.url)), 'utf8')
    const scheme = loadHeScheme(raw)
    expect(scheme.chars['形']?.parts).toEqual(['开', '丿'])
    expect(scheme.chars['形']?.code).toBe('kp')
  })

  it('rejects invalid json', () => {
    expect(() => loadHeScheme('{')).toThrow(/无法解析小鹤查形数据/)
  })
})
