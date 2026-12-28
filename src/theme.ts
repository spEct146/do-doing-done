import { defineTheme } from '@astryxdesign/core/theme'
import { themes, defaultThemeSlug } from './astryx-themes'

const body = "'Golos Text Variable', system-ui, sans-serif"

export const boardTheme = defineTheme({
  name: 'do-doing-done',
  extends: themes[defaultThemeSlug],
  tokens: {
    '--font-family-body': body,
    '--font-family-heading': body,
    '--color-accent': ['#14203f', '#dde6ff'],
    '--color-on-accent': ['#ffffff', '#14203f'],
    '--color-text-primary': ['#14203f', '#eaf0ff'],
    '--color-text-secondary': ['#46527a', '#b3c0e3'],
    '--color-background-surface': ['#ffffff', '#202f58'],
    '--color-background-popover': ['#ffffff', '#1b2850'],
    '--color-background-body': ['#c9daff', '#18244a'],
  },
  // Neutral на сенсорных экранах возвращает Figtree, где нет кириллицы.
  adaptations: {
    rules: [
      { when: { pointer: 'coarse', width: { below: 'lg' } }, value: { tokens: { '--font-family-body': body, '--font-family-heading': body } } },
      { when: { pointer: 'coarse' }, value: { tokens: { '--size-element-md': '44px', '--size-element-lg': '48px' } } },
    ],
  },
})
