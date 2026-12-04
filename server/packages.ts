export type Program = 'SNBT' | 'SNBP' | 'TKA'
export type Level = 'SD' | 'SMP' | 'SMA'

export interface RewardPackage {
  slug: string
  name: string
  program: Program
  grade: number
  level: Level
}

export interface GradeOption {
  grade: number
  level: Level
  label: string
}

/** Tujuh paket reward. Tiap paket punya stok kode sendiri. */
export const PACKAGES: readonly RewardPackage[] = [
  { slug: 'tka-sd-6', name: 'Paket Tryout TKA', program: 'TKA', grade: 6, level: 'SD' },
  { slug: 'tka-smp-9', name: 'Paket Tryout TKA', program: 'TKA', grade: 9, level: 'SMP' },
  { slug: 'snbp-sma-10', name: 'Paket Analisis SNBP', program: 'SNBP', grade: 10, level: 'SMA' },
  { slug: 'snbp-sma-11', name: 'Paket Analisis SNBP', program: 'SNBP', grade: 11, level: 'SMA' },
  { slug: 'snbp-sma-12', name: 'Paket Analisis SNBP', program: 'SNBP', grade: 12, level: 'SMA' },
  { slug: 'snbt-sma-11', name: 'Paket Tryout SNBT', program: 'SNBT', grade: 11, level: 'SMA' },
  { slug: 'snbt-sma-12', name: 'Paket Tryout SNBT', program: 'SNBT', grade: 12, level: 'SMA' }
]

export const GRADES: readonly GradeOption[] = [
  { grade: 6, level: 'SD', label: 'Kelas 6 SD' },
  { grade: 9, level: 'SMP', label: 'Kelas 9 SMP' },
  { grade: 10, level: 'SMA', label: 'Kelas 10 SMA' },
  { grade: 11, level: 'SMA', label: 'Kelas 11 SMA' },
  { grade: 12, level: 'SMA', label: 'Kelas 12 SMA' }
]

export const packageBySlug = (slug: string): RewardPackage | undefined =>
  PACKAGES.find((p) => p.slug === slug)

export const packagesForGrade = (grade: number): RewardPackage[] =>
  PACKAGES.filter((p) => p.grade === grade)

export const packageLabel = (p: RewardPackage): string => `${p.name} Kelas ${p.grade} ${p.level}`

export const gradeLabel = (grade: number): string =>
  GRADES.find((g) => g.grade === grade)?.label ?? `Kelas ${grade}`
