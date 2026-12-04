export interface PackageOption {
  slug: string
  name: string
  label: string
  soldOut: boolean
}

export interface GradeOption {
  grade: number
  level: string
  label: string
  packages: PackageOption[]
}

export interface ClaimPayload {
  name: string
  email: string
  grade: number
  packageSlug: string
  consent: boolean
}

export interface ClaimResponse {
  code: string
  packageLabel: string
}

export interface PackageStat {
  slug: string
  label: string
  program: string
  grade: number
  level: string
  total: number
  used: number
  remaining: number
}

export interface StatsResponse {
  packages: PackageStat[]
  totals: { total: number; used: number; remaining: number }
}

export interface AddCodesResponse {
  received: number
  added: number
  duplicateCount: number
  duplicates: string[]
  repeatedInInput: number
  invalidCount: number
  invalid: string[]
}

export interface ClaimRow {
  id: number
  name: string
  email: string
  grade: number
  gradeLabel: string
  packageSlug: string
  packageLabel: string
  code: string
  claimedAt: string
}

export interface ClaimsResponse {
  rows: ClaimRow[]
  total: number
  page: number
  pageSize: number
}

export interface ClaimsFilter {
  page: number
  pageSize: number
  package?: string
  q?: string
}

export interface ImportProblem {
  line: number
  reason: string
}

export interface ImportPreview {
  rowsRead: number
  toAddCount: number
  duplicateCount: number
  duplicateInFileCount: number
  duplicateInSystemCount: number
  invalidCount: number
  invalid: ImportProblem[]
  perPackage: { slug: string; label: string; toAdd: number }[]
}

export interface ImportResult {
  rowsRead: number
  added: number
  duplicateCount: number
  duplicateInFileCount: number
  duplicateInSystemCount: number
  invalidCount: number
  invalid: ImportProblem[]
}
