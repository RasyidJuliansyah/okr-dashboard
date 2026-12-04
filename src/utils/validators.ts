const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const validateName = (v: string): true | string =>
  v.trim().length >= 2 || 'Nama minimal 2 karakter'

export const validateEmail = (v: string): true | string =>
  EMAIL.test(v.trim()) || 'Format email tidak valid'

/** Hitung kode pada teks tempelan, dengan aturan pemisah yang sama seperti server. */
export function countCodes(text: string): number {
  return new Set(text.split(/[\s,;]+/).filter(Boolean)).size
}
