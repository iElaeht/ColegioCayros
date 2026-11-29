"use client";

import { Plus } from "lucide-react";
import HeroHomeCard, { HeroSlideItem } from "./HeroHomeCard";

interface HeroHomeGridProps {
  allImages: HeroSlideItem[];
  selectedIds: number[];
  onOpenModal: () => void;
  homeLimit?: number;
}

export default function HeroHomeGrid({
  allImages,
  selectedIds,
  onOpenModal,
  homeLimit = 8,
}: HeroHomeGridProps) {
  const imagesById = new Map(allImages.map((img) => [img.id, img]));
  const selectedItems = selectedIds
    .map((id) => imagesById.get(id))
    .filter((img): img is HeroSlideItem => img !== undefined);

  const emptySlotsCount = Math.max(0, homeLimit - selectedItems.length);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1 select-none">
      {selectedItems.map((item, index) => (
        <HeroHomeCard
          key={item.id}
          item={{ ...item, isFeatured: true, order: index + 1 }}
          isSelected={false}
          isInteractive={false}
          selectionNumber={null}
          hideDetails={true}
          onClick={onOpenModal}
        />
      ))}

      {Array.from({ length: emptySlotsCount }).map((_, index) => (
        <button
          key={`empty-${index}`}
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenModal();
          }}
          aria-label={`Asignar banner en slot ${selectedItems.length + index + 1}`}
          className="border-2 border-dashed border-slate-200/90 hover:border-[#16275d] rounded-2xl aspect-[4/3] flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-[#16275d] bg-slate-50/50 hover:bg-[#16275d]/[0.03] transition-colors duration-150 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/25"
        >
          <span className="w-7 h-7 rounded-xl bg-white border border-dashed border-slate-300 group-hover:border-[#16275d]/40 flex items-center justify-center transition-colors duration-150">
            <Plus className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-bold tracking-tight">Vacío</span>
        </button>
      ))}
    </div>
  );
}