"use client";

import Image from "next/image";
import { Edit, Eye, EyeOff, Calendar, Star } from "lucide-react";

export interface HeroSlideItem {
  id: number;
  title?: string | null;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  createdAt?: string;
}

interface HeroCardProps {
  item: HeroSlideItem;
  onToggleStatus: (id: number) => void;
  onOpenEdit: (item: HeroSlideItem) => void;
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

export default function HeroCard({
  item,
  onToggleStatus,
  onOpenEdit,
}: HeroCardProps) {
  const imageSrc = buildImageSrc(item.imageUrl);
  const displayTitle = item.title?.trim() || "Banner sin título interno";

  return (
    <article
      className={`group relative bg-white rounded-2xl border transition-colors duration-150 flex flex-col justify-between overflow-hidden w-full select-none ${
        item.isActive
          ? "border-slate-200/90 hover:border-[#16275d]/35"
          : "border-slate-200/70 bg-slate-50/40 opacity-80"
      }`}
    >
      {/* Badge de slot */}
      <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 bg-slate-900/85 text-white text-[10px] font-semibold px-2.5 py-1 rounded-full">
        <Star
          className={`w-3 h-3 ${
            item.isFeatured
              ? "text-amber-400 fill-amber-400"
              : "text-slate-400"
          }`}
        />
        <span>{item.isFeatured ? `Slot #${item.order}` : "Sin slot"}</span>
      </div>

      {/* Imagen */}
      <div
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenEdit(item);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenEdit(item);
          }
        }}
        aria-label={`Editar ${displayTitle}`}
        className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/30"
      >
        <Image
          src={imageSrc}
          alt={displayTitle}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className={`object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
            !item.isActive ? "grayscale-[35%]" : ""
          }`}
          unoptimized
        />

        <div className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center">
          <span className="w-9 h-9 rounded-xl bg-white text-[#16275d] shadow-xs flex items-center justify-center">
            <Edit className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Contenido */}
      <div className="p-3.5 sm:p-4 flex flex-col gap-2.5">
        <h3
          className="text-xs sm:text-[13px] font-bold text-[#16275d] tracking-tight line-clamp-1"
          title={displayTitle}
        >
          {displayTitle}
        </h3>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold shrink-0 ${
              item.isActive ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                item.isActive ? "bg-emerald-500" : "bg-slate-300"
              }`}
            />
            {item.isActive ? "Visible" : "Oculto"}
          </span>

          <span className="inline-flex items-center gap-1 text-slate-500 font-medium truncate">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{formatDate(item.createdAt)}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleStatus(item.id);
          }}
          className={`mt-0.5 w-full px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/20 active:scale-[0.99] ${
            item.isActive
              ? "bg-amber-50 text-amber-800 hover:bg-amber-100/80 border border-amber-200/60"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 border border-slate-200/70"
          }`}
          title={item.isActive ? "Ocultar banner" : "Mostrar banner"}
        >
          {item.isActive ? (
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Eye className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate">
            {item.isActive ? "Desactivar" : "Activar"}
          </span>
        </button>
      </div>
    </article>
  );
}