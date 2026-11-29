import { Router, Request, Response, NextFunction } from "express";
import { prisma } from "../db";
import multer from "multer";
import sharp from "sharp";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";

const router = Router();

const MAX_FILE_SIZE_BYTES = 75 * 1024 * 1024; // 75 MB
const MAX_HERO_WIDTH = 1920;
const WEBP_QUALITY = 82;

const uploadDir = path.join(__dirname, "../uploads/hero");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const slugify = (text: string) => {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .substring(0, 30);
};

const isLocalHeroImage = (srcPath: string | null | undefined): srcPath is string => {
  return Boolean(srcPath && srcPath.startsWith("/api/hero/image/"));
};

const resolveSafeUploadPath = (srcOrFilename: string): string | null => {
  const safeName = path.basename(srcOrFilename);
  if (!safeName || safeName === "." || safeName === "..") return null;
  const resolvedBase = path.resolve(uploadDir);
  const resolvedFile = path.resolve(uploadDir, safeName);
  if (!resolvedFile.startsWith(resolvedBase + path.sep)) return null;
  return resolvedFile;
};

const deletePhysicalFile = async (srcPath: string | null | undefined) => {
  if (!isLocalHeroImage(srcPath)) return;
  const filePath = resolveSafeUploadPath(srcPath);
  if (!filePath) return;

  try {
    await fsp.unlink(filePath);
  } catch (err: any) {
    if (err?.code !== "ENOENT") {
      console.error(`Error al eliminar archivo físico ${path.basename(filePath)}:`, err);
    }
  }
};

const buildWebpFilename = (rawTitle: unknown) => {
  const titleStr = rawTitle ? String(rawTitle).trim() : "";
  const cleanTitle = titleStr ? slugify(titleStr) : "hero-slide";
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${cleanTitle}-${dateStr}-${randomSuffix}.webp`;
};

const saveBufferAsWebp = async (buffer: Buffer, rawTitle: unknown): Promise<string> => {
  await fsp.mkdir(uploadDir, { recursive: true });
  const filename = buildWebpFilename(rawTitle);
  const outputPath = path.join(uploadDir, filename);

  await sharp(buffer, { animated: true })
    .rotate()
    .resize({
      width: MAX_HERO_WIDTH,
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toFile(outputPath);

  return `/api/hero/image/${filename}`;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    const allowedExt = /\.(jpe?g|png|webp|avif)$/i;
    const allowedMime = /^image\/(jpeg|jpg|png|webp|avif)$/i;
    const extOk = allowedExt.test(path.extname(file.originalname));
    const mimeOk = allowedMime.test(file.mimetype);

    if (extOk && mimeOk) {
      return cb(null, true);
    }
    cb(new Error("Solo se permiten archivos de imagen válidos (png, jpg, jpeg, webp, avif)"));
  },
});

const handleUploadSingle = (req: Request, res: Response, next: NextFunction) => {
  upload.single("imageFile")(req, res, (err: any) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "La imagen supera el límite máximo permitido de 75 MB",
      });
    }

    return res.status(400).json({
      error: err?.message || "Error al validar el archivo de imagen",
    });
  });
};

router.get("/", async (req: Request, res: Response) => {
  try {
    const { soloActivas, soloDestacadas, limit } = req.query;

    const slides = await prisma.hero.findMany({
      where: {
        ...(soloActivas === "true" && { isActive: true }),
        ...(soloDestacadas === "true" && { isFeatured: true }),
      },
      orderBy: soloDestacadas === "true" ? { order: "asc" } : { id: "desc" },
      ...(limit ? { take: Number(limit) } : {}),
    });

    res.json(slides);
  } catch (error) {
    console.error("Error al obtener los slides del hero:", error);
    res.status(500).json({ error: "Error al obtener los slides del hero" });
  }
});

router.get("/image/:filename", (req: Request, res: Response) => {
  const filename = String(req.params.filename || "");
  const filePath = resolveSafeUploadPath(filename);
  if (filePath && fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: "Imagen no encontrada" });
  }
});

// Limpia archivos en uploads/hero que no estén referenciados en la tabla Hero
router.post("/cleanup-orphans", async (req: Request, res: Response) => {
  try {
    const registros = await prisma.hero.findMany({ select: { imageUrl: true } });
    const archivosEnUso = new Set(
      registros
        .map((r) => (isLocalHeroImage(r.imageUrl) ? path.basename(r.imageUrl) : null))
        .filter((name): name is string => Boolean(name)),
    );

    const archivosEnDisco = fs.existsSync(uploadDir) ? await fsp.readdir(uploadDir) : [];
    const eliminados: string[] = [];

    for (const file of archivosEnDisco) {
      if (!archivosEnUso.has(file)) {
        const fullPath = resolveSafeUploadPath(file);
        if (fullPath) {
          await deletePhysicalFile(`/api/hero/image/${file}`);
          eliminados.push(file);
        }
      }
    }

    res.json({
      message: "Limpieza de archivos huérfanos del hero completada",
      eliminadosCount: eliminados.length,
      eliminados,
    });
  } catch (error) {
    console.error("Error al limpiar archivos huérfanos del hero:", error);
    res.status(500).json({ error: "Error al limpiar archivos huérfanos" });
  }
});

router.post("/", handleUploadSingle, async (req: Request, res: Response) => {
  let savedSrc: string | null = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        error: "Debes seleccionar o arrastrar un archivo de imagen",
      });
    }

    const rawTitle = req.body.title;
    const title = rawTitle ? String(rawTitle).trim() : null;

    savedSrc = await saveBufferAsWebp(req.file.buffer, title);

    const newSlide = await prisma.hero.create({
      data: {
        imageUrl: savedSrc,
        title,
        isActive: true,
        isFeatured: req.body.isFeatured === "true" || req.body.isFeatured === true,
        order: req.body.order ? Number(req.body.order) : 0,
      },
    });

    res.status(201).json(newSlide);
  } catch (error: any) {
    await deletePhysicalFile(savedSrc);
    console.error("Error al registrar slide del hero:", error);
    res.status(500).json({ error: error?.message || "Error al registrar el slide" });
  }
});

router.put("/featured", async (req: Request, res: Response) => {
  try {
    const { featuredIds } = req.body;

    if (!Array.isArray(featuredIds)) {
      return res.status(400).json({ error: "El formato de featuredIds debe ser un arreglo" });
    }

    const normalizedIds = featuredIds
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);

    await prisma.$transaction([
      prisma.hero.updateMany({
        data: { isFeatured: false, order: 0 },
      }),
      ...normalizedIds.map((id, index) =>
        prisma.hero.update({
          where: { id },
          data: {
            isFeatured: true,
            order: index + 1,
          },
        }),
      ),
    ]);

    res.json({ message: "Slots del Hero actualizados con éxito" });
  } catch (error) {
    console.error("Error al actualizar los slots del hero:", error);
    res.status(500).json({ error: "Error al actualizar los slots del hero" });
  }
});

router.put("/:id", handleUploadSingle, async (req: Request, res: Response) => {
  let savedSrc: string | null = null;

  try {
    const idNum = Number(req.params.id);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      return res.status(400).json({ error: "ID de slide inválido" });
    }

    const title = req.body.title !== undefined ? String(req.body.title).trim() : undefined;
    const { isActive, isFeatured, order } = req.body;

    const existingSlide = await prisma.hero.findUnique({
      where: { id: idNum },
    });

    if (!existingSlide) {
      return res.status(404).json({ error: "Slide no encontrado" });
    }

    const oldSrc = existingSlide.imageUrl;
    let newSrc = oldSrc;

    if (req.file) {
      savedSrc = await saveBufferAsWebp(req.file.buffer, title ?? existingSlide.title);
      newSrc = savedSrc;
    }

    const updatedSlide = await prisma.hero.update({
      where: { id: idNum },
      data: {
        imageUrl: newSrc,
        ...(title !== undefined && { title: title || null }),
        ...(isActive !== undefined && {
          isActive: isActive === "true" || isActive === true,
        }),
        ...(isFeatured !== undefined && {
          isFeatured: isFeatured === "true" || isFeatured === true,
        }),
        ...(order !== undefined && { order: Number(order) }),
      },
    });

    if (req.file && isLocalHeroImage(oldSrc) && oldSrc !== newSrc) {
      await deletePhysicalFile(oldSrc);
    }

    res.json(updatedSlide);
  } catch (error) {
    await deletePhysicalFile(savedSrc);
    console.error("Error al actualizar slide:", error);
    res.status(500).json({ error: "Error al actualizar el slide" });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const idNum = Number(req.params.id);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      return res.status(400).json({ error: "ID de slide inválido" });
    }

    const slideToDelete = await prisma.hero.findUnique({
      where: { id: idNum },
    });

    if (!slideToDelete) {
      return res.status(404).json({ error: "Slide no encontrado" });
    }

    await prisma.hero.delete({
      where: { id: idNum },
    });

    await deletePhysicalFile(slideToDelete.imageUrl);

    res.json({ message: "Slide eliminado con éxito" });
  } catch (error) {
    console.error("Error al eliminar slide:", error);
    res.status(500).json({ error: "Error al eliminar el slide" });
  }
});

export default router;