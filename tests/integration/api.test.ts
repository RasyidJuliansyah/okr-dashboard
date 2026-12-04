import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../server/app'
import { loadConfig } from '../../server/config'
import { MemoryStore } from '../../server/memoryStore'

// Kata sandi dibangkitkan saat tes, tidak ditulis di kode.
const ADMIN_PASSWORD = randomUUID()

const config = loadConfig({
  SESSION_SECRET: 'x'.repeat(40),
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD
})

const claimBody = (over: Record<string, unknown> = {}) => ({
  name: 'Budi',
  email: 'budi@mail.com',
  grade: 12,
  packageSlug: 'snbt-sma-12',
  consent: true,
  ...over
})

let store: MemoryStore
let app: ReturnType<typeof createApp>

beforeEach(async () => {
  store = new MemoryStore()
  await store.addCodes('snbt-sma-12', ['A1', 'A2'])
  await store.addCodes('snbp-sma-12', ['P1'])
  app = createApp({ store, config, rateLimits: false })
})

async function loginAgent() {
  const agent = request.agent(app)
  await agent.post('/api/admin/login').send({ username: 'admin', password: ADMIN_PASSWORD }).expect(200)
  return agent
}

describe('GET /api/options', () => {
  it('menampilkan paket per kelas tanpa membocorkan jumlah stok', async () => {
    const res = await request(app).get('/api/options').expect(200)
    expect(res.body.grades).toHaveLength(5)
    const g11 = res.body.grades.find((g: { grade: number }) => g.grade === 11)
    expect(g11.packages).toHaveLength(2)
    const g12 = res.body.grades.find((g: { grade: number }) => g.grade === 12)
    expect(g12.packages.every((p: { soldOut: boolean }) => p.soldOut === false)).toBe(true)
    expect(g11.packages.every((p: { soldOut: boolean }) => p.soldOut === true)).toBe(true)
    expect(JSON.stringify(res.body)).not.toContain('remaining')
  })
})

describe('POST /api/claim', () => {
  it('memberi kode sekali dan melarang cache', async () => {
    const res = await request(app).post('/api/claim').send(claimBody()).expect(200)
    expect(res.body.code).toBe('A1')
    expect(res.body.packageLabel).toBe('Paket Tryout SNBT Kelas 12 SMA')
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('menolak email yang sama walau beda huruf, spasi, atau paket', async () => {
    await request(app).post('/api/claim').send(claimBody()).expect(200)
    const again = await request(app).post('/api/claim').send(claimBody({ email: '  BUDI@mail.com ' })).expect(409)
    expect(again.body.error).toBe('ALREADY_CLAIMED')
    expect(again.body.code).toBeUndefined()
    // Pesan ditaruh di field email supaya UI menampilkannya di bawah kolom email.
    expect(again.body.fields.email).toContain('sudah pernah mengambil kode')
    await request(app).post('/api/claim').send(claimBody({ packageSlug: 'snbp-sma-12' })).expect(409)
  })

  it('melaporkan stok habis', async () => {
    await request(app).post('/api/claim').send(claimBody({ email: 'a@x.id' })).expect(200)
    await request(app).post('/api/claim').send(claimBody({ email: 'b@x.id' })).expect(200)
    const res = await request(app).post('/api/claim').send(claimBody({ email: 'c@x.id' })).expect(409)
    expect(res.body.error).toBe('OUT_OF_STOCK')
  })

  it('menolak paket yang bukan untuk kelas tersebut', async () => {
    const res = await request(app).post('/api/claim').send(claimBody({ grade: 11 })).expect(400)
    expect(res.body.error).toBe('INVALID_PACKAGE')
  })

  it('menolak tanpa persetujuan dan memberi pesan per kolom', async () => {
    const res = await request(app).post('/api/claim').send(claimBody({ consent: false })).expect(400)
    expect(res.body.fields.consent).toBeTruthy()
  })

  it('150 klaim bersamaan pada 100 kode: tepat 100 berhasil dan kodenya unik', async () => {
    const s = new MemoryStore()
    await s.addCodes('snbt-sma-12', Array.from({ length: 100 }, (_, i) => `C${i}`))
    const a = createApp({ store: s, config, rateLimits: false })
    const results = await Promise.all(
      Array.from({ length: 150 }, (_, i) => request(a).post('/api/claim').send(claimBody({ email: `u${i}@x.id` })))
    )
    const ok = results.filter((r) => r.status === 200)
    expect(ok).toHaveLength(100)
    expect(new Set(ok.map((r) => r.body.code)).size).toBe(100)
    expect(results.filter((r) => r.body.error === 'OUT_OF_STOCK')).toHaveLength(50)
  })
})

describe('admin', () => {
  it('menolak akses tanpa login', async () => {
    await request(app).get('/api/admin/stats').expect(401)
    await request(app).post('/api/admin/codes').send({}).expect(401)
    await request(app).get('/api/admin/claims.csv').expect(401)
  })

  it('menolak login salah dan memberi cookie httpOnly saat benar', async () => {
    await request(app).post('/api/admin/login').send({ username: 'admin', password: 'salah' }).expect(401)
    const ok = await request(app).post('/api/admin/login').send({ username: 'admin', password: ADMIN_PASSWORD }).expect(200)
    const cookie = String(ok.headers['set-cookie'])
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
  })

  it('logout menghapus sesi', async () => {
    const agent = await loginAgent()
    await agent.get('/api/admin/me').expect(200)
    await agent.post('/api/admin/logout').expect(200)
    await agent.get('/api/admin/me').expect(401)
  })

  it('input kode: menghitung yang baru, ganda, dan tidak valid', async () => {
    const agent = await loginAgent()
    const res = await agent
      .post('/api/admin/codes')
      .send({ packageSlug: 'tka-sd-6', codes: `N1\nN2\nA1\nN1\n${'Z'.repeat(70)}` })
      .expect(200)
    expect(res.body).toMatchObject({ added: 2, duplicateCount: 1, duplicates: ['A1'], repeatedInInput: 1, invalidCount: 1 })
    const stats = await agent.get('/api/admin/stats').expect(200)
    const tka = stats.body.packages.find((p: { slug: string }) => p.slug === 'tka-sd-6')
    expect(tka).toMatchObject({ total: 2, used: 0, remaining: 2 })
    expect(stats.body.totals.total).toBe(5)
  })

  it('daftar klaim, pencarian, dan CSV yang aman dari formula', async () => {
    await request(app).post('/api/claim').send(claimBody({ name: '=HYPERLINK("x")', email: 'evil@x.id' })).expect(200)
    const agent = await loginAgent()
    const list = await agent.get('/api/admin/claims?q=evil').expect(200)
    expect(list.body.total).toBe(1)
    expect(list.body.rows[0]).toMatchObject({ code: 'A1', gradeLabel: 'Kelas 12 SMA', packageLabel: 'Paket Tryout SNBT Kelas 12 SMA' })
    const csv = await agent.get('/api/admin/claims.csv').expect(200)
    expect(csv.headers['content-type']).toContain('text/csv')
    expect(csv.text.startsWith('﻿Waktu klaim (WIB)')).toBe(true)
    expect(csv.text).toContain(`"'=HYPERLINK(""x"")"`)
  })
})

describe('rate limit', () => {
  it('membatasi percobaan klaim beruntun per IP', async () => {
    const limited = createApp({ store, config, rateLimits: true })
    let last = 0
    // Limiter dihitung sebelum validasi, jadi body kosong pun ikut terhitung.
    for (let i = 0; i < 101; i++) {
      last = (await request(limited).post('/api/claim').send({})).status
    }
    expect(last).toBe(429)
  })

  it('login tidak dibatasi', async () => {
    const limited = createApp({ store, config, rateLimits: true })
    let last = 0
    for (let i = 0; i < 12; i++) {
      last = (await request(limited).post('/api/admin/login').send({ username: 'admin', password: 'salah' })).status
    }
    expect(last).toBe(401)
  })
})

describe('impor CSV', () => {
  it('menolak pratinjau dan impor tanpa login', async () => {
    await request(app).post('/api/admin/codes/preview').send({ csv: 'K1' }).expect(401)
    await request(app).post('/api/admin/codes/import').send({ csv: 'K1' }).expect(401)
  })

  it('pratinjau menghitung kode baru, ganda, dan tidak valid tanpa menyimpan', async () => {
    const agent = await loginAgent()
    const csv = 'paket,kode\nsnbt-sma-12,N1\nsnbt-sma-12,N1\nsnbt-sma-12,A1\nsnbt-12,X1\nsnbp-sma-11,N2\n'
    const res = await agent.post('/api/admin/codes/preview').send({ csv }).expect(200)
    expect(res.body.rowsRead).toBe(5)
    expect(res.body.toAddCount).toBe(2)
    expect(res.body.duplicateInFileCount).toBe(1)
    expect(res.body.duplicateInSystemCount).toBe(1)
    expect(res.body.duplicateCount).toBe(2)
    expect(res.body.invalidCount).toBe(1)
    expect(res.body.invalid[0].line).toBe(5)

    const stats = await agent.get('/api/admin/stats').expect(200)
    expect(stats.body.totals.total).toBe(3)
  })

  it('impor menyimpan kode dari beberapa paket sekaligus', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/admin/codes/import').send({ csv: 'paket,kode\nsnbt-sma-12,N1\nsnbp-sma-11,N2\n' }).expect(200)
    expect(res.body.added).toBe(2)

    const stats = await agent.get('/api/admin/stats').expect(200)
    const bySlug = Object.fromEntries(stats.body.packages.map((p: { slug: string; total: number }) => [p.slug, p.total]))
    expect(bySlug['snbt-sma-12']).toBe(3)
    expect(bySlug['snbp-sma-11']).toBe(1)
  })

  it('file satu kolom memakai paket yang dipilih di form', async () => {
    const agent = await loginAgent()
    await agent.post('/api/admin/codes/import').send({ csv: 'K1\nK2\n', packageSlug: 'tka-sd-6' }).expect(200)
    const stats = await agent.get('/api/admin/stats').expect(200)
    const tka = stats.body.packages.find((p: { slug: string }) => p.slug === 'tka-sd-6')
    expect(tka.total).toBe(2)
  })

  it('satu kolom tanpa paket ditolak dengan nomor baris', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/admin/codes/import').send({ csv: 'K1\n' }).expect(400)
    expect(res.body.error).toBe('VALIDATION')
    expect(res.body.invalid[0].line).toBe(1)
  })

  it('paket di field form yang tidak dikenal ditolak', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/admin/codes/preview').send({ csv: 'K1', packageSlug: 'snbt-12' }).expect(400)
    expect(res.body.error).toBe('INVALID_PACKAGE')
    expect(res.body.message).toContain('snbt-sma-12')
  })

  it('impor yang semuanya tidak valid ditolak dan tidak menyimpan apa pun', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/admin/codes/import').send({ csv: 'snbt-12,X1\n' }).expect(400)
    expect(res.body.invalidCount).toBe(1)
    const stats = await agent.get('/api/admin/stats').expect(200)
    expect(stats.body.totals.total).toBe(3)
  })

  it('menolak file lebih dari 5000 baris', async () => {
    const agent = await loginAgent()
    const csv = Array.from({ length: 5001 }, (_, i) => `snbt-sma-12,C${i}`).join('\n')
    const res = await agent.post('/api/admin/codes/preview').send({ csv }).expect(400)
    expect(res.body.error).toBe('TOO_MANY')
  })
})
