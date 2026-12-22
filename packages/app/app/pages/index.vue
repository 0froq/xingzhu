<script setup lang="ts">
import { Alert, Badge, Button, Checkbox, FileUpload, ScrollSelect, Select, Slider, TextInput } from '@froq/ui'
import { ABOVE_LAYOUT, DEFAULT_LAYOUT, parseAuxScheme } from '@froq/xingzhu-core'
import type { AnnotationMode, AnnotationPlacement, Scheme } from '@froq/xingzhu-core'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()

interface BuiltFont {
  url: string
  fileName: string
  size: string
  woff2Url: string
  woff2FileName: string
  woff2Size: string
  family: string
  annotated: number
  skipped: number
  glyphCount: number
  warnings: string[]
  baseScale: number
  placement: AnnotationPlacement
}

const scheme = ref<'he' | 'aux'>('he')
const mode = ref<AnnotationMode>('parts')
const family = ref('')
const subset = ref(true)

const placement = ref<AnnotationPlacement>('inside')
const baseScale = ref(DEFAULT_LAYOUT.baseScale)
const annScale = ref(DEFAULT_LAYOUT.annScale)
const annY = ref(DEFAULT_LAYOUT.annY)

const baseFile = ref<File | null>(null)
const baseBytes = ref<Uint8Array | null>(null)
const auxFile = ref<File | null>(null)
const auxText = ref('')
const auxCount = ref(0)
const baseResetKey = ref(0)
const auxResetKey = ref(0)

const DEMO_SMALL_FAMILY = '"Xingzhu Demo", "LXGW WenKai", "Kaiti SC", serif'
const BUILTIN_BASE_FAMILY = '"LXGW WenKai", "Kaiti SC", serif'

const sampleText = ref('你好 事实 鹤形 首末 学习 输入法')
const previewFamily = ref(DEMO_SMALL_FAMILY)
const basePreviewFamily = ref(BUILTIN_BASE_FAMILY)
const COMPARE_SIZE = 44
let basePreviewFace: FontFace | null = null
let generatedPreviewFace: FontFace | null = null
const builtinBaseBytes = ref<Uint8Array | null>(null)
let builtinBasePromise: Promise<Uint8Array> | null = null
let heDataPromise: Promise<string> | null = null
const busy = ref(false)
const error = ref('')
const result = ref<BuiltFont | null>(null)
let autoTimer: ReturnType<typeof setTimeout> | undefined
let rebuildQueued = false

const schemeOptions = computed(() => [
  { value: 'he', label: t('studio.scheme.he') },
  { value: 'aux', label: t('studio.scheme.aux') },
])

const placementOptions = computed(() => [
  { value: 'inside', label: t('studio.placement.inside') },
  { value: 'above', label: t('studio.placement.above') },
])

const modeOptions = computed(() => [
  { value: 'parts', label: t('studio.mode.parts') },
  { value: 'code', label: t('studio.mode.code') },
  { value: 'both', label: t('studio.mode.both') },
])

const otherLocale = computed(() => locale.value === 'zh' ? 'en' : 'zh')
const canonicalPath = computed(() => localePath('/'))

const localeOptions = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: 'English' },
]
const localePending = ref(false)
const selectedLocale = computed({
  get: () => locale.value,
  set: async (code: string) => {
    if (code === locale.value) return
    localePending.value = true
    try {
      await navigateTo(switchLocalePath(code as 'zh' | 'en'))
    } finally {
      localePending.value = false
    }
  },
})

useHead(() => ({
  htmlAttrs: { lang: locale.value === 'zh' ? 'zh-CN' : 'en' },
  title: t('meta.title'),
  meta: [
    { name: 'description', content: t('meta.description') },
    { property: 'og:url', content: `https://xingzhu.froq.me${canonicalPath.value}` },
    { property: 'og:title', content: t('meta.title') },
    { property: 'og:description', content: t('meta.description') },
    { property: 'og:locale', content: locale.value === 'zh' ? 'zh_CN' : 'en_US' },
    { name: 'twitter:title', content: t('meta.title') },
    { name: 'twitter:description', content: t('meta.description') },
  ],
  link: [
    { rel: 'canonical', href: `https://xingzhu.froq.me${canonicalPath.value}` },
    { rel: 'alternate', hreflang: 'zh-CN', href: 'https://xingzhu.froq.me/' },
    { rel: 'alternate', hreflang: 'en', href: 'https://xingzhu.froq.me/en' },
  ],
}))

const words = computed(() => sampleText.value.trim().split(/\s+/).filter(Boolean).slice(0, 8))
const bigText = computed(() => sampleText.value.trim() || '你好 事实 鹤形')
const compareText = computed(() => bigText.value)
const DEMO_EXTRA_CHARS = new Set([...'‑∼⺍ㄟ一丨丶丷丿乛习事于亻你入冫刂厶口基大女好子字学宀实小开形木末根氵法纟给自艮车输首鸟鹤'])
const demoMissing = computed(() => {
  if (result.value) return []
  const missing = new Set<string>()
  for (const ch of bigText.value) {
    const cp = ch.codePointAt(0)!
    if (ch.trim() && !(cp >= 0x20 && cp <= 0x7e) && !DEMO_EXTRA_CHARS.has(ch)) missing.add(ch)
  }
  return [...missing]
})
const previewScale = computed(() => result.value?.baseScale ?? DEFAULT_LAYOUT.baseScale)
const previewPlacement = computed(() => result.value?.placement ?? 'inside')
const sliderDefaults = computed(() => {
  const preset = placement.value === 'above' ? ABOVE_LAYOUT : DEFAULT_LAYOUT
  return { baseScale: preset.baseScale, annScale: preset.annScale, annY: preset.annY }
})

function resetSlider(key: 'baseScale' | 'annScale' | 'annY') {
  if (busy.value) return
  const value = sliderDefaults.value[key]
  if (key === 'baseScale') baseScale.value = value
  else if (key === 'annScale') annScale.value = value
  else annY.value = value
}

async function loadBuiltinBase(): Promise<Uint8Array> {
  if (builtinBaseBytes.value) return builtinBaseBytes.value
  if (!builtinBasePromise) {
    builtinBasePromise = fetch('/builtin-wenkai.ttf')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const bytes = new Uint8Array(await res.arrayBuffer())
        builtinBaseBytes.value = bytes
        return bytes
      })
      .catch((err) => {
        builtinBasePromise = null
        throw err
      })
  }
  return builtinBasePromise
}

function loadHeData(): Promise<string> {
  if (!heDataPromise) {
    heDataPromise = fetch('/ixdata.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.text()
      })
      .catch((err) => {
        heDataPromise = null
        throw err
      })
  }
  return heDataPromise
}

watch(demoMissing, (missing) => {
  if (missing.length) scheduleAuto(0)
}, { immediate: true })

watch(scheme, (value) => {
  if (value === 'aux') mode.value = 'code'
})

watch(placement, (value) => {
  const preset = value === 'above' ? ABOVE_LAYOUT : DEFAULT_LAYOUT
  baseScale.value = preset.baseScale
  annScale.value = preset.annScale
  annY.value = preset.annY
})

watch(scheme, (value) => {
  if (value !== 'aux') {
    auxFile.value = null
    auxText.value = ''
    auxCount.value = 0
  }
})

function scheduleAuto(delay = 250) {
  if (autoTimer) clearTimeout(autoTimer)
  autoTimer = setTimeout(() => {
    autoTimer = undefined
    void generate(true)
  }, delay)
}

watch(
  [scheme, mode, family, subset, placement, baseScale, annScale, annY, auxText],
  () => scheduleAuto(),
)

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function resetBasePreview() {
  if (basePreviewFace && typeof document !== 'undefined') document.fonts.delete(basePreviewFace)
  basePreviewFace = null
  basePreviewFamily.value = BUILTIN_BASE_FAMILY
}

function resetGeneratedPreview() {
  if (generatedPreviewFace && typeof document !== 'undefined') document.fonts.delete(generatedPreviewFace)
  generatedPreviewFace = null
}

async function registerBasePreview(bytes: Uint8Array) {
  if (typeof document === 'undefined') return
  resetBasePreview()
  try {
    const family = `Xingzhu Base Preview ${Date.now()}`
    const face = new FontFace(family, bytes.slice().buffer)
    await face.load()
    document.fonts.add(face)
    basePreviewFace = face
    basePreviewFamily.value = `"${family}", "LXGW WenKai", "Kaiti SC", serif`
  } catch {
    // The comparison falls back to the built-in LXGW WenKai.
  }
}

async function onBaseChange(files: File[]) {
  if (busy.value) return
  error.value = ''
  if (result.value?.url) URL.revokeObjectURL(result.value.url)
  if (result.value?.woff2Url) URL.revokeObjectURL(result.value.woff2Url)
  result.value = null
  baseFile.value = files[0] ?? null
  baseBytes.value = null
  resetGeneratedPreview()
  resetBasePreview()
  if (!baseFile.value) {
    scheduleAuto(0)
    return
  }
  if (baseFile.value.size > 80 * 1024 * 1024) {
    error.value = t('studio.errors.tooLarge')
    baseFile.value = null
    return
  }
  const name = baseFile.value.name.toLowerCase()
  if (!name.endsWith('.ttf') && !name.endsWith('.otf')) {
    error.value = t('studio.errors.unsupported')
    baseFile.value = null
    return
  }
  try {
    baseBytes.value = new Uint8Array(await baseFile.value.arrayBuffer())
    previewFamily.value = DEMO_SMALL_FAMILY
    await registerBasePreview(baseBytes.value)
    scheduleAuto(0)
  } catch (err) {
    error.value = t('studio.errors.readFont', { message: errorMessage(err) })
  }
}

async function onAuxChange(files: File[]) {
  if (busy.value) return
  error.value = ''
  auxFile.value = files[0] ?? null
  auxText.value = ''
  auxCount.value = 0
  if (!auxFile.value) return
  try {
    const text = await auxFile.value.text()
    auxText.value = text
    auxCount.value = Object.keys(parseAuxScheme(text).chars).length
    scheduleAuto(0)
  } catch (err) {
    error.value = t('studio.errors.readAux', { message: errorMessage(err) })
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function safeBaseName(name: string): string {
  return `${name.replace(/[^A-Za-z0-9]+/g, '') || 'Xingzhu'}-Regular`
}

async function generate(auto = false) {
  if (autoTimer) {
    clearTimeout(autoTimer)
    autoTimer = undefined
  }
  if (busy.value) {
    if (auto) rebuildQueued = true
    return
  }
  error.value = ''
  if (baseFile.value && !baseBytes.value) return

  let schemeData: Scheme
  if (scheme.value === 'he') {
    try {
      const { loadHeScheme } = await import('@froq/xingzhu-core/he')
      schemeData = loadHeScheme(await loadHeData())
    } catch (err) {
      error.value = t('studio.errors.loadHe', { message: errorMessage(err) })
      return
    }
  } else {
    if (!auxText.value.trim()) {
      error.value = t('studio.errors.auxNeeded')
      return
    }
    schemeData = parseAuxScheme(auxText.value)
    if (!Object.keys(schemeData.chars).length) {
      error.value = t('studio.errors.auxEmpty')
      return
    }
  }

  const buildMode = scheme.value === 'aux' ? 'code' : mode.value
  const buildFamily = family.value.trim() || undefined
  const buildSubset = subset.value
  const buildPlacement = placement.value
  const buildScale = baseScale.value
  const buildAnnScale = annScale.value
  const buildAnnY = annY.value

  busy.value = true
  rebuildQueued = false
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 30))
  try {
    let buildBase = baseBytes.value
    if (!buildBase) {
      try {
        buildBase = await loadBuiltinBase()
      } catch (err) {
        error.value = t('studio.errors.loadBase', { message: errorMessage(err) })
        return
      }
    }
    const { buildFont, toWoff2 } = await import('@froq/xingzhu-compiler')
    const res = buildFont({
      base: buildBase,
      scheme: schemeData,
      mode: buildMode,
      family: buildFamily,
      subset: buildSubset,
      layout: {
        baseScale: buildScale,
        baseShift: buildPlacement === 'above' ? 0 : DEFAULT_LAYOUT.baseShift,
        annScale: buildAnnScale,
        annY: buildAnnY,
        gap: DEFAULT_LAYOUT.gap,
        placement: buildPlacement,
      },
    })
    const copy = new Uint8Array(res.buffer)
    const blob = new Blob([copy.buffer], { type: 'font/ttf' })
    const url = URL.createObjectURL(blob)
    const woff2Bytes = await toWoff2(copy, '/woff2.wasm')
    const woff2Copy = new Uint8Array(woff2Bytes)
    const woff2Blob = new Blob([woff2Copy.buffer], { type: 'font/woff2' })
    const woff2Url = URL.createObjectURL(woff2Blob)
    if (result.value?.url) URL.revokeObjectURL(result.value.url)
    if (result.value?.woff2Url) URL.revokeObjectURL(result.value.woff2Url)

    if (typeof document !== 'undefined') {
      resetGeneratedPreview()
      const previewAlias = `Xingzhu Preview ${Date.now()}`
      const face = new FontFace(previewAlias, copy.buffer)
      await face.load()
      document.fonts.add(face)
      generatedPreviewFace = face
      previewFamily.value = `"${previewAlias}", "${res.family}", "Xingzhu Demo", "LXGW WenKai", "Kaiti SC", serif`
    }

    const baseName = safeBaseName(res.family)
    result.value = {
      url,
      fileName: `${baseName}.ttf`,
      size: formatBytes(copy.byteLength),
      woff2Url,
      woff2FileName: `${baseName}.woff2`,
      woff2Size: formatBytes(woff2Bytes.byteLength),
      family: res.family,
      annotated: res.annotated,
      skipped: res.skipped,
      glyphCount: res.glyphCount,
      warnings: res.warnings,
      baseScale: buildScale,
      placement: buildPlacement,
    }
  } catch (err) {
    error.value = t('studio.errors.build', { message: errorMessage(err) })
  } finally {
    busy.value = false
    if (rebuildQueued) {
      rebuildQueued = false
      scheduleAuto(50)
    }
  }
}

onBeforeUnmount(() => {
  if (autoTimer) clearTimeout(autoTimer)
  if (result.value?.url) URL.revokeObjectURL(result.value.url)
  if (result.value?.woff2Url) URL.revokeObjectURL(result.value.woff2Url)
  resetGeneratedPreview()
  resetBasePreview()
})
</script>

<template>
  <main class="page">
    <header class="topbar">
      <a class="brand" href="#">
        <picture class="brand-icon">
          <source media="(prefers-color-scheme: dark)" srcset="/icon-dark.svg">
          <img src="/icon-light.svg" alt="" width="30" height="30">
        </picture>
        <span class="brand-name">{{ $t('brand') }}</span>
      </a>
      <nav class="topnav" aria-label="Links">
        <a href="https://github.com/0froq/xingzhu" target="_blank" rel="noopener">{{ $t('nav.github') }}</a>
        <a href="https://www.flypy.cc/" target="_blank" rel="noopener">{{ $t('nav.flypy') }}</a>
        <a href="#how">{{ $t('nav.how') }}</a>
        <ScrollSelect
          v-model="selectedLocale"
          class="locale-select"
          :label="$t('nav.language')"
          hide-label
          :options="localeOptions"
          :pending="localePending"
        />
      </nav>
    </header>

    <section class="hero">
      <div>
        <h1 v-html="$t('hero.title')"></h1>
      </div>
      <p class="hero-copy" v-html="$t('hero.copy')"></p>
    </section>

    <section class="studio" :aria-label="$t('studio.aria')">
      <div class="studio-controls" :class="{ 'is-busy': busy }">
        <p class="section-label">{{ $t('studio.fontSection') }}</p>

        <div class="control-stack">
          <FileUpload
            :label="$t('studio.base.label')"
            :choose-text="$t('studio.base.choose')"
            :hint="$t('studio.base.hint')"
            :clear-label="$t('studio.base.clear')"
            :reset-key="baseResetKey"
            :disabled="busy"
            accept=".ttf,.otf,font/ttf,font/otf"
            @change="onBaseChange"
          />

          <Select v-model="scheme" :label="$t('studio.scheme.label')" :options="schemeOptions" :disabled="busy" />
          <Select v-if="scheme === 'he'" v-model="mode" :label="$t('studio.mode.label')" :options="modeOptions" :disabled="busy" />

          <template v-if="scheme === 'aux'">
            <FileUpload
              :label="$t('studio.aux.label')"
              :choose-text="$t('studio.aux.choose')"
              :hint="$t('studio.aux.hint')"
              :clear-label="$t('studio.aux.clear')"
              :reset-key="auxResetKey"
              :disabled="busy"
              accept=".txt,text/plain"
              @change="onAuxChange"
            />
            <p v-if="auxCount" class="studio-note">{{ $t('studio.aux.count', { count: auxCount }) }}</p>
          </template>

          <TextInput
            v-model="family"
            :label="$t('studio.family.label')"
            :placeholder="$t('studio.family.placeholder')"
            :disabled="busy"
          />
        </div>

        <p class="section-label">{{ $t('studio.layoutSection') }}</p>

        <div class="control-stack">
          <Select v-model="placement" :label="$t('studio.placement.label')" :options="placementOptions" :disabled="busy" />
          <div class="slider-field">
            <Slider v-model="baseScale" :label="$t('studio.baseScale')" :min="0.5" :max="1.1" :step="0.01" :disabled="busy" />
            <button
              type="button"
              class="slider-reset"
              :disabled="busy || baseScale === sliderDefaults.baseScale"
              @click="resetSlider('baseScale')"
            >{{ $t('studio.reset') }}</button>
          </div>
          <div class="slider-field">
            <Slider v-model="annScale" :label="$t('studio.annScale')" :min="0.16" :max="0.55" :step="0.01" :disabled="busy" />
            <button
              type="button"
              class="slider-reset"
              :disabled="busy || annScale === sliderDefaults.annScale"
              @click="resetSlider('annScale')"
            >{{ $t('studio.reset') }}</button>
          </div>
          <div class="slider-field">
            <Slider v-model="annY" :label="$t('studio.annY')" :min="0.42" :max="1.2" :step="0.01" :disabled="busy" />
            <button
              type="button"
              class="slider-reset"
              :disabled="busy || annY === sliderDefaults.annY"
              @click="resetSlider('annY')"
            >{{ $t('studio.reset') }}</button>
          </div>
          <Checkbox v-model="subset" :label="$t('studio.subset.label')" :disabled="busy" />
          <p class="studio-note">
            {{ $t('studio.subset.hint') }}
          </p>
        </div>

        <div class="actions">
          <a
            v-if="result"
            class="download-link"
            :href="result.url"
            :download="result.fileName"
            :title="result.fileName"
          >
            {{ $t('studio.downloadTtf') }} <span>{{ result.size }}</span>
          </a>
          <a
            v-if="result"
            class="download-link"
            :href="result.woff2Url"
            :download="result.woff2FileName"
            :title="result.woff2FileName"
          >
            {{ $t('studio.downloadWoff2') }} <span>{{ result.woff2Size }}</span>
          </a>
          <Button :disabled="busy" @click="generate()">
            {{ busy ? $t('studio.action.busy') : result ? $t('studio.action.again') : $t('studio.action.build') }}
          </Button>
        </div>

        <Alert v-if="error" :title="$t('studio.errorTitle')" announcement="assertive">{{ error }}</Alert>

        <p v-if="result" class="studio-note">
          {{ $t('studio.result.summary', { annotated: result.annotated, skipped: result.skipped, glyphCount: result.glyphCount }) }}
          {{ $t('studio.result.base', { base: baseFile ? baseFile.name : $t('studio.result.builtin') }) }}
        </p>
        <p v-else class="studio-note">
          {{ $t('studio.result.idle') }}
        </p>
        <p v-if="result?.warnings.length" class="studio-note studio-warning">
          {{ result.warnings.join(' ') }}
        </p>
        <pre v-if="result" class="terminal font-snippet">@font-face {
  font-family: "{{ result.family }}";
  src: url("{{ result.woff2FileName }}") format("woff2");
}</pre>
      </div>

      <div class="studio-preview" :class="{ 'is-busy': busy }">
        <div v-if="busy" class="playground-busy" role="status" aria-live="polite">
          <span class="processing-spinner" aria-hidden="true" />
          <span>{{ $t('preview.busy') }}</span>
        </div>

        <div class="preview-head">
          <p class="section-label">{{ $t('preview.label') }}</p>
          <span class="preview-name">{{ $t('preview.meta', { family: result ? result.family : 'Xingzhu Demo' }) }}</span>
        </div>

        <label class="sample-input">
          <span class="sample-input-head">
            <span>{{ $t('preview.sample') }}</span>
            <em>{{ $t('preview.live') }}</em>
          </span>
          <input v-model="sampleText" maxlength="60" :placeholder="$t('preview.placeholder')">
        </label>

        <div class="preview-stage" :class="{ 'is-above': previewPlacement === 'above' }" :aria-busy="busy">
          <p class="big-specimen" :style="{ fontFamily: previewFamily }">{{ bigText }}</p>
          <div class="candidate-panel" :style="{ fontFamily: previewFamily }">
            <span v-for="(word, index) in words" :key="word + index" class="candidate-item" :class="{ 'is-active': index === 0 }">
              <span class="candidate-label">{{ index + 1 }}.</span>{{ word }}
            </span>
          </div>

          <div class="size-compare">
            <div class="size-compare-head">
              <p class="section-label">{{ $t('preview.compareLabel') }}</p>
              <span class="preview-name">{{ $t('preview.compareMeta', { size: COMPARE_SIZE, scale: Math.round(previewScale * 100) }) }}</span>
            </div>
            <div class="size-compare-row" :style="{ fontFamily: basePreviewFamily }">
              <span class="size-compare-tag">{{ $t('preview.baseTag') }}</span>
              <span class="size-compare-text">{{ compareText }}</span>
            </div>
            <div class="size-compare-row" :style="{ fontFamily: previewFamily }">
              <span class="size-compare-tag">{{ $t('preview.annTag') }}</span>
              <span class="size-compare-text">{{ compareText }}</span>
            </div>
            <p class="size-compare-note">
              <template v-if="previewPlacement === 'above'">
                {{ $t('preview.aboveNote') }}
              </template>
              <template v-else>
                {{ $t('preview.insideNote', { scale: Math.round(previewScale * 100) }) }}
              </template>
            </p>
          </div>
        </div>

        <div v-if="result" class="preview-head">
          <Badge>{{ result.annotated }} chars</Badge>
        </div>
      </div>
    </section>

    <section id="how" class="below">
      <div>
        <h2>{{ $t('how.plain.title') }}</h2>
        <p v-html="$t('how.plain.body')"></p>
      </div>
      <div>
        <h2>{{ $t('how.glyph.title') }}</h2>
        <p v-html="$t('how.glyph.body')"></p>
      </div>
      <div>
        <h2>{{ $t('how.scheme.title') }}</h2>
        <p v-html="$t('how.scheme.body')"></p>
      </div>
      <div>
        <h2>{{ $t('how.rime.title') }}</h2>
        <p v-html="$t('how.rime.body')"></p>
      </div>
    </section>

    <section id="cli" class="below" style="padding-top: 8px">
      <div>
        <h2>{{ $t('cli.title') }}</h2>
        <p>{{ $t('cli.body') }}</p>
      </div>
      <div style="grid-column: span 3">
        <pre class="terminal">npx @froq/xingzhu build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --mode parts --placement above \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset</pre>
      </div>
    </section>

    <footer class="footer">
      <span v-html="$t('footer.line1')"></span>
      <span v-html="$t('footer.line2')"></span>
    </footer>
  </main>
</template>
