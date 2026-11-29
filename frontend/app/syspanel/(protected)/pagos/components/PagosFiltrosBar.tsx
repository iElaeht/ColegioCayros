"use client";

import React from "react";
import { Search, Filter, RotateCcw, RefreshCw, ArrowLeftRight, X } from "lucide-react";

export type FiltroEstadoPago =
  | "TODOS"
  | "PENDIENTE_SUBIDA"
  | "EN_REVISION"
  | "OBSERVADO_RECHAZADO"
  | "CONFIRMADO"
  | "COMPLETADO";

interface PagosFiltrosBarProps {
  busqueda: string;
  onBusquedaChange: (valor: string) => void;
  estadoFiltro: FiltroEstadoPago;
  onEstadoFiltroChange: (estado: FiltroEstadoPago) => void;
  conteos: Record<FiltroEstadoPago, number>;
  onLimpiar: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  onOpenExportImport: () => void;
}

const ESTADOS_OPCIONES: { value: FiltroEstadoPago; label: string }[] = [
  { value: "TODOS", label: "Todos" },
  { value: "EN_REVISION", label: "En revisión" },
  { value: "PENDIENTE_SUBIDA", label: "Pendiente subida" },
  { value: "OBSERVADO_RECHAZADO", label: "Observado (48h)" },
  { value: "CONFIRMADO", label: "Confirmado" },
  { value: "COMPLETADO", label: "Completado" },
];

export default function PagosFiltrosBar({
  busqueda,
  onBusquedaChange,
  estadoFiltro,
  onEstadoFiltroChange,
  conteos,
  onLimpiar,
  onRefresh,
  isRefreshing = false,
  onOpenExportImport,
}: PagosFiltrosBarProps) {
  const hayFiltrosActivos = busqueda.trim() !== "" || estadoFiltro !== "TODOS";

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-0 group">
          <Search className="w-4 h-4 text-slate-400 group-focus-within:text-[#16275d] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => onBusquedaChange(e.target.value)}
            placeholder="Buscar por ID, DNI, alumno, apoderado o N° op..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-50 text-xs font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-[#16275d] transition-colors"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => onBusquedaChange("")}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Limpiar búsqueda"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={onLimpiar}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200/80 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-600 transition-colors cursor-pointer outline-none"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Limpiar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-60 text-xs font-bold text-slate-700 transition-colors cursor-pointer outline-none"
            title="Actualizar registros"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#16275d] shrink-0 ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={onOpenExportImport}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold transition-colors cursor-pointer outline-none whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
            <span>Exportar / Importar</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 border-t border-slate-100">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
          <Filter className="w-3.5 h-3.5" /> Estado:
        </span>

        {ESTADOS_OPCIONES.map((op) => {
          const activo = estadoFiltro === op.value;
          return (
            <button
              key={op.value}
              type="button"
              onClick={() => onEstadoFiltroChange(op.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 outline-none ${
                activo
                  ? "bg-[#16275d] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <span>{op.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                  activo ? "bg-white/15 text-amber-300" : "bg-white text-slate-700"
                }`}
              >
                {conteos[op.value] ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}