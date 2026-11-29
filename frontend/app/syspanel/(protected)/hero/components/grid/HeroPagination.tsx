"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HeroPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
}

export default function HeroPagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
}: HeroPaginationProps) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const clampedPage = Math.min(Math.max(1, currentPage || 1), safeTotalPages);
  const startItem =
    totalItems === 0 ? 0 : (clampedPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(clampedPage * itemsPerPage, totalItems);

  const isPrevDisabled = clampedPage <= 1;
  const isNextDisabled = clampedPage >= safeTotalPages;

  return (
    <nav
      aria-label="Paginación de banners"
      className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 border-t border-slate-200/80 w-full select-none"
    >
      <p className="text-xs text-slate-500 font-medium text-center sm:text-left">
        Mostrando{" "}
        <span className="font-bold text-[#16275d]">
          {startItem}-{endItem}
        </span>{" "}
        de <span className="font-bold text-[#16275d]">{totalItems}</span>
      </p>

      <div className="flex items-center gap-2 justify-center">
        <button
          type="button"
          onClick={() => onPageChange(clampedPage - 1)}
          disabled={isPrevDisabled}
          aria-label="Página anterior"
          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/20"
          title="Página anterior"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Anterior</span>
        </button>

        <div className="px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-bold text-slate-700">
          <span className="text-[#16275d]">{clampedPage}</span> /{" "}
          <span className="text-slate-900">{safeTotalPages}</span>
        </div>

        <button
          type="button"
          onClick={() => onPageChange(clampedPage + 1)}
          disabled={isNextDisabled}
          aria-label="Página siguiente"
          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/20"
          title="Página siguiente"
        >
          <span className="hidden sm:inline">Siguiente</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}