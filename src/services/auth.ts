import { api, ApiError } from './api'

/** Cek sesi admin. true kalau sudah login. Error selain 401 dilempar ulang. */
export async function isAdminLoggedIn(): Promise<boolean> {
  try {
    await api.adminMe()
    return true
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return false
    throw e
  }
}
