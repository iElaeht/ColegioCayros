"use client";

import React from "react";
import { AlertTriangle, FileText, X } from "lucide-react";
import { BoletinRecord } from "./BoletinFormModal";

interface BoletinDeleteModalProps {
  item: BoletinRecord | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function BoletinDeleteModal({
  item,
  deleting,
  onClose,
  onConfirm,
}: BoletinDeleteModalProps) {
  if (!item) return null;

  const handleBackdropClick = () => {
    if (!deleting) {
      onClose();
    }
  };

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[9999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-boletin-title"
        className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 transform-gpu"
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="delete-boletin-title"
                className="text-sm font-bold text-[#16275d] tracking-tight"
              >
                Eliminar Boletín
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Esta acción no se puede deshacer.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Detalle del boletín y archivo */}
        <div className="space-y-3 text-xs">
          <p className="text-slate-600 leading-relaxed">
            ¿Seguro que deseas eliminar{" "}
            <span className="font-bold text-slate-900">{item.titulo}</span>? Se
            borrará el archivo PDF actual y podrás añadir uno nuevo.
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex items-center gap-2 text-slate-700 min-w-0">
            <FileText className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="text-[11px] font-medium truncate">
              {item.fileName}
            </span>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void onConfirm()}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {deleting ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}