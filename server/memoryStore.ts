import type {
  AddCodesResult,
  ClaimInput,
  CodeEntry,
  ClaimQuery,
  ClaimResult,
  ClaimRow,
  CodeStore,
  PackageStat
} from './store'
import { PACKAGES } from './packages'

interface Row {
  id: number
  code: string
  packageSlug: string
  claim?: { name: string; email: string; grade: number; at: Date }
}

/** Implementasi di memori. Dipakai untuk tes dan demo lokal tanpa database. */
export class MemoryStore implements CodeStore {
  private rows: Row[] = []
  private nextId = 1

  async claim(input: ClaimInput): Promise<ClaimResult> {
    if (this.rows.some((r) => r.claim?.email === input.email)) return { status: 'already_claimed' }
    const row = this.rows.find((r) => r.packageSlug === input.packageSlug && !r.claim)
    if (!row) return { status: 'out_of_stock' }
    row.claim = { name: input.name, email: input.email, grade: input.grade, at: new Date() }
    return { status: 'ok', code: row.code }
  }

  async addCodes(packageSlug: string, codes: string[]): Promise<AddCodesResult> {
    return this.addEntries(codes.map((code) => ({ packageSlug, code })))
  }

  async addEntries(entries: CodeEntry[]): Promise<AddCodesResult> {
    const known = new Set(this.rows.map((r) => r.code))
    const duplicates: string[] = []
    let added = 0
    for (const { packageSlug, code } of entries) {
      if (known.has(code)) {
        duplicates.push(code)
        continue
      }
      known.add(code)
      this.rows.push({ id: this.nextId++, code, packageSlug })
      added++
    }
    return { added, duplicates }
  }

  async existingCodes(codes: string[]): Promise<Set<string>> {
    const known = new Set(this.rows.map((r) => r.code))
    return new Set(codes.filter((c) => known.has(c)))
  }

  async stats(): Promise<PackageStat[]> {
    return PACKAGES.map((p) => {
      const mine = this.rows.filter((r) => r.packageSlug === p.slug)
      const used = mine.filter((r) => r.claim).length
      return { packageSlug: p.slug, total: mine.length, used, remaining: mine.length - used }
    })
  }

  async listClaims(q: ClaimQuery): Promise<{ rows: ClaimRow[]; total: number }> {
    const needle = q.search?.trim().toLowerCase()
    const matches = this.rows
      .filter((r): r is Row & { claim: NonNullable<Row['claim']> } => Boolean(r.claim))
      .filter((r) => !q.packageSlug || r.packageSlug === q.packageSlug)
      .filter(
        (r) =>
          !needle ||
          r.claim.name.toLowerCase().includes(needle) ||
          r.claim.email.includes(needle) ||
          r.code.toLowerCase().includes(needle)
      )
      .sort((a, b) => b.claim.at.getTime() - a.claim.at.getTime() || b.id - a.id)
    const slice =
      q.pageSize === null ? matches : matches.slice((q.page - 1) * q.pageSize, q.page * q.pageSize)
    return {
      total: matches.length,
      rows: slice.map((r) => ({
        id: r.id,
        name: r.claim.name,
        email: r.claim.email,
        grade: r.claim.grade,
        packageSlug: r.packageSlug,
        code: r.code,
        claimedAt: r.claim.at
      }))
    }
  }
}
