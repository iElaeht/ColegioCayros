"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck,
  MessageSquare,
  Users,
  Image as ImageIcon,
  Video,
  Calendar,
  LayoutGrid,
  List,
  Layers,
  FileText,
} from "lucide-react";
import ServerStatusSection, {
  ServerHealthState,
} from "./components/ServerStatusSection";
import DashboardMetricItem, {
  MetricCardConfig,
  ViewMode,
} from "./components/DashboardMetricItem";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function extractCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.total === "number") return obj.total;
    if (Array.isArray(obj.data)) return obj.data.length;
    if (Array.isArray(obj.items)) return obj.items.length;
    if (obj.boletin || obj.pdf || obj.url) return 1;
  }
  return 0;
}

export default function DashboardPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [counts, setCounts] = useState<{
    mensajes: number | null;
    matriculas: number | null;
    hero: number | null;
    photos: number | null;
    videos: number | null;
    eventos: number | null;
    boletin: number | null;
  }>({
    mensajes: null,
    matriculas: null,
    hero: null,
    photos: null,
    videos: null,
    eventos: null,
    boletin: null,
  });

  const [serverHealth, setServerHealth] = useState<ServerHealthState>({
    status: "checking",
    latencyMs: null,
    lastSync: null,
  });

  const fetchDashboardData = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    }

    const startTime = performance.now();
    const stamp = Date.now();

    const endpoints = [
      { key: "mensajes", url: `${API_URL}/api/mensajes?t=${stamp}` },
      {
        key: "matriculas",
        url: `${API_URL}/api/matricula-inscripcion?t=${stamp}`,
      },
      { key: "hero", url: `${API_URL}/api/hero?t=${stamp}` },
      { key: "photos", url: `${API_URL}/api/matricula-galeria?t=${stamp}` },
      { key: "videos", url: `${API_URL}/api/videos?t=${stamp}` },
      { key: "eventos", url: `${API_URL}/api/eventos?t=${stamp}` },
      { key: "boletin", url: `${API_URL}/api/boletin?t=${stamp}` },
    ] as const;

    const results = await Promise.all(
      endpoints.map(async (ep) => {
        try {
          const res = await fetch(ep.url, { cache: "no-store" });
          if (!res.ok) return { key: ep.key, ok: false, count: 0 };
          const json = await res.json().catch(() => null);
          return { key: ep.key, ok: true, count: extractCount(json) };
        } catch {
          return { key: ep.key, ok: false, count: 0 };
        }
      })
    );

    const elapsed = Math.round(performance.now() - startTime);
    const anyOk = results.some((r) => r.ok);
    const allOk = results.every((r) => r.ok);

    setCounts((prev) => {
      const next = { ...prev };
      for (const r of results) {
        next[r.key] = r.count;
      }
      return next;
    });

    setServerHealth({
      status: allOk ? "online" : anyOk ? "degraded" : "offline",
      latencyMs: anyOk ? elapsed : null,
      lastSync: new Date().toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    });

    setLoading(false);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    document.title = "Panel | Colegio Cayros";

    const initialTimer = setTimeout(() => {
      void fetchDashboardData(false);
    }, 0);

    const interval = setInterval(() => {
      void fetchDashboardData(false);
    }, 15000);

    const handleFocus = () => {
      void fetchDashboardData(false);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchDashboardData]);

  const metrics: MetricCardConfig[] = useMemo(
    () => [
      {
        key: "mensajes",
        label: "Mensajes",
        description: "Bandeja de contactos institucionales",
        cta: "Ver bandeja",
        href: "/syspanel/mensajes",
        value: counts.mensajes,
        icon: MessageSquare,
        accentBarClass: "bg-[#16275d]",
        badgeClass:
          "bg-[#16275d]/8 text-[#16275d] group-hover:bg-[#16275d] group-hover:text-amber-400",
        hoverBorderClass: "hover:border-[#16275d]/40",
      },
      {
        key: "matriculas",
        label: "Matriculados",
        description: "Pre-inscripciones y matrículas",
        cta: "Ver solicitudes",
        href: "/syspanel/matriculas",
        value: counts.matriculas,
        icon: Users,
        accentBarClass: "bg-amber-500",
        badgeClass:
          "bg-amber-500/10 text-amber-700 group-hover:bg-amber-500 group-hover:text-white",
        hoverBorderClass: "hover:border-amber-500/40",
      },
      {
        key: "hero",
        label: "Hero Banners",
        description: "Portadas principales del sitio",
        cta: "Gestionar hero",
        href: "/syspanel/hero",
        value: counts.hero,
        icon: Layers,
        accentBarClass: "bg-indigo-600",
        badgeClass:
          "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white",
        hoverBorderClass: "hover:border-indigo-500/40",
      },
      {
        key: "photos",
        label: "Fotos (Galería)",
        description: "Imágenes activas en galerías",
        cta: "Gestionar fotos",
        href: "/syspanel/galeria",
        value: counts.photos,
        icon: ImageIcon,
        accentBarClass: "bg-blue-500",
        badgeClass:
          "bg-blue-50 text-blue-600 group-hover:bg-blue-500 group-hover:text-white",
        hoverBorderClass: "hover:border-blue-500/40",
      },
      {
        key: "videos",
        label: "Videos",
        description: "Contenido audiovisual institucional",
        cta: "Gestionar videos",
        href: "/syspanel/videos",
        value: counts.videos,
        icon: Video,
        accentBarClass: "bg-rose-500",
        badgeClass:
          "bg-rose-50 text-rose-600 group-hover:bg-rose-500 group-hover:text-white",
        hoverBorderClass: "hover:border-rose-500/40",
      },
      {
        key: "eventos",
        label: "Eventos",
        description: "Agenda y actividades escolares",
        cta: "Ver eventos",
        href: "/syspanel/eventos",
        value: counts.eventos,
        icon: Calendar,
        accentBarClass: "bg-purple-500",
        badgeClass:
          "bg-purple-50 text-purple-600 group-hover:bg-purple-500 group-hover:text-white",
        hoverBorderClass: "hover:border-purple-500/40",
      },
      {
        key: "boletin",
        label: "Boletín PDF",
        description: "Publicaciones y comunicados vigentes",
        cta: "Gestionar boletín",
        href: "/syspanel/boletin",
        value: counts.boletin,
        icon: FileText,
        accentBarClass: "bg-teal-600",
        badgeClass:
          "bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white",
        hoverBorderClass: "hover:border-teal-600/40",
      },
    ],
    [counts]
  );

  return (
    <div className="w-full max-w-7xl mx-auto select-none space-y-5 sm:space-y-6 pt-14 md:pt-12 lg:pt-0">
      {/* Cabecera */}
      <header className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-2.5 sm:p-3 bg-[#16275d]/8 text-[#16275d] rounded-2xl border border-[#16275d]/15 shrink-0">
            <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold tracking-tight text-[#16275d] truncate">
              Panel de Control
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5 font-medium truncate">
              Resumen general y métricas institucionales de I.E.P. Cayros.
            </p>
          </div>
        </div>

        {/* Selector de vista Grid / Vertical */}
        <div
          className="inline-flex items-center bg-slate-50 border border-slate-200/90 p-1 rounded-xl self-start sm:self-auto shrink-0"
          role="group"
          aria-label="Cambiar disposición de tarjetas"
        >
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "grid"
                ? "bg-[#16275d] text-white shadow-2xs"
                : "text-slate-500 hover:text-[#16275d]"
            }`}
            title="Vista en cuadrícula"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-[#16275d] text-white shadow-2xs"
                : "text-slate-500 hover:text-[#16275d]"
            }`}
            title="Vista vertical"
          >
            <List className="w-3.5 h-3.5" />
            <span>Vertical</span>
          </button>
        </div>
      </header>

      {/* Estado del Servidor separado */}
      <ServerStatusSection
        health={serverHealth}
        isRefreshing={isRefreshing}
        onManualRefresh={() => void fetchDashboardData(true)}
      />

      {/* Métricas en Grid o Lista Vertical */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          {metrics.map((item) => (
            <DashboardMetricItem
              key={item.key}
              item={item}
              viewMode="grid"
              loading={loading}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col space-y-3">
          {metrics.map((item) => (
            <DashboardMetricItem
              key={item.key}
              item={item}
              viewMode="list"
              loading={loading}
            />
          ))}
        </div>
      )}
    </div>
  );
}