import { PACKAGES, packageBySlug } from './packages'
import { MAX_CODE_LENGTH } from './validation'

export const MAX_IMPORT_ROWS = 5000

export interface ImportEntry {
  line: number
  packageSlug: string
  code: string
}

export interface ImportProblem {
  line: number
  reason: string
}

export interface ParsedImport {
  /** Jumlah baris data (tanpa header dan baris kosong di akhir file). */
  rowsRead: number
  /** Kode yang valid dan unik di dalam file. */
  entries: ImportEntry[]
  /** Baris yang ditolak, lengkap dengan nomor barisnya. */
  invalid: ImportProblem[]
  /** Kode yang muncul lebih dari sekali di file; hanya kemunculan pertama yang dipakai. */
  duplicateInFile: number
}

const HEADER_CODE = /^(kode|code)$/i
const HEADER_PACKAGE = /^(paket|package|slug)$/i
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\x00-\x1f\x7f]/

/** Pecah satu baris CSV. Mendukung tanda kutip ganda, termasuk "" sebagai kutip di dalam nilai. */
export function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') {
        quoted = false
      } else {
        cur += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      out.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur.trim())
  return out
}

function isHeader(cols: string[], index: number): boolean {
  if (index !== 0) return false
  if (cols.length === 1) return HEADER_CODE.test(cols[0])
  return cols.length === 2 && HEADER_PACKAGE.test(cols[0]) && HEADER_CODE.test(cols[1])
}

/**
 * Baca isi CSV untuk impor kode. Format:
 * - satu kolom (kode saja): paket diambil dari `defaultSlug`
 * - dua kolom (paket,kode): setiap baris menyebut paketnya sendiri
 * Header boleh ada di baris pertama. BOM UTF-8 diabaikan. Baris bermasalah dicatat
 * dengan nomor barisnya dan tidak menghentikan baris lain.
 */
export function parseImport(text: string, defaultSlug: string | null): ParsedImport {
  const lines = text.replace(/^﻿/, '').split(/\r\n|\r|\n/)
  const knownSlugs = PACKAGES.map((p) => p.slug).join(', ')
  const result: ParsedImport = { rowsRead: 0, entries: [], invalid: [], duplicateInFile: 0 }
  const seen = new Set<string>()
  const lastIndex = lines.length - 1

  lines.forEach((raw, index) => {
    const line = index + 1
    // Newline terakhir membuat satu string kosong di akhir; itu bukan baris data.
    if (index === lastIndex && raw === '') return
    const cols = splitCsvLine(raw)
    if (isHeader(cols, index)) return

    result.rowsRead++
    const reject = (reason: string) => result.invalid.push({ line, reason })

    if (raw.trim() === '') return reject('baris kosong')
    if (cols.length > 2) return reject(`terlalu banyak kolom (${cols.length}), maksimal dua kolom`)

    let packageSlug: string | null
    let code: string
    if (cols.length === 2) {
      ;[packageSlug, code] = cols
    } else {
      packageSlug = defaultSlug
      code = cols[0]
      if (!packageSlug) return reject('pilih paket di form, atau pakai format paket,kode')
    }

    if (!packageSlug || !packageBySlug(packageSlug)) {
      return reject(`paket "${packageSlug ?? ''}" tidak dikenal. Slug yang berlaku: ${knownSlugs}`)
    }
    if (code === '') return reject('kode kosong')
    if (code.length > MAX_CODE_LENGTH) return reject(`kode lebih dari ${MAX_CODE_LENGTH} karakter`)
    if (CONTROL_CHARS.test(code)) return reject('kode mengandung karakter tidak valid')

    if (seen.has(code)) {
      result.duplicateInFile++
      return
    }
    seen.add(code)
    result.entries.push({ line, packageSlug, code })
  })

  return result
}
