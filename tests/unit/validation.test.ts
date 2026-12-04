import { describe, expect, it } from 'vitest'
import { csvCell, toCsv } from '../../server/csv'
import { claimSchema, parseCodes } from '../../server/validation'

describe('parseCodes', () => {
  it('memisahkan per baris, koma, titik koma, dan spasi, lalu membuang kode ganda', () => {
    const r = parseCodes('A1\nA2, A3;A4  A1\n\n')
    expect(r.codes).toEqual(['A1', 'A2', 'A3', 'A4'])
    expect(r.repeatedInInput).toBe(1)
  })

  it('menandai kode yang terlalu panjang sebagai tidak valid', () => {
    const r = parseCodes(`OK1 ${'X'.repeat(65)}`)
    expect(r.codes).toEqual(['OK1'])
    expect(r.invalid).toHaveLength(1)
  })

  it('membedakan huruf besar dan kecil', () => {
    expect(parseCodes('abc ABC').codes).toEqual(['abc', 'ABC'])
  })
})

describe('claimSchema', () => {
  const base = { name: '  Budi   Santoso ', email: '  Budi@Mail.COM ', grade: 12, packageSlug: 'snbt-sma-12', consent: true }

  it('merapikan nama dan menormalkan email', () => {
    const r = claimSchema.parse(base)
    expect(r.name).toBe('Budi Santoso')
    expect(r.email).toBe('budi@mail.com')
  })

  it('menolak email salah, kelas asing, dan persetujuan kosong', () => {
    expect(claimSchema.safeParse({ ...base, email: 'bukan-email' }).success).toBe(false)
    expect(claimSchema.safeParse({ ...base, grade: 7 }).success).toBe(false)
    expect(claimSchema.safeParse({ ...base, consent: false }).success).toBe(false)
  })
})

describe('csv', () => {
  it('menetralkan awalan formula dan meng-escape tanda kutip', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)")
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
  })

  it('memberi BOM di awal', () => {
    expect(toCsv(['a'], [['1']]).startsWith('﻿')).toBe(true)
  })
})
