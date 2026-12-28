import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` — обычный сайт, `npm run build:file` — одна HTML-страница.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'file' ? [react(), viteSingleFile()] : [react()],
  build: { outDir: mode === 'file' ? 'dist-file' : 'dist' },
}))
