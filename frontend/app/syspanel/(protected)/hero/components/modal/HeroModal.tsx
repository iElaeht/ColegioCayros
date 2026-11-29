"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Image as ImageIcon,
  Trash2,
  Eye,
  AlertTriangle,
  FileUp,
  Upload,
  RotateCcw,
  Info,
} from "lucide-react";

interface HeroSlideItem {
  id: number;
  title?: string | null;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  createdAt?: string;
}

interface HeroModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: {
    title: string;
    imageUrl: string;
    imageFile: File | null;
  }) => void;
  onDelete?: () => void;
  editingItem: HeroSlideItem | null;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");
const MAX_FILE_SIZE_MB = 75;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const ACCEPTED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
]);

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function buildPreviewUrl(imageUrl: string): string {
  if (!imageUrl) return "";
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }
  const normalizedPath = imageUrl.startsWith("/")
    ? imageUrl
    : `/${imageUrl}`;
  return `${API_URL}${normalizedPath}`;
}

function extractFilenameFromUrl(imageUrl?: string | null): string {
  if (!imageUrl) return "";
  try {
    const cleanUrl = imageUrl.split("?")[0];
    const parts = cleanUrl.split("/");
    return parts[parts.length - 1] || "";
  } catch {
    return "";
  }
}

export default function HeroModal({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  editingItem,
}: HeroModalProps) {
  const [sessionCounter, setSessionCounter] = useState(0);
  const [prevModalOpen, setPrevModalOpen] = useState(false);
  const [prevEditingId, setPrevEditingId] = useState<number | null>(null);

  const [title, setTitle] = useState(() =>
    isOpen && editingItem ? editingItem.title ?? "" : ""
  );
  const [initialTitle, setInitialTitle] = useState(() =>
    isOpen && editingItem ? editingItem.title ?? "" : ""
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(() =>
    isOpen && editingItem?.imageUrl ? buildPreviewUrl(editingItem.imageUrl) : ""
  );
  const [fileError, setFileError] = useState<string | null>(null);
  const [showFileInfo, setShowFileInfo] = useState(false);

  const [isDraggingOverModal, setIsDraggingOverModal] = useState(false);
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const infoWrapperRef = useRef<HTMLDivElement>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);

  const currentEditingId = isOpen ? (editingItem?.id ?? -1) : null;

  if (isOpen !== prevModalOpen || currentEditingId !== prevEditingId) {
    setPrevModalOpen(isOpen);
    setPrevEditingId(currentEditingId);
    setSessionCounter((c) => c + 1);

    setIsDraggingOverModal(false);
    setImageFile(null);
    setFileError(null);
    setShowFileInfo(false);
    setShowDeleteConfirm(false);
    setShowLightbox(false);

    if (isOpen && editingItem) {
      const currentTitle = editingItem.title ?? "";
      const currentImg = editingItem.imageUrl ?? "";
      setTitle(currentTitle);
      setInitialTitle(currentTitle);
      setPreviewUrl(buildPreviewUrl(currentImg));
    } else {
      setTitle("");
      setInitialTitle("");
      setPreviewUrl("");
    }
  }

  const existingFilename = extractFilenameFromUrl(editingItem?.imageUrl);

  const syncFileToInput = (file: File | null) => {
    const inputEl = fileInputRef.current;
    if (!inputEl) return;

    if (!file) {
      inputEl.value = "";
      return;
    }

    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      inputEl.files = dt.files;
    } catch {
      // El estado imageFile sigue manteniendo el archivo
    }
  };

  const resetToEditingOrEmptyPreview = () => {
    if (editingItem?.imageUrl) {
      const baseImg = buildPreviewUrl(editingItem.imageUrl);
      setPreviewUrl((prev) => {
        if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return baseImg;
      });
    } else {
      setPreviewUrl((prev) => {
        if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return "";
      });
    }
  };

  const validateAndApplyFile = (file: File | null) => {
    setFileError(null);

    if (!file) {
      setImageFile(null);
      syncFileToInput(null);
      resetToEditingOrEmptyPreview();
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setImageFile(null);
      syncFileToInput(null);
      resetToEditingOrEmptyPreview();
      setFileError("Formato no permitido. Usa PNG, JPG, WEBP o AVIF.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setImageFile(null);
      syncFileToInput(null);
      resetToEditingOrEmptyPreview();
      setFileError(
        `Pesa ${formatFileSize(file.size)} y supera el tope de ${MAX_FILE_SIZE_MB} MB.`
      );
      return;
    }

    setImageFile(file);
    syncFileToInput(file);

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return objectUrl;
    });
  };

  useEffect(() => {
    if (!showFileInfo) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (
        infoWrapperRef.current &&
        !infoWrapperRef.current.contains(e.target as Node)
      ) {
        setShowFileInfo(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showFileInfo]);

  useEffect(() => {
    if (!isOpen) return;

    dragDepthRef.current = 0;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showLightbox) {
          setShowLightbox(false);
        } else if (showDeleteConfirm) {
          setShowDeleteConfirm(false);
        } else if (showFileInfo) {
          setShowFileInfo(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [isOpen, showLightbox, showDeleteConfirm, showFileInfo, onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const hasFileTransfer = (e: React.DragEvent) => {
    return Array.from(e.dataTransfer?.types || []).includes("Files");
  };

  const handleModalDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e) || showDeleteConfirm || showLightbox) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (!isDraggingOverModal) {
      setIsDraggingOverModal(true);
    }
  };

  const handleModalDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e) || showDeleteConfirm || showLightbox) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleModalDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOverModal(false);
    }
  };

  const handleModalDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingOverModal(false);

    if (showDeleteConfirm || showLightbox) return;

    const droppedFile = e.dataTransfer.files?.[0] || null;
    validateAndApplyFile(droppedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    validateAndApplyFile(file);
  };

  const hasChanges = (() => {
    if (fileError) return false;
    if (!editingItem) {
      return title.trim() !== "" && imageFile !== null;
    }
    return title.trim() !== initialTitle.trim() || imageFile !== null;
  })();

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges) return;
    onSubmit({
      title: title.trim(),
      imageUrl: "",
      imageFile,
    });
  };

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 flex min-h-full items-center justify-center p-3 sm:p-5 select-none"
      >
        <div
          key={sessionCounter}
          onClick={(e) => e.stopPropagation()}
          onDragEnter={handleModalDragEnter}
          onDragOver={handleModalDragOver}
          onDragLeave={handleModalDragLeave}
          onDrop={handleModalDrop}
          className={`bg-white border rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-xl relative flex flex-col my-auto max-h-[88vh] overflow-y-auto transition-colors duration-150 ${
            isDraggingOverModal
              ? "border-[#16275d] ring-2 ring-[#16275d]/20"
              : "border-slate-200/90"
          }`}
        >
          {/* Dropzone envolvente sobre todo el modal al arrastrar */}
          {isDraggingOverModal && (
            <div className="pointer-events-none absolute inset-0 z-30 rounded-2xl bg-white/95 border-2 border-dashed border-[#16275d] flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#16275d]/10 text-[#16275d] flex items-center justify-center mb-3">
                <FileUp className="w-6 h-6" />
              </div>
              <p className="text-sm font-extrabold text-[#16275d]">
                Suelta la imagen aquí
              </p>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Se convertirá a WebP en el servidor (máx. {MAX_FILE_SIZE_MB} MB)
              </p>
            </div>
          )}

          {/* Botón cerrar */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            aria-label="Cerrar modal"
            className="absolute top-4 right-4 text-slate-400 hover:text-[#16275d] bg-slate-100 hover:bg-slate-200/80 p-2 rounded-xl transition-colors cursor-pointer z-10 outline-none"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>

          {/* 1. Encabezado */}
          <div className="pb-3.5 border-b border-slate-100 mb-4 pr-9">
            <h2 className="text-base sm:text-lg font-extrabold text-[#16275d] tracking-tight">
              {editingItem ? "Editar Banner" : "Nuevo Banner"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {editingItem
                ? "Actualiza el título o arrastra una imagen a cualquier parte del modal."
                : "Arrastra una imagen sobre el modal o selecciónala desde tu equipo."}
            </p>
          </div>

          <form onSubmit={handleSubmitForm} className="space-y-4">
            {/* 2. Vista previa */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Vista Previa
              </label>

              <div
                onClick={() => previewUrl && setShowLightbox(true)}
                className={`relative aspect-[16/9] w-full bg-slate-50/80 rounded-xl border border-dashed border-slate-200 overflow-hidden flex items-center justify-center group transition-colors ${
                  previewUrl
                    ? "cursor-zoom-in border-solid border-slate-200/90"
                    : ""
                }`}
              >
                {previewUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Vista previa"
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver imagen</span>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-slate-400 px-4 text-center">
                    <ImageIcon className="w-6 h-6 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-500">
                      Arrastra una imagen aquí o selecciona un archivo
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Título */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Título
              </label>
              <input
                type="text"
                value={title ?? ""}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Bienvenidos al nuevo año escolar"
                required
                className="w-full bg-slate-50/70 focus:bg-white text-slate-800 text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200/90 focus:border-[#16275d] focus:ring-2 focus:ring-[#16275d]/10 outline-none transition-colors font-medium"
              />
            </div>

            {/* 4. Archivo de imagen + ícono "i" con detalles */}
            <div className="space-y-1.5" ref={infoWrapperRef}>
              <div className="flex items-center justify-between gap-2">
                <div className="relative flex items-center gap-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    {editingItem
                      ? "Nuevo archivo (opcional)"
                      : "Archivo de imagen"}
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowFileInfo((prev) => !prev)}
                    onMouseEnter={() => setShowFileInfo(true)}
                    onMouseLeave={() => setShowFileInfo(false)}
                    aria-label="Información de formatos y peso de archivo"
                    className="text-slate-400 hover:text-[#16275d] transition-colors cursor-pointer rounded-full outline-none"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>

                  {showFileInfo && (
                    <div className="absolute bottom-full left-0 mb-2 w-64 bg-white border border-slate-200/90 rounded-xl shadow-lg p-3 z-40 text-[11px] text-slate-600 space-y-1.5">
                      <p className="font-bold text-[#16275d]">
                        Formatos y requisitos
                      </p>
                      <p>
                        Permitidos:{" "}
                        <strong className="text-slate-800">
                          PNG, JPG, WEBP y AVIF
                        </strong>
                        .
                      </p>
                      <p>
                        Tamaño máximo:{" "}
                        <strong className="text-slate-800">
                          {MAX_FILE_SIZE_MB} MB
                        </strong>
                        {imageFile
                          ? ` · Actual: ${formatFileSize(imageFile.size)}`
                          : ""}
                        .
                      </p>
                      <p className="text-slate-500">
                        El servidor optimiza y guarda siempre el archivo en
                        formato <strong className="text-[#16275d]">WebP</strong>.
                      </p>
                    </div>
                  )}
                </div>

                {imageFile && (
                  <button
                    type="button"
                    onClick={() => validateAndApplyFile(null)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Quitar</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp, image/avif"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer text-left outline-none ${
                  fileError
                    ? "border-rose-300 bg-rose-50/40"
                    : "border-slate-200/90 bg-slate-50/70 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#16275d] text-amber-400 text-xs font-bold shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{imageFile ? "Cambiar" : "Elegir"}</span>
                  </span>
                  <span className="text-xs font-medium text-slate-700 truncate">
                    {imageFile
                      ? imageFile.name
                      : editingItem
                      ? "Sin archivo nuevo (se conserva el actual)"
                      : "Ningún archivo seleccionado"}
                  </span>
                </div>
              </button>

              {fileError ? (
                <p className="text-[11px] font-semibold text-rose-600">
                  {fileError}
                </p>
              ) : (
                editingItem &&
                !imageFile &&
                existingFilename && (
                  <p className="text-[11px] text-slate-400 font-medium truncate">
                    Archivo actual: {existingFilename}
                  </p>
                )
              )}
            </div>

            {/* 5. Acciones */}
            <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 gap-2">
              {editingItem && onDelete ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowDeleteConfirm(true);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 border border-rose-200/70 outline-none"
                  title="Eliminar banner"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Eliminar</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer outline-none"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!hasChanges}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors outline-none ${
                    hasChanges
                      ? "bg-[#16275d] hover:bg-[#1e347a] text-amber-400 cursor-pointer"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {editingItem ? "Guardar Cambios" : "Subir Banner"}
                </button>
              </div>
            </div>
          </form>

          {/* Confirmación de eliminación */}
          {showDeleteConfirm && (
            <div className="absolute inset-0 z-20 bg-white/98 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3 border border-rose-100">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 mb-1">
                ¿Eliminar este banner?
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mb-5 font-medium">
                Esta acción eliminará el banner de forma permanente.
              </p>
              <div className="flex gap-2.5 w-full max-w-xs">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowDeleteConfirm(false);
                  }}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer outline-none"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowDeleteConfirm(false);
                    onDelete?.();
                  }}
                  className="flex-1 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer outline-none"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {showLightbox && previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 cursor-default"
          onClick={() => setShowLightbox(false)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowLightbox(false)}
              aria-label="Cerrar vista ampliada"
              className="absolute -top-11 right-0 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-colors cursor-pointer outline-none"
            >
              <X className="w-5 h-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Vista detallada"
              className="max-h-[85vh] max-w-full object-contain rounded-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </>
  );
}