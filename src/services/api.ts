import type {
  AddCodesResponse,
  ClaimPayload,
  ClaimResponse,
  ClaimsFilter,
  ClaimsResponse,
  GradeOption,
  ImportPreview,
  ImportResult,
  StatsResponse
} from '@/types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {}
  ) {
    super(message)
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
  } catch {
    throw new ApiError(0, 'NETWORK', 'Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data.error ?? 'UNKNOWN',
      data.message ?? 'Terjadi kesalahan. Coba lagi sebentar lagi.',
      data.fields ?? {}
    )
  }
  return data as T
}

const qs = (params: Record<string, string | number | undefined>): string => {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') sp.set(k, String(v))
  const s = sp.toString()
  return s ? `?${s}` : ''
}

export const api = {
  getOptions: () => request<{ grades: GradeOption[] }>('GET', '/api/options'),
  claim: (payload: ClaimPayload) => request<ClaimResponse>('POST', '/api/claim', payload),

  adminLogin: (username: string, password: string) =>
    request<{ ok: true }>('POST', '/api/admin/login', { username, password }),
  adminLogout: () => request<{ ok: true }>('POST', '/api/admin/logout'),
  adminMe: () => request<{ username: string }>('GET', '/api/admin/me'),
  adminStats: () => request<StatsResponse>('GET', '/api/admin/stats'),
  adminAddCodes: (packageSlug: string, codes: string) =>
    request<AddCodesResponse>('POST', '/api/admin/codes', { packageSlug, codes }),
  adminPreviewImport: (csv: string, packageSlug: string | null) =>
    request<ImportPreview>('POST', '/api/admin/codes/preview', { csv, packageSlug: packageSlug ?? undefined }),
  adminImport: (csv: string, packageSlug: string | null) =>
    request<ImportResult>('POST', '/api/admin/codes/import', { csv, packageSlug: packageSlug ?? undefined }),
  adminClaims: (f: ClaimsFilter) =>
    request<ClaimsResponse>('GET', `/api/admin/claims${qs({ page: f.page, pageSize: f.pageSize, package: f.package, q: f.q })}`),
  adminClaimsCsvUrl: (f: Pick<ClaimsFilter, 'package' | 'q'>) =>
    `/api/admin/claims.csv${qs({ package: f.package, q: f.q })}`
}
