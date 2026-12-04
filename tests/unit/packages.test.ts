import { describe, expect, it } from 'vitest'
import { GRADES, PACKAGES, packageLabel, packagesForGrade } from '../../server/packages'

describe('paket reward', () => {
  it('ada tujuh paket dengan slug unik', () => {
    expect(PACKAGES).toHaveLength(7)
    expect(new Set(PACKAGES.map((p) => p.slug)).size).toBe(7)
  })

  it('paket yang tampil mengikuti kelas', () => {
    const names = (g: number) => packagesForGrade(g).map(packageLabel)
    expect(names(6)).toEqual(['Paket Tryout TKA Kelas 6 SD'])
    expect(names(9)).toEqual(['Paket Tryout TKA Kelas 9 SMP'])
    expect(names(10)).toEqual(['Paket Analisis SNBP Kelas 10 SMA'])
    expect(names(11).sort()).toEqual(['Paket Analisis SNBP Kelas 11 SMA', 'Paket Tryout SNBT Kelas 11 SMA'])
    expect(names(12).sort()).toEqual(['Paket Analisis SNBP Kelas 12 SMA', 'Paket Tryout SNBT Kelas 12 SMA'])
  })

  it('setiap kelas punya minimal satu paket', () => {
    for (const g of GRADES) expect(packagesForGrade(g.grade).length).toBeGreaterThan(0)
  })
})
