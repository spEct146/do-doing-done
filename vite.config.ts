import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Хостинг страниц не принимает символ U+FFFD, который есть внутри библиотек: пишем его кодом.
const escapeReplacementChar = (): Plugin => ({
  name: 'escape-replacement-char',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'asset' && file.fileName.endsWith('.html')) file.source = String(file.source).replaceAll('\uFFFD', '\\uFFFD')
      }
    },
  },
})

// `npm run build` — обычный сайт, `npm run build:file` — одна HTML-страница.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'file' ? [react(), viteSingleFile(), escapeReplacementChar()] : [react()],
  build: { outDir: mode === 'file' ? 'dist-file' : 'dist' },
}))
