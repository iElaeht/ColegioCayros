"use client";

import { useState, useMemo, useEffect } from "react";
import HeroHomeCard, { HeroSlideItem } from "./HeroHomeCard";
import HeroFilterHome from "./HeroFilterHome";
import { Save, X, ImageIcon, RotateCcw } from "lucide-react";

interface HeroModalHomeProps {
  isOpen: boolean;
  onClose: () => void;
  allImages?: HeroSlideItem[];
  selectedIds?: number[];
  onSaveSelections: (newSelectedIds: number[]) => void;
  homeLimit: number;
  onLimitReached?: () => void;
}

const ITEMS_PER_PAGE = 16;

function buildInitialSlots(selectedIds: number[], homeLimit: number): (number | null)[] {
  const slots: (number | null)[] = Array(homeLimit).fill(null);
  if (Array.isArray(selectedIds)) {
    selectedIds.forEach((id, index) => {
      if (index < homeLimit) {
        slots[index] = id;
      }
    });
  }
  return slots;
}

export default function HeroModalHome({
  isOpen,
  onClose,
  allImages = [],
  selectedIds = [],
  onSaveSelections,
  homeLimit,
  onLimitReached,
}: HeroModalHomeProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "selected">("all");
  const [visibleLimit, setVisibleLimit] = useState(ITEMS_PER_PAGE);
  const [tempSlots, setTempSlots] = useState<(number | null)[]>(() =>
    buildInitialSlots(selectedIds, homeLimit)
  );
  const [prevIsOpen, setPrevIsOpen] = useState(false);

  if (isOpen && !prevIsOpen) {
    setPrevIsOpen(true);
    setTempSlots(buildInitialSlots(selectedIds, homeLimit));
    setSearchTerm("");
    setActiveTab("all");
    setVisibleLimit(ITEMS_PER_PAGE);
  } else if (!isOpen && prevIsOpen) {
    setPrevIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) return;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [isOpen, onClose]);

  const handleToggleTempSelect = (id: number) => {
    setTempSlots((prev) => {
      const existingIndex = prev.indexOf(id);
      if (existingIndex !== -1) {
        const next = [...prev];
        next[existingIndex] = null;
        return next;
      }

      const firstEmptyIndex = prev.indexOf(null);
      if (firstEmptyIndex === -1) {
        onLimitReached?.();
        return prev;
      }

      const next = [...prev];
      next[firstEmptyIndex] = id;
      return next;
    });
  };

  const hasChanges = useMemo(() => {
    const cleanOriginal = (selectedIds || []).filter(
      (id): id is number => id !== null
    );
    const cleanCurrent = tempSlots.filter((id): id is number => id !== null);

    if (cleanOriginal.length !== cleanCurrent.length) return true;
    return cleanOriginal.some((id, index) => id !== cleanCurrent[index]);
  }, [selectedIds, tempSlots]);

  const handleConfirmSave = () => {
    if (!hasChanges) return;
    const finalCleanIds = tempSlots.filter((id): id is number => id !== null);
    onSaveSelections(finalCleanIds);
    onClose();
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setVisibleLimit(ITEMS_PER_PAGE);
  };

  const handleTabChange = (tab: "all" | "selected") => {
    setActiveTab(tab);
    setVisibleLimit(ITEMS_PER_PAGE);
  };

  const activeSelectedIds = useMemo(
    () => tempSlots.filter((id): id is number => id !== null),
    [tempSlots]
  );

  const filteredImages = useMemo(() => {
    const safeImages = Array.isArray(allImages) ? allImages : [];
    const query = (searchTerm || "").trim().toLowerCase();

    return safeImages.filter((img) => {
      const titleText = (img?.title || "").toLowerCase();
      const matchesSearch = !query || titleText.includes(query);
      const matchesTab =
        activeTab === "all" ? true : activeSelectedIds.includes(img.id);
      return matchesSearch && matchesTab;
    });
  }, [allImages, searchTerm, activeTab, activeSelectedIds]);

  const paginatedImages = useMemo(
    () => filteredImages.slice(0, visibleLimit),
    [filteredImages, visibleLimit]
  );

  if (!isOpen) return null;

  const safeSelectedCount = activeSelectedIds.length;
  const safeTotalCount = Array.isArray(allImages) ? allImages.length : 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 flex min-h-full items-center justify-center p-3 sm:p-5 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-4xl max-h-[86vh] rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col my-auto"
      >
        {/* Cabecera y filtros */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col gap-3.5 bg-white shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-[#16275d] tracking-tight">
                Seleccionar Banners Destacados
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Slots asignados:{" "}
                <span className="font-bold text-[#16275d]">
                  {safeSelectedCount} / {homeLimit}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              aria-label="Cerrar modal"
              title="Cerrar y descartar"
              className="p-2 text-slate-400 hover:text-[#16275d] bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors duration-150 cursor-pointer shrink-0 outline-none"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 w-full">
            <HeroFilterHome
              searchTerm={searchTerm}
              onSearchChange={handleSearchChange}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              totalImagesCount={safeTotalCount}
              selectedCount={safeSelectedCount}
            />
          </div>
        </div>

        {/* Contenido scrollable */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto bg-slate-50/30">
          {paginatedImages.length > 0 ? (
            <>
              <div className="rounded-2xl border border-dashed border-slate-200/90 bg-white p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-4">
                {paginatedImages.map((img) => {
                  const isSelected = activeSelectedIds.includes(img.id);
                  const selectionIndex = tempSlots.indexOf(img.id);
                  const selectionNumber =
                    selectionIndex !== -1 ? selectionIndex + 1 : null;

                  return (
                    <HeroHomeCard
                      key={img.id}
                      item={img}
                      isSelected={isSelected}
                      isInteractive={true}
                      selectionNumber={selectionNumber}
                      onClick={() => handleToggleTempSelect(img.id)}
                    />
                  );
                })}
              </div>

              {visibleLimit < filteredImages.length && (
                <div className="flex justify-center mt-5 pt-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setVisibleLimit((prev) => prev + ITEMS_PER_PAGE);
                    }}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-[#16275d] text-xs font-bold rounded-xl border border-slate-200/90 transition-colors duration-150 cursor-pointer outline-none"
                  >
                    Cargar más banners ({filteredImages.length - visibleLimit}{" "}
                    restantes)
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-200/90 bg-white py-14 px-4 flex flex-col items-center justify-center text-center gap-2.5 my-auto">
              <div className="w-11 h-11 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-[#16275d] flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#16275d]">
                No se encontraron banners en esta vista
              </p>
              <p className="text-xs text-slate-500 font-medium max-w-xs">
                {searchTerm
                  ? "Prueba con otro término o limpia el buscador."
                  : activeTab === "selected"
                  ? "Aún no has marcado banners para los slots destacados."
                  : "No hay banners disponibles para seleccionar."}
              </p>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-dashed border-slate-300 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#16275d]" />
                  <span>Limpiar búsqueda</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pie de modal */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs sm:text-sm font-semibold rounded-xl transition-colors duration-150 cursor-pointer outline-none"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleConfirmSave();
            }}
            disabled={!hasChanges}
            className={`inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors duration-150 outline-none ${
              hasChanges
                ? "bg-[#16275d] hover:bg-[#1e347a] text-amber-400 cursor-pointer"
                : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            <Save
              className={`w-4 h-4 shrink-0 ${
                hasChanges ? "text-amber-400" : "text-slate-400"
              }`}
            />
            <span>Guardar</span>
          </button>
        </div>
      </div>
    </div>
  );
}