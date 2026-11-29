"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MessageSquare } from "lucide-react";
import ContactFilter from "./components/ContactFilter";
import ContactGrid from "./components/ContactGrid";
import Pagination from "./components/Pagination";
import ToastAlert, {
  ToastType,
} from "@/app/syspanel/(protected)/components/ToastAlert";

export interface Mensaje {
  id: string;
  dni: string;
  nombre: string;
  telefono: string;
  asunto: string;
  fecha?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const ITEMS_PER_PAGE = 15;

export default function MensajesPage() {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: ToastType;
  }>({
    show: false,
    message: "",
    type: "success",
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [sortOrder, setSortOrder] = useState("recientes");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!loading) {
      document.title = "Mensajes | I.E.P. Cayros";
    }
  }, [loading]);

  const notify = useCallback((message: string, type: ToastType = "success") => {
    setToast({ show: false, message: "", type });
    requestAnimationFrame(() => {
      setToast({ show: true, message, type });
    });
  }, []);

  const handleCloseToast = useCallback(() => {
    setToast((prev) => ({ ...prev, show: false }));
  }, []);

  const fetchMensajes = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/mensajes`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });

      if (!response.ok) throw new Error("Error al obtener mensajes");

      const data = await response.json();
      const listaMensajes = Array.isArray(data) ? data : data.mensajes ?? [];
      setMensajes(listaMensajes);
      setError(false);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMensajes(true);
  }, [fetchMensajes]);

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`${API_URL}/api/mensajes/${id}`, {
          method: "DELETE",
        });

        if (res.ok) {
          setMensajes((prev) => prev.filter((msg) => msg.id !== id));
          setSelectedIds((prev) => prev.filter((item) => item !== id));
          notify("Mensaje eliminado correctamente.", "success");
        } else {
          notify("No se pudo eliminar el mensaje.", "error");
        }
      } catch (err) {
        console.error("Error al eliminar mensaje:", err);
        notify("Error de conexión al intentar eliminar.", "error");
      }
    },
    [notify]
  );

  const handleBulkDelete = useCallback(
    async (idsToDelete: string[]) => {
      try {
        const res = await fetch(`${API_URL}/api/mensajes/eliminar-masivo`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsToDelete }),
        });

        const data = await res.json();
        if (res.ok) {
          const deletedSet = new Set(idsToDelete);
          setMensajes((prev) => prev.filter((msg) => !deletedSet.has(msg.id)));
          setSelectedIds([]);
          notify(
            data.message || "Mensajes eliminados correctamente.",
            "success"
          );
        } else {
          notify(
            data.error || "No se pudieron eliminar los mensajes.",
            "error"
          );
        }
      } catch (err) {
        console.error("Error al eliminar mensajes en masa:", err);
        notify("Error de conexión al intentar eliminar.", "error");
      }
    },
    [notify]
  );

  const handleSearchChange = useCallback((term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleDateChange = useCallback((date: string) => {
    setSelectedDate(date);
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleSortChange = useCallback((order: string) => {
    setSortOrder(order);
    setCurrentPage(1);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchTerm("");
    setSelectedDate("");
    setSortOrder("recientes");
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleImportData = useCallback(
    async (nuevosDatos: Record<string, unknown>[]) => {
      try {
        const res = await fetch(`${API_URL}/api/mensajes/importar`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mensajes: nuevosDatos }),
        });

        if (res.ok) {
          await fetchMensajes(false);
          notify("Registros importados correctamente.", "success");
        } else {
          notify("Error al guardar los registros importados.", "error");
        }
      } catch (err) {
        console.error("Error de red al importar:", err);
        notify("Error de conexión al intentar importar.", "error");
      }
    },
    [fetchMensajes, notify]
  );

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const mensajesFiltrados = mensajes.filter((msg) => {
    const matchesSearch =
      !normalizedQuery ||
      msg.nombre.toLowerCase().includes(normalizedQuery) ||
      msg.dni.includes(searchTerm.trim()) ||
      msg.telefono.includes(searchTerm.trim()) ||
      msg.asunto.toLowerCase().includes(normalizedQuery);

    const matchesDate = selectedDate
      ? Boolean(msg.fecha?.startsWith(selectedDate))
      : true;

    return matchesSearch && matchesDate;
  });

  const mensajesOrdenados = [...mensajesFiltrados].sort((a, b) => {
    if (sortOrder === "recientes") {
      return new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime();
    }
    if (sortOrder === "antiguos") {
      return new Date(a.fecha || 0).getTime() - new Date(b.fecha || 0).getTime();
    }
    if (sortOrder === "az") {
      return a.nombre.localeCompare(b.nombre);
    }
    if (sortOrder === "za") {
      return b.nombre.localeCompare(a.nombre);
    }
    return 0;
  });

  const totalPages = Math.ceil(mensajesOrdenados.length / ITEMS_PER_PAGE);
  const safeCurrentPage =
    totalPages > 0 ? Math.min(Math.max(1, currentPage), totalPages) : 1;
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const mensajesPaginados = mensajesOrdenados.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleSelectPage = useCallback(() => {
    const pageIds = mensajesPaginados.map((m) => m.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }, [mensajesPaginados, selectedIds]);

  const handleSelectAllFiltered = useCallback(() => {
    setSelectedIds(mensajesOrdenados.map((m) => m.id));
  }, [mensajesOrdenados]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <ToastAlert
        show={toast.show}
        message={toast.message}
        type={toast.type}
        duration={3500}
        onClose={handleCloseToast}
      />

      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#16275d] tracking-tight truncate">
              Bandeja de Mensajes
            </h1>
            <p className="text-xs text-slate-500">
              Consultas enviadas desde el formulario de contacto.
            </p>
          </div>
        </div>

        {!loading && !error && (
          <span className="text-xs text-slate-500 shrink-0">
            Total:{" "}
            <strong className="font-bold text-slate-800">
              {mensajesOrdenados.length}
            </strong>
          </span>
        )}
      </section>

      <ContactFilter
        searchTerm={searchTerm}
        setSearchTerm={handleSearchChange}
        selectedDate={selectedDate}
        setSelectedDate={handleDateChange}
        sortOrder={sortOrder}
        setSortOrder={handleSortChange}
        onClearFilters={handleClearFilters}
        onRefresh={() => void fetchMensajes(true)}
        isRefreshing={loading}
        exportData={mensajesOrdenados}
        onImportData={handleImportData}
      />

      <ContactGrid
        mensajes={mensajesPaginados}
        totalFilteredCount={mensajesOrdenados.length}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectPage={handleToggleSelectPage}
        onSelectAllFiltered={handleSelectAllFiltered}
        onClearSelection={handleClearSelection}
        loading={loading}
        error={error}
        currentPage={safeCurrentPage}
        itemsPerPage={ITEMS_PER_PAGE}
        onDelete={handleDelete}
        onBulkDelete={handleBulkDelete}
      />

      <Pagination
        currentPage={safeCurrentPage}
        totalPages={totalPages}
        itemsPerPage={ITEMS_PER_PAGE}
        totalItems={mensajesOrdenados.length}
        onPageChange={setCurrentPage}
        itemName="mensajes"
      />
    </div>
  );
}