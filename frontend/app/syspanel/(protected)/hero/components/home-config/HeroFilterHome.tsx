"use client";

import { Search, X } from "lucide-react";

interface HeroFilterHomeProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  activeTab: "all" | "selected";
  onTabChange: (tab: "all" | "selected") => void;
  totalImagesCount: number;
  selectedCount: number;
}

export default function HeroFilterHome({
  searchTerm,
  onSearchChange,
  activeTab,
  onTabChange,
  totalImagesCount,
  selectedCount,
}: HeroFilterHomeProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full select-none">
      {/* Buscador */}
      <div className="relative flex-1 sm:max-w-md min-w-0">
        <Search className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm ?? ""}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar banner por título..."
          className="w-full bg-slate-50/70 focus:bg-white text-slate-800 text-xs sm:text-sm pl-10 pr-9 py-2.5 rounded-xl border border-slate-200/90 focus:border-[#16275d] focus:ring-2 focus:ring-[#16275d]/10 outline-none transition-colors font-medium"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Limpiar búsqueda"
            title="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#16275d] p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Selector de pestañas */}
      <div
        role="tablist"
        aria-label="Filtrar banners disponibles"
        className="grid grid-cols-2 sm:flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => onTabChange("all")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer text-center truncate ${
            activeTab === "all"
              ? "bg-[#16275d] text-white"
              : "text-slate-600 hover:text-[#16275d]"
          }`}
        >
          Todos ({totalImagesCount})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "selected"}
          onClick={() => onTabChange("selected")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer text-center truncate ${
            activeTab === "selected"
              ? "bg-[#16275d] text-amber-400"
              : "text-slate-600 hover:text-[#16275d]"
          }`}
        >
          Destacados ({selectedCount})
        </button>
      </div>
    </div>
  );
}