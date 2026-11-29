"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Trash2, X } from "lucide-react";
import type { UsuarioItem } from "../types";

interface UserDeleteModalProps {
  user: UsuarioItem | null;
  bulkCount?: number;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export default function UserDeleteModal({
  user,
  bulkCount = 0,
  deleting,
  onClose,
  onConfirm,
}: UserDeleteModalProps) {
  const isOpen = Boolean(user) || bulkCount > 0;

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isOpen, deleting, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const isBulk = !user && bulkCount > 0;

  return createPortal(
    <div
      onClick={() => {
        if (!deleting) onClose();
      }}
      className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="delete-user-title"
                className="text-sm font-bold text-[#16275d] tracking-tight"
              >
                {isBulk ? "Eliminar Usuarios Seleccionados" : "Eliminar Usuario"}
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
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none disabled:opacity-40 shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isBulk ? (
          <p className="text-xs text-slate-600 leading-relaxed">
            ¿Seguro que deseas eliminar los{" "}
            <strong className="text-slate-900">
              {bulkCount} {bulkCount === 1 ? "usuario" : "usuarios"}
            </strong>{" "}
            seleccionados de forma permanente?
          </p>
        ) : (
          <p className="text-xs text-slate-600 leading-relaxed">
            ¿Seguro que deseas eliminar la cuenta{" "}
            <strong className="text-slate-900">{user?.usuario}</strong>?
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void onConfirm()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {deleting
                ? "Eliminando..."
                : isBulk
                  ? `Eliminar (${bulkCount})`
                  : "Eliminar"}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}