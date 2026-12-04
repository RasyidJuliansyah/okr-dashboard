import { describe, expect, it } from 'vitest'
import { MemoryStore } from '../../server/memoryStore'

const input = (email: string, packageSlug = 'snbt-sma-12', grade = 12) => ({ name: 'Budi', email, grade, packageSlug })

describe('MemoryStore.claim', () => {
  it('memberi kode sesuai paket dan menandainya terpakai', async () => {
    const s = new MemoryStore()
    await s.addCodes('snbt-sma-12', ['A1', 'A2'])
    await s.addCodes('tka-sd-6', ['T1'])
    expect(await s.claim(input('a@x.id'))).toEqual({ status: 'ok', code: 'A1' })
    expect(await s.claim(input('b@x.id'))).toEqual({ status: 'ok', code: 'A2' })
    expect(await s.claim(input('c@x.id'))).toEqual({ status: 'out_of_stock' })
    expect(await s.claim(input('d@x.id', 'tka-sd-6', 6))).toEqual({ status: 'ok', code: 'T1' })
  })

  it('satu email hanya satu kode, apa pun paketnya', async () => {
    const s = new MemoryStore()
    await s.addCodes('snbt-sma-12', ['A1', 'A2'])
    await s.addCodes('snbp-sma-12', ['P1'])
    await s.claim(input('a@x.id'))
    expect(await s.claim(input('a@x.id'))).toEqual({ status: 'already_claimed' })
    expect(await s.claim(input('a@x.id', 'snbp-sma-12'))).toEqual({ status: 'already_claimed' })
    const stats = await s.stats()
    expect(stats.find((x) => x.packageSlug === 'snbp-sma-12')?.used).toBe(0)
  })

  it('kode yang sudah terpasang tidak pernah diberikan lagi', async () => {
    const s = new MemoryStore()
    await s.addCodes('snbt-sma-12', ['A1', 'A2', 'A3'])
    const got = new Set<string>()
    for (const e of ['a', 'b', 'c']) {
      const r = await s.claim(input(`${e}@x.id`))
      if (r.status === 'ok') got.add(r.code)
    }
    expect(got.size).toBe(3)
  })
})

describe('MemoryStore.addCodes', () => {
  it('menolak kode yang sudah ada, termasuk di paket lain', async () => {
    const s = new MemoryStore()
    await s.addCodes('snbt-sma-12', ['A1', 'A2'])
    const r = await s.addCodes('tka-sd-6', ['A2', 'B1'])
    expect(r).toEqual({ added: 1, duplicates: ['A2'] })
  })
})

describe('MemoryStore.listClaims', () => {
  it('mencari berdasarkan nama, email, atau kode dan membagi halaman', async () => {
    const s = new MemoryStore()
    await s.addCodes('snbt-sma-12', ['A1', 'A2', 'A3'])
    await s.claim({ name: 'Sari Dewi', email: 'sari@x.id', grade: 12, packageSlug: 'snbt-sma-12' })
    await s.claim({ name: 'Budi', email: 'budi@x.id', grade: 12, packageSlug: 'snbt-sma-12' })
    expect((await s.listClaims({ page: 1, pageSize: 25, search: 'dewi' })).total).toBe(1)
    expect((await s.listClaims({ page: 1, pageSize: 25, search: 'a2' })).rows[0].email).toBe('budi@x.id')
    const p1 = await s.listClaims({ page: 1, pageSize: 1 })
    expect(p1.total).toBe(2)
    expect(p1.rows).toHaveLength(1)
    expect((await s.listClaims({ page: 1, pageSize: null })).rows).toHaveLength(2)
  })
})
