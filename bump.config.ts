import { defineConfig } from 'bumpp'

export default defineConfig({
  files: [
    'package.json',
    'packages/*/package.json',
  ],
  commit: 'build: release v%s',
  tag: 'v%s',
})
