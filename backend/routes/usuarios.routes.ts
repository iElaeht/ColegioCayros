import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import { GeneroUsuario, RolUsuario } from "@prisma/client";
import { prisma } from "../db";

const router = Router();

const ROLES_VALIDOS = Object.values(RolUsuario);
const GENEROS_VALIDOS = Object.values(GeneroUsuario);

const USER_SAFE_SELECT = {
  id: true,
  nombre: true,
  usuario: true,
  rol: true,
  genero: true,
  activo: true,
  creadoEn: true,
  actualizadoEn: true,
} as const;

function parseUsuarioId(rawId: string | string[] | undefined): number | null {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!value) return null;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

// Listar usuarios (sin exponer password)
router.get("/", async (_req: Request, res: Response) => {
  try {
    const usuarios = await prisma.usuario.findMany({
      orderBy: { id: "asc" },
      select: USER_SAFE_SELECT,
    });

    return res.status(200).json({ success: true, usuarios });
  } catch (error) {
    console.error("Error al listar usuarios:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Crear nuevo usuario con rol y género
router.post("/", async (req: Request, res: Response) => {
  try {
    const { nombre, usuario, password, rol, genero, activo } = req.body;

    if (!usuario || !password) {
      return res
        .status(400)
        .json({ error: "El usuario y la contraseña son obligatorios" });
    }

    const cleanUsuario = String(usuario).trim();
    const cleanPassword = String(password);

    if (!cleanUsuario) {
      return res
        .status(400)
        .json({ error: "El nombre de usuario no puede estar vacío" });
    }

    if (cleanPassword.length < 6) {
      return res.status(400).json({
        error: "La contraseña debe tener al menos 6 caracteres",
      });
    }

    const rolNormalizado = rol ? String(rol).toUpperCase() : RolUsuario.USUARIO;
    if (!ROLES_VALIDOS.includes(rolNormalizado as RolUsuario)) {
      return res.status(400).json({ error: "Rol no válido" });
    }

    const generoNormalizado = genero
      ? String(genero).toUpperCase()
      : GeneroUsuario.MASCULINO;
    if (!GENEROS_VALIDOS.includes(generoNormalizado as GeneroUsuario)) {
      return res.status(400).json({ error: "Género no válido" });
    }

    const existe = await prisma.usuario.findUnique({
      where: { usuario: cleanUsuario },
      select: { id: true },
    });

    if (existe) {
      return res
        .status(409)
        .json({ error: "Ese nombre de usuario ya está registrado" });
    }

    const hashedPassword = await bcrypt.hash(cleanPassword, 10);

    const nuevoUsuario = await prisma.usuario.create({
      data: {
        nombre:
          nombre !== undefined && String(nombre).trim() !== ""
            ? String(nombre).trim()
            : null,
        usuario: cleanUsuario,
        password: hashedPassword,
        rol: rolNormalizado as RolUsuario,
        genero: generoNormalizado as GeneroUsuario,
        activo: typeof activo === "boolean" ? activo : true,
      },
      select: USER_SAFE_SELECT,
    });

    return res.status(201).json({
      success: true,
      message: "Usuario creado correctamente",
      usuario: nuevoUsuario,
    });
  } catch (error) {
    console.error("Error al crear usuario:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Editar usuario existente (datos, rol, género, estado activo y contraseña opcional)
router.patch("/:id", async (req: Request, res: Response) => {
  try {
    const userId = parseUsuarioId(req.params.id);
    if (!userId) {
      return res.status(400).json({ error: "ID de usuario no válido" });
    }

    const existente = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existente) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const { nombre, usuario, password, rol, genero, activo } = req.body;
    const dataToUpdate: {
      nombre?: string | null;
      usuario?: string;
      password?: string;
      rol?: RolUsuario;
      genero?: GeneroUsuario;
      activo?: boolean;
    } = {};

    if (usuario !== undefined) {
      const cleanUsuario = String(usuario).trim();
      if (!cleanUsuario) {
        return res
          .status(400)
          .json({ error: "El nombre de usuario no puede estar vacío" });
      }

      const duplicado = await prisma.usuario.findFirst({
        where: {
          usuario: cleanUsuario,
          id: { not: userId },
        },
        select: { id: true },
      });

      if (duplicado) {
        return res
          .status(409)
          .json({ error: "Ese nombre de usuario ya está en uso por otra cuenta" });
      }

      dataToUpdate.usuario = cleanUsuario;
    }

    if (nombre !== undefined) {
      const cleanNombre = String(nombre).trim();
      dataToUpdate.nombre = cleanNombre ? cleanNombre : null;
    }

    if (rol !== undefined) {
      const rolNormalizado = String(rol).toUpperCase();
      if (!ROLES_VALIDOS.includes(rolNormalizado as RolUsuario)) {
        return res.status(400).json({ error: "Rol no válido" });
      }
      dataToUpdate.rol = rolNormalizado as RolUsuario;
    }

    if (genero !== undefined) {
      const generoNormalizado = String(genero).toUpperCase();
      if (!GENEROS_VALIDOS.includes(generoNormalizado as GeneroUsuario)) {
        return res.status(400).json({ error: "Género no válido" });
      }
      dataToUpdate.genero = generoNormalizado as GeneroUsuario;
    }

    if (typeof activo === "boolean") {
      dataToUpdate.activo = activo;
    }

    if (password !== undefined && String(password).trim() !== "") {
      const cleanPassword = String(password);
      if (cleanPassword.length < 6) {
        return res.status(400).json({
          error: "La nueva contraseña debe tener al menos 6 caracteres",
        });
      }
      dataToUpdate.password = await bcrypt.hash(cleanPassword, 10);
    }

    const usuarioActualizado = await prisma.usuario.update({
      where: { id: userId },
      data: dataToUpdate,
      select: USER_SAFE_SELECT,
    });

    return res.status(200).json({
      success: true,
      message: "Usuario actualizado correctamente",
      usuario: usuarioActualizado,
    });
  } catch (error) {
    console.error("Error al actualizar usuario:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Eliminar usuario
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const userId = parseUsuarioId(req.params.id);
    if (!userId) {
      return res.status(400).json({ error: "ID de usuario no válido" });
    }

    const existente = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existente) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    await prisma.usuario.delete({
      where: { id: userId },
    });

    return res.status(200).json({
      success: true,
      message: "Usuario eliminado correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;