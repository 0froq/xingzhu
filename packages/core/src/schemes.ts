import type { AnnotationMode, AnnotationPlan, CharAnnotation, Scheme } from './types'

/** Parse a `字=码` text file (e.g. 墨奇码, 鹤形野鹤, custom aux map). */
export function parseAuxScheme(text: string, id = 'aux'): Scheme {
  const chars: Record<string, CharAnnotation> = {}
  for (const line of text.split(/\r?\n/)) {
    const at = line.indexOf('=')
    if (at <= 0) continue
    const ch = line.slice(0, at)
    const code = line.slice(at + 1).trim()
    if ([...ch].length !== 1 || !code) continue
    if (!chars[ch]) {
      chars[ch] = { code, parts: [], decomposition: [] }
    }
  }
  return { id, name: '自定义辅助码', chars }
}

function isSingleToken(token: string): boolean {
  return [...token].length === 1
}

function codeTokens(info: CharAnnotation): string[] {
  return [...info.code.replace(/\s+/g, '')]
}

/** Decide which tokens a character prefers and which fallback it uses. */
export function planAnnotation(info: CharAnnotation, mode: AnnotationMode): AnnotationPlan {
  const code = codeTokens(info)
  const validParts = info.parts.length > 0 && info.parts.every(isSingleToken)
  if (mode === 'code') {
    return { primary: code, fallback: [] }
  }
  if (mode === 'parts') {
    return validParts
      ? { primary: info.parts, fallback: code }
      : { primary: code, fallback: [] }
  }
  // both
  return validParts
    ? { primary: [...info.parts, ...code], fallback: code }
    : { primary: code, fallback: [] }
}

export function schemeChars(scheme: Scheme): string[] {
  return Object.keys(scheme.chars)
}
