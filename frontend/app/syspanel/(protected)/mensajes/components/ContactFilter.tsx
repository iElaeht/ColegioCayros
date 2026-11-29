"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Search,
  ArrowUpDown,
  X,
  ChevronDown,
  Check,
  ArrowLeftRight,
  RefreshCw,
} from "lucide-react";
import CustomDatePicker from "../../../../components/ui/CustomDatePicker";
import ExportImportModal from "../../components/ExportImport";

interface ContactFilterProps<T extends object> {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  selectedDate: string;
  setSelectedDate: (value: string) => void;
  sortOrder: string;
  setSortOrder: (value: string) => void;
  onClearFilters?: () => void;
  onRefresh?: () => Promise<void> | void;
  isRefreshing?: boolean;
  exportData: T[];
  onImportData?: (
    importedJson: Record<string, unknown>[]
  ) => Promise<void> | void;
}

const SORT_OPTIONS = [
  { id: "recientes", label: "Más recientes primero" },
  { id: "antiguos", label: "Más antiguos primero" },
  { id: "az", label: "Nombre (A - Z)" },
  { id: "za", label: "Nombre (Z - A)" },
] as const;

export default function ContactFilter<T extends object>({
  searchTerm,
  setSearchTerm,
  selectedDate,
  setSelectedDate,
  sortOrder,
  setSortOrder,
  onClearFilters,
  onRefresh,
  isRefreshing = false,
  exportData,
  onImportData,
}: ContactFilterProps<T>) {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  const hasFilters =
    searchTerm !== "" || selectedDate !== "" || sortOrder !== "recientes";

  const closeDropdown = useCallback(() => {
    setIsSortOpen(false);
  }, []);

  useEffect(() => {
    if (!isSortOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        closeDropdown();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [isSortOpen, closeDropdown]);

  const handleClearFilters = () => {
    if (onClearFilters) {
      onClearFilters();
      return;
    }
    setSearchTerm("");
    setSelectedDate("");
    setSortOrder("recientes");
  };

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.id === sortOrder)?.label || "Ordenar por";

  return (
    <>
      <section className="bg-white p-4 sm:p-5 border border-slate-200/90 rounded-2xl flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 w-full">
        <div className="relative w-full xl:w-72 shrink-0 group">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#16275d] transition-colors">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Buscar por DNI, nombre o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
              title="Limpiar búsqueda"
              aria-label="Limpiar búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 w-full xl:w-auto">
          <div className="w-full sm:w-auto shrink-0">
            <CustomDatePicker
              selectedDate={selectedDate}
              onChange={setSelectedDate}
            />
          </div>

          <div className="relative w-full sm:w-auto shrink-0" ref={sortRef}>
            <button
              type="button"
              onClick={(e) => {
                if (isSortOpen) {
                  e.currentTarget.blur();
                  closeDropdown();
                } else {
                  setIsSortOpen(true);
                }
              }}
              className={`w-full sm:w-auto flex items-center justify-between gap-2.5 px-3.5 py-2.5 border rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-slate-50/70 hover:bg-slate-50 outline-none ${
                isSortOpen
                  ? "border-[#16275d] text-[#16275d] bg-white"
                  : "border-slate-200 text-slate-700"
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#16275d] shrink-0" />
                <span className="truncate">{currentSortLabel}</span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                  isSortOpen ? "rotate-180 text-[#16275d]" : ""
                }`}
              />
            </button>

            {isSortOpen && (
              <div className="absolute left-0 xl:right-0 xl:left-auto mt-2 w-full sm:w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-[99999] overflow-hidden p-1.5">
                {SORT_OPTIONS.map((option) => {
                  const isSelected = sortOrder === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSortOrder(option.id);
                        closeDropdown();
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer outline-none ${
                        isSelected
                          ? "text-[#16275d] bg-[#16275d]/8 font-bold"
                          : "text-slate-700 hover:bg-slate-50 font-medium"
                      }`}
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#16275d] shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-rose-50/70 hover:bg-rose-50 text-rose-600 border border-rose-200/80 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer outline-none"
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-50/80 hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer outline-none"
              title="Actualizar mensajes"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#16275d] shrink-0 ${
                  isRefreshing ? "animate-spin" : ""
                }`}
              />
              <span>Actualizar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer outline-none"
            title="Exportar o Importar datos"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
            <span>Exportar / Importar</span>
          </button>
        </div>
      </section>

      <ExportImportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Gestión de Mensajes"
        data={exportData as Record<string, unknown>[]}
        filename="Mensajes_Cayros"
        onImportData={onImportData}
      />
    </>
  );
}