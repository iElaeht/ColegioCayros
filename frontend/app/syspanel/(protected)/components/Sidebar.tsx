"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  MessageSquare,
  Image as ImageIcon,
  Video,
  Calendar,
  User,
  LogOut,
  Users,
  FileText,
  CreditCard,
  ChevronDown,
  PanelLeftClose,
  FolderKanban,
  Menu,
  X,
  Megaphone,
  FileUp,
  ShieldCheck,
  UserCog,
} from "lucide-react";

type RolUsuario =
  | "ADMIN"
  | "DIRECTOR"
  | "COORDINADOR"
  | "SECRETARIA"
  | "MONITOR"
  | "SOPORTE"
  | "EDITOR"
  | "USUARIO";

type GeneroUsuario = "MASCULINO" | "FEMENINO";

interface StoredAdminUser {
  id?: number;
  nombre?: string | null;
  usuario?: string;
  name?: string;
  rol?: RolUsuario;
  genero?: GeneroUsuario;
}

interface SidebarProps {
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean | ((prev: boolean) => boolean)) => void;
}

const DEFAULT_USER: StoredAdminUser = {
  nombre: "Admin",
  rol: "ADMIN",
  genero: "MASCULINO",
};

function readStoredUser(): StoredAdminUser {
  if (typeof window === "undefined") {
    return DEFAULT_USER;
  }

  try {
    const rawUser =
      sessionStorage.getItem("admin_user") ||
      localStorage.getItem("admin_user");

    if (!rawUser) return DEFAULT_USER;

    const parsed: StoredAdminUser = JSON.parse(rawUser);
    return {
      id: parsed.id,
      nombre: parsed.nombre || parsed.usuario || parsed.name || "Admin",
      usuario: parsed.usuario,
      rol: parsed.rol || "USUARIO",
      genero: parsed.genero || "MASCULINO",
    };
  } catch (e) {
    console.error("Error al leer el usuario:", e);
    return DEFAULT_USER;
  }
}

function formatRoleLabel(rol?: RolUsuario, genero?: GeneroUsuario): string {
  const isFem = genero === "FEMENINO";
  switch (rol) {
    case "ADMIN":
      return isFem ? "Administradora" : "Administrador";
    case "DIRECTOR":
      return isFem ? "Directora" : "Director";
    case "COORDINADOR":
      return isFem ? "Coordinadora" : "Coordinador";
    case "SECRETARIA":
      return isFem ? "Secretaria" : "Secretario";
    case "MONITOR":
      return isFem ? "Monitora" : "Monitor";
    case "SOPORTE":
      return "Soporte Técnico";
    case "EDITOR":
      return isFem ? "Editora" : "Editor";
    default:
      return "Usuario";
  }
}

export default function Sidebar({ isExpanded, setIsExpanded }: SidebarProps) {
  const pathname = usePathname();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [currentUser] = useState<StoredAdminUser>(() => readStoredUser());
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    }
  }

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  const handleGroupClick = (key: string) => {
    if (!isExpanded) {
      setIsExpanded(true);
      setOpenGroup(key);
    } else {
      setOpenGroup((prev) => (prev === key ? null : key));
    }
  };

  const handleLogout = () => {
    document.body.style.overflow = "";
    document.cookie =
      "sys_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

    try {
      sessionStorage.clear();
      localStorage.removeItem("sys_token");
      localStorage.removeItem("admin_user");
    } catch {}

    window.location.href = "/";
  };

  const navigationGroups = useMemo(() => {
    const userRole = currentUser.rol || "USUARIO";

    const groups: {
      key: string;
      name: string;
      icon: React.ElementType;
      allowedRoles?: RolUsuario[];
      items: { name: string; href: string; icon: React.ElementType }[];
    }[] = [
      {
        key: "comunidad",
        name: "Atención y Comunidad",
        icon: Users,
        items: [
          { name: "Mensajes", href: "/syspanel/mensajes", icon: MessageSquare },
        ],
      },
      {
        key: "academico",
        name: "Procesos Escolares",
        icon: FileText,
        items: [
          { name: "Matrículas", href: "/syspanel/matriculas", icon: FileText },
          {
            name: "Pagos Institucionales",
            href: "/syspanel/pagos",
            icon: CreditCard,
          },
        ],
      },
      {
        key: "multimedia",
        name: "Gestión Multimedia",
        icon: FolderKanban,
        items: [
          {
            name: "Hero Banners",
            href: "/syspanel/hero",
            icon: LayoutDashboard,
          },
          { name: "Galería", href: "/syspanel/galeria", icon: ImageIcon },
          { name: "Videos", href: "/syspanel/videos", icon: Video },
          { name: "Eventos", href: "/syspanel/eventos", icon: Calendar },
          {
            name: "Cartel de Matrícula",
            href: "/syspanel/cartel-matricula",
            icon: Megaphone,
          },
          { name: "Boletín PDF", href: "/syspanel/boletin", icon: FileUp },
        ],
      },
      {
        key: "administracion",
        name: "Administración",
        icon: ShieldCheck,
        allowedRoles: ["ADMIN"],
        items: [
          {
            name: "Usuarios",
            href: "/syspanel/usuarios",
            icon: UserCog,
          },
        ],
      },
    ];

    return groups.filter(
      (group) => !group.allowedRoles || group.allowedRoles.includes(userRole)
    );
  }, [currentUser.rol]);

  const displayName = currentUser.nombre || "Admin";
  const roleLabel = formatRoleLabel(currentUser.rol, currentUser.genero);

  return (
    <>
      {/* Header superior para móvil y tablet (< lg) */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 flex items-center justify-between px-4 sm:px-6 z-50">
        <Link
          href="/syspanel/dashboard"
          onClick={() => setIsMobileMenuOpen(false)}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="w-9 h-9 relative flex-shrink-0 flex items-center justify-center">
            <Image
              src="/images/ui/Cayros-logo.png"
              alt="Logo Colegio Cayros"
              width={32}
              height={32}
              className="object-contain"
              unoptimized
            />
          </div>
          <div className="truncate">
            <h1 className="text-xs sm:text-sm font-bold text-white tracking-wide leading-tight truncate">
              Colegio Cayros
            </h1>
            <p className="text-[10px] text-slate-400">Panel de Gestión</p>
          </div>
        </Link>

        {/* Botón hamburguesa animado (derecha) */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-expanded={isMobileMenuOpen}
          aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
          className="relative w-10 h-10 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 hover:text-white flex items-center justify-center transition-colors duration-200 cursor-pointer border border-slate-700/60 active:scale-95"
          title="Menú de navegación"
        >
          <span
            className={`absolute transition-all duration-200 ease-out ${
              isMobileMenuOpen
                ? "opacity-0 rotate-90 scale-75"
                : "opacity-100 rotate-0 scale-100"
            }`}
          >
            <Menu className="w-5 h-5" />
          </span>
          <span
            className={`absolute transition-all duration-200 ease-out ${
              isMobileMenuOpen
                ? "opacity-100 rotate-0 scale-100"
                : "opacity-0 -rotate-90 scale-75"
            }`}
          >
            <X className="w-5 h-5 text-amber-400" />
          </span>
        </button>
      </header>

      {/* Backdrop + Drawer deslizable desde la derecha para móvil y tablet */}
      <div
        className={`lg:hidden fixed inset-0 z-40 transition-opacity duration-300 ease-out ${
          isMobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-x-0 top-16 bottom-0 bg-slate-950/65 backdrop-blur-xs"
        />

        <aside
          className={`fixed right-0 top-16 bottom-0 w-full max-w-xs sm:max-w-sm bg-slate-950 border-l border-slate-800/90 flex flex-col p-4 sm:p-5 overflow-y-auto shadow-2xl will-change-transform transition-transform duration-300 ease-out ${
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-slate-300 bg-slate-900 border border-slate-800 mb-4 shrink-0">
            <User className="w-5 h-5 flex-shrink-0 text-amber-400" />
            <div className="truncate">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold leading-none">
                {roleLabel}
              </p>
              <p
                suppressHydrationWarning
                className="text-xs font-bold text-amber-400 truncate mt-0.5"
              >
                {displayName}
              </p>
            </div>
          </div>

          <nav className="flex-1 space-y-2 pb-6">
            <Link
              href="/syspanel/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                pathname === "/syspanel/dashboard"
                  ? "bg-amber-500 text-slate-950 font-semibold shadow-lg shadow-amber-500/20"
                  : "bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800/60"
              }`}
            >
              <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
              <span>Inicio</span>
            </Link>

            {navigationGroups.map((group) => {
              const GroupIcon = group.icon;
              const isGroupActive = group.items.some(
                (sub) =>
                  pathname === sub.href || pathname.startsWith(`${sub.href}/`)
              );
              const isOpen =
                openGroup === group.key || (isGroupActive && openGroup === null);

              return (
                <div
                  key={group.key}
                  className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroup((prev) =>
                        prev === group.key ? null : group.key
                      )
                    }
                    className="flex items-center justify-between w-full px-2 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <GroupIcon className="w-5 h-5 flex-shrink-0 text-amber-400/90" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        {group.name}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100 pt-1"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden space-y-1 pl-2">
                      {group.items.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive =
                          pathname === sub.href ||
                          pathname.startsWith(`${sub.href}/`);

                        return (
                          <Link
                            key={sub.name}
                            href={sub.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                              isSubActive
                                ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10"
                                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                            }`}
                          >
                            <SubIcon className="w-4 h-4 flex-shrink-0" />
                            <span>{sub.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-slate-800 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer border border-red-500/20"
            >
              <LogOut className="w-5 h-5 flex-shrink-0" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Sidebar fijo para escritorio / PC (>= lg) con animación fluida */}
      <aside
        onClick={() => {
          if (!isExpanded) setIsExpanded(true);
        }}
        className={`hidden lg:flex fixed left-0 top-0 h-screen bg-slate-900 border-r border-slate-800 flex-col z-50 will-change-[width] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExpanded ? "w-64 cursor-default" : "w-20 cursor-pointer"
        }`}
        title={!isExpanded ? "Haz clic para expandir el menú" : undefined}
      >
        {/* Marca */}
        <div className="px-4 border-b border-slate-800 flex items-center justify-between gap-2 overflow-hidden h-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 relative flex-shrink-0 flex items-center justify-center">
              <Image
                src="/images/ui/Cayros-logo.png"
                alt="Logo Colegio Cayros"
                width={36}
                height={36}
                className="object-contain"
                unoptimized
              />
            </div>
            <div
              className={`min-w-0 overflow-hidden transition-[max-width,opacity] duration-250 ease-out ${
                isExpanded
                  ? "max-w-[160px] opacity-100"
                  : "max-w-0 opacity-0 pointer-events-none"
              }`}
            >
              <h1 className="text-sm font-bold text-white tracking-wide leading-tight whitespace-nowrap truncate">
                Colegio Cayros
              </h1>
              <p className="text-[10px] text-slate-400 whitespace-nowrap truncate">
                Panel de Gestión
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(false);
            }}
            className={`p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-[opacity,transform,colors] duration-200 flex-shrink-0 cursor-pointer ${
              isExpanded
                ? "opacity-100 scale-100"
                : "opacity-0 scale-75 pointer-events-none w-0 p-0 overflow-hidden"
            }`}
            title="Ocultar barra lateral"
            aria-label="Ocultar barra lateral"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Usuario */}
        <div className="px-3 pt-4 pb-2 shrink-0">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-300 bg-slate-950/30 border border-slate-800/40 overflow-hidden">
            <User className="w-5 h-5 flex-shrink-0 text-amber-400" />
            <div
              className={`min-w-0 overflow-hidden transition-[max-width,opacity] duration-250 ease-out ${
                isExpanded
                  ? "max-w-[165px] opacity-100"
                  : "max-w-0 opacity-0 pointer-events-none"
              }`}
            >
              <p
                suppressHydrationWarning
                className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold leading-none whitespace-nowrap truncate"
              >
                {roleLabel}
              </p>
              <p
                suppressHydrationWarning
                className="text-xs font-bold text-amber-400 truncate mt-0.5 whitespace-nowrap"
              >
                {displayName}
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 py-1 shrink-0">
          <hr className="border-slate-800/60" />
        </div>

        {/* Navegación */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto overflow-x-hidden custom-scrollbar">
          <Link
            href="/syspanel/dashboard"
            onClick={() => {
              if (!isExpanded) setIsExpanded(true);
            }}
            title={!isExpanded ? "Inicio" : undefined}
            className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors ${
              pathname === "/syspanel/dashboard"
                ? "bg-amber-500 text-slate-950 font-semibold shadow-lg shadow-amber-500/20"
                : "hover:bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
            <span
              className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity] duration-250 ease-out ${
                isExpanded
                  ? "max-w-[165px] opacity-100"
                  : "max-w-0 opacity-0 pointer-events-none"
              }`}
            >
              Inicio
            </span>
          </Link>

          {navigationGroups.map((group) => {
            const GroupIcon = group.icon;
            const isGroupActive = group.items.some(
              (sub) =>
                pathname === sub.href || pathname.startsWith(`${sub.href}/`)
            );
            const isOpen =
              openGroup === group.key || (isGroupActive && openGroup === null);
            const showSubmenu = isExpanded && isOpen;

            return (
              <div key={group.key} className="space-y-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGroupClick(group.key);
                  }}
                  title={!isExpanded ? group.name : undefined}
                  className={`flex items-center justify-between w-full px-3 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isGroupActive && !showSubmenu
                      ? "bg-slate-800/80 text-amber-400"
                      : "hover:bg-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GroupIcon className="w-5 h-5 flex-shrink-0" />
                    <span
                      className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity] duration-250 ease-out ${
                        isExpanded
                          ? "max-w-[145px] opacity-100"
                          : "max-w-0 opacity-0 pointer-events-none"
                      }`}
                    >
                      {group.name}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${
                      showSubmenu ? "rotate-180" : ""
                    } ${
                      isExpanded
                        ? "opacity-100 max-w-4"
                        : "opacity-0 max-w-0 overflow-hidden"
                    }`}
                  />
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    showSubmenu
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0 pointer-events-none"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="pt-1 pl-9 space-y-1">
                      {group.items.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive =
                          pathname === sub.href ||
                          pathname.startsWith(`${sub.href}/`);

                        return (
                          <Link
                            key={sub.name}
                            href={sub.href}
                            onClick={(e) => e.stopPropagation()}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                              isSubActive
                                ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10"
                                : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                            }`}
                          >
                            <SubIcon className="w-4 h-4 flex-shrink-0" />
                            <span className="whitespace-nowrap truncate">
                              {sub.name}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="px-4 py-1 shrink-0">
          <hr className="border-slate-800/60" />
        </div>

        {/* Cerrar sesión */}
        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleLogout();
            }}
            title={!isExpanded ? "Cerrar Sesión" : undefined}
            className="flex items-center gap-3 w-full px-3 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer overflow-hidden"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            <span
              className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity] duration-250 ease-out ${
                isExpanded
                  ? "max-w-[165px] opacity-100"
                  : "max-w-0 opacity-0 pointer-events-none"
              }`}
            >
              Cerrar Sesión
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}