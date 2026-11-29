import bcrypt from "bcrypt";
import {
  PrismaClient,
  RolUsuario,
  GeneroUsuario,
} from "@prisma/client";

export async function seedUsuario(prisma: PrismaClient) {
  const usuarioDefault =
    process.env.DEFAULT_ADMIN_USER?.trim() || "admin";
  const passwordPlano = process.env.DEFAULT_ADMIN_PASS;
  const nombreDefault =
    process.env.DEFAULT_ADMIN_NAME?.trim() || "Administrador Principal";

  if (!usuarioDefault) {
    throw new Error("El nombre de usuario administrador por defecto está vacío.");
  }

  if (!passwordPlano || passwordPlano.length < 6) {
    throw new Error(
      "Define DEFAULT_ADMIN_PASS en .env (mínimo 6 caracteres) antes de ejecutar el seed."
    );
  }

  const hashedPassword = await bcrypt.hash(passwordPlano, 10);

  const admin = await prisma.usuario.upsert({
    where: { usuario: usuarioDefault },
    update: {
      nombre: nombreDefault,
      password: hashedPassword,
      rol: RolUsuario.ADMIN,
      genero: GeneroUsuario.MASCULINO,
      activo: true,
    },
    create: {
      nombre: nombreDefault,
      usuario: usuarioDefault,
      password: hashedPassword,
      rol: RolUsuario.ADMIN,
      genero: GeneroUsuario.MASCULINO,
      activo: true,
    },
    select: {
      id: true,
      nombre: true,
      usuario: true,
      rol: true,
      genero: true,
      activo: true,
    },
  });

  console.log(
    `Usuario listo -> id: ${admin.id} | usuario: ${admin.usuario} | rol: ${admin.rol}`
  );
}