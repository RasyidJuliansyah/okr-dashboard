// Tes ini butuh database MySQL sungguhan. Lewati otomatis kalau TEST_DATABASE_URL tidak diisi.
// Contoh: TEST_DATABASE_URL=mysql://root:pass@localhost:3306/klaim_reward_test npm test
// PERINGATAN: tabel activation_codes di database itu dikosongkan.
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool } from 'mysql2/promise'
import { createPool } from '../../server/db'
import { MysqlStore } from '../../server/mysqlStore'

const url = process.env.TEST_DATABASE_URL

describe.skipIf(!url)('MysqlStore (database nyata)', () => {
  let pool: Pool
  let store: MysqlStore

  beforeAll(async () => {
    pool = createPool(url!)
    const ddl = fs.readFileSync(path.resolve(__dirname, '../../db/migrations/001_init.sql'), 'utf8')
    await pool.query(ddl)
    store = new MysqlStore(pool)
  })

  afterAll(async () => {
    await pool?.end()
  })

  async function reset(codes: number) {
    await pool.query('TRUNCATE TABLE activation_codes')
    await store.addCodes('snbt-sma-12', Array.from({ length: codes }, (_, i) => `K${i}`))
  }

  it('150 klaim bersamaan pada 100 kode: tepat 100 berhasil, kode unik, sisanya habis', async () => {
    await reset(100)
    const results = await Promise.all(
      Array.from({ length: 150 }, (_, i) =>
        store.claim({ name: 'U', email: `u${i}@x.id`, grade: 12, packageSlug: 'snbt-sma-12' })
      )
    )
    const ok = results.filter((r) => r.status === 'ok')
    expect(ok).toHaveLength(100)
    expect(new Set(ok.map((r) => (r as { code: string }).code)).size).toBe(100)
    expect(results.filter((r) => r.status === 'out_of_stock')).toHaveLength(50)
  })

  it('email yang sama dikirim 10 kali bersamaan: tepat satu yang berhasil', async () => {
    await reset(20)
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        store.claim({ name: 'U', email: 'sama@x.id', grade: 12, packageSlug: 'snbt-sma-12' })
      )
    )
    expect(results.filter((r) => r.status === 'ok')).toHaveLength(1)
    expect(results.filter((r) => r.status === 'already_claimed')).toHaveLength(9)
    const [rows] = await pool.query<import('mysql2').RowDataPacket[]>('SELECT COUNT(*) AS n FROM activation_codes WHERE claim_email IS NOT NULL')
    expect(Number(rows[0].n)).toBe(1)
  })

  it('addCodes menolak kode ganda dan stats cocok', async () => {
    await reset(3)
    const r = await store.addCodes('tka-sd-6', ['K1', 'NEW1'])
    expect(r).toEqual({ added: 1, duplicates: ['K1'] })
    const stats = await store.stats()
    expect(stats.find((s) => s.packageSlug === 'snbt-sma-12')).toMatchObject({ total: 3, used: 0, remaining: 3 })
  })

  it('addEntries menyimpan kode dari beberapa paket dan existingCodes menemukan yang sudah ada', async () => {
    await reset(2)
    const r = await store.addEntries([
      { packageSlug: 'snbp-sma-11', code: 'MP1' },
      { packageSlug: 'tka-sd-6', code: 'MP2' },
      { packageSlug: 'tka-sd-6', code: 'K0' }
    ])
    expect(r).toEqual({ added: 2, duplicates: ['K0'] })
    const found = await store.existingCodes(['MP1', 'K1', 'TIDAK-ADA'])
    expect([...found].sort()).toEqual(['K1', 'MP1'])
    const stats = await store.stats()
    expect(stats.find((s) => s.packageSlug === 'snbp-sma-11')).toMatchObject({ total: 1 })
    expect(stats.find((s) => s.packageSlug === 'tka-sd-6')).toMatchObject({ total: 1 })
  })
})
