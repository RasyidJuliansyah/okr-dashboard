import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
import vuetify from 'vite-plugin-vuetify'

export default defineConfig(({ mode }) => {
  // Port API ikut PORT di .env (default 3000), supaya proxy tidak salah sasaran.
  const env = loadEnv(mode, process.cwd(), '')
  const apiPort = env.PORT || '3000'
  return {
    plugins: [vue(), vuetify({ autoImport: true })],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { port: 5173, proxy: { '/api': `http://localhost:${apiPort}` } },
    build: { outDir: 'dist', emptyOutDir: true }
  }
})
