/// <reference path="./types/nuxt-i18n.d.ts" />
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
  modules: ['@nuxtjs/i18n'],
  i18n: {
    defaultLocale: 'zh',
    strategy: 'prefix_except_default',
    langDir: 'locales',
    baseUrl: 'https://xingzhu.froq.me',
    detectBrowserLanguage: false,
    compilation: { strictMessage: false },
    locales: [
      { code: 'zh', language: 'zh-CN', name: '中文', file: 'zh.json' },
      { code: 'en', language: 'en', name: 'English', file: 'en.json' },
    ],
  },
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
      meta: [
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#f4f2ec', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#111113', media: '(prefers-color-scheme: dark)' },
        { property: 'og:type', content: 'website' },
        { property: 'og:image', content: 'https://xingzhu.froq.me/og.png' },
        { property: 'og:image:width', content: '1280' },
        { property: 'og:image:height', content: '640' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://xingzhu.froq.me/og.png' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
    },
  },
})
