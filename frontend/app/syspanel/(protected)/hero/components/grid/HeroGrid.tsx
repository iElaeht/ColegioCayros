"use client";

import { ImageIcon, RotateCcw } from "lucide-react";
import HeroCard, { HeroSlideItem } from "./HeroCard";
import HeroFilters, { SortOption } from "./HeroFilters";
import HeroPagination from "./HeroPagination";

interface HeroGridProps {
  images: HeroSlideItem[];
  onToggleStatus: (id: number) => void;
  onOpenEdit: (item: HeroSlideItem) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  sortOption: SortOption;
  onSortChange: (option: SortOption) => void;
  onOpenCreate: () => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  itemsPerPage: number;
}

export default function HeroGrid({
  images,
  onToggleStatus,
  onOpenEdit,
  searchQuery,
  onSearchChange,
  selectedDate,
  onDateChange,
  sortOption,
  onSortChange,
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
}: HeroGridProps) {
  const hasActiveFilters = Boolean(searchQuery.trim() || selectedDate);

  const handleClearFilters = () => {
    onSearchChange("");
    onDateChange("");
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 space-y-5 sm:space-y-6 w-full select-none">
      <HeroFilters
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        selectedDate={selectedDate}
        onDateChange={onDateChange}
        sortOption={sortOption}
        onSortChange={onSortChange}
      />

      {images.length === 0 ? (
        <div className="text-center py-14 sm:py-16 px-4 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200/90 flex flex-col items-center justify-center gap-3 transition-colors">
          <div className="w-11 h-11 rounded-2xl bg-white border border-dashed border-slate-300 text-[#16275d] flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <p className="text-slate-800 text-sm font-bold">
              {hasActiveFilters
                ? "No se encontraron banners con esos filtros"
                : "No hay banners registrados aún"}
            </p>
            <p className="text-slate-500 text-xs font-medium max-w-sm mx-auto">
              {hasActiveFilters
                ? "Intenta con otro título o fecha, o restablece los filtros."
                : "Usa el botón superior de la página para agregar tu primer banner."}
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-dashed border-slate-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#16275d]" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200/90 bg-slate-50/30 p-3 sm:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-start">
            {images.map((item) => (
              <HeroCard
                key={item.id}
                item={item}
                onToggleStatus={onToggleStatus}
                onOpenEdit={onOpenEdit}
              />
            ))}
          </div>
        </div>
      )}

      {totalItems > 0 && (
        <HeroPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
        />
      )}
    </section>
  );
}