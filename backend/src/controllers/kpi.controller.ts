import { Response } from "express";
import { PrismaClient } from "@prisma/client";
import { AuthRequest } from "../middleware/auth.middleware";
import { logAudit } from "../utils/auditLogger";
import {
  KpiDepartmentError,
  kpiDepartmentInclude,
  resolveKpiDepartmentId,
  toKpiDto,
} from "../utils/kpiDepartment";

const prisma = new PrismaClient();

const VALID_BSC_PERSPECTIVES = [
  "FINANCIAL",
  "CUSTOMER",
  "INTERNAL_PROCESS",
  "LEARNING_GROWTH",
];

// GET /api/kpis — Semua role bisa melihat master KPI
export async function getAllKpis(req: AuthRequest, res: Response) {
  try {
    const { department, bscPerspective, search } = req.query;

    const where: any = {
      isActive: true,
      status: "ACTIVE",
    };

    if (department && typeof department === "string" && department !== "ALL") {
      // KPI milik departemen itu, ditambah KPI lintas departemen (department_id NULL)
      where.OR = [
        { departmentRel: { is: { value: department.toUpperCase() } } },
        { departmentId: null },
      ];
    }

    if (bscPerspective && typeof bscPerspective === "string") {
      where.bscPerspective = bscPerspective.toUpperCase();
    }

    if (search && typeof search === "string") {
      where.name = {
        contains: search,
      };
    }

    const kpis = await prisma.kpi.findMany({
      where,
      include: kpiDepartmentInclude,
      orderBy: { name: "asc" },
    });

    return res.status(200).json(kpis.map(toKpiDto));
  } catch (error) {
    console.error("Get KPIs error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// POST /api/kpis — Admin membuat Master KPI baru
export async function createKpi(req: AuthRequest, res: Response) {
  try {
    const {
      name,
      description,
      department,
      bscPerspective,
      unit,
      defaultTarget,
    } = req.body;

    if (!name || !bscPerspective || !unit) {
      return res
        .status(400)
        .json({
          message: "Nama KPI, Aspek BSC, dan Satuan (unit) wajib diisi",
        });
    }

    if (!VALID_BSC_PERSPECTIVES.includes(bscPerspective.toUpperCase())) {
      return res.status(400).json({
        message: `Aspek BSC harus salah satu dari: ${VALID_BSC_PERSPECTIVES.join(", ")}`,
      });
    }

    const departmentId = await resolveKpiDepartmentId(prisma, department);

    const newKpi = await prisma.kpi.create({
      data: {
        name,
        description: description || null,
        departmentId,
        bscPerspective: bscPerspective.toUpperCase(),
        unit,
        defaultTarget:
          defaultTarget !== undefined && defaultTarget !== null
            ? parseFloat(defaultTarget)
            : null,
      },
      include: kpiDepartmentInclude,
    });

    return res.status(201).json(toKpiDto(newKpi));
  } catch (error) {
    if (error instanceof KpiDepartmentError) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Create KPI error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// PATCH /api/kpis/:id — Admin mengedit Master KPI
export async function updateKpi(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      department,
      bscPerspective,
      unit,
      defaultTarget,
      status,
    } = req.body;

    const existing = await prisma.kpi.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: "KPI tidak ditemukan" });
    }

    if (
      bscPerspective &&
      !VALID_BSC_PERSPECTIVES.includes(bscPerspective.toUpperCase())
    ) {
      return res.status(400).json({
        message: `Aspek BSC harus salah satu dari: ${VALID_BSC_PERSPECTIVES.join(", ")}`,
      });
    }

    const departmentId =
      department !== undefined
        ? await resolveKpiDepartmentId(prisma, department)
        : undefined;

    const updated = await prisma.kpi.update({
      where: { id },
      include: kpiDepartmentInclude,
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description: description || null }),
        ...(departmentId !== undefined && { departmentId }),
        ...(bscPerspective !== undefined && {
          bscPerspective: bscPerspective.toUpperCase(),
        }),
        ...(unit !== undefined && { unit }),
        ...(defaultTarget !== undefined && {
          defaultTarget:
            defaultTarget !== null ? parseFloat(defaultTarget) : null,
        }),
        ...(status !== undefined && { status }),
      },
    });

    return res.status(200).json(toKpiDto(updated));
  } catch (error) {
    if (error instanceof KpiDepartmentError) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Update KPI error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// DELETE /api/kpis/:id — Admin menghapus Master KPI
export async function deleteKpi(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const existing = await prisma.kpi.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: "KPI tidak ditemukan" });
    }

    // ponytail: soft-delete keeps FK historical integrity intact; add hard purge when data retention policy drafted
    await prisma.kpi.update({
      where: { id },
      data: { isActive: false, status: "INACTIVE" },
    });

    await logAudit(prisma, {
      userId: req.user?.id,
      action: "STATUS_CHANGE",
      entityType: "KPI",
      entityId: id,
      oldValues: {
        name: existing.name,
        status: existing.status,
        isActive: existing.isActive,
      },
      newValues: {
        status: "INACTIVE",
        isActive: false,
      },
      req,
    });

    return res.status(200).json({ message: "KPI berhasil dinonaktifkan" });
  } catch (error) {
    console.error("Delete KPI error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// POST /api/kpis/bulk-upload — Admin import banyak Master KPI via CSV
export async function bulkUploadKpis(req: AuthRequest, res: Response) {
  try {
    const { kpis } = req.body;

    if (!Array.isArray(kpis) || kpis.length === 0) {
      return res.status(400).json({ message: "Data kpis tidak boleh kosong" });
    }

    const results = { success: 0, updated: 0, errors: [] as any[] };

    for (const [index, item] of kpis.entries()) {
      const rowNum = index + 2;

      if (!item.name || !item.bscPerspective || !item.unit) {
        results.errors.push({
          row: rowNum,
          name: item.name || "-",
          reason: "Nama KPI, Aspek BSC, dan Unit wajib diisi",
        });
        continue;
      }

      const bscUpper = item.bscPerspective.toUpperCase();
      if (!VALID_BSC_PERSPECTIVES.includes(bscUpper)) {
        results.errors.push({
          row: rowNum,
          name: item.name,
          reason: `Aspek BSC tidak valid: ${item.bscPerspective}`,
        });
        continue;
      }

      let deptId: string | null;
      try {
        deptId = await resolveKpiDepartmentId(prisma, item.department);
      } catch (err) {
        if (err instanceof KpiDepartmentError) {
          results.errors.push({ row: rowNum, name: item.name, reason: err.message });
          continue;
        }
        throw err;
      }

      try {
        const existing = await prisma.kpi.findFirst({
          where: {
            name: item.name,
            departmentId: deptId,
          },
        });

        if (existing) {
          await prisma.kpi.update({
            where: { id: existing.id },
            data: {
              description: item.description || existing.description,
              bscPerspective: bscUpper,
              unit: item.unit,
              defaultTarget: item.defaultTarget
                ? parseFloat(item.defaultTarget)
                : existing.defaultTarget,
              status: "ACTIVE",
            },
          });
          results.updated++;
        } else {
          await prisma.kpi.create({
            data: {
              name: item.name,
              description: item.description || null,
              departmentId: deptId,
              bscPerspective: bscUpper,
              unit: item.unit,
              defaultTarget: item.defaultTarget
                ? parseFloat(item.defaultTarget)
                : null,
              status: "ACTIVE",
            },
          });
          results.success++;
        }
      } catch (err) {
        console.error(`Error processing KPI row ${rowNum}:`, err);
        results.errors.push({
          row: rowNum,
          name: item.name,
          reason: "Gagal menyimpan ke database",
        });
      }
    }

    return res.status(200).json(results);
  } catch (error) {
    console.error("Bulk upload KPIs error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
