import { Router, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";

const router = Router();
const CHUNK_SIZE = 500;

type RawRecord = Record<string, unknown>;

function asRecord(value: unknown): RawRecord {
  return value && typeof value === "object" ? (value as RawRecord) : {};
}

function readString(record: RawRecord, ...keys: string[]): string {
  for (const key of keys) {
    const val = record[key];
    if (val !== undefined && val !== null) {
      return String(val).trim();
    }
  }
  return "";
}

function parseFechaSegura(valorFecha: unknown): Date | undefined {
  if (!valorFecha) return undefined;
  const fecha = new Date(String(valorFecha));
  return Number.isNaN(fecha.getTime()) ? undefined : fecha;
}

function sanitizeIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const cleaned = raw
    .map((id) => String(id ?? "").trim())
    .filter((id) => id.length > 0);
  return Array.from(new Set(cleaned));
}

function getParamId(req: Request, res: Response): string | null {
  const id = String(req.params.id ?? "").trim();
  if (!id) {
    res.status(400).json({ error: "ID de mensaje inválido" });
    return null;
  }
  return id;
}

function handlePrismaError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
  notFoundMessage = "Mensaje no encontrado"
): Response {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return res.status(404).json({ error: notFoundMessage });
  }
  console.error(`${fallbackMessage}:`, error);
  return res.status(500).json({ error: fallbackMessage });
}

// 1. Obtener la lista completa de mensajes para el Dashboard
router.get("/", async (_req: Request, res: Response) => {
  try {
    const mensajes = await prisma.mensajeContacto.findMany({
      orderBy: { fecha: "desc" },
    });
    return res.status(200).json(mensajes);
  } catch (error) {
    console.error("Error al obtener mensajes:", error);
    return res.status(500).json({ error: "No se pudieron obtener los mensajes" });
  }
});

// 2. Obtener un mensaje específico por ID
router.get("/:id", async (req: Request, res: Response) => {
  const id = getParamId(req, res);
  if (!id) return;

  try {
    const mensaje = await prisma.mensajeContacto.findUnique({
      where: { id },
    });

    if (!mensaje) {
      return res.status(404).json({ error: "Mensaje no encontrado" });
    }

    return res.status(200).json(mensaje);
  } catch (error) {
    console.error("Error al obtener el mensaje:", error);
    return res.status(500).json({ error: "No se pudo obtener el mensaje" });
  }
});

// 3. Guardar un nuevo mensaje individual desde el formulario público
router.post("/", async (req: Request, res: Response) => {
  try {
    const body = asRecord(req.body);
    const dni = readString(body, "dni", "DNI");
    const nombre = readString(body, "nombre", "NOMBRE");
    const telefono = readString(body, "telefono", "TELEFONO");
    const asunto = readString(body, "asunto", "ASUNTO");

    if (!dni || !nombre || !telefono || !asunto) {
      return res.status(400).json({ error: "Todos los campos son obligatorios" });
    }

    const nuevoMensaje = await prisma.mensajeContacto.create({
      data: { dni, nombre, telefono, asunto },
    });

    return res.status(201).json({ success: true, data: nuevoMensaje });
  } catch (error) {
    console.error("Error al guardar mensaje:", error);
    return res
      .status(500)
      .json({ error: "No se pudo guardar el mensaje en la base de datos" });
  }
});

// 3.1. Importación masiva de mensajes (Desde Excel / CSV / JSON)
router.post("/importar", async (req: Request, res: Response) => {
  try {
    const body = asRecord(req.body);
    const rawList = Array.isArray(req.body)
      ? req.body
      : Array.isArray(body.mensajes)
        ? body.mensajes
        : Array.isArray(body.data)
          ? body.data
          : null;

    if (!rawList || rawList.length === 0) {
      return res
        .status(400)
        .json({ error: "No se proporcionaron datos válidos para importar" });
    }

    const datosAInsertar = rawList
      .map((item) => {
        const record = asRecord(item);
        const fechaParseada = parseFechaSegura(record.fecha ?? record.FECHA);
        return {
          dni: readString(record, "dni", "DNI"),
          nombre: readString(record, "nombre", "NOMBRE"),
          telefono: readString(record, "telefono", "TELEFONO"),
          asunto: readString(record, "asunto", "ASUNTO"),
          ...(fechaParseada ? { fecha: fechaParseada } : {}),
        };
      })
      .filter((item) => item.dni || item.nombre || item.telefono || item.asunto);

    if (datosAInsertar.length === 0) {
      return res
        .status(400)
        .json({ error: "No hay filas con datos válidos para importar" });
    }

    let totalImportados = 0;

    for (let i = 0; i < datosAInsertar.length; i += CHUNK_SIZE) {
      const lote = datosAInsertar.slice(i, i + CHUNK_SIZE);
      const resultado = await prisma.mensajeContacto.createMany({
        data: lote,
        skipDuplicates: true,
      });
      totalImportados += resultado.count;
    }

    return res.status(201).json({
      success: true,
      message: `${totalImportados} registros importados correctamente`,
      count: totalImportados,
    });
  } catch (error) {
    console.error("Error en la importación masiva de mensajes:", error);
    return res
      .status(500)
      .json({ error: "No se pudieron importar los registros en la base de datos" });
  }
});

// 3.2. Eliminación masiva de mensajes seleccionados (sin límite para el usuario)
async function handleBulkDelete(req: Request, res: Response) {
  try {
    const body = asRecord(req.body);
    const ids = sanitizeIds(body.ids);

    if (ids.length === 0) {
      return res
        .status(400)
        .json({ error: "Debes enviar al menos un ID válido para eliminar" });
    }

    let totalEliminados = 0;

    for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
      const lote = ids.slice(i, i + CHUNK_SIZE);
      const resultado = await prisma.mensajeContacto.deleteMany({
        where: { id: { in: lote } },
      });
      totalEliminados += resultado.count;
    }

    return res.status(200).json({
      success: true,
      message: `${totalEliminados} mensaje(s) eliminado(s) correctamente`,
      count: totalEliminados,
    });
  } catch (error) {
    console.error("Error al eliminar mensajes en masa:", error);
    return res
      .status(500)
      .json({ error: "No se pudieron eliminar los mensajes seleccionados" });
  }
}

router.post("/eliminar-masivo", handleBulkDelete);
router.delete("/", handleBulkDelete);

// 4. Actualizar un mensaje existente por ID
router.put("/:id", async (req: Request, res: Response) => {
  const id = getParamId(req, res);
  if (!id) return;

  try {
    const body = asRecord(req.body);
    const dataToUpdate: Prisma.MensajeContactoUpdateInput = {};

    if ("dni" in body || "DNI" in body) {
      dataToUpdate.dni = readString(body, "dni", "DNI");
    }
    if ("nombre" in body || "NOMBRE" in body) {
      dataToUpdate.nombre = readString(body, "nombre", "NOMBRE");
    }
    if ("telefono" in body || "TELEFONO" in body) {
      dataToUpdate.telefono = readString(body, "telefono", "TELEFONO");
    }
    if ("asunto" in body || "ASUNTO" in body) {
      dataToUpdate.asunto = readString(body, "asunto", "ASUNTO");
    }

    const mensajeActualizado = await prisma.mensajeContacto.update({
      where: { id },
      data: dataToUpdate,
    });

    return res.status(200).json({ success: true, data: mensajeActualizado });
  } catch (error) {
    return handlePrismaError(res, error, "No se pudo actualizar el mensaje");
  }
});

// 5. Eliminar un mensaje por ID
router.delete("/:id", async (req: Request, res: Response) => {
  const id = getParamId(req, res);
  if (!id) return;

  try {
    await prisma.mensajeContacto.delete({
      where: { id },
    });

    return res
      .status(200)
      .json({ success: true, message: "Mensaje eliminado correctamente" });
  } catch (error) {
    return handlePrismaError(res, error, "No se pudo eliminar el mensaje");
  }
});

export default router;