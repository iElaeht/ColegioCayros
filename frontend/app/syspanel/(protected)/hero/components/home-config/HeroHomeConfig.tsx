"use client";

import { useState, useMemo } from "react";
import HeroHomeGrid from "./HeroHomeGrid";
import HeroModalHome from "./HeroModalHome";
import { HeroSlideItem } from "./HeroHomeCard";
import { Pencil, Save } from "lucide-react";

interface HeroHomeConfigProps {
  allImages: HeroSlideItem[];
  showToast: (type: "success" | "error" | "warning", message: string) => void;
  onFeaturedUpdated?: (featuredIds: number[]) => void;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");
const HOME_LIMIT = 8;

function areIdsEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((val, idx) => val === b[idx]);
}

export default function HeroHomeConfig({
  allImages,
  showToast,
  onFeaturedUpdated,
}: HeroHomeConfigProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const serverFeaturedIds = useMemo(() => {
    const slots: (number | null)[] = Array(HOME_LIMIT).fill(null);

    allImages.forEach((img) => {
      if (
        img.isFeatured &&
        img.order &&
        img.order >= 1 &&
        img.order <= HOME_LIMIT
      ) {
        slots[img.order - 1] = img.id;
      }
    });

    const orderedFeatured = slots.filter((id): id is number => id !== null);
    return orderedFeatured.length > 0
      ? orderedFeatured
      : allImages
          .filter((img) => img.isFeatured)
          .slice(0, HOME_LIMIT)
          .map((img) => img.id);
  }, [allImages]);

  const [selectedIds, setSelectedIds] = useState<number[]>(serverFeaturedIds);
  const [initialSelectedIds, setInitialSelectedIds] =
    useState<number[]>(serverFeaturedIds);
  const [prevServerFeaturedIds, setPrevServerFeaturedIds] =
    useState<number[]>(serverFeaturedIds);

  if (!areIdsEqual(serverFeaturedIds, prevServerFeaturedIds)) {
    const validExistingIds = new Set(allImages.map((img) => img.id));
    const hadLocalDraft = !areIdsEqual(selectedIds, initialSelectedIds);

    setPrevServerFeaturedIds(serverFeaturedIds);
    setInitialSelectedIds(serverFeaturedIds);
    setSelectedIds(
      hadLocalDraft
        ? selectedIds.filter((id) => validExistingIds.has(id))
        : serverFeaturedIds
    );
  }

  const activeValidIds = useMemo(() => {
    const validSet = new Set(allImages.map((img) => img.id));
    return selectedIds.filter((id) => validSet.has(id));
  }, [allImages, selectedIds]);

  const hasChanges = !areIdsEqual(activeValidIds, initialSelectedIds);

  const handleSaveChanges = async () => {
    if (isSaving || !hasChanges) return;
    setIsSaving(true);

    try {
      const res = await fetch(`${API_URL}/api/hero/featured`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featuredIds: activeValidIds }),
      });

      if (res.ok) {
        setSelectedIds([...activeValidIds]);
        setInitialSelectedIds([...activeValidIds]);
        onFeaturedUpdated?.([...activeValidIds]);
        showToast("success", "Banners destacados actualizados correctamente.");
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(
          "error",
          errData.error || "Error al guardar los cambios en el servidor."
        );
      }
    } catch (error) {
      console.error("Error de red al guardar destacados:", error);
      showToast("error", "No se pudo conectar con el servidor.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 space-y-4 sm:space-y-5 w-full select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-base sm:text-lg font-extrabold text-[#16275d] tracking-tight">
            Configuración de Banners del Home
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Selecciona hasta {HOME_LIMIT} banners para mostrar en la portada
            principal del sitio web.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setIsModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200/70 transition-colors duration-150 cursor-pointer truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/20 active:scale-[0.99]"
          >
            <Pencil className="w-3.5 h-3.5 text-[#16275d] shrink-0" />
            <span className="truncate">
              Editar ({activeValidIds.length}/{HOME_LIMIT})
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleSaveChanges();
            }}
            disabled={isSaving || !hasChanges}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-colors duration-150 truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 active:scale-[0.99] ${
              hasChanges && !isSaving
                ? "bg-[#16275d] hover:bg-[#1e347a] text-amber-400 cursor-pointer"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
          >
            <Save
              className={`w-3.5 h-3.5 shrink-0 ${
                hasChanges && !isSaving ? "text-amber-400" : "text-slate-400"
              }`}
            />
            <span className="truncate">
              {isSaving ? "Guardando..." : "Guardar"}
            </span>
          </button>
        </div>
      </div>

      <HeroHomeGrid
        allImages={allImages}
        selectedIds={activeValidIds}
        onOpenModal={() => setIsModalOpen(true)}
      />

      <HeroModalHome
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        allImages={allImages}
        selectedIds={activeValidIds}
        onSaveSelections={setSelectedIds}
        homeLimit={HOME_LIMIT}
        onLimitReached={() => {
          showToast(
            "warning",
            `Límite de ${HOME_LIMIT} banners alcanzado. Desmarca uno para seleccionar otro.`
          );
        }}
      />
    </section>
  );
}