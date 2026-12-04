import { describe, expect, it } from 'vitest'
import { parseImport, splitCsvLine } from '../../server/csvImport'

describe('splitCsvLine', () => {
  it('memecah kolom dan memangkas spasi', () => {
    expect(splitCsvLine(' snbt-sma-12 , KODE1 ')).toEqual(['snbt-sma-12', 'KODE1'])
  })

  it('menghormati tanda kutip ganda dan kutip ganda di dalam nilai', () => {
    expect(splitCsvLine('"a,b","say ""hi"""')).toEqual(['a,b', 'say "hi"'])
  })
})

describe('parseImport: satu kolom (paket dari form)', () => {
  it('memakai paket default untuk setiap baris', () => {
    const r = parseImport('KODE1\nKODE2\n', 'snbt-sma-12')
    expect(r.rowsRead).toBe(2)
    expect(r.entries).toEqual([
      { line: 1, packageSlug: 'snbt-sma-12', code: 'KODE1' },
      { line: 2, packageSlug: 'snbt-sma-12', code: 'KODE2' }
    ])
    expect(r.invalid).toEqual([])
  })

  it('menolak baris kalau paket belum dipilih', () => {
    const r = parseImport('KODE1\n', null)
    expect(r.entries).toEqual([])
    expect(r.invalid).toEqual([{ line: 1, reason: expect.stringContaining('pilih paket') }])
  })
})

describe('parseImport: dua kolom (paket,kode)', () => {
  it('membaca paket dari setiap baris dan melewati header', () => {
    const r = parseImport('paket,kode\nsnbt-sma-12,A1\ntka-sd-6,B2\n', null)
    expect(r.rowsRead).toBe(2)
    expect(r.entries.map((e) => [e.packageSlug, e.code])).toEqual([
      ['snbt-sma-12', 'A1'],
      ['tka-sd-6', 'B2']
    ])
  })

  it('mengabaikan BOM UTF-8 dan menerima CRLF', () => {
    const r = parseImport('﻿paket,kode\r\nsnbt-sma-12,A1\r\n', null)
    expect(r.entries).toHaveLength(1)
    expect(r.invalid).toEqual([])
  })

  it('menolak paket yang tidak dikenal dan menyebut slug yang berlaku', () => {
    const r = parseImport('snbt-12,A1\n', null)
    expect(r.entries).toEqual([])
    expect(r.invalid[0]).toEqual({ line: 1, reason: expect.stringContaining('"snbt-12" tidak dikenal') })
    expect(r.invalid[0].reason).toContain('snbt-sma-12')
  })

  it('menolak baris dengan lebih dari dua kolom', () => {
    const r = parseImport('snbt-sma-12,A1,extra\n', null)
    expect(r.invalid).toEqual([{ line: 1, reason: expect.stringContaining('terlalu banyak kolom') }])
  })
})

describe('parseImport: baris bermasalah', () => {
  it('menolak baris kosong dengan nomor barisnya', () => {
    const r = parseImport('snbt-sma-12,A1\n\nsnbt-sma-12,A2\n', null)
    expect(r.rowsRead).toBe(3)
    expect(r.entries.map((e) => e.line)).toEqual([1, 3])
    expect(r.invalid).toEqual([{ line: 2, reason: 'baris kosong' }])
  })

  it('menolak kode kosong, terlalu panjang, dan berisi karakter kontrol', () => {
    const long = 'X'.repeat(65)
    const r = parseImport(`snbt-sma-12,\nsnbt-sma-12,${long}\nsnbt-sma-12,AB\tC\n`, null)
    expect(r.invalid.map((i) => i.line)).toEqual([1, 2, 3])
    expect(r.invalid[0].reason).toBe('kode kosong')
    expect(r.invalid[1].reason).toContain('64 karakter')
    expect(r.invalid[2].reason).toContain('karakter tidak valid')
  })

  it('menerima kode tepat 64 karakter', () => {
    const r = parseImport(`snbt-sma-12,${'X'.repeat(64)}\n`, null)
    expect(r.entries).toHaveLength(1)
  })
})

describe('parseImport: duplikat dan newline akhir', () => {
  it('menghitung kode ganda di dalam file dan hanya menyimpan kemunculan pertama', () => {
    const r = parseImport('snbt-sma-12,A1\nsnbt-sma-12,A1\nsnbt-sma-12,A2\n', null)
    expect(r.entries.map((e) => e.code)).toEqual(['A1', 'A2'])
    expect(r.duplicateInFile).toBe(1)
    expect(r.rowsRead).toBe(3)
  })

  it('tidak menghitung newline di akhir sebagai baris', () => {
    expect(parseImport('snbt-sma-12,A1', null).rowsRead).toBe(1)
    expect(parseImport('snbt-sma-12,A1\n', null).rowsRead).toBe(1)
  })

  it('file kosong menghasilkan nol baris', () => {
    expect(parseImport('', 'snbt-sma-12').rowsRead).toBe(0)
  })
})
