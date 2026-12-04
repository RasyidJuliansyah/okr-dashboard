import 'dotenv/config'
import path from 'node:path'
import { createApp } from './app'
import { loadConfig } from './config'
import { createPool } from './db'
import { MemoryStore } from './memoryStore'
import { MysqlStore } from './mysqlStore'
import { PACKAGES } from './packages'
import type { CodeStore } from './store'

async function main(): Promise<void> {
  const config = loadConfig()
  let store: CodeStore

  if (process.env.USE_MEMORY_STORE === '1') {
    if (config.isProd) throw new Error('USE_MEMORY_STORE tidak boleh dipakai di production')
    const memory = new MemoryStore()
    for (const p of PACKAGES) {
      await memory.addCodes(p.slug, Array.from({ length: 5 }, (_, i) => `DEMO-${p.slug.toUpperCase()}-${i + 1}`))
    }
    store = memory
    console.warn('Mode demo: data di memori, hilang saat server berhenti.')
  } else {
    if (!config.databaseUrl) throw new Error('DATABASE_URL wajib diisi')
    store = new MysqlStore(createPool(config.databaseUrl))
  }

  const app = createApp({ store, config, webDir: path.resolve(process.cwd(), 'dist') })
  app.listen(config.port, () => console.log(`Server berjalan di http://localhost:${config.port}`))
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
