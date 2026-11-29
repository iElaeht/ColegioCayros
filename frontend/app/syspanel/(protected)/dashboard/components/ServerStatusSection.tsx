"use client";

import React from "react";
import {
  Server,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";

export interface ServerHealthState {
  status: "online" | "degraded" | "offline" | "checking";
  latencyMs: number | null;
  lastSync: string | null;
}

interface ServerStatusSectionProps {
  health: ServerHealthState;
  isRefreshing: boolean;
  onManualRefresh: () => void;
}

export default function ServerStatusSection({
  health,
  isRefreshing,
  onManualRefresh,
}: ServerStatusSectionProps) {
  const badgeStyle =
    health.status === "online"
      ? {
          container: "bg-emerald-50 text-emerald-700 border-emerald-200",
          iconBox: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
          label: "API en línea",
          icon: <CheckCircle2 className="w-3 h-3" />,
        }
      : health.status === "degraded"
      ? {
          container: "bg-amber-50 text-amber-800 border-amber-200",
          iconBox: "bg-amber-50 text-amber-700 border-amber-200/80",
          label: "API en línea (revisar endpoints)",
          icon: <AlertTriangle className="w-3 h-3" />,
        }
      : health.status === "checking"
      ? {
          container: "bg-slate-100 text-slate-600 border-slate-200",
          iconBox: "bg-slate-100 text-slate-600 border-slate-200",
          label: "Verificando...",
          icon: <AlertCircle className="w-3 h-3" />,
        }
      : {
          container: "bg-rose-50 text-rose-700 border-rose-200",
          iconBox: "bg-rose-50 text-rose-700 border-rose-200/80",
          label: "Sin conexión con API",
          icon: <AlertCircle className="w-3 h-3" />,
        };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${badgeStyle.iconBox}`}
          >
            <Server className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Estado del Servidor
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle.container}`}
              >
                {badgeStyle.icon}
                {badgeStyle.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <Database className="w-3.5 h-3.5 text-[#16275d]" />
                PostgreSQL + Prisma ORM
              </span>
              {health.latencyMs !== null && (
                <span className="tabular-nums">
                  Respuesta:{" "}
                  <strong className="text-slate-700">{health.latencyMs} ms</strong>
                </span>
              )}
              {health.lastSync && (
                <span className="text-slate-400">Sync: {health.lastSync}</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onManualRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 self-start lg:self-auto shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#16275d] ${
              isRefreshing ? "animate-spin" : ""
            }`}
          />
          <span>{isRefreshing ? "Actualizando..." : "Sincronizar"}</span>
        </button>
      </div>
    </section>
  );
}