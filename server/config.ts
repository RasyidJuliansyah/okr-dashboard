export interface AppConfig {
  port: number
  isProd: boolean
  databaseUrl: string
  adminUsername: string
  adminPassword: string
  sessionSecret: string
  trustProxy: number
}

/** Baca dan validasi environment variable. Gagal cepat kalau ada yang kurang. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const need = (key: string): string => {
    const value = env[key]?.trim()
    if (!value) throw new Error(`Variabel environment ${key} wajib diisi`)
    return value
  }
  const sessionSecret = need('SESSION_SECRET')
  if (sessionSecret.length < 32) throw new Error('SESSION_SECRET minimal 32 karakter')
  const adminPassword = need('ADMIN_PASSWORD')
  if (adminPassword.length < 10) throw new Error('ADMIN_PASSWORD minimal 10 karakter')

  return {
    port: Number(env.PORT ?? 3000),
    isProd: env.NODE_ENV === 'production',
    databaseUrl: env.DATABASE_URL?.trim() ?? '',
    adminUsername: need('ADMIN_USERNAME'),
    adminPassword,
    sessionSecret,
    trustProxy: Number(env.TRUST_PROXY ?? 0)
  }
}
