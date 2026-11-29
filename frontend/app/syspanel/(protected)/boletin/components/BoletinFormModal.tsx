"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { X, FileUp, FileText, UploadCloud, Info } from "lucide-react";
import { ToastType } from "@/app/syspanel/(protected)/components/ToastAlert";

export interface BoletinRecord {
  id: number;
  titulo: string;
  descripcion: string | null;
  pdfUrl: string;
  fileName: string;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

interface BoletinFormModalProps {
  isOpen: boolean;
  editingItem: BoletinRecord | null;
  submitting: boolean;
  onClose: () => void;
  onNotify: (message: string, type: ToastType) => void;
  onSubmitForm: (payload: {
    titulo: string;
    descripcion: string;
    file: File | null;
    isActive: boolean;
  }) => Promise<void>;
}

const MAX_PDF_MB = 75;
const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BoletinFormModal({
  isOpen,
  editingItem,
  submitting,
  onClose,
  onNotify,
  onSubmitForm,
}: BoletinFormModalProps) {
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);

  const syncInitialState = useCallback(() => {
    setTitulo(editingItem?.titulo ?? "");
    setDescripcion(editingItem?.descripcion ?? "");
    setIsActive(editingItem?.isActive ?? true);
    setFile(null);
    setIsHovered(false);
    setIsDragging(false);
    dragCounterRef.current = 0;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [editingItem]);

  useEffect(() => {
    if (isOpen) {
      syncInitialState();
    }
  }, [isOpen, syncInitialState]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCloseModal = () => {
    if (submitting) return;
    syncInitialState();
    onClose();
  };

  const validateAndSetFile = (picked: File | null) => {
    if (!picked) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const isPdf =
      picked.type === "application/pdf" ||
      picked.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      onNotify("Solo se permiten archivos en formato PDF (.pdf).", "warning");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (picked.size > MAX_PDF_BYTES) {
      onNotify(
        `El PDF pesa ${formatFileSize(
          picked.size
        )} y supera el límite de ${MAX_PDF_MB} MB.`,
        "warning"
      );
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(picked);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndSetFile(e.target.files?.[0] || null);
  };

  const handleDropZoneClick = () => {
    if (submitting) return;
    fileInputRef.current?.click();
  };

  const handleModalDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (submitting) return;
    dragCounterRef.current += 1;
    setIsDragging(true);
  };

  const handleModalDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (submitting) return;
    if (!isDragging) setIsDragging(true);
  };

  const handleModalDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleModalDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);
    setIsHovered(false);
    if (submitting) return;
    const dropped = e.dataTransfer.files?.[0] || null;
    validateAndSetFile(dropped);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanTitulo = titulo.trim();
    if (!cleanTitulo) {
      onNotify("El título del boletín es obligatorio.", "warning");
      return;
    }

    if (!editingItem && !file) {
      onNotify("Debes seleccionar un archivo PDF para añadir.", "warning");
      return;
    }

    if (file && file.size > MAX_PDF_BYTES) {
      onNotify(
        `El archivo supera el límite máximo de ${MAX_PDF_MB} MB.`,
        "warning"
      );
      return;
    }

    await onSubmitForm({
      titulo: cleanTitulo,
      descripcion: descripcion.trim(),
      file,
      isActive,
    });
  };

  const formattedSize = file ? formatFileSize(file.size) : null;

  return (
    <div
      onClick={handleCloseModal}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
      }}
      className="fixed inset-0 z-[9999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onDragEnter={handleModalDragEnter}
        onDragOver={handleModalDragOver}
        onDragLeave={handleModalDragLeave}
        onDrop={handleModalDrop}
        role="dialog"
        aria-modal="true"
        aria-labelledby="boletin-form-title"
        className={`relative overflow-hidden bg-white border rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 transform-gpu transition-all ${
          isDragging
            ? "border-[#16275d]/50 ring-2 ring-[#16275d]/15"
            : "border-slate-200/90"
        }`}
      >
        {/* Capa glassblur minimalista al arrastrar */}
        {isDragging && (
          <div className="absolute inset-0 z-20 p-3 bg-white/70 backdrop-blur-xl flex items-center justify-center select-none">
            <div className="w-full h-full rounded-xl border border-dashed border-[#16275d]/35 bg-white/45 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#16275d]/10 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center mb-3">
                <UploadCloud className="w-6 h-6 text-amber-500" />
              </div>
              <p className="text-sm font-bold text-[#16275d]">
                Suelta aquí tu archivo PDF
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Solo formato .pdf hasta {MAX_PDF_MB} MB
              </p>
            </div>
          </div>
        )}

        {/* Cabecera */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
              <FileUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="boletin-form-title"
                className="text-sm font-bold text-[#16275d] tracking-tight truncate"
              >
                {editingItem ? "Editar Boletín" : "Añadir Boletín PDF"}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {editingItem
                  ? "Actualiza los datos o reemplaza el documento"
                  : `Límite de 1 archivo PDF (máx. ${MAX_PDF_MB} MB)`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleCloseModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Título del boletín *
            </label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. Boletín Informativo - Noviembre 2026"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Descripción breve
            </label>
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Opcional"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/40 focus:bg-white text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Archivo PDF {editingItem ? "(opcional para reemplazar)" : "*"}
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={handleDropZoneClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleDropZoneClick();
                }
              }}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              className={`rounded-xl border border-dashed px-4 py-3.5 transition-all cursor-pointer select-none ${
                isHovered
                  ? "border-[#16275d]/60 bg-slate-50"
                  : "border-slate-300 bg-slate-50/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isHovered
                      ? "bg-[#16275d] text-white"
                      : "bg-amber-50 text-amber-600 border border-amber-200/80"
                  }`}
                >
                  <UploadCloud className="w-4 h-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#16275d] truncate">
                    {file
                      ? "Cambiar archivo seleccionado"
                      : editingItem
                      ? "Haz clic o arrastra un PDF para reemplazar"
                      : "Haz clic o arrastra tu archivo PDF"}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {file
                      ? `${file.name} (${formattedSize})`
                      : editingItem
                      ? `Actual: ${editingItem.fileName}`
                      : "Solo archivos en formato .pdf"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-2 flex items-start gap-2 text-[11px] text-slate-500 px-0.5">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Nota: Solo se admite 1 archivo PDF de hasta {MAX_PDF_MB} MB.
              </p>
            </div>

            {file && (
              <div className="mt-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3 py-2 flex items-center justify-between gap-2 text-emerald-900 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="text-[11px] font-medium truncate">
                    {file.name}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 shrink-0">
                  {formattedSize}
                </span>
              </div>
            )}
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer"
            />
            <span className="font-medium text-slate-700">
              Habilitar boletín en el portal
            </span>
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={handleCloseModal}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}