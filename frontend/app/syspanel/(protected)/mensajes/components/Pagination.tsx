"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  itemName?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  itemsPerPage,
  totalItems,
  onPageChange,
  itemName = "registros",
}: PaginationProps) {
  const safeTotalItems = Math.max(0, Number(totalItems) || 0);
  const safeItemsPerPage = Math.max(1, Number(itemsPerPage) || 15);
  const safeTotalPages = Math.max(0, Number(totalPages) || 0);
  const rawPage = Math.max(1, Number(currentPage) || 1);
  const safeCurrentPage =
    safeTotalPages > 0 ? Math.min(rawPage, safeTotalPages) : 1;

  if (safeTotalItems === 0 || safeTotalPages <= 1) return null;

  const startItem = (safeCurrentPage - 1) * safeItemsPerPage + 1;
  const endItem = Math.min(safeCurrentPage * safeItemsPerPage, safeTotalItems);

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Mostrando <strong className="text-slate-800">{startItem}</strong> a{" "}
        <strong className="text-slate-800">{endItem}</strong> de{" "}
        <strong className="text-slate-800">{safeTotalItems}</strong> {itemName}
      </p>

      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400 hidden sm:inline">
          Página <strong className="text-slate-700">{safeCurrentPage}</strong> de{" "}
          {safeTotalPages}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPageChange(safeCurrentPage - 1);
            }}
            disabled={safeCurrentPage <= 1}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPageChange(safeCurrentPage + 1);
            }}
            disabled={safeCurrentPage >= safeTotalPages}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none"
          >
            <span>Siguiente</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}