export interface ClaimInput {
  name: string
  email: string // sudah dinormalkan: huruf kecil, tanpa spasi di tepi
  grade: number
  packageSlug: string
}

export type ClaimResult =
  | { status: 'ok'; code: string }
  | { status: 'already_claimed' }
  | { status: 'out_of_stock' }

export interface ClaimRow {
  id: number
  name: string
  email: string
  grade: number
  packageSlug: string
  code: string
  claimedAt: Date
}

export interface PackageStat {
  packageSlug: string
  total: number
  used: number
  remaining: number
}

export interface ClaimQuery {
  packageSlug?: string
  search?: string
  page: number
  pageSize: number | null // null = semua baris (untuk ekspor CSV)
}

export interface AddCodesResult {
  added: number
  duplicates: string[]
}

/**
 * Aturan yang wajib dijaga implementasi:
 * - satu email hanya boleh mendapat satu kode, apa pun paketnya
 * - satu kode hanya boleh dipasang ke satu email
 * - dua klaim bersamaan tidak boleh mendapat kode yang sama
 */
export interface CodeStore {
  claim(input: ClaimInput): Promise<ClaimResult>
  addCodes(packageSlug: string, codes: string[]): Promise<AddCodesResult>
  stats(): Promise<PackageStat[]>
  listClaims(query: ClaimQuery): Promise<{ rows: ClaimRow[]; total: number }>
}
