"use client";

import Image from "next/image";
import { Calendar, Star } from "lucide-react";

export interface HeroSlideItem {
  id: number;
  title?: string | null;
  imageUrl: string;
  isActive: boolean;
  isFeatured?: boolean;
  order?: number;
  createdAt?: string;
}

interface HeroHomeCardProps {
  item?: HeroSlideItem;
  isSelected?: boolean;
  isInteractive?: boolean;
  selectionNumber?: number | null;
  hideDetails?: boolean;
  onClick?: () => void;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");

function buildImageSrc(imageUrl: string): string {
  if (!imageUrl) return "";
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }
  const normalizedPath = imageUrl.startsWith("/")
    ? imageUrl
    : `/${imageUrl}`;
  return `${API_URL}${normalizedPath}`;
}

function formatDate(dateString?: string): string {
  if (!dateString) return "Reciente";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Reciente";
    return date.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Reciente";
  }
}

export default function HeroHomeCard({
  item,
  isSelected = false,
  isInteractive = false,
  selectionNumber = null,
  hideDetails = false,
  onClick,
}: HeroHomeCardProps) {
  if (!item || !item.imageUrl) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 aspect-[16/10] w-full flex items-center justify-center text-xs text-slate-400 font-medium select-none">
        Cargando...
      </div>
    );
  }

  const imageSrc = buildImageSrc(item.imageUrl);
  const titleText = item.title?.trim() || "Banner sin título";

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      aria-pressed={isInteractive ? isSelected : undefined}
      className={`group bg-white rounded-2xl transition-colors duration-150 flex flex-col cursor-pointer border select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/30 ${
        isSelected
          ? "border-[#16275d] ring-2 ring-[#16275d]/15 bg-[#16275d]/[0.02]"
          : "border-slate-200/90 hover:border-[#16275d]/40"
      } ${hideDetails ? "p-1.5 gap-0" : "p-2.5 gap-2.5"}`}
    >
      <div
        className={`relative w-full rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center ${
          hideDetails ? "aspect-[4/3]" : "aspect-[16/10]"
        }`}
      >
        <Image
          src={imageSrc}
          alt={titleText}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          unoptimized
        />

        <div className="absolute inset-0 bg-slate-950/15 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none" />

        {isInteractive && isSelected && selectionNumber !== null ? (
          <div className="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-[#16275d] text-amber-400 flex items-center justify-center text-[11px] font-bold border border-amber-400/50">
            {selectionNumber}
          </div>
        ) : (
          <div className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 bg-slate-900/85 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
            <Star
              className={`w-3 h-3 ${
                item.isFeatured
                  ? "text-amber-400 fill-amber-400"
                  : "text-slate-400"
              }`}
            />
            <span>
              {item.isFeatured && item.order ? `#${item.order}` : "Libre"}
            </span>
          </div>
        )}
      </div>

      {!hideDetails && (
        <div className="flex flex-col gap-1 px-1 pb-0.5">
          <h3
            title={titleText}
            className="text-xs font-bold text-[#16275d] tracking-tight truncate group-hover:text-amber-600 transition-colors duration-150"
          >
            {titleText}
          </h3>

          <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium">
            <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{formatDate(item.createdAt)}</span>
          </div>
        </div>
      )}
    </div>
  );
}