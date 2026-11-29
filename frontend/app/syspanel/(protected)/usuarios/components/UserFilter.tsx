"use client";

import React from "react";
import { Search, X, RefreshCw } from "lucide-react";
import { ROLES } from "../types";

interface UserFilterProps {
  search: string;
  onSearchChange: (value: string) => void;
  rolFilter: string;
  onRolFilterChange: (value: string) => void;
  onClear: () => void;
  onRefresh?: () => Promise<void> | void;
  isRefreshing?: boolean;
}

export default function UserFilter({
  search,
  onSearchChange,
  rolFilter,
  onRolFilterChange,
  onClear,
  onRefresh,
  isRefreshing = false,
}: UserFilterProps) {
  const hasFilters = search.trim() !== "" || rolFilter !== "TODOS";

  return (
    <section className="bg-white p-4 sm:p-5 border border-slate-200/90 rounded-2xl flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 w-full">
      <div className="relative w-full xl:w-72 shrink-0 group">
        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#16275d] transition-colors">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar usuario, nombre o rol..."
          className="w-full pl-10 pr-9 py-2.5 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
            title="Limpiar búsqueda"
            aria-label="Limpiar búsqueda"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 w-full xl:w-auto">
        <select
          value={rolFilter}
          onChange={(e) => onRolFilterChange(e.target.value)}
          aria-label="Filtrar por rol"
          className="w-full sm:w-auto px-3.5 py-2.5 text-xs font-semibold bg-slate-50/70 hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-none focus:border-[#16275d] focus:bg-white transition-colors cursor-pointer"
        >
          <option value="TODOS">Todos los roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={onClear}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50/70 hover:bg-rose-50 text-rose-600 border border-rose-200/80 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer outline-none"
            title="Limpiar filtros"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Limpiar</span>
          </button>
        )}

        {onRefresh && (
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={isRefreshing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-50/80 hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer outline-none"
            title="Actualizar lista"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#16275d] shrink-0 ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span>Actualizar</span>
          </button>
        )}
      </div>
    </section>
  );
}