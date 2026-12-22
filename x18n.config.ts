import { defineConfig } from '@x18n/core'

export default defineConfig({
  sourceLocale: 'zh',
  projects: ['packages/app'],
  glossary: [
    { term: 'Xingzhu', doNotTranslate: true },
    { term: 'Rime', doNotTranslate: true },
    { term: 'font_face', doNotTranslate: true },
    { term: '小鹤查形', doNotTranslate: true },
    { term: 'LXGW WenKai', doNotTranslate: true },
  ],
})
