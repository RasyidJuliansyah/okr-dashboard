import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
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

const ER_DUP_ENTRY = 1062
const ER_LOCK_DEADLOCK = 1213
const INSERT_CHUNK = 500

const errno = (e: unknown): number | undefined => (e as { errno?: number }).errno

/**
 * Implementasi MySQL. Seluruh aturan "satu email satu kode" dijaga database:
 * - unique key pada claim_email
 * - satu UPDATE ... ORDER BY id LIMIT 1 yang atomik memilih sekaligus memasang kode,
 *   jadi dua klaim bersamaan tidak bisa mendapat baris yang sama.
 */
export class MysqlStore implements CodeStore {
  constructor(private readonly pool: Pool) {}

  async claim(input: ClaimInput): Promise<ClaimResult> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.claimOnce(input)
      } catch (e) {
        if (errno(e) === ER_DUP_ENTRY) return { status: 'already_claimed' }
        if (errno(e) === ER_LOCK_DEADLOCK && attempt < 3) continue
        throw e
      }
    }
  }

  private async claimOnce(input: ClaimInput): Promise<ClaimResult> {
    const conn = await this.pool.getConnection()
    try {
      await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
      await conn.beginTransaction()

      const [existing] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM activation_codes WHERE claim_email = ? LIMIT 1',
        [input.email]
      )
      if (existing.length > 0) {
        await conn.rollback()
        return { status: 'already_claimed' }
      }

      const [update] = await conn.query<ResultSetHeader>(
        `UPDATE activation_codes
            SET claimed_at = NOW(3), claim_name = ?, claim_email = ?, claim_grade = ?
          WHERE package_slug = ? AND claimed_at IS NULL
          ORDER BY id
          LIMIT 1`,
        [input.name, input.email, input.grade, input.packageSlug]
      )
      if (update.affectedRows === 0) {
        await conn.rollback()
        return { status: 'out_of_stock' }
      }

      const [rows] = await conn.query<RowDataPacket[]>(
        'SELECT code FROM activation_codes WHERE claim_email = ? LIMIT 1',
        [input.email]
      )
      await conn.commit()
      return { status: 'ok', code: String(rows[0].code) }
    } catch (e) {
      await conn.rollback().catch(() => undefined)
      throw e
    } finally {
      conn.release()
    }
  }

  async addCodes(packageSlug: string, codes: string[]): Promise<AddCodesResult> {
    return this.addEntries(codes.map((code) => ({ packageSlug, code })))
  }

  async addEntries(entries: CodeEntry[]): Promise<AddCodesResult> {
    const duplicates: string[] = []
    let added = 0
    for (let i = 0; i < entries.length; i += INSERT_CHUNK) {
      const chunk = entries.slice(i, i + INSERT_CHUNK)
      const taken = await this.existingCodes(chunk.map((e) => e.code))
      const fresh = chunk.filter((e) => !taken.has(e.code))
      duplicates.push(...chunk.filter((e) => taken.has(e.code)).map((e) => e.code))
      if (fresh.length === 0) continue
      const [res] = await this.pool.query<ResultSetHeader>(
        'INSERT IGNORE INTO activation_codes (code, package_slug) VALUES ?',
        [fresh.map((e) => [e.code, e.packageSlug])]
      )
      added += res.affectedRows
      // Baris yang diabaikan INSERT IGNORE (balapan dengan admin lain) dihitung duplikat.
      if (res.affectedRows < fresh.length) duplicates.push(...fresh.slice(res.affectedRows).map((e) => e.code))
    }
    return { added, duplicates }
  }

  async existingCodes(codes: string[]): Promise<Set<string>> {
    const found = new Set<string>()
    for (let i = 0; i < codes.length; i += INSERT_CHUNK) {
      const chunk = codes.slice(i, i + INSERT_CHUNK)
      const [rows] = await this.pool.query<RowDataPacket[]>('SELECT code FROM activation_codes WHERE code IN (?)', [chunk])
      for (const r of rows) found.add(String(r.code))
    }
    return found
  }

  async stats(): Promise<PackageStat[]> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT package_slug, COUNT(*) AS total, SUM(claimed_at IS NOT NULL) AS used
         FROM activation_codes GROUP BY package_slug`
    )
    const bySlug = new Map(rows.map((r) => [String(r.package_slug), r]))
    return PACKAGES.map((p) => {
      const r = bySlug.get(p.slug)
      const total = Number(r?.total ?? 0)
      const used = Number(r?.used ?? 0)
      return { packageSlug: p.slug, total, used, remaining: total - used }
    })
  }

  async listClaims(q: ClaimQuery): Promise<{ rows: ClaimRow[]; total: number }> {
    const where: string[] = ['claimed_at IS NOT NULL']
    const params: unknown[] = []
    if (q.packageSlug) {
      where.push('package_slug = ?')
      params.push(q.packageSlug)
    }
    const needle = q.search?.trim()
    if (needle) {
      const like = `%${needle.replace(/[\\%_]/g, '\\$&')}%`
      where.push('(claim_name LIKE ? OR claim_email LIKE ? OR code LIKE ?)')
      params.push(like, like, like)
    }
    const clause = where.join(' AND ')

    const [count] = await this.pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS n FROM activation_codes WHERE ${clause}`,
      params
    )
    const paging = q.pageSize === null ? '' : ' LIMIT ? OFFSET ?'
    const pagingParams = q.pageSize === null ? [] : [q.pageSize, (q.page - 1) * q.pageSize]
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT id, code, package_slug, claimed_at, claim_name, claim_email, claim_grade
         FROM activation_codes WHERE ${clause}
        ORDER BY claimed_at DESC, id DESC${paging}`,
      [...params, ...pagingParams]
    )
    return {
      total: Number(count[0].n),
      rows: rows.map((r) => ({
        id: Number(r.id),
        name: String(r.claim_name),
        email: String(r.claim_email),
        grade: Number(r.claim_grade),
        packageSlug: String(r.package_slug),
        code: String(r.code),
        claimedAt: new Date(r.claimed_at)
      }))
    }
  }
}
