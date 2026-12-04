import { z } from 'zod'
import { GRADES, packageBySlug } from './packages'

const gradeValues = GRADES.map((g) => g.grade)

export const claimSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(120, 'Nama maksimal 120 karakter')
    .transform((s) => s.replace(/\s+/g, ' ')),
  email: z.string().trim().toLowerCase().max(254, 'Email terlalu panjang').pipe(z.email('Format email tidak valid')),
  grade: z.number().int().refine((g) => gradeValues.includes(g), 'Kelas tidak dikenal'),
  packageSlug: z.string().min(1, 'Pilih paket reward'),
  consent: z.literal(true, { error: 'Persetujuan penggunaan data wajib dicentang' })
})

export const loginSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(200)
})

export const addCodesSchema = z.object({
  packageSlug: z.string().refine((s) => packageBySlug(s) !== undefined, 'Paket tidak dikenal'),
  codes: z.string().min(1, 'Tempel minimal satu kode').max(500_000, 'Terlalu banyak teks')
})

export const MAX_IMPORT_TEXT = 1_000_000

/** Body impor CSV. packageSlug hanya dipakai untuk file satu kolom. */
export const importSchema = z.object({
  csv: z.string().min(1, 'Pilih file atau tempel isinya').max(MAX_IMPORT_TEXT, 'File terlalu besar'),
  packageSlug: z.string().optional()
})

export const claimsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  package: z.string().optional(),
  q: z.string().max(100).optional()
})

export const MAX_CODES_PER_REQUEST = 5000
export const MAX_CODE_LENGTH = 64

export interface ParsedCodes {
  codes: string[]
  invalid: string[]
  repeatedInInput: number
}

/** Pecah teks tempelan menjadi daftar kode. Pemisah: baris baru, spasi, koma, atau titik koma. */
export function parseCodes(text: string): ParsedCodes {
  const seen = new Set<string>()
  const codes: string[] = []
  const invalid: string[] = []
  let repeatedInInput = 0
  for (const token of text.split(/[\s,;]+/)) {
    if (!token) continue
    // eslint-disable-next-line no-control-regex
    if (token.length > MAX_CODE_LENGTH || /[\x00-\x1f\x7f]/.test(token)) {
      invalid.push(token.slice(0, 80))
      continue
    }
    if (seen.has(token)) {
      repeatedInInput++
      continue
    }
    seen.add(token)
    codes.push(token)
  }
  return { codes, invalid, repeatedInInput }
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!(key in out)) out[key] = issue.message
  }
  return out
}
