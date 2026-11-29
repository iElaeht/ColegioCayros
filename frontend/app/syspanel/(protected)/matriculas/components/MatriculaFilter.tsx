"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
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

interface MatriculaFilterProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  selectedDate: string;
  setSelectedDate: (value: string) => void;
  sortOrder: string;
  setSortOrder: (value: string) => void;
  currentPage?: number;
  setCurrentPage?: (page: number) => void;
  exportData: Record<string, unknown>[];
  onImportData?: (
    importedJson: Record<string, unknown>[]
  ) => Promise<void> | void;
  onRefresh?: () => Promise<void> | void;
  isRefreshing?: boolean;
}

const VALID_SORT_ORDERS = new Set(["recientes", "antiguos", "az", "za"]);

const SORT_OPTIONS = [
  { id: "recientes", label: "Más recientes primero" },
  { id: "antiguos", label: "Más antiguos primero" },
  { id: "az", label: "Estudiante (A - Z)" },
  { id: "za", label: "Estudiante (Z - A)" },
] as const;

export default function MatriculaFilter({
  searchTerm,
  setSearchTerm,
  selectedDate,
  setSelectedDate,
  sortOrder,
  setSortOrder,
  currentPage = 1,
  setCurrentPage,
  exportData,
  onImportData,
  onRefresh,
  isRefreshing = false,
}: MatriculaFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const initializedFromUrl = useRef(false);

  const hasFilters =
    searchTerm !== "" || selectedDate !== "" || sortOrder !== "recientes";

  useEffect(() => {
    if (initializedFromUrl.current) return;
    initializedFromUrl.current = true;

    const urlQ = searchParams.get("q") || "";
    const urlDate = searchParams.get("fecha") || "";
    const rawSort = searchParams.get("orden") || "recientes";
    const urlSort = VALID_SORT_ORDERS.has(rawSort) ? rawSort : "recientes";
    const rawPage = Number(searchParams.get("pagina") || "1");
    const urlPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

    if (urlQ) setSearchTerm(urlQ);
    if (urlDate) setSelectedDate(urlDate);
    if (urlSort !== "recientes") setSortOrder(urlSort);
    if (urlPage > 1 && setCurrentPage) setCurrentPage(urlPage);
  }, [searchParams, setSearchTerm, setSelectedDate, setSortOrder, setCurrentPage]);

  useEffect(() => {
    if (!initializedFromUrl.current) return;

    const params = new URLSearchParams(searchParams.toString());

    if (searchTerm.trim()) {
      params.set("q", searchTerm.trim());
    } else {
      params.delete("q");
    }

    if (selectedDate) {
      params.set("fecha", selectedDate);
    } else {
      params.delete("fecha");
    }

    if (sortOrder && sortOrder !== "recientes") {
      params.set("orden", sortOrder);
    } else {
      params.delete("orden");
    }

    if (currentPage > 1) {
      params.set("pagina", String(currentPage));
    } else {
      params.delete("pagina");
    }

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();

    if (nextQuery !== currentQuery) {
      const targetUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      router.replace(targetUrl, { scroll: false });
    }
  }, [
    searchTerm,
    selectedDate,
    sortOrder,
    currentPage,
    pathname,
    router,
    searchParams,
  ]);

  const closeDropdown = useCallback(() => {
    setIsSortOpen(false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        closeDropdown();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isSortOpen) {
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

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (setCurrentPage) setCurrentPage(1);
  };

  const handleDateChange = (value: string) => {
    setSelectedDate(value);
    if (setCurrentPage) setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortOrder(value);
    if (setCurrentPage) setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setSelectedDate("");
    setSortOrder("recientes");
    if (setCurrentPage) setCurrentPage(1);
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
            placeholder="Buscar alumno, DNI, apoderado..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50/80 hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-[#16275d] focus:bg-white transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => handleSearchChange("")}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Limpiar búsqueda"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 w-full xl:w-auto">
          <div className="w-full sm:w-auto shrink-0">
            <CustomDatePicker
              selectedDate={selectedDate}
              onChange={handleDateChange}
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
              className={`w-full sm:w-auto flex items-center justify-between gap-2 px-3 py-2 border rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-slate-50/80 hover:bg-slate-50 outline-none ${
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
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
                  isSortOpen ? "rotate-180 text-[#16275d]" : ""
                }`}
              />
            </button>

            {isSortOpen && (
              <div className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-full sm:w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-[99999] overflow-hidden p-1">
                {SORT_OPTIONS.map((option) => {
                  const isSelected = sortOrder === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleSortChange(option.id);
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
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer outline-none"
              title="Limpiar filtros"
            >
              <X className="w-3.5 h-3.5 text-rose-500" />
              <span>Limpiar</span>
            </button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={isRefreshing}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer outline-none"
              title="Actualizar tabla"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#16275d] ${
                  isRefreshing ? "animate-spin" : ""
                }`}
              />
              <span>Actualizar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer outline-none"
            title="Exportar o Importar datos"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Exportar / Importar</span>
          </button>
        </div>
      </section>

      <ExportImportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Gestión de Matrículas"
        data={exportData}
        filename=""
        onImportData={onImportData}
      />
    </>
  );
}