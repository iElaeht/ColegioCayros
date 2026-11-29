// backend/server.ts
import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import path from "path";

// ==========================================
// IMPORTACIÓN DE RUTAS MODULARES
// ==========================================

// Autenticación y gestión de usuarios
import authRoutes from "./routes/auth.routes";
import usuariosRoutes from "./routes/usuarios.routes";

// Matrículas, pagos y contacto
import matriculaConfigRoutes from "./routes/matriculaConfig.routes";
import matriculaInscripcionRoutes from "./routes/matriculaInscripcion.routes";
import pagosMatriculaRoutes from "./routes/pagosMatricula.routes";
import mensajesRoutes from "./routes/mensajes.routes";

// Contenido multimedia y portal público
import heroRoutes from "./routes/hero.routes";
import galeriaRoutes from "./routes/galeria.routes";
import eventosRoutes from "./routes/eventos.routes";
import videosRoutes from "./routes/videos.routes";
import matriculaGaleriaRoutes from "./routes/matriculaGaleria.routes";
import boletinRoutes from "./routes/boletin.routes";

const app = express();

// ==========================================
// MIDDLEWARES GLOBALES
// ==========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ==========================================
// HEALTHCHECK Y RAÍZ
// ==========================================
app.get("/", (_req: Request, res: Response) => {
  res.send("Backend de Colegio Cayros API está activo y modularizado");
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({ ok: true, service: "colegio-cayros-api" });
});

// ==========================================
// REGISTRO DE RUTAS POR DOMINIO
// ==========================================

// 1. Autenticación y usuarios (/syspanel)
app.use("/api/auth", authRoutes);
app.use("/api/usuarios", usuariosRoutes);

// 2. Matrículas, pagos y mensajes
app.use("/api/admision-config", matriculaConfigRoutes);
app.use("/api/matricula-inscripcion", matriculaInscripcionRoutes);
app.use("/api/pagos-matricula", pagosMatriculaRoutes);
app.use("/api/mensajes", mensajesRoutes);

// 3. Contenido multimedia del portal
app.use("/api/hero", heroRoutes);
app.use("/api/galeria", galeriaRoutes);
app.use("/api/eventos", eventosRoutes);
app.use("/api/videos", videosRoutes);
app.use("/api/matricula-galeria", matriculaGaleriaRoutes);
app.use("/api/boletin", boletinRoutes);

// ==========================================
// MANEJO DE RUTAS NO ENCONTRADAS (404)
// ==========================================
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Ruta no encontrada en el servidor" });
});

// ==========================================
// INICIO DEL SERVIDOR
// ==========================================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo de forma modular en http://localhost:${PORT}`);
});