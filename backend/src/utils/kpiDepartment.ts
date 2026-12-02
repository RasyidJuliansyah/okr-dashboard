import { PrismaClient } from "@prisma/client";

// Kontrak API tetap memakai kode departemen (mis. "B2C") dan "ALL" untuk KPI lintas departemen.
// Di database, relasinya lewat kpi.department_id (FK ke department.id), NULL = semua departemen.

export const ALL_DEPARTMENTS = "ALL";

export class KpiDepartmentError extends Error {}

// Kode departemen -> department.id. "ALL" atau kosong -> null.
export async function resolveKpiDepartmentId(
  prisma: PrismaClient,
  value?: string | null,
): Promise<string | null> {
  const code = (value ?? "").toString().trim().toUpperCase();
  if (!code || code === ALL_DEPARTMENTS) return null;
  const dept = await prisma.department.findUnique({
    where: { value: code },
    select: { id: true },
  });
  if (!dept) throw new KpiDepartmentError(`Departemen tidak ditemukan: ${code}`);
  return dept.id;
}

// Dipakai pada include Prisma agar kode departemen ikut terbaca.
export const kpiDepartmentInclude = {
  departmentRel: { select: { value: true } },
} as const;

// Ubah hasil query Kpi menjadi bentuk lama: field `department` berisi kode atau "ALL".
export function toKpiDto<T extends { departmentRel?: { value: string } | null }>(
  kpi: T,
): Omit<T, "departmentRel"> & { department: string } {
  const { departmentRel, ...rest } = kpi;
  return { ...rest, department: departmentRel?.value ?? ALL_DEPARTMENTS };
}
