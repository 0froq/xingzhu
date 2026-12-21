import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const requireUI = createRequire(
  realpathSync(fileURLToPath(new URL('./node_modules/@froq/ui/package.json', import.meta.url))),
)

export default defineNuxtConfig({
  compatibilityDate: '2026-12-21',
  devtools: { enabled: true },
  build: { transpile: ['@froq/ui'] },
  alias: {
    '@froq/ui/core': fileURLToPath(new URL('./vendor/ui/src/core/index.ts', import.meta.url)),
    '@froq/ui/vue': fileURLToPath(new URL('./vendor/ui/src/vue/index.ts', import.meta.url)),
    '@froq/ui/tokens.css': fileURLToPath(new URL('./vendor/ui/src/tokens.css', import.meta.url)),
    '@froq/ui': fileURLToPath(new URL('./vendor/ui/src/index.ts', import.meta.url)),
    'reka-ui': dirname(dirname(requireUI.resolve('reka-ui'))),
    '@internationalized/date': dirname(dirname(requireUI.resolve('@internationalized/date'))),
  },
  css: [
    fileURLToPath(new URL('./vendor/ui/src/tokens.css', import.meta.url)),
    '@fontsource-variable/geist/index.css',
    '@fontsource-variable/geist-mono/index.css',
    'lxgw-wenkai-webfont/lxgwwenkai-regular.css',
    'lxgw-wenkai-webfont/lxgwwenkai-bold.css',
    fileURLToPath(new URL('./app/assets/css/app.css', import.meta.url)),
  ],
  app: {
    head: {
      title: '形注 Xingzhu',
      meta: [
        { name: 'description', content: '把形码和首末字根画进字形：给任意 CJK 字体生成学习字体。' },
        { name: 'color-scheme', content: 'light dark' },
      ],
      link: [{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    },
  },
})
