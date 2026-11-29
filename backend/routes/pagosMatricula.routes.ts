import { Router, Request, Response } from "express";
import crypto from "crypto";
import path from "path";
import fs from "fs";
import { EstadoPagoMatricula } from "@prisma/client";
import { prisma } from "../db";

const router = Router();

const HORAS_REINTENTO_RECHAZO = 48;
const BATCH_CHUNK_SIZE = 50;
const MAX_BATCH_IDS = 500;

const ESTADOS_VALIDOS: EstadoPagoMatricula[] = [
  "PENDIENTE_SUBIDA",
  "EN_REVISION",
  "OBSERVADO_RECHAZADO",
  "CONFIRMADO",
  "COMPLETADO",
];

// Ajusta esta carpeta si en tu ruta de subida de vouchers usas otro subdirectorio
const vouchersUploadDir = path.join(__dirname, "../uploads/vouchers");

type RawImportRecord = Record<string, unknown>;

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function resolveSafeVoucherPath(
  voucherUrl: string | null | undefined
): string | null {
  if (!voucherUrl) return null;
  const safeName = path.basename(String(voucherUrl).trim());
  if (!safeName || safeName === "." || safeName === "..") return null;

  const resolvedBase = path.resolve(vouchersUploadDir);
  const resolvedFile = path.resolve(vouchersUploadDir, safeName);
  if (!resolvedFile.startsWith(resolvedBase + path.sep)) return null;
  return resolvedFile;
}

async function eliminarVoucherFisico(
  voucherUrl: string | null | undefined
): Promise<void> {
  const filePath = resolveSafeVoucherPath(voucherUrl);
  if (!filePath) return;

  try {
    await fs.promises.unlink(filePath);
  } catch (err: unknown) {
    const fsErr = err as { code?: string };
    if (fsErr?.code !== "ENOENT") {
      console.error(
        `Error al eliminar archivo de voucher ${path.basename(filePath)}:`,
        err
      );
    }
  }
}

async function limpiarVouchersEnBloques(
  voucherUrls: (string | null | undefined)[]
): Promise<void> {
  const validas = voucherUrls.filter((u): u is string => Boolean(u));
  if (validas.length === 0) return;

  const chunks = chunkArray(validas, BATCH_CHUNK_SIZE);
  for (const chunk of chunks) {
    await Promise.allSettled(chunk.map((url) => eliminarVoucherFisico(url)));
  }
}

function verificarPasswordPago(
  passwordIngresada: string,
  hashAlmacenado: string
): boolean {
  const partes = hashAlmacenado.split(":");
  if (partes.length !== 2) return false;

  const [salt, hashHex] = partes;
  const hashBuffer = Buffer.from(hashHex, "hex");
  const derivadaBuffer = crypto.scryptSync(
    passwordIngresada.trim().toUpperCase(),
    salt,
    64
  );

  if (hashBuffer.length !== derivadaBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, derivadaBuffer);
}

function evaluarDisponibilidadSubida(pago: {
  estado: EstadoPagoMatricula;
  accesoHabilitado: boolean;
  habilitadoHasta: Date | null;
}) {
  const ahora = new Date();

  if (pago.estado === "CONFIRMADO" || pago.estado === "COMPLETADO") {
    return {
      puedeSubir: false,
      plazoVencido: false,
      motivoBloqueo: "El pago ya fue gestionado o cerrado.",
    };
  }

  if (pago.estado === "EN_REVISION") {
    return {
      puedeSubir: false,
      plazoVencido: false,
      motivoBloqueo:
        "Tu comprobante ya fue enviado y se encuentra en revisión.",
    };
  }

  if (pago.estado === "OBSERVADO_RECHAZADO") {
    if (!pago.habilitadoHasta || ahora > new Date(pago.habilitadoHasta)) {
      return {
        puedeSubir: false,
        plazoVencido: true,
        motivoBloqueo:
          "El plazo de 48 horas para reenviar el comprobante ha vencido.",
      };
    }
    return { puedeSubir: true, plazoVencido: false, motivoBloqueo: null };
  }

  if (!pago.accesoHabilitado) {
    return {
      puedeSubir: false,
      plazoVencido: false,
      motivoBloqueo:
        "El acceso para subir comprobante se encuentra cerrado.",
    };
  }

  return { puedeSubir: true, plazoVencido: false, motivoBloqueo: null };
}

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { codigoPago, passwordPago } = req.body;

    if (!codigoPago || !passwordPago) {
      return res
        .status(400)
        .json({ error: "Debes ingresar tu ID de pago y contraseña." });
    }

    const pago = await prisma.pagoMatricula.findUnique({
      where: { codigoPago: String(codigoPago).trim().toUpperCase() },
      include: {
        matricula: {
          select: {
            id: true,
            sede: true,
            nombresEstudiante: true,
            apellidosEstudiante: true,
            dniEstudiante: true,
            nivel: true,
            grado: true,
            nombresApoderado: true,
          },
        },
      },
    });

    if (
      !pago ||
      !verificarPasswordPago(String(passwordPago), pago.passwordPago)
    ) {
      return res.status(401).json({
        error: "Credenciales inválidas. Verifica tu ID de pago y contraseña.",
      });
    }

    const disponibilidad = evaluarDisponibilidadSubida(pago);

    if (
      pago.estado === "OBSERVADO_RECHAZADO" &&
      disponibilidad.plazoVencido &&
      pago.accesoHabilitado
    ) {
      await prisma.pagoMatricula.update({
        where: { id: pago.id },
        data: { accesoHabilitado: false },
      });
    }

    return res.json({
      message: "Acceso concedido",
      pago: {
        id: pago.id,
        codigoPago: pago.codigoPago,
        estado: pago.estado,
        accesoHabilitado: disponibilidad.puedeSubir,
        habilitadoHasta: pago.habilitadoHasta,
        puedeSubir: disponibilidad.puedeSubir,
        plazoVencido: disponibilidad.plazoVencido,
        motivoBloqueo: disponibilidad.motivoBloqueo,
        mensajeAdmin: pago.mensajeAdmin,
        numeroOperacion: pago.numeroOperacion,
        bancoOrigen: pago.bancoOrigen,
        montoPagado: pago.montoPagado,
        voucherUrl: pago.voucherUrl,
        fechaSubidaVoucher: pago.fechaSubidaVoucher,
        fechaRevision: pago.fechaRevision,
      },
      matricula: pago.matricula,
    });
  } catch (error) {
    console.error("Error en login de pagos-institucional:", error);
    return res
      .status(500)
      .json({ error: "Error interno al validar credenciales de pago." });
  }
});

router.post("/subir-voucher", async (req: Request, res: Response) => {
  try {
    const {
      codigoPago,
      passwordPago,
      voucherUrl,
      numeroOperacion,
      bancoOrigen,
      montoPagado,
    } = req.body;

    if (!codigoPago || !passwordPago || !voucherUrl) {
      return res.status(400).json({
        error: "Faltan datos obligatorios para registrar el voucher.",
      });
    }

    const codigoNormalizado = String(codigoPago).trim().toUpperCase();

    const pago = await prisma.pagoMatricula.findUnique({
      where: { codigoPago: codigoNormalizado },
    });

    if (
      !pago ||
      !verificarPasswordPago(String(passwordPago), pago.passwordPago)
    ) {
      return res.status(401).json({ error: "Credenciales inválidas." });
    }

    const disponibilidad = evaluarDisponibilidadSubida(pago);
    if (!disponibilidad.puedeSubir) {
      return res.status(403).json({
        error:
          disponibilidad.motivoBloqueo ||
          "No está habilitada la subida de comprobante para este ID.",
      });
    }

    if (numeroOperacion && String(numeroOperacion).trim() !== "") {
      const opLimpia = String(numeroOperacion).trim();
      const duplicado = await prisma.pagoMatricula.findFirst({
        where: {
          numeroOperacion: opLimpia,
          NOT: { id: pago.id },
        },
      });

      if (duplicado) {
        return res.status(409).json({
          error:
            "Este número de operación ya fue registrado en otra solicitud.",
        });
      }
    }

    const voucherAnterior = pago.voucherUrl;
    const nuevoVoucher = String(voucherUrl).trim();

    const pagoActualizado = await prisma.pagoMatricula.update({
      where: { id: pago.id },
      data: {
        voucherUrl: nuevoVoucher,
        numeroOperacion: numeroOperacion
          ? String(numeroOperacion).trim()
          : null,
        bancoOrigen: bancoOrigen ? String(bancoOrigen).trim() : null,
        montoPagado:
          montoPagado !== undefined &&
          montoPagado !== null &&
          montoPagado !== ""
            ? Number(montoPagado)
            : null,
        fechaSubidaVoucher: new Date(),
        estado: "EN_REVISION",
        accesoHabilitado: false,
      },
    });

    if (voucherAnterior && voucherAnterior !== nuevoVoucher) {
      await eliminarVoucherFisico(voucherAnterior);
    }

    return res.json({
      message:
        "Comprobante enviado. Tu solicitud quedó en revisión y el ID se cerró temporalmente.",
      pago: {
        id: pagoActualizado.id,
        codigoPago: pagoActualizado.codigoPago,
        estado: pagoActualizado.estado,
        accesoHabilitado: pagoActualizado.accesoHabilitado,
        fechaSubidaVoucher: pagoActualizado.fechaSubidaVoucher,
      },
    });
  } catch (error) {
    console.error("Error al subir voucher:", error);
    return res
      .status(500)
      .json({ error: "Error interno al guardar el comprobante de pago." });
  }
});

router.get("/", async (_req: Request, res: Response) => {
  try {
    const pagos = await prisma.pagoMatricula.findMany({
      include: {
        matricula: true,
      },
      orderBy: { updatedAt: "desc" },
    });
    return res.json(pagos);
  } catch (error) {
    console.error("Error al listar pagos de matrícula:", error);
    return res
      .status(500)
      .json({ error: "Error al obtener los registros de pago." });
  }
});

router.patch("/:id/estado", async (req: Request, res: Response) => {
  try {
    const pagoId = Number(req.params.id);
    if (!Number.isInteger(pagoId) || pagoId <= 0) {
      return res.status(400).json({ error: "ID de pago inválido." });
    }

    const { estado, mensajeAdmin, revisadoPor } = req.body;

    if (!ESTADOS_VALIDOS.includes(estado)) {
      return res.status(400).json({ error: "Estado de pago no válido." });
    }

    const ahora = new Date();
    let accesoHabilitado = false;
    let habilitadoHasta: Date | null = null;

    if (estado === "OBSERVADO_RECHAZADO") {
      accesoHabilitado = true;
      habilitadoHasta = new Date(
        ahora.getTime() + HORAS_REINTENTO_RECHAZO * 60 * 60 * 1000
      );
    } else if (estado === "PENDIENTE_SUBIDA") {
      accesoHabilitado = true;
      habilitadoHasta = null;
    } else {
      accesoHabilitado = false;
      habilitadoHasta = null;
    }

    const pagoActualizado = await prisma.pagoMatricula.update({
      where: { id: pagoId },
      data: {
        estado,
        accesoHabilitado,
        habilitadoHasta,
        mensajeAdmin:
          mensajeAdmin !== undefined && String(mensajeAdmin).trim() !== ""
            ? String(mensajeAdmin).trim()
            : null,
        revisadoPor: revisadoPor ? String(revisadoPor).trim() : null,
        fechaRevision: ahora,
      },
      include: {
        matricula: true,
      },
    });

    return res.json({
      message: "Estado de pago actualizado correctamente",
      data: pagoActualizado,
    });
  } catch (error: unknown) {
    const prismaError = error as { code?: string };
    if (prismaError?.code === "P2025") {
      return res.status(404).json({ error: "El registro de pago no existe." });
    }
    console.error("Error al actualizar estado de pago:", error);
    return res
      .status(500)
      .json({ error: "Error al actualizar el estado del pago." });
  }
});

router.post("/importar", async (req: Request, res: Response) => {
  try {
    const registros: RawImportRecord[] = Array.isArray(req.body?.pagos)
      ? (req.body.pagos as RawImportRecord[])
      : Array.isArray(req.body)
        ? (req.body as RawImportRecord[])
        : [];

    if (registros.length === 0) {
      return res
        .status(400)
        .json({ error: "No se enviaron registros válidos para importar." });
    }

    let actualizados = 0;
    const chunks = chunkArray(registros, BATCH_CHUNK_SIZE);

    for (const chunk of chunks) {
      const codigosChunk = Array.from(
        new Set(
          chunk
            .map((raw) => raw.codigopago ?? raw.codigoPago)
            .filter((val): val is string | number =>
              typeof val === "string" || typeof val === "number"
                ? String(val).trim() !== ""
                : false
            )
            .map((val) => String(val).trim().toUpperCase())
        )
      );

      if (codigosChunk.length === 0) continue;

      const existentes = await prisma.pagoMatricula.findMany({
        where: { codigoPago: { in: codigosChunk } },
      });

      const mapaExistentes = new Map(
        existentes.map((item) => [item.codigoPago.toUpperCase(), item])
      );

      const fechaRevision = new Date();
      const operaciones = [];

      for (const raw of chunk) {
        const codigoRaw = raw.codigopago ?? raw.codigoPago;
        if (!codigoRaw || String(codigoRaw).trim() === "") continue;

        const codigoPago = String(codigoRaw).trim().toUpperCase();
        const existente = mapaExistentes.get(codigoPago);
        if (!existente) continue;

        const estadoRaw = String(raw.estado ?? existente.estado)
          .trim()
          .toUpperCase() as EstadoPagoMatricula;
        const estadoFinal = ESTADOS_VALIDOS.includes(estadoRaw)
          ? estadoRaw
          : existente.estado;

        const mensajeRaw = raw.mensajeadmin ?? raw.mensajeAdmin;
        const revisadoRaw = raw.revisadopor ?? raw.revisadoPor;

        operaciones.push(
          prisma.pagoMatricula.update({
            where: { id: existente.id },
            data: {
              estado: estadoFinal,
              mensajeAdmin:
                mensajeRaw !== undefined && String(mensajeRaw).trim() !== ""
                  ? String(mensajeRaw).trim()
                  : existente.mensajeAdmin,
              revisadoPor:
                revisadoRaw !== undefined && String(revisadoRaw).trim() !== ""
                  ? String(revisadoRaw).trim()
                  : existente.revisadoPor,
              fechaRevision,
            },
          })
        );
      }

      if (operaciones.length > 0) {
        await prisma.$transaction(operaciones);
        actualizados += operaciones.length;
      }
    }

    return res.json({
      message: `Importación completada. Registros actualizados: ${actualizados}.`,
      actualizados,
    });
  } catch (error) {
    console.error("Error al importar pagos de matrícula:", error);
    return res
      .status(500)
      .json({ error: "Error interno al importar registros de pago." });
  }
});

// Eliminación por lote (seleccionados o tabla) en bloques para evitar saturación
router.post("/eliminar-lote", async (req: Request, res: Response) => {
  try {
    const rawIds: unknown[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const ids: number[] = Array.from<number>(
      new Set<number>(
        rawIds
          .map((n: unknown): number => Number(n))
          .filter((n: number): n is number => Number.isInteger(n) && n > 0)
      )
    );

    if (ids.length === 0) {
      return res
        .status(400)
        .json({ error: "Debes enviar al menos un ID válido para eliminar." });
    }

    if (ids.length > MAX_BATCH_IDS) {
      return res.status(400).json({
        error: `Puedes eliminar hasta ${MAX_BATCH_IDS} registros por lote.`,
      });
    }

    const chunks = chunkArray(ids, BATCH_CHUNK_SIZE);
    let totalEliminados = 0;
    const vouchersAEliminar: (string | null)[] = [];

    for (const chunkIds of chunks) {
      const pagosConVoucher = await prisma.pagoMatricula.findMany({
        where: { id: { in: chunkIds }, voucherUrl: { not: null } },
        select: { voucherUrl: true },
      });

      for (const pago of pagosConVoucher) {
        vouchersAEliminar.push(pago.voucherUrl);
      }

      const resultado = await prisma.pagoMatricula.deleteMany({
        where: { id: { in: chunkIds } },
      });

      totalEliminados += resultado.count;
    }

    await limpiarVouchersEnBloques(vouchersAEliminar);

    return res.json({
      message: "Registros eliminados correctamente",
      eliminados: totalEliminados,
    });
  } catch (error) {
    console.error("Error al eliminar pagos en lote:", error);
    return res
      .status(500)
      .json({ error: "Error interno al eliminar los registros." });
  }
});

// Eliminación individual por ID
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const pagoId = Number(req.params.id);
    if (!Number.isInteger(pagoId) || pagoId <= 0) {
      return res.status(400).json({ error: "ID de pago inválido." });
    }

    const pagoExistente = await prisma.pagoMatricula.findUnique({
      where: { id: pagoId },
      select: { voucherUrl: true },
    });

    if (!pagoExistente) {
      return res.status(404).json({ error: "El registro de pago no existe." });
    }

    await prisma.pagoMatricula.delete({
      where: { id: pagoId },
    });

    await eliminarVoucherFisico(pagoExistente.voucherUrl);

    return res.json({
      message: "Registro de pago eliminado correctamente",
      id: pagoId,
    });
  } catch (error: unknown) {
    const prismaError = error as { code?: string };
    if (prismaError?.code === "P2025") {
      return res.status(404).json({ error: "El registro de pago no existe." });
    }
    console.error("Error al eliminar pago de matrícula:", error);
    return res
      .status(500)
      .json({ error: "Error interno al eliminar el registro de pago." });
  }
});

export default router;