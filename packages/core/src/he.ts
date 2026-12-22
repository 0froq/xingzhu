import type { CharAnnotation, Scheme } from './types'

interface IxEntry {
  1?: string
  2?: string
  3?: string
  4?: string
}

export type HeData = string | Record<string, IxEntry>

function parseData(data: HeData): Record<string, IxEntry> {
  if (typeof data !== 'string') return data
  try {
    const parsed: unknown = JSON.parse(data)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('数据必须是 JSON 对象')
    }
    return parsed as Record<string, IxEntry>
  } catch (error) {
    throw new Error(`无法解析小鹤查形数据：${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Build the 小鹤查形 scheme from user-supplied ixdata.json content (string or parsed object). */
export function loadHeScheme(data: HeData): Scheme {
  const parsed = parseData(data)
  const chars: Record<string, CharAnnotation> = {}
  for (const [ch, entry] of Object.entries(parsed)) {
    const full = entry[1] ?? ''
    chars[ch] = {
      code: full.length >= 4 ? full.slice(2, 4) : '',
      parts: (entry[2] ?? '').split(/\s+/).filter(Boolean),
      decomposition: (entry[3] ?? '').split(/\s+/).filter(Boolean),
    }
  }
  return { id: 'he', name: '鹤形（小鹤官方查形）', chars }
}
