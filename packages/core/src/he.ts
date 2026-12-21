import type { CharAnnotation, Scheme } from './types'
import rawIx from '../data/ixdata.json' with { type: 'json' }

interface IxEntry {
  1?: string
  2?: string
  3?: string
  4?: string
}

let heCache: Scheme | undefined

/** Official 小鹤音形 查形 data (8409 chars): code, 首末字根, 拆分, 拼音. */
export function loadHeScheme(): Scheme {
  if (heCache) return heCache
  const chars: Record<string, CharAnnotation> = {}
  for (const [ch, entry] of Object.entries(rawIx as Record<string, IxEntry>)) {
    const full = entry[1] ?? ''
    chars[ch] = {
      code: full.length >= 4 ? full.slice(2, 4) : '',
      parts: (entry[2] ?? '').split(/\s+/).filter(Boolean),
      decomposition: (entry[3] ?? '').split(/\s+/).filter(Boolean),
    }
  }
  heCache = { id: 'he', name: '鹤形（小鹤官方查形）', chars }
  return heCache
}
