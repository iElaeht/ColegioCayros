"use client";

import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Trash2,
  FileText,
  Mail,
  Phone,
  Calendar,
  User,
  X,
  Building,
  ShieldCheck,
  AlertTriangle,
  School,
  KeyRound,
  CheckSquare,
} from "lucide-react";
import MatriculaFilter from "./MatriculaFilter";
import Pagination from "./Pagination";

export interface PagoMatriculaResumen {
  id: number;
  codigoPago: string;
  estado: string;
  accesoHabilitado: boolean;
  habilitadoHasta: string | null;
  numeroOperacion: string | null;
  montoPagado: string | number | null;
  fechaSubidaVoucher: string | null;
}

export interface SolicitudMatricula {
  id: number;
  sede: string;
  nombresEstudiante: string;
  apellidosEstudiante: string;
  dniEstudiante: string;
  nivel: string;
  grado: string;
  nombresApoderado: string;
  telefono: string;
  email?: string | null;
  mensaje?: string | null;
  tieneOpcion?: string | null;
  detalleOpcion?: string | null;
  createdAt: string;
  pagoMatricula?: PagoMatriculaResumen | null;
  [key: string]: unknown;
}

interface MatriculaSolicitudesTableProps {
  solicitudes: SolicitudMatricula[];
  loading: boolean;
  error?: boolean;
  isRefreshing: boolean;
  onRefresh: () => Promise<void> | void;
  onDeleteOne: (id: number) => Promise<boolean>;
  onDeleteSelected: (ids: number[]) => Promise<void>;
  onImportData: (importedJson: Record<string, unknown>[]) => Promise<void>;
}

const ITEMS_PER_PAGE = 10;

function toLocalDateKey(dateValue: string): string {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function MatriculaSolicitudesTable({
  solicitudes,
  loading,
  error = false,
  isRefreshing,
  onRefresh,
  onDeleteOne,
  onDeleteSelected,
  onImportData,
}: MatriculaSolicitudesTableProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [sortOrder, setSortOrder] = useState("recientes");
  const [currentPage, setCurrentPage] = useState(1);

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [selectedSolicitud, setSelectedSolicitud] =
    useState<SolicitudMatricula | null>(null);
  const [solicitudToDelete, setSolicitudToDelete] =
    useState<SolicitudMatricula | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

  useEffect(() => {
    const validIds = new Set(solicitudes.map((item) => item.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [solicitudes]);

  const confirmDelete = useCallback(async () => {
    if (!solicitudToDelete || deletingId !== null) return;
    const id = solicitudToDelete.id;
    setDeletingId(id);

    try {
      const ok = await onDeleteOne(id);
      if (ok) {
        setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
        setSolicitudToDelete(null);
      }
    } finally {
      setDeletingId(null);
    }
  }, [solicitudToDelete, deletingId, onDeleteOne]);

  const confirmBulkDelete = useCallback(async () => {
    if (selectedIds.length === 0 || bulkDeleting) return;
    setBulkDeleting(true);
    try {
      await onDeleteSelected(selectedIds);
      setSelectedIds([]);
      setIsBulkDeleteOpen(false);
    } finally {
      setBulkDeleting(false);
    }
  }, [selectedIds, bulkDeleting, onDeleteSelected]);

  useEffect(() => {
    if (!selectedSolicitud && !solicitudToDelete && !isBulkDeleteOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && deletingId === null && !bulkDeleting) {
        e.preventDefault();
        e.stopPropagation();
        setSelectedSolicitud(null);
        setSolicitudToDelete(null);
        setIsBulkDeleteOpen(false);
        return;
      }

      if (e.key === "Enter" && solicitudToDelete && deletingId === null) {
        const target = e.target as HTMLElement | null;
        if (target?.dataset?.cancelDelete === "true") return;
        e.preventDefault();
        e.stopPropagation();
        void confirmDelete();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [
    selectedSolicitud,
    solicitudToDelete,
    isBulkDeleteOpen,
    deletingId,
    bulkDeleting,
    confirmDelete,
  ]);

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const filtered = solicitudes.filter((item) => {
    const fullName =
      `${item.nombresEstudiante} ${item.apellidosEstudiante}`.toLowerCase();
    const codigoPago = item.pagoMatricula?.codigoPago?.toLowerCase() || "";
    const matchesSearch =
      !normalizedQuery ||
      fullName.includes(normalizedQuery) ||
      codigoPago.includes(normalizedQuery) ||
      item.nombresApoderado.toLowerCase().includes(normalizedQuery) ||
      item.dniEstudiante.includes(searchTerm.trim()) ||
      item.sede.toLowerCase().includes(normalizedQuery) ||
      item.telefono.includes(searchTerm.trim()) ||
      Boolean(
        item.detalleOpcion &&
          item.detalleOpcion.toLowerCase().includes(normalizedQuery)
      );

    const matchesDate =
      !selectedDate || toLocalDateKey(item.createdAt) === selectedDate;
    return matchesSearch && matchesDate;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortOrder === "recientes") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortOrder === "antiguos") {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (sortOrder === "az") {
      return `${a.nombresEstudiante} ${a.apellidosEstudiante}`.localeCompare(
        `${b.nombresEstudiante} ${b.apellidosEstudiante}`
      );
    }
    if (sortOrder === "za") {
      return `${b.nombresEstudiante} ${b.apellidosEstudiante}`.localeCompare(
        `${a.nombresEstudiante} ${a.apellidosEstudiante}`
      );
    }
    return 0;
  });

  const totalPages = Math.ceil(sorted.length / ITEMS_PER_PAGE);
  const safePage =
    totalPages > 0 ? Math.min(Math.max(1, currentPage), totalPages) : 1;
  const paginatedData = sorted.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const selectedSet = new Set(selectedIds);
  const allPageSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedSet.has(item.id));
  const somePageSelected =
    paginatedData.some((item) => selectedSet.has(item.id)) && !allPageSelected;

  const toggleSelectAllPage = () => {
    const pageIds = paginatedData.map((item) => item.id);
    if (allPageSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((itemId) => itemId !== id)
        : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    setSelectedIds(sorted.map((item) => item.id));
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const modalsPortal =
    typeof document !== "undefined"
      ? createPortal(
          <>
            {selectedSolicitud && (
              <div
                onClick={() => setSelectedSolicitud(null)}
                className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="detalle-matricula-title"
                  className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-xl p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="detalle-matricula-title"
                          className="text-sm font-bold text-[#16275d] tracking-tight truncate"
                        >
                          Detalle de Pre-Inscripción
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate">
                          ID Solicitud #{selectedSolicitud.id}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSelectedSolicitud(null);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none shrink-0"
                      aria-label="Cerrar detalle"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-0.5">
                    <div className="bg-[#111c38] text-white px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[10px] uppercase font-bold tracking-wider text-amber-400">
                            ID Único de Pago
                          </span>
                          <span className="font-mono text-xs font-bold text-white truncate block">
                            {selectedSolicitud.pagoMatricula?.codigoPago ||
                              "No asignado"}
                          </span>
                        </div>
                      </div>
                      {selectedSolicitud.pagoMatricula?.estado && (
                        <span className="inline-block self-start sm:self-center text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/10 text-amber-300 shrink-0">
                          {selectedSolicitud.pagoMatricula.estado.replace(
                            "_",
                            " "
                          )}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
                      <div className="flex items-center gap-2.5">
                        <Building className="w-4 h-4 text-[#16275d] shrink-0" />
                        <div>
                          <span className="block text-[10px] uppercase font-bold text-slate-400">
                            Sede
                          </span>
                          <span className="font-semibold text-slate-800">
                            {selectedSolicitud.sede}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-[#16275d] shrink-0" />
                        <div>
                          <span className="block text-[10px] uppercase font-bold text-slate-400">
                            Fecha de registro
                          </span>
                          <span className="font-semibold text-slate-800">
                            {new Date(
                              selectedSolicitud.createdAt
                            ).toLocaleString("es-PE", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                        <User className="w-3.5 h-3.5 text-[#16275d]" />
                        Datos del Estudiante
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Nombres y apellidos
                          </span>
                          <span className="font-bold text-slate-900">
                            {selectedSolicitud.nombresEstudiante}{" "}
                            {selectedSolicitud.apellidosEstudiante}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            DNI del estudiante
                          </span>
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            {selectedSolicitud.dniEstudiante}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Nivel educativo
                          </span>
                          <span className="font-semibold text-slate-800">
                            {selectedSolicitud.nivel}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Grado al que postula
                          </span>
                          <span className="inline-block bg-amber-50 text-amber-900 font-bold px-2.5 py-0.5 rounded-lg border border-amber-200/70 mt-0.5">
                            {selectedSolicitud.grado}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                        <School className="w-3.5 h-3.5 text-[#16275d]" />
                        Procedencia Escolar
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            ¿Viene de otro colegio?
                          </span>
                          <span
                            className={`inline-block font-bold px-2.5 py-0.5 rounded-lg mt-0.5 ${
                              selectedSolicitud.tieneOpcion === "Si"
                                ? "bg-amber-100 text-amber-900 border border-amber-200"
                                : "bg-slate-200/80 text-slate-700"
                            }`}
                          >
                            {selectedSolicitud.tieneOpcion === "Si"
                              ? "Sí"
                              : "No / No especificado"}
                          </span>
                        </div>
                        {selectedSolicitud.tieneOpcion === "Si" && (
                          <div className="sm:col-span-2">
                            <span className="text-[11px] text-slate-400 block">
                              Institución de procedencia
                            </span>
                            <span className="font-bold text-slate-900">
                              {selectedSolicitud.detalleOpcion ||
                                "No especificado"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                        <Phone className="w-3.5 h-3.5 text-[#16275d]" />
                        Apoderado y Contacto
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <span className="text-[11px] text-slate-400 block">
                            Nombre del apoderado
                          </span>
                          <span className="font-bold text-slate-900">
                            {selectedSolicitud.nombresApoderado}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Teléfono / Celular
                          </span>
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {selectedSolicitud.telefono}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Correo electrónico
                          </span>
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {selectedSolicitud.email || "No especificado"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
                        Mensaje / Comentarios
                      </h4>
                      <p className="font-medium text-slate-800 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70 leading-relaxed whitespace-pre-line">
                        {selectedSolicitud.mensaje ||
                          "Sin comentarios adicionales registrados en la solicitud."}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSelectedSolicitud(null);
                      }}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white text-xs font-bold transition-colors cursor-pointer outline-none"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {solicitudToDelete && (
              <div
                onClick={() => {
                  if (deletingId === null) setSolicitudToDelete(null);
                }}
                className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="eliminar-matricula-title"
                  className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="eliminar-matricula-title"
                          className="text-sm font-bold text-[#16275d] tracking-tight"
                        >
                          Eliminar Solicitud
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Esta acción no se puede deshacer.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === solicitudToDelete.id}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSolicitudToDelete(null);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none disabled:opacity-40 shrink-0"
                      aria-label="Cerrar modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-slate-600 leading-relaxed">
                      ¿Seguro que deseas eliminar la solicitud de{" "}
                      <strong className="text-slate-900">
                        {solicitudToDelete.nombresEstudiante}{" "}
                        {solicitudToDelete.apellidosEstudiante}
                      </strong>
                      ?
                    </p>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-[11px] text-slate-500 space-y-1">
                      <span className="block font-bold text-slate-700">
                        DNI: {solicitudToDelete.dniEstudiante}
                      </span>
                      {solicitudToDelete.pagoMatricula?.codigoPago && (
                        <span className="block font-mono font-bold text-[#16275d]">
                          ID Pago: {solicitudToDelete.pagoMatricula.codigoPago}
                        </span>
                      )}
                      <span className="block text-slate-400">
                        {solicitudToDelete.nivel} - {solicitudToDelete.grado}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      data-cancel-delete="true"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSolicitudToDelete(null);
                      }}
                      disabled={deletingId === solicitudToDelete.id}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        void confirmDelete();
                      }}
                      disabled={deletingId === solicitudToDelete.id}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {deletingId === solicitudToDelete.id
                          ? "Eliminando..."
                          : "Eliminar"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isBulkDeleteOpen && (
              <div
                onClick={() => {
                  if (!bulkDeleting) setIsBulkDeleteOpen(false);
                }}
                className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="eliminar-matriculas-masivo-title"
                  className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="eliminar-matriculas-masivo-title"
                          className="text-sm font-bold text-[#16275d] tracking-tight"
                        >
                          Eliminar matrículas seleccionadas
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Esta acción no se puede deshacer.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => setIsBulkDeleteOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none disabled:opacity-40 shrink-0"
                      aria-label="Cerrar modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    ¿Estás seguro de eliminar las{" "}
                    <strong className="text-slate-900">
                      {selectedIds.length}{" "}
                      {selectedIds.length === 1
                        ? "matrícula seleccionada"
                        : "matrículas seleccionadas"}
                    </strong>{" "}
                    de forma permanente?
                  </p>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => setIsBulkDeleteOpen(false)}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => void confirmBulkDelete()}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {bulkDeleting
                          ? "Eliminando..."
                          : `Eliminar (${selectedIds.length})`}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>,
          document.body
        )
      : null;

  return (
    <div className="space-y-4">
      <MatriculaFilter
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
        currentPage={safePage}
        setCurrentPage={setCurrentPage}
        exportData={sorted}
        onImportData={onImportData}
        onRefresh={onRefresh}
        isRefreshing={isRefreshing}
      />

      {selectedIds.length > 0 && (
        <section className="bg-[#16275d] text-white rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {selectedIds.length}{" "}
                {selectedIds.length === 1
                  ? "matrícula seleccionada"
                  : "matrículas seleccionadas"}
              </span>
            </span>

            {sorted.length > selectedIds.length && (
              <button
                type="button"
                onClick={selectAllFiltered}
                className="text-amber-300 hover:text-amber-200 underline font-semibold cursor-pointer"
              >
                Seleccionar las {sorted.length} filtradas
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearSelection}
              className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Deseleccionar
            </button>

            <button
              type="button"
              onClick={() => setIsBulkDeleteOpen(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Eliminar ({selectedIds.length})</span>
            </button>
          </div>
        </section>
      )}

      {loading ? (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 bg-slate-100 animate-pulse rounded-xl"
            />
          ))}
        </section>
      ) : error ? (
        <section className="p-8 text-center bg-white rounded-2xl border border-rose-200/80 space-y-2">
          <p className="text-rose-600 font-bold text-xs">
            No se pudieron cargar las solicitudes de matrícula.
          </p>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="text-xs text-slate-500 hover:text-[#16275d] underline cursor-pointer font-semibold"
          >
            Intentar de nuevo
          </button>
        </section>
      ) : sorted.length === 0 ? (
        <section className="p-10 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
          <p className="text-slate-400 text-xs font-medium">
            No se encontraron solicitudes registradas con los filtros
            seleccionados.
          </p>
        </section>
      ) : (
        <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[700px]">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200/80 tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 w-11 text-center">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = somePageSelected;
                      }}
                      onChange={toggleSelectAllPage}
                      aria-label="Seleccionar todas las filas de la página"
                      className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle"
                    />
                  </th>
                  <th className="px-3 py-3.5 w-12 text-center">#</th>
                  <th className="px-5 py-3.5">Estudiante</th>
                  <th className="px-5 py-3.5">ID Pago</th>
                  <th className="px-5 py-3.5 hidden md:table-cell">
                    Apoderado
                  </th>
                  <th className="px-5 py-3.5 hidden sm:table-cell">Fecha</th>
                  <th className="px-4 py-3.5 w-24 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {paginatedData.map((item, index) => {
                  const numeroSerie = (safePage - 1) * ITEMS_PER_PAGE + index + 1;
                  const nombreCompleto = `${item.nombresEstudiante} ${item.apellidosEstudiante}`;
                  const isChecked = selectedSet.has(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isChecked
                          ? "bg-[#16275d]/[0.04]"
                          : "hover:bg-slate-50/70"
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectRow(item.id)}
                          aria-label={`Seleccionar a ${nombreCompleto}`}
                          className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle"
                        />
                      </td>

                      <td className="px-3 py-3.5 text-center font-bold text-slate-400 text-xs">
                        {numeroSerie}
                      </td>

                      <td
                        className="px-5 py-3.5 font-bold text-slate-900 truncate max-w-[220px]"
                        title={nombreCompleto}
                      >
                        {nombreCompleto}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        {item.pagoMatricula?.codigoPago ? (
                          <span className="font-mono font-bold text-[#111c38] text-[11px] bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80">
                            {item.pagoMatricula.codigoPago}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            Sin ID asignado
                          </span>
                        )}
                      </td>

                      <td
                        className="px-5 py-3.5 text-slate-800 font-semibold truncate max-w-[200px] hidden md:table-cell"
                        title={item.nombresApoderado}
                      >
                        {item.nombresApoderado}
                      </td>

                      <td className="px-5 py-3.5 text-slate-500 text-[11px] whitespace-nowrap hidden sm:table-cell">
                        {new Date(item.createdAt).toLocaleDateString("es-PE", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.currentTarget.blur();
                              setSelectedSolicitud(item);
                            }}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#16275d] hover:bg-blue-50/70 hover:border-blue-200 transition-colors cursor-pointer outline-none"
                            title="Ver detalle completo"
                            aria-label="Ver detalle completo"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.currentTarget.blur();
                              setSolicitudToDelete(item);
                            }}
                            disabled={deletingId === item.id}
                            className="p-2 rounded-xl border border-rose-200/80 bg-rose-50/40 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer outline-none disabled:opacity-50"
                            title="Eliminar solicitud"
                            aria-label="Eliminar solicitud"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            itemsPerPage={ITEMS_PER_PAGE}
            totalItems={sorted.length}
            onPageChange={setCurrentPage}
          />
        </section>
      )}

      {modalsPortal}
    </div>
  );
}