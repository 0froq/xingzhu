<script setup lang="ts">
import { Alert, Badge, Button, Checkbox, FileUpload, Select, Slider, TextInput } from '@froq/ui'
import { ABOVE_LAYOUT, DEFAULT_LAYOUT, parseAuxScheme } from '@froq/xingzhu-core'
import type { AnnotationMode, AnnotationPlacement, Scheme } from '@froq/xingzhu-core'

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

const schemeOptions = [
  { value: 'he', label: '小鹤查形（内置 8409 字）' },
  { value: 'aux', label: '自定义码表' },
]

const placementOptions = [
  { value: 'inside', label: '字形内（缩小原字，行高不变）' },
  { value: 'above', label: '字形上方（原字不缩小，行高变高）' },
]

const modeOptions = computed(() => {
  if (scheme.value === 'aux') return [{ value: 'code', label: '辅助码' }]
  return [
    { value: 'parts', label: '首末字根' },
    { value: 'code', label: '辅助码' },
    { value: 'both', label: '首末字根和辅助码' },
  ]
})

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
    error.value = '基底字体超过 80MB，请换一个更小的字体文件。'
    baseFile.value = null
    return
  }
  const name = baseFile.value.name.toLowerCase()
  if (!name.endsWith('.ttf') && !name.endsWith('.otf')) {
    error.value = '目前支持 .ttf 和 .otf 字体文件。'
    baseFile.value = null
    return
  }
  try {
    baseBytes.value = new Uint8Array(await baseFile.value.arrayBuffer())
    previewFamily.value = DEMO_SMALL_FAMILY
    await registerBasePreview(baseBytes.value)
    scheduleAuto(0)
  } catch (err) {
    error.value = `读取字体失败：${errorMessage(err)}`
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
    error.value = `读取码表失败：${errorMessage(err)}`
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
      error.value = `加载小鹤查形数据失败：${errorMessage(err)}`
      return
    }
  } else {
    if (!auxText.value.trim()) {
      error.value = '自定义码表需要一个 字=码 的文本文件。'
      return
    }
    schemeData = parseAuxScheme(auxText.value)
    if (!Object.keys(schemeData.chars).length) {
      error.value = '码表里没有解析到有效的 字=码 行。'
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
        error.value = `加载内置 LXGW WenKai 失败：${errorMessage(err)}`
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
    error.value = `生成失败：${errorMessage(err)}`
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
        <span class="brand-name">形注</span>
      </a>
      <nav class="topnav" aria-label="Links">
        <a href="https://github.com/0froq/xingzhu" target="_blank" rel="noopener">GitHub</a>
        <a href="https://www.flypy.cc/" target="_blank" rel="noopener">小鹤音形</a>
        <a href="#how">原理</a>
      </nav>
    </header>

    <section class="hero">
      <div>
        <h1>给字<em>形</em><br><span class="hero-indent">加<em>注</em>。</span></h1>
      </div>
      <p class="hero-copy">
        形注把形码直接画进字体里：候选字上方自己带着<strong>首末字根</strong>或<strong>辅助码</strong>。
        文本仍是纯字符，复制、搜索都不变，Rime 候选窗只要换一个 <code>font_face</code> 就能显示。
      </p>
    </section>

    <section class="studio" aria-label="字体生成器">
      <div class="studio-controls" :class="{ 'is-busy': busy }">
        <p class="section-label">字体与码表</p>

        <div class="control-stack">
          <FileUpload
            label="基础字体"
            choose-text="选择字体文件"
            hint="支持 TTF 和 OTF，只在本机读取"
            clear-label="移除基础字体"
            :reset-key="baseResetKey"
            :disabled="busy"
            accept=".ttf,.otf,font/ttf,font/otf"
            @change="onBaseChange"
          />

          <Select v-model="scheme" label="标注方案" :options="schemeOptions" :disabled="busy" />
          <Select v-model="mode" label="标注内容" :options="modeOptions" :disabled="busy || scheme === 'aux'" />

          <template v-if="scheme === 'aux'">
            <FileUpload
              label="码表文件"
              choose-text="选择码表文件"
              hint="每行一个 字=码，例如 你=rx"
              clear-label="移除码表"
              :reset-key="auxResetKey"
              :disabled="busy"
              accept=".txt,text/plain"
              @change="onAuxChange"
            />
            <p v-if="auxCount" class="studio-note">已读取 {{ auxCount }} 个字。</p>
          </template>

          <TextInput
            v-model="family"
            label="字体名称"
            placeholder="留空时使用 Xingzhu <基础字体名>"
            :disabled="busy"
          />
        </div>

        <p class="section-label">标注布局</p>

        <div class="control-stack">
          <Select v-model="placement" label="标注位置" :options="placementOptions" :disabled="busy" />
          <div class="slider-field">
            <Slider v-model="baseScale" label="原字缩放" :min="0.5" :max="1.1" :step="0.01" :disabled="busy" />
            <button
              type="button"
              class="slider-reset"
              :disabled="busy || baseScale === sliderDefaults.baseScale"
              @click="resetSlider('baseScale')"
            >重置</button>
          </div>
          <div class="slider-field">
            <Slider v-model="annScale" label="标注缩放" :min="0.16" :max="0.55" :step="0.01" :disabled="busy" />
            <button
              type="button"
              class="slider-reset"
              :disabled="busy || annScale === sliderDefaults.annScale"
              @click="resetSlider('annScale')"
            >重置</button>
          </div>
          <div class="slider-field">
            <Slider v-model="annY" label="标注高度" :min="0.42" :max="1.2" :step="0.01" :disabled="busy" />
            <button
              type="button"
              class="slider-reset"
              :disabled="busy || annY === sliderDefaults.annY"
              @click="resetSlider('annY')"
            >重置</button>
          </div>
          <Checkbox v-model="subset" label="只保留标注字、注记字根和 ASCII" :disabled="busy" />
          <p class="studio-note">
            勾选后会移除其余字形，文件更小。未标注的字会显示为空，配置字体时把基础字体设为后备字体即可正常显示。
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
            下载 TTF <span>{{ result.size }}</span>
          </a>
          <a
            v-if="result"
            class="download-link"
            :href="result.woff2Url"
            :download="result.woff2FileName"
            :title="result.woff2FileName"
          >
            下载 WOFF2 <span>{{ result.woff2Size }}</span>
          </a>
          <Button :disabled="busy" @click="generate()">
            {{ busy ? '处理中…' : result ? '重新生成' : '生成学习字体' }}
          </Button>
        </div>

        <Alert v-if="error" title="出错了" announcement="assertive">{{ error }}</Alert>

        <p v-if="result" class="studio-note">
          已标注 {{ result.annotated }} 字，跳过 {{ result.skipped }} 字，输出字形 {{ result.glyphCount }} 个。
          基础字体：{{ baseFile ? baseFile.name : '内置 LXGW WenKai' }}
        </p>
        <p v-else class="studio-note">
          未选择字体时使用内置 LXGW WenKai。修改选项或预览文字后会自动重新生成。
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
          <span>正在生成字体…</span>
        </div>

        <div class="preview-head">
          <p class="section-label">候选窗预览</p>
          <span class="preview-name">{{ result ? result.family : 'Xingzhu Demo' }} · 20pt / 44pt</span>
        </div>

        <label class="sample-input">
          <span class="sample-input-head">
            <span>预览文字</span>
            <em>输入即预览</em>
          </span>
          <input v-model="sampleText" maxlength="60" placeholder="输入几个词，用空格分隔">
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
              <p class="section-label">同字号大小对比</p>
              <span class="preview-name">同为 {{ COMPARE_SIZE }}px · 原字缩放 {{ Math.round(previewScale * 100) }}%</span>
            </div>
            <div class="size-compare-row" :style="{ fontFamily: basePreviewFamily }">
              <span class="size-compare-tag">原基底</span>
              <span class="size-compare-text">{{ compareText }}</span>
            </div>
            <div class="size-compare-row" :style="{ fontFamily: previewFamily }">
              <span class="size-compare-tag">形注</span>
              <span class="size-compare-text">{{ compareText }}</span>
            </div>
            <p class="size-compare-note">
              <template v-if="previewPlacement === 'above'">
                两行使用相同 font-size。形注保留原字轮廓，注记画在 em box 上方并抬高字体上沿，行高会变成约 1.55em。
              </template>
              <template v-else>
                两行使用相同 font-size。形注里的原字轮廓按 {{ Math.round(previewScale * 100) }}% 绘制，空出的上方用来放注记。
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
        <h2>纯文本保留</h2>
        <p>
          注记画进字体的替代轮廓里，Unicode 字符串不变。复制出来还是「你好」，搜索、选择、Rime 词库都不受影响。
        </p>
      </div>
      <div>
        <h2>只改字形</h2>
        <p>
          基于基础字体副本生成新家族，保留原来的 cmap 和字宽。注记可以收在 em box 内，也可以放到 em box 上方并抬高字体上升部。
        </p>
      </div>
      <div>
        <h2>可换方案</h2>
        <p>
          内置小鹤官方查形数据（8409 字），也支持任意 <code>字=码</code> 码表。形部、辅助码、两者混排都能选。
        </p>
      </div>
      <div>
        <h2>装到 Rime</h2>
        <p>
          下载并安装字体后，在 Rime 前端配置里把 <code>font_face</code> 设为该字体名，后备字体写基础字体，例如 <code>Xingzhu WenKai, LXGW WenKai</code>。
        </p>
      </div>
    </section>

    <section id="cli" class="below" style="padding-top: 8px">
      <div>
        <h2>命令行也能用</h2>
        <p>生成器同样提供 CLI，适合放进脚本或批量构建。</p>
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
      <span>
        形注 · 由 <a href="https://github.com/0froq" target="_blank" rel="noopener">froQ</a> 维护 ·
        <a href="https://github.com/0froq/xingzhu/blob/main/LICENSE" target="_blank" rel="noopener">MIT</a> 许可
      </span>
      <span>
        内置 LXGW WenKai 及生成的形注字体遵循 SIL OFL 1.1 许可 ·
        <a href="https://www.flypy.cc/ix" target="_blank" rel="noopener">小鹤音形查形</a>数据仅作学习用途 ·
        参考 <a href="https://github.com/antfu/furifont" target="_blank" rel="noopener">Furifont</a> 的字体注记思路
      </span>
    </footer>
  </main>
</template>
