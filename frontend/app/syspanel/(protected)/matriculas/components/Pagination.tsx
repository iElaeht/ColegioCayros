"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  itemsPerPage,
  totalItems,
  onPageChange,
  itemLabel = "solicitudes",
}: PaginationProps) {
  const safeTotalItems = Math.max(0, Number(totalItems) || 0);
  const safeItemsPerPage = Math.max(1, Number(itemsPerPage) || 10);
  const safeTotalPages = Math.max(0, Number(totalPages) || 0);
  const rawPage = Math.max(1, Number(currentPage) || 1);
  const safeCurrentPage =
    safeTotalPages > 0 ? Math.min(rawPage, safeTotalPages) : 1;

  if (safeTotalPages <= 1 && safeTotalItems === 0) return null;

  const startItem =
    safeTotalItems === 0 ? 0 : (safeCurrentPage - 1) * safeItemsPerPage + 1;
  const endItem = Math.min(safeCurrentPage * safeItemsPerPage, safeTotalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100 select-none bg-white">
      <p className="text-xs text-slate-500">
        Mostrando <strong className="font-bold text-slate-800">{startItem}</strong>{" "}
        a <strong className="font-bold text-slate-800">{endItem}</strong> de{" "}
        <strong className="font-bold text-slate-800">{safeTotalItems}</strong>{" "}
        {itemLabel}
      </p>

      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400 hidden md:inline">
          Página <strong className="text-slate-700">{safeCurrentPage}</strong> de{" "}
          <strong className="text-slate-700">{Math.max(1, safeTotalPages)}</strong>
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPageChange(safeCurrentPage - 1);
            }}
            disabled={safeCurrentPage <= 1}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Anterior
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPageChange(safeCurrentPage + 1);
            }}
            disabled={safeCurrentPage >= safeTotalPages || safeTotalPages === 0}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none"
          >
            Siguiente
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}