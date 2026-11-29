import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { prisma } from "../db";

const router = Router();

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "boletines");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".pdf";
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9-_]/g, "_")
      .slice(0, 40);
    cb(null, `boletin-${Date.now()}-${baseName}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB máx
  },
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === "application/pdf" ||
      path.extname(file.originalname).toLowerCase() === ".pdf";
    if (!isPdf) {
      cb(new Error("Solo se permiten archivos en formato PDF (.pdf)"));
      return;
    }
    cb(null, true);
  },
});

function parseId(rawId: string | string[] | undefined): number | null {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

function removePhysicalPdf(pdfUrl: string | null | undefined) {
  if (!pdfUrl) return;
  const cleanRelative = pdfUrl.replace(/^\/+/, "");
  const fullPath = path.join(process.cwd(), cleanRelative);
  if (fullPath.startsWith(UPLOAD_DIR) && fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) console.error("No se pudo eliminar el PDF anterior:", err);
    });
  }
}

function runPdfUpload(req: Request, res: Response): Promise<void> {
  return new Promise((resolve, reject) => {
    upload.single("pdf")(req, res, (err: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

// Listar boletines
router.get("/", async (_req: Request, res: Response) => {
  try {
    const boletines = await prisma.boletin.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
    return res.status(200).json({ success: true, boletines });
  } catch (error) {
    console.error("Error al listar boletines:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Crear boletín (subir PDF)
router.post("/", async (req: Request, res: Response) => {
  try {
    await runPdfUpload(req, res);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Error al procesar el archivo PDF";
    return res.status(400).json({ error: msg });
  }

  try {
    const { titulo, descripcion, isActive, isFeatured, order } = req.body;
    const cleanTitulo = titulo ? String(titulo).trim() : "";

    if (!cleanTitulo) {
      if (req.file) removePhysicalPdf(`/uploads/boletines/${req.file.filename}`);
      return res
        .status(400)
        .json({ error: "El título del boletín es obligatorio" });
    }

    if (!req.file) {
      return res
        .status(400)
        .json({ error: "Debes adjuntar un archivo PDF (.pdf)" });
    }

    const pdfUrl = `/uploads/boletines/${req.file.filename}`;
    const parsedOrder = Number(order);

    const nuevoBoletin = await prisma.boletin.create({
      data: {
        titulo: cleanTitulo,
        descripcion:
          descripcion !== undefined && String(descripcion).trim() !== ""
            ? String(descripcion).trim()
            : null,
        pdfUrl,
        fileName: req.file.originalname,
        isActive:
          isActive === undefined
            ? true
            : String(isActive) === "true" || isActive === true,
        isFeatured:
          isFeatured === undefined
            ? false
            : String(isFeatured) === "true" || isFeatured === true,
        order: Number.isInteger(parsedOrder) ? parsedOrder : 0,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Boletín subido correctamente",
      boletin: nuevoBoletin,
    });
  } catch (error) {
    if (req.file) removePhysicalPdf(`/uploads/boletines/${req.file.filename}`);
    console.error("Error al crear boletín:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Editar boletín (datos, estado o reemplazo de PDF)
router.patch("/:id", async (req: Request, res: Response) => {
  const boletinId = parseId(req.params.id);
  if (!boletinId) {
    return res.status(400).json({ error: "ID de boletín no válido" });
  }

  const existente = await prisma.boletin.findUnique({
    where: { id: boletinId },
  });

  if (!existente) {
    return res.status(404).json({ error: "Boletín no encontrado" });
  }

  const isMultipart = req.headers["content-type"]?.includes(
    "multipart/form-data"
  );

  if (isMultipart) {
    try {
      await runPdfUpload(req, res);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al procesar el archivo PDF";
      return res.status(400).json({ error: msg });
    }
  }

  try {
    const { titulo, descripcion, isActive, isFeatured, order } = req.body;
    const dataToUpdate: {
      titulo?: string;
      descripcion?: string | null;
      pdfUrl?: string;
      fileName?: string;
      isActive?: boolean;
      isFeatured?: boolean;
      order?: number;
    } = {};

    if (titulo !== undefined) {
      const cleanTitulo = String(titulo).trim();
      if (!cleanTitulo) {
        if (req.file) {
          removePhysicalPdf(`/uploads/boletines/${req.file.filename}`);
        }
        return res
          .status(400)
          .json({ error: "El título del boletín no puede estar vacío" });
      }
      dataToUpdate.titulo = cleanTitulo;
    }

    if (descripcion !== undefined) {
      const cleanDesc = String(descripcion).trim();
      dataToUpdate.descripcion = cleanDesc ? cleanDesc : null;
    }

    if (isActive !== undefined) {
      dataToUpdate.isActive =
        typeof isActive === "boolean" ? isActive : String(isActive) === "true";
    }

    if (isFeatured !== undefined) {
      dataToUpdate.isFeatured =
        typeof isFeatured === "boolean"
          ? isFeatured
          : String(isFeatured) === "true";
    }

    if (order !== undefined) {
      const parsedOrder = Number(order);
      if (Number.isInteger(parsedOrder)) {
        dataToUpdate.order = parsedOrder;
      }
    }

    if (req.file) {
      dataToUpdate.pdfUrl = `/uploads/boletines/${req.file.filename}`;
      dataToUpdate.fileName = req.file.originalname;
    }

    const boletinActualizado = await prisma.boletin.update({
      where: { id: boletinId },
      data: dataToUpdate,
    });

    if (req.file && existente.pdfUrl) {
      removePhysicalPdf(existente.pdfUrl);
    }

    return res.status(200).json({
      success: true,
      message: "Boletín actualizado correctamente",
      boletin: boletinActualizado,
    });
  } catch (error) {
    if (req.file) removePhysicalPdf(`/uploads/boletines/${req.file.filename}`);
    console.error("Error al actualizar boletín:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Eliminar boletín y su archivo PDF físico
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const boletinId = parseId(req.params.id);
    if (!boletinId) {
      return res.status(400).json({ error: "ID de boletín no válido" });
    }

    const existente = await prisma.boletin.findUnique({
      where: { id: boletinId },
    });

    if (!existente) {
      return res.status(404).json({ error: "Boletín no encontrado" });
    }

    await prisma.boletin.delete({
      where: { id: boletinId },
    });

    removePhysicalPdf(existente.pdfUrl);

    return res.status(200).json({
      success: true,
      message: "Boletín eliminado correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar boletín:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;