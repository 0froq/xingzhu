import type { NuxtI18nOptions } from '@nuxtjs/i18n'

declare module '@nuxt/schema' {
  interface NuxtConfig {
    i18n?: Partial<NuxtI18nOptions> | false
  }
  interface NuxtOptions {
    i18n?: Partial<NuxtI18nOptions> | false
  }
}
