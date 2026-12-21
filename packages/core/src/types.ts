export interface CharAnnotation {
  /** Auxiliary code shown in `code` mode (for 鹤形, two letters). */
  code: string
  /** First/last component tokens (for `parts` mode), e.g. ["亻", "小"]. */
  parts: string[]
  /** Full ordered split, kept for future annotation modes. */
  decomposition: string[]
}

export interface Scheme {
  id: string
  name: string
  chars: Record<string, CharAnnotation>
}

export type AnnotationMode = 'parts' | 'code' | 'both'

export interface AnnotationPlan {
  /** Tokens to draw first when every token has a glyph in the base font. */
  primary: string[]
  /** Fallback tokens (usually the auxiliary code letters). */
  fallback: string[]
}

export interface LayoutOptions {
  baseScale: number
  baseShift: number
  annScale: number
  annY: number
  gap: number
}

export const DEFAULT_LAYOUT: LayoutOptions = {
  baseScale: 0.70,
  baseShift: -0.02,
  annScale: 0.34,
  annY: 0.62,
  gap: 0.03,
}
