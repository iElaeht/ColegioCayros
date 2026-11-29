"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Eye,
  Trash2,
  Phone,
  Calendar,
  User,
  ShieldCheck,
  MessageSquare,
  X,
  AlertTriangle,
  CheckSquare,
} from "lucide-react";
import { Mensaje } from "../page";

interface ContactGridProps {
  mensajes: Mensaje[];
  totalFilteredCount: number;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectPage: () => void;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  loading: boolean;
  error: boolean;
  currentPage: number;
  itemsPerPage: number;
  onDelete: (id: string) => void;
  onBulkDelete: (ids: string[]) => Promise<void> | void;
}

function formatLocalDate(fechaStr?: string): string {
  if (!fechaStr) return "N/A";
  const dateOnly = fechaStr.split("T")[0];
  const parts = dateOnly.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return fechaStr;
}

export default function ContactGrid({
  mensajes,
  totalFilteredCount,
  selectedIds,
  onToggleSelect,
  onToggleSelectPage,
  onSelectAllFiltered,
  onClearSelection,
  loading,
  error,
  currentPage,
  itemsPerPage,
  onDelete,
  onBulkDelete,
}: ContactGridProps) {
  const [selectedMensaje, setSelectedMensaje] = useState<Mensaje | null>(null);
  const [mensajeToDelete, setMensajeToDelete] = useState<Mensaje | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const selectedSet = new Set(selectedIds);
  const allPageSelected =
    mensajes.length > 0 && mensajes.every((m) => selectedSet.has(m.id));
  const somePageSelected =
    mensajes.some((m) => selectedSet.has(m.id)) && !allPageSelected;

  useEffect(() => {
    if (!selectedMensaje && !mensajeToDelete && !isBulkDeleteOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !bulkDeleting) {
        e.preventDefault();
        e.stopPropagation();
        setSelectedMensaje(null);
        setMensajeToDelete(null);
        setIsBulkDeleteOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [selectedMensaje, mensajeToDelete, isBulkDeleteOpen, bulkDeleting]);

  const handleConfirmDelete = () => {
    if (!mensajeToDelete) return;
    const targetId = mensajeToDelete.id;
    setMensajeToDelete(null);
    onDelete(targetId);
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0 || bulkDeleting) return;
    setBulkDeleting(true);
    try {
      await onBulkDelete(selectedIds);
      setIsBulkDeleteOpen(false);
    } finally {
      setBulkDeleting(false);
    }
  };

  if (loading) {
    return (
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-12 bg-slate-100 animate-pulse rounded-xl"
          />
        ))}
      </section>
    );
  }

  if (error) {
    return (
      <section className="p-8 text-center bg-white rounded-2xl border border-rose-200/80 space-y-2">
        <p className="text-rose-600 font-bold text-xs">
          No se pudieron cargar los mensajes.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="text-xs text-slate-500 hover:text-[#16275d] underline cursor-pointer font-semibold"
        >
          Intentar de nuevo
        </button>
      </section>
    );
  }

  if (mensajes.length === 0) {
    return (
      <section className="p-10 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
        <p className="text-slate-400 text-xs font-medium">
          No se encontraron mensajes con los filtros seleccionados.
        </p>
      </section>
    );
  }

  const modalsPortal =
    typeof document !== "undefined"
      ? createPortal(
          <>
            {selectedMensaje && (
              <div
                onClick={() => setSelectedMensaje(null)}
                className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="detalle-mensaje-title"
                  className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="detalle-mensaje-title"
                          className="text-sm font-bold text-[#16275d] tracking-tight truncate"
                        >
                          Detalle del Mensaje
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate">
                          ID #{selectedMensaje.id}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSelectedMensaje(null);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none shrink-0"
                      aria-label="Cerrar detalle"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-0.5">
                    <div className="bg-slate-50/80 px-3.5 py-2.5 rounded-xl border border-slate-200/70 flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-[#16275d] shrink-0" />
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-slate-400">
                          Fecha de recepción
                        </span>
                        <span className="font-semibold text-slate-800">
                          {selectedMensaje.fecha
                            ? new Date(selectedMensaje.fecha).toLocaleString(
                                "es-PE",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )
                            : "N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                        <User className="w-3.5 h-3.5 text-[#16275d]" />
                        Remitente
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <span className="text-[11px] text-slate-400 block">
                            Nombres completos
                          </span>
                          <span className="font-bold text-slate-900">
                            {selectedMensaje.nombre}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            DNI
                          </span>
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            {selectedMensaje.dni}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Teléfono / Celular
                          </span>
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {selectedMensaje.telefono}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
                        Asunto del mensaje
                      </h4>
                      <p className="font-medium text-slate-800 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70 leading-relaxed whitespace-pre-line">
                        {selectedMensaje.asunto}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSelectedMensaje(null);
                      }}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white text-xs font-bold transition-colors cursor-pointer outline-none"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {mensajeToDelete && (
              <div
                onClick={() => setMensajeToDelete(null)}
                className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="eliminar-mensaje-title"
                  className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="eliminar-mensaje-title"
                          className="text-sm font-bold text-[#16275d] tracking-tight"
                        >
                          Eliminar Mensaje
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Esta acción no se puede deshacer.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setMensajeToDelete(null);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none shrink-0"
                      aria-label="Cerrar modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <p className="text-slate-600 leading-relaxed">
                      ¿Seguro que deseas eliminar el mensaje de{" "}
                      <strong className="text-slate-900">
                        {mensajeToDelete.nombre}
                      </strong>{" "}
                      (DNI: {mensajeToDelete.dni})?
                    </p>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-[11px] text-slate-500 italic line-clamp-3">
                      &ldquo;{mensajeToDelete.asunto}&rdquo;
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setMensajeToDelete(null);
                      }}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer outline-none"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleConfirmDelete();
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer outline-none"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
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
                  aria-labelledby="eliminar-masivo-title"
                  className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="eliminar-masivo-title"
                          className="text-sm font-bold text-[#16275d] tracking-tight"
                        >
                          Eliminar mensajes seleccionados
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
                    ¿Estás seguro de eliminar los{" "}
                    <strong className="text-slate-900">
                      {selectedIds.length} mensajes
                    </strong>{" "}
                    seleccionados de forma permanente?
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
                      onClick={() => void handleConfirmBulkDelete()}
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
    <>
      {selectedIds.length > 0 && (
        <section className="bg-[#16275d] text-white rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {selectedIds.length}{" "}
                {selectedIds.length === 1
                  ? "mensaje seleccionado"
                  : "mensajes seleccionados"}
              </span>
            </span>

            {totalFilteredCount > selectedIds.length && (
              <button
                type="button"
                onClick={onSelectAllFiltered}
                className="text-amber-300 hover:text-amber-200 underline font-semibold cursor-pointer"
              >
                Seleccionar los {totalFilteredCount} filtrados
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearSelection}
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

      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[720px]">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200/80 tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-11 text-center">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = somePageSelected;
                    }}
                    onChange={onToggleSelectPage}
                    aria-label="Seleccionar página actual"
                    className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle"
                  />
                </th>
                <th className="px-3 py-3.5 w-12 text-center">#</th>
                <th className="px-5 py-3.5">DNI</th>
                <th className="px-5 py-3.5">Nombres</th>
                <th className="px-5 py-3.5 hidden md:table-cell">Teléfono</th>
                <th className="px-5 py-3.5">Asunto</th>
                <th className="px-5 py-3.5 hidden sm:table-cell">Fecha</th>
                <th className="px-4 py-3.5 w-24 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {mensajes.map((msg, index) => {
                const numeroSerie =
                  (currentPage - 1) * itemsPerPage + index + 1;
                const isSelected = selectedSet.has(msg.id);

                return (
                  <tr
                    key={msg.id}
                    className={`transition-colors ${
                      isSelected
                        ? "bg-[#16275d]/[0.04]"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="px-4 py-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(msg.id)}
                        aria-label={`Seleccionar mensaje de ${msg.nombre}`}
                        className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle"
                      />
                    </td>
                    <td className="px-3 py-3.5 text-center font-bold text-slate-400 text-xs">
                      {numeroSerie}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                      {msg.dni}
                    </td>
                    <td
                      className="px-5 py-3.5 text-slate-800 font-semibold truncate max-w-[180px]"
                      title={msg.nombre}
                    >
                      {msg.nombre}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 hidden md:table-cell whitespace-nowrap">
                      {msg.telefono}
                    </td>
                    <td
                      className="px-5 py-3.5 text-slate-500 truncate max-w-[220px]"
                      title={msg.asunto}
                    >
                      {msg.asunto}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 text-[11px] whitespace-nowrap hidden sm:table-cell">
                      {formatLocalDate(msg.fecha)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setSelectedMensaje(msg);
                          }}
                          className="p-2 rounded-xl border border-slate-200 bg-white text-[#16275d] hover:bg-blue-50/70 hover:border-blue-200 transition-colors cursor-pointer outline-none"
                          title="Ver detalle completo"
                          aria-label="Ver detalle completo"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setMensajeToDelete(msg);
                          }}
                          className="p-2 rounded-xl border border-rose-200/80 bg-rose-50/40 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer outline-none"
                          title="Eliminar mensaje"
                          aria-label="Eliminar mensaje"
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
      </section>

      {modalsPortal}
    </>
  );
}