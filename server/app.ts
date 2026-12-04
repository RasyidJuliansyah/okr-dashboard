import { createHash, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import cookieParser from 'cookie-parser'
import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import jwt from 'jsonwebtoken'
import type { AppConfig } from './config'
import { formatWib, toCsv } from './csv'
import { MAX_IMPORT_ROWS, parseImport, type ParsedImport } from './csvImport'
import {
  GRADES,
  PACKAGES,
  gradeLabel,
  packageBySlug,
  packageLabel,
  packagesForGrade
} from './packages'
import type { CodeStore } from './store'
import {
  MAX_CODES_PER_REQUEST,
  addCodesSchema,
  claimSchema,
  claimsQuerySchema,
  fieldErrors,
  importSchema,
  loginSchema,
  parseCodes
} from './validation'

export interface AppOptions {
  store: CodeStore
  config: AppConfig
  /** Matikan rate limit hanya di tes. */
  rateLimits?: boolean
  /** Folder hasil build frontend. Kalau ada, disajikan oleh server ini. */
  webDir?: string
}

const COOKIE = 'adm_session'
const SESSION_HOURS = 12

const digest = (s: string): Buffer => createHash('sha256').update(s).digest()
const safeEqual = (a: string, b: string): boolean => timingSafeEqual(digest(a), digest(b))

export function createApp({ store, config, rateLimits = true, webDir }: AppOptions): express.Express {
  const app = express()
  app.disable('x-powered-by')
  if (config.trustProxy > 0) app.set('trust proxy', config.trustProxy)
  app.use(helmet())
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  const noLimit: RequestHandler = (_req, _res, next) => next()
  // Banyak siswa bisa memakai satu jaringan sekolah, jadi batas klaim dibuat longgar.
  const claimLimiter = rateLimits
    ? rateLimit({ windowMs: 15 * 60_000, limit: 100, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'RATE_LIMITED', message: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' } })
    : noLimit

  const requireAdmin: RequestHandler = (req, res, next) => {
    const token = req.cookies?.[COOKIE]
    try {
      if (typeof token !== 'string') throw new Error('no token')
      jwt.verify(token, config.sessionSecret, { algorithms: ['HS256'] })
      next()
    } catch {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Silakan login sebagai admin.' })
    }
  }

  const api = express.Router()
  api.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })

  // ---------- Publik ----------

  api.get('/options', async (_req, res) => {
    const remaining = new Map((await store.stats()).map((s) => [s.packageSlug, s.remaining]))
    res.json({
      grades: GRADES.map((g) => ({
        ...g,
        packages: packagesForGrade(g.grade).map((p) => ({
          slug: p.slug,
          name: p.name,
          label: packageLabel(p),
          soldOut: (remaining.get(p.slug) ?? 0) <= 0
        }))
      }))
    })
  })

  api.post('/claim', claimLimiter, async (req, res) => {
    const parsed = claimSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION', message: 'Data belum lengkap atau tidak valid.', fields: fieldErrors(parsed.error) })
      return
    }
    const { name, email, grade, packageSlug } = parsed.data
    const pkg = packageBySlug(packageSlug)
    if (!pkg || pkg.grade !== grade) {
      res.status(400).json({ error: 'INVALID_PACKAGE', message: 'Paket tidak tersedia untuk kelas yang dipilih.' })
      return
    }
    const result = await store.claim({ name, email, grade, packageSlug })
    if (result.status === 'ok') {
      res.json({ code: result.code, packageLabel: packageLabel(pkg) })
    } else if (result.status === 'already_claimed') {
      const message = 'Email ini sudah pernah mengambil kode. Satu email hanya bisa mengambil satu kode.'
      res.status(409).json({ error: 'ALREADY_CLAIMED', message, fields: { email: message } })
    } else {
      res.status(409).json({ error: 'OUT_OF_STOCK', message: 'Kode untuk paket ini sudah habis. Silakan pilih paket lain atau hubungi tim Skolla.' })
    }
  })

  // ---------- Admin ----------

  // Tidak ada batas percobaan login: keputusan PM (dibatalkan dari requirement PRD).
  api.post('/admin/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body)
    const ok =
      parsed.success &&
      safeEqual(parsed.data.username, config.adminUsername) &&
      safeEqual(parsed.data.password, config.adminPassword)
    if (!ok) {
      res.status(401).json({ error: 'INVALID_LOGIN', message: 'Username atau password salah.' })
      return
    }
    const token = jwt.sign({ sub: 'admin' }, config.sessionSecret, { algorithm: 'HS256', expiresIn: `${SESSION_HOURS}h` })
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.isProd,
      maxAge: SESSION_HOURS * 3_600_000,
      path: '/'
    })
    res.json({ ok: true })
  })

  api.post('/admin/logout', (_req, res) => {
    res.clearCookie(COOKIE, { path: '/' })
    res.json({ ok: true })
  })

  api.get('/admin/me', requireAdmin, (_req, res) => {
    res.json({ username: config.adminUsername })
  })

  api.get('/admin/stats', requireAdmin, async (_req, res) => {
    const stats = await store.stats()
    const bySlug = new Map(stats.map((s) => [s.packageSlug, s]))
    const packages = PACKAGES.map((p) => {
      const s = bySlug.get(p.slug)
      return {
        slug: p.slug,
        label: packageLabel(p),
        program: p.program,
        grade: p.grade,
        level: p.level,
        total: s?.total ?? 0,
        used: s?.used ?? 0,
        remaining: s?.remaining ?? 0
      }
    })
    const totals = packages.reduce(
      (acc, p) => ({ total: acc.total + p.total, used: acc.used + p.used, remaining: acc.remaining + p.remaining }),
      { total: 0, used: 0, remaining: 0 }
    )
    res.json({ packages, totals })
  })

  api.post('/admin/codes', requireAdmin, async (req, res) => {
    const parsed = addCodesSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION', message: 'Input tidak valid.', fields: fieldErrors(parsed.error) })
      return
    }
    const { codes, invalid, repeatedInInput } = parseCodes(parsed.data.codes)
    if (codes.length > MAX_CODES_PER_REQUEST) {
      res.status(400).json({ error: 'TOO_MANY', message: `Maksimal ${MAX_CODES_PER_REQUEST} kode sekali input. Bagi menjadi beberapa kali.` })
      return
    }
    if (codes.length === 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'Tidak ada kode yang valid pada teks yang ditempel.', invalid: invalid.slice(0, 50) })
      return
    }
    const result = await store.addCodes(parsed.data.packageSlug, codes)
    res.json({
      received: codes.length + repeatedInInput + invalid.length,
      added: result.added,
      duplicateCount: result.duplicates.length,
      duplicates: result.duplicates.slice(0, 50),
      repeatedInInput,
      invalidCount: invalid.length,
      invalid: invalid.slice(0, 50)
    })
  })

  // Impor CSV: pratinjau dan simpan memakai pembacaan yang sama, supaya hasilnya cocok.
  const readImport = (req: Request, res: Response): ParsedImport | null => {
    const parsed = importSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION', message: 'Input tidak valid.', fields: fieldErrors(parsed.error) })
      return null
    }
    const packageSlug = parsed.data.packageSlug || null
    if (packageSlug && !packageBySlug(packageSlug)) {
      res.status(400).json({
        error: 'INVALID_PACKAGE',
        message: `Paket tidak dikenal. Slug yang berlaku: ${PACKAGES.map((p) => p.slug).join(', ')}.`
      })
      return null
    }
    const result = parseImport(parsed.data.csv, packageSlug)
    if (result.rowsRead > MAX_IMPORT_ROWS) {
      res.status(400).json({ error: 'TOO_MANY', message: `Maksimal ${MAX_IMPORT_ROWS} baris sekali unggah. Bagi file menjadi beberapa bagian.` })
      return null
    }
    if (result.rowsRead === 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'File tidak berisi baris kode.' })
      return null
    }
    return result
  }

  const importSummary = (r: ParsedImport) => ({
    rowsRead: r.rowsRead,
    duplicateInFileCount: r.duplicateInFile,
    invalidCount: r.invalid.length,
    invalid: r.invalid.slice(0, 200)
  })

  api.post('/admin/codes/preview', requireAdmin, async (req, res) => {
    const parsed = readImport(req, res)
    if (!parsed) return
    const existing = await store.existingCodes(parsed.entries.map((e) => e.code))
    const toAdd = parsed.entries.filter((e) => !existing.has(e.code))
    const perPackage = PACKAGES.map((p) => ({
      slug: p.slug,
      label: packageLabel(p),
      toAdd: toAdd.filter((e) => e.packageSlug === p.slug).length
    })).filter((p) => p.toAdd > 0)
    res.json({
      ...importSummary(parsed),
      toAddCount: toAdd.length,
      duplicateInSystemCount: existing.size,
      duplicateCount: parsed.duplicateInFile + existing.size,
      perPackage
    })
  })

  api.post('/admin/codes/import', requireAdmin, async (req, res) => {
    const parsed = readImport(req, res)
    if (!parsed) return
    if (parsed.entries.length === 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'Tidak ada kode yang valid untuk disimpan.', ...importSummary(parsed) })
      return
    }
    const result = await store.addEntries(parsed.entries.map(({ packageSlug, code }) => ({ packageSlug, code })))
    res.json({
      ...importSummary(parsed),
      added: result.added,
      duplicateInSystemCount: result.duplicates.length,
      duplicateCount: parsed.duplicateInFile + result.duplicates.length,
      duplicates: result.duplicates.slice(0, 50)
    })
  })

  const toClaimJson = (r: Awaited<ReturnType<CodeStore['listClaims']>>['rows'][number]) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    grade: r.grade,
    gradeLabel: gradeLabel(r.grade),
    packageSlug: r.packageSlug,
    packageLabel: packageBySlug(r.packageSlug) ? packageLabel(packageBySlug(r.packageSlug)!) : r.packageSlug,
    code: r.code,
    claimedAt: r.claimedAt.toISOString()
  })

  api.get('/admin/claims', requireAdmin, async (req, res) => {
    const parsed = claimsQuerySchema.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION', message: 'Parameter tidak valid.' })
      return
    }
    const { page, pageSize, package: packageSlug, q } = parsed.data
    const { rows, total } = await store.listClaims({ page, pageSize, packageSlug, search: q })
    res.json({ rows: rows.map(toClaimJson), total, page, pageSize })
  })

  api.get('/admin/claims.csv', requireAdmin, async (req, res) => {
    const parsed = claimsQuerySchema.safeParse(req.query)
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION', message: 'Parameter tidak valid.' })
      return
    }
    const { package: packageSlug, q } = parsed.data
    const { rows } = await store.listClaims({ page: 1, pageSize: null, packageSlug, search: q })
    const csv = toCsv(
      ['Waktu klaim (WIB)', 'Nama', 'Email', 'Kelas', 'Paket', 'Kode'],
      rows.map((r) => {
        const j = toClaimJson(r)
        return [formatWib(r.claimedAt), j.name, j.email, j.gradeLabel, j.packageLabel, j.code]
      })
    )
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="klaim-kode.csv"')
    res.send(csv)
  })

  api.use((_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND' })
  })
  app.use('/api', api)

  // ---------- Frontend hasil build ----------

  if (webDir && fs.existsSync(path.join(webDir, 'index.html'))) {
    app.use(express.static(webDir, { index: false, maxAge: '1h' }))
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next()
      res.sendFile(path.join(webDir, 'index.html'))
    })
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const type = (err as { type?: string }).type
    if (type === 'entity.parse.failed' || type === 'entity.too.large') {
      res.status(400).json({ error: 'BAD_REQUEST', message: 'Isi permintaan tidak valid.' })
      return
    }
    console.error(JSON.stringify({ level: 'error', msg: err instanceof Error ? err.message : 'unknown error', stack: err instanceof Error ? err.stack : undefined }))
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Terjadi kesalahan. Coba lagi sebentar lagi.' })
  })

  return app
}
