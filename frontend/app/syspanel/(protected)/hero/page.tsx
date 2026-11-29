"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Layers, Plus, CheckCircle2, EyeOff } from "lucide-react";
import HeroGrid from "./components/grid/HeroGrid";
import HeroModal from "./components/modal/HeroModal";
import HeroHomeConfig from "./components/home-config/HeroHomeConfig";
import ToastAlert from "../components/ToastAlert";
import { SortOption } from "./components/grid/HeroFilters";

interface HeroSlideItem {
  id: number;
  title?: string | null;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  createdAt?: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");
const ITEMS_PER_PAGE = 20;
const VALID_SORTS = new Set<SortOption>(["oldest", "newest", "az", "za"]);

const normalizeSlide = (item: HeroSlideItem): HeroSlideItem => ({
  ...item,
  title: item.title ? item.title.trim() : "",
});

export default function AdminHeroPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [items, setItems] = useState<HeroSlideItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HeroSlideItem | null>(null);
  const [toastState, setToastState] = useState<{
    visible: boolean;
    type: "success" | "error" | "warning";
    message: string;
  }>({
    visible: false,
    type: "success",
    message: "",
  });

  const showToast = useCallback(
    (type: "success" | "error" | "warning", message: string) => {
      setToastState({ visible: true, type, message });
    },
    []
  );

  const rawPage = Number(searchParams.get("page"));
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const searchQuery = searchParams.get("search") || "";
  const selectedDate = searchParams.get("date") || "";
  const rawSort = searchParams.get("sort") as SortOption | null;
  const sortOption: SortOption =
    rawSort && VALID_SORTS.has(rawSort) ? rawSort : "oldest";

  const updateQueryString = useCallback(
    (paramsToUpdate: Record<string, string | number | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(paramsToUpdate).forEach(([key, value]) => {
        const shouldDelete =
          (key === "search" || key === "date") && (!value || value === "");

        if (shouldDelete) {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      });

      const query = params.toString();
      const targetUrl = query ? `${pathname}?${query}` : pathname;
      const currentUrl = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;

      if (targetUrl !== currentUrl) {
        router.replace(targetUrl, { scroll: false });
      }
    },
    [searchParams, pathname, router]
  );

  useEffect(() => {
    let isMounted = true;

    const loadItems = async () => {
      try {
        const res = await fetch(`${API_URL}/api/hero`, { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Error al obtener los registros del servidor");
        }

        const data = await res.json();
        if (isMounted && Array.isArray(data)) {
          setItems(data.map(normalizeSlide));
        }
      } catch (error) {
        console.error("Error al cargar los banners del hero:", error);
        if (isMounted) {
          showToast("error", "No se pudieron cargar los banners.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadItems();
    return () => {
      isMounted = false;
    };
  }, [showToast]);

  const handleSearchChange = (query: string) => {
    updateQueryString({ search: query, page: 1 });
  };

  const handleDateChange = (date: string) => {
    updateQueryString({ date: date || null, page: 1 });
  };

  const handleSortChange = (sort: SortOption) => {
    updateQueryString({ sort, page: 1 });
  };

  const handlePageChange = (page: number) => {
    updateQueryString({ page });
  };

  const handleOpenCreate = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: HeroSlideItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const toggleStatus = async (id: number) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;

    try {
      const formData = new FormData();
      formData.append("isActive", String(!target.isActive));

      const res = await fetch(`${API_URL}/api/hero/${id}`, {
        method: "PUT",
        body: formData,
      });

      if (!res.ok) throw new Error("No se pudo actualizar el estado");

      const updated = normalizeSlide(await res.json());
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
      showToast("success", "Estado actualizado correctamente.");
    } catch (error) {
      console.error("Error al cambiar el estado del banner:", error);
      showToast("error", "No se pudo cambiar el estado.");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/api/hero/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("No se pudo eliminar el registro");

      setItems((prev) => prev.filter((item) => item.id !== id));
      setIsModalOpen(false);
      setEditingItem(null);
      showToast("success", "Banner eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar el banner:", error);
      showToast("error", "Error al intentar eliminar el registro.");
    }
  };

  const handleFormSubmit = async ({
    title,
    imageUrl,
    imageFile,
  }: {
    title: string;
    imageUrl: string;
    imageFile: File | null;
  }) => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      if (title) formData.append("title", title);

      if (imageFile) {
        formData.append("imageFile", imageFile);
      } else if (imageUrl) {
        formData.append("imageUrl", imageUrl);
      }

      const url = editingItem
        ? `${API_URL}/api/hero/${editingItem.id}`
        : `${API_URL}/api/hero`;

      const method = editingItem ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      if (res.ok) {
        const resultItem = normalizeSlide(await res.json());
        setItems((prev) =>
          editingItem
            ? prev.map((item) => (item.id === resultItem.id ? resultItem : item))
            : [resultItem, ...prev]
        );
        setIsModalOpen(false);
        setEditingItem(null);
        showToast(
          "success",
          editingItem
            ? "Banner actualizado y optimizado a WebP."
            : "Banner subido y convertido a WebP."
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(
          "error",
          `Error: ${errData.error || "No se pudo guardar el banner"}`
        );
      }
    } catch (error) {
      console.error("Error de red al procesar el formulario:", error);
      showToast("error", "Error de red al procesar la solicitud.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredAndSortedItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return items
      .filter((item) => {
        const itemTitle = (item.title || "").toLowerCase();
        const matchesSearch =
          !normalizedQuery || itemTitle.includes(normalizedQuery);

        let matchesDate = true;
        if (selectedDate && item.createdAt) {
          const itemDate = item.createdAt.split("T")[0];
          matchesDate = itemDate === selectedDate;
        }

        return matchesSearch && matchesDate;
      })
      .sort((a, b) => {
        const valA = a.createdAt ? new Date(a.createdAt).getTime() : a.id;
        const valB = b.createdAt ? new Date(b.createdAt).getTime() : b.id;

        if (sortOption === "oldest") return valA - valB;
        if (sortOption === "newest") return valB - valA;
        if (sortOption === "az") {
          return (a.title || "").localeCompare(b.title || "", "es");
        }
        return (b.title || "").localeCompare(a.title || "", "es");
      });
  }, [items, searchQuery, selectedDate, sortOption]);

  const totalItems = filteredAndSortedItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

  useEffect(() => {
    if (!isLoading && totalItems > 0 && currentPage > totalPages) {
      updateQueryString({ page: totalPages });
    }
  }, [isLoading, totalItems, currentPage, totalPages, updateQueryString]);

  const paginatedItems = useMemo(
    () =>
      filteredAndSortedItems.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      ),
    [filteredAndSortedItems, currentPage]
  );

  const stats = useMemo(() => {
    const activeCount = items.filter((i) => i.isActive).length;
    return {
      total: items.length,
      active: activeCount,
      inactive: items.length - activeCount,
    };
  }, [items]);

  return (
    <div className="w-full max-w-7xl mx-auto select-none space-y-5 sm:space-y-6 pt-14 md:pt-12 lg:pt-0 overflow-x-hidden">
      {/* Cabecera minimalista unificada */}
      <header className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="p-2.5 sm:p-3 bg-[#16275d]/8 text-[#16275d] rounded-2xl border border-[#16275d]/15 shrink-0">
            <Layers className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#16275d] tracking-tight">
              Hero Banners
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5 font-medium">
              Gestiona las portadas principales del sitio institucional I.E.P.
              Cayros.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-600 font-semibold">
              Total: <strong className="text-[#16275d]">{stats.total}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {stats.active}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-500 font-semibold">
              <EyeOff className="w-3.5 h-3.5" />
              {stats.inactive}
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16275d] hover:bg-[#1e347a] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-2xs active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Nuevo Banner</span>
          </button>
        </div>
      </header>

      {/* Configuración de portada */}
      <HeroHomeConfig
        allImages={items}
        showToast={showToast}
        onFeaturedUpdated={(featuredIds) => {
          setItems((prev) =>
            prev.map((item) => {
              const idx = featuredIds.indexOf(item.id);
              return {
                ...item,
                isFeatured: idx !== -1,
                order: idx !== -1 ? idx + 1 : 0,
              };
            })
          );
        }}
      />

      {/* Grilla de banners con estado de carga */}
      {isLoading ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-3 animate-pulse"
              >
                <div className="aspect-video w-full rounded-lg bg-slate-200/80" />
                <div className="h-4 w-2/3 rounded bg-slate-200/80" />
                <div className="h-3 w-1/3 rounded bg-slate-200/60" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <HeroGrid
          images={paginatedItems}
          onToggleStatus={toggleStatus}
          onOpenEdit={handleOpenEdit}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          sortOption={sortOption}
          onSortChange={handleSortChange}
          onOpenCreate={handleOpenCreate}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          totalItems={totalItems}
          itemsPerPage={ITEMS_PER_PAGE}
        />
      )}

      <HeroModal
        key={editingItem ? `edit-${editingItem.id}` : "create-new"}
        isOpen={isModalOpen}
        onClose={() => {
          if (isSubmitting) return;
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleFormSubmit}
        onDelete={editingItem ? () => handleDelete(editingItem.id) : undefined}
        editingItem={editingItem}
      />

      <ToastAlert
        show={toastState.visible}
        type={toastState.type}
        message={toastState.message}
        onClose={() => setToastState((prev) => ({ ...prev, visible: false }))}
      />
    </div>
  );
}