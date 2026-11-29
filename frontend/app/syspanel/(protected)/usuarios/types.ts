export type RolUsuario =
  | "ADMIN"
  | "DIRECTOR"
  | "COORDINADOR"
  | "SECRETARIA"
  | "MONITOR"
  | "SOPORTE"
  | "EDITOR"
  | "USUARIO";

export type GeneroUsuario = "MASCULINO" | "FEMENINO";

export interface UsuarioItem {
  id: number;
  nombre: string | null;
  usuario: string;
  rol: RolUsuario;
  genero: GeneroUsuario;
  activo: boolean;
  creadoEn?: string;
  actualizadoEn?: string;
}

export const ROLES: RolUsuario[] = [
  "ADMIN",
  "DIRECTOR",
  "COORDINADOR",
  "SECRETARIA",
  "MONITOR",
  "SOPORTE",
  "EDITOR",
  "USUARIO",
];

export function getRoleTitle(rol: RolUsuario, genero: GeneroUsuario): string {
  const fem = genero === "FEMENINO";
  switch (rol) {
    case "ADMIN":
      return fem ? "Administradora" : "Administrador";
    case "DIRECTOR":
      return fem ? "Directora" : "Director";
    case "COORDINADOR":
      return fem ? "Coordinadora" : "Coordinador";
    case "SECRETARIA":
      return fem ? "Secretaria" : "Secretario";
    case "MONITOR":
      return fem ? "Monitora" : "Monitor";
    case "SOPORTE":
      return "Soporte Técnico";
    case "EDITOR":
      return fem ? "Editora" : "Editor";
    default:
      return "Usuario";
  }
}