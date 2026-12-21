import { defineConfig } from 'void/config'

export default defineConfig({
  target: 'cloudflare',
  inference: {
    appType: 'static',
    outputDir: 'packages/app/.output/public',
    build: 'pnpm generate',
  },
  cloudflare: {
    name: 'xingzhu',
    workers_dev: true,
    preview_urls: true,
    compatibility_date: '2026-12-01',
    compatibility_flags: ['nodejs_compat'],
    observability: {
      enabled: true,
      traces: { enabled: true },
    },
  },
})
