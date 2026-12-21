<script setup lang="ts">
import { Alert, Badge, Button, FileUpload, Select, Slider, TextInput } from '@froq/ui'
import { DEFAULT_LAYOUT, loadHeScheme, parseAuxScheme } from '@xingzhu/core'
import type { AnnotationMode, Scheme } from '@xingzhu/core'

interface BuiltFont {
  url: string
  fileName: string
  size: string
  family: string
  annotated: number
  skipped: number
  glyphCount: number
}

const scheme = ref<'he' | 'aux'>('he')
const mode = ref<AnnotationMode>('parts')
const family = ref('')
const subset = ref(true)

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

const sampleText = ref('你好 事实 鹤形 首末 学习 输入法')
const previewFamily = ref('"Xingzhu Demo", "LXGW WenKai", "Kaiti SC", serif')
const busy = ref(false)
const error = ref('')
const result = ref<BuiltFont | null>(null)

const schemeOptions = [
  { value: 'he', label: '鹤形 · 小鹤官方 8409 字' },
  { value: 'aux', label: '自定义码表 · 字=码' },
]

const modeOptions = computed(() => {
  if (scheme.value === 'aux') return [{ value: 'code', label: '辅助码' }]
  return [
    { value: 'parts', label: '形部 · 首末字根' },
    { value: 'code', label: '辅助码' },
    { value: 'both', label: '形部 + 辅助码' },
  ]
})

const words = computed(() => sampleText.value.trim().split(/\s+/).filter(Boolean).slice(0, 8))
const bigText = computed(() => sampleText.value.trim() || '你好 事实 鹤形')

watch(scheme, (value) => {
  if (value === 'aux') mode.value = 'code'
})

watch(scheme, (value) => {
  if (value !== 'aux') {
    auxFile.value = null
    auxText.value = ''
    auxCount.value = 0
  }
})

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

async function onBaseChange(files: File[]) {
  error.value = ''
  result.value?.url && URL.revokeObjectURL(result.value.url)
  result.value = null
  baseFile.value = files[0] ?? null
  baseBytes.value = null
  if (!baseFile.value) return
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
    previewFamily.value = '"Xingzhu Demo", "LXGW WenKai", "Kaiti SC", serif'
  } catch (err) {
    error.value = `读取字体失败：${errorMessage(err)}`
  }
}

async function onAuxChange(files: File[]) {
  error.value = ''
  auxFile.value = files[0] ?? null
  auxText.value = ''
  auxCount.value = 0
  if (!auxFile.value) return
  try {
    const text = await auxFile.value.text()
    auxText.value = text
    auxCount.value = Object.keys(parseAuxScheme(text).chars).length
  } catch (err) {
    error.value = `读取码表失败：${errorMessage(err)}`
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function safeFileName(name: string): string {
  return `${name.replace(/[^A-Za-z0-9]+/g, '') || 'Xingzhu'}-Regular.ttf`
}

async function generate() {
  if (busy.value) return
  error.value = ''
  if (!baseBytes.value || !baseFile.value) {
    error.value = '请先上传基底字体（TTF 或 OTF）。'
    return
  }

  let schemeData: Scheme
  if (scheme.value === 'he') {
    schemeData = loadHeScheme()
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

  busy.value = true
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 30))
  try {
    const { buildFont } = await import('@xingzhu/compiler')
    const res = buildFont({
      base: baseBytes.value,
      scheme: schemeData,
      mode: scheme.value === 'aux' ? 'code' : mode.value,
      family: family.value.trim() || undefined,
      subset: subset.value,
      layout: {
        baseScale: baseScale.value,
        baseShift: DEFAULT_LAYOUT.baseShift,
        annScale: annScale.value,
        annY: annY.value,
        gap: DEFAULT_LAYOUT.gap,
      },
    })
    const copy = new Uint8Array(res.buffer)
    const blob = new Blob([copy.buffer], { type: 'font/ttf' })
    const url = URL.createObjectURL(blob)
    if (result.value?.url) URL.revokeObjectURL(result.value.url)

    if (typeof document !== 'undefined') {
      const face = new FontFace(res.family, copy.buffer)
      await face.load()
      document.fonts.add(face)
      previewFamily.value = `"${res.family}", "Xingzhu Demo", "LXGW WenKai", "Kaiti SC", serif`
    }

    result.value = {
      url,
      fileName: safeFileName(res.family),
      size: formatBytes(copy.byteLength),
      family: res.family,
      annotated: res.annotated,
      skipped: res.skipped,
      glyphCount: res.glyphCount,
    }
  } catch (err) {
    error.value = `生成失败：${errorMessage(err)}`
  } finally {
    busy.value = false
  }
}

onBeforeUnmount(() => {
  if (result.value?.url) URL.revokeObjectURL(result.value.url)
})
</script>

<template>
  <main class="page">
    <header class="topbar">
      <a class="brand" href="#">
        <span class="brand-name">形注</span>
        <span class="brand-latin">Xingzhu</span>
      </a>
      <nav class="topnav" aria-label="Links">
        <a href="https://github.com/0froq/xingzhu" target="_blank" rel="noopener">GitHub</a>
        <a href="https://www.flypy.cc/" target="_blank" rel="noopener">小鹤音形</a>
        <a href="#how">原理</a>
      </nav>
    </header>

    <section class="hero">
      <div>
        <p class="eyebrow">Annotated CJK fonts · 字形注记</p>
        <h1>让字形<br>自己<em>解释</em>自己。</h1>
      </div>
      <p class="hero-copy">
        形注把形码直接画进字体里：候选字上方自己带着<strong>首末字根</strong>或<strong>辅助码</strong>。
        文本仍是纯字符，复制、搜索都不变，Rime 候选窗只要换一个 <code>font_face</code> 就能显示。
      </p>
    </section>

    <section class="studio" aria-label="字体生成器">
      <div class="studio-controls">
        <div>
          <p class="section-label"><span class="step-no">1</span>基底与方案</p>
        </div>

        <div class="control-stack">
          <FileUpload
            label="基底字体"
            choose-text="选择字体文件"
            hint="TTF / OTF，本地处理，不上传服务器"
            clear-label="移除基底字体"
            :reset-key="baseResetKey"
            accept=".ttf,.otf,font/ttf,font/otf"
            @change="onBaseChange"
          />

          <Select v-model="scheme" label="注记方案" :options="schemeOptions" />
          <Select v-model="mode" label="注记内容" :options="modeOptions" :disabled="scheme === 'aux'" />

          <template v-if="scheme === 'aux'">
            <FileUpload
              label="辅助码表"
              choose-text="选择 字=码 文件"
              hint="每行 字=码，例如 你=rx"
              clear-label="移除码表"
              :reset-key="auxResetKey"
              accept=".txt,text/plain"
              @change="onAuxChange"
            />
            <p v-if="auxCount" class="studio-note">已读取 {{ auxCount }} 个字。</p>
          </template>

          <TextInput
            v-model="family"
            label="输出字体家族名"
            placeholder="留空则自动使用 Xingzhu <基底名>"
          />
        </div>

        <div>
          <p class="section-label"><span class="step-no">2</span>字形比例</p>
        </div>

        <div class="control-stack">
          <Slider v-model="baseScale" label="原字缩放" :min="0.5" :max="0.85" :step="0.01" />
          <Slider v-model="annScale" label="注记缩放" :min="0.16" :max="0.45" :step="0.01" />
          <Slider v-model="annY" label="注记基线" :min="0.42" :max="0.75" :step="0.01" />
          <label class="check-row">
            <input v-model="subset" type="checkbox">
            <span>仅保留标注字、注记字根和 ASCII，减小字体体积</span>
          </label>
        </div>

        <div class="actions">
          <Button :disabled="busy" @click="generate">
            {{ busy ? '生成中…' : '生成学习字体' }}
          </Button>
          <a v-if="result" class="download-link" :href="result.url" :download="result.fileName">
            下载 {{ result.fileName }} · {{ result.size }}
          </a>
        </div>

        <Alert v-if="error" title="出错了" announcement="assertive">{{ error }}</Alert>

        <p v-if="result" class="studio-note">
          已标注 {{ result.annotated }} 字，跳过 {{ result.skipped }} 字，输出字形 {{ result.glyphCount }} 个。
          {{ baseFile ? `基底：${baseFile.name}` : '' }}
        </p>
        <p v-else class="studio-note">
          当前预览使用内置的示例字体。上传一款基底字体后点击「生成学习字体」，就会在浏览器里生成你的版本并自动应用预览。
        </p>
      </div>

      <div class="studio-preview">
        <div class="preview-head">
          <p class="section-label"><span class="step-no">3</span>候选窗预览</p>
          <span class="preview-name">{{ result ? result.family : 'Xingzhu Demo' }} · 20pt / 44pt</span>
        </div>

        <div class="preview-stage">
          <p class="big-specimen" :style="{ fontFamily: previewFamily }">{{ bigText }}</p>
          <div class="candidate-panel" :style="{ fontFamily: previewFamily }">
            <span v-for="(word, index) in words" :key="word + index" class="candidate-item" :class="{ 'is-active': index === 0 }">
              <span class="candidate-label">{{ index + 1 }}.</span>{{ word }}
            </span>
          </div>
        </div>

        <label class="sample-input">
          <span>预览文字</span>
          <input v-model="sampleText" maxlength="60" placeholder="输入几个词，用空格分隔">
        </label>

        <div v-if="result" class="preview-head">
          <Badge>{{ result.annotated }} chars</Badge>
          <span class="preview-name">已加载到当前页面，可直接复制到 Squirrel 的 font_face</span>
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
          基于基础字体副本生成新家族，保留原来的 cmap、字宽和行高。注记放在 em box 内部，不会再把候选窗撑跳。
        </p>
      </div>
      <div>
        <h2>可换方案</h2>
        <p>
          内置小鹤官方查形数据（8409 字），也支持任意 <code>字=码</code> 码表。形部、辅助码、两者混排都能选。
        </p>
      </div>
    </section>

    <section id="cli" class="below" style="padding-top: 8px">
      <div>
        <h2>命令行也能用</h2>
        <p>生成器同样提供 CLI，适合放进脚本或批量构建。</p>
      </div>
      <div style="grid-column: span 2">
        <pre class="terminal">pnpm install
pnpm build

node packages/cli/bin.mjs build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --mode parts \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset</pre>
      </div>
    </section>

    <footer class="footer">
      <span>形注 Xingzhu · MIT · 参考 Furifont 的字体注记思路</span>
      <span>
        数据来自 <a href="https://www.flypy.cc/ix" target="_blank" rel="noopener">小鹤音形查形</a>，
        基底字体需遵守各自的授权。
      </span>
    </footer>
  </main>
</template>
