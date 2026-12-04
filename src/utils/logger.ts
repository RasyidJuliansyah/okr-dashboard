/** Pembungkus console. Jangan pernah mencatat kode aktivasi atau data siswa. */
export const logger = {
  warn: (message: string): void => console.warn(`[klaim] ${message}`),
  error: (message: string, error?: unknown): void => console.error(`[klaim] ${message}`, error)
}
