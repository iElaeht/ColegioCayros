"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  FileText,
  FileQuestion,
  Save,
  Eye,
  EyeOff,
  ExternalLink,
  Info,
} from "lucide-react";
import ToastAlert, {
  ToastType,
} from "@/app/syspanel/(protected)/components/ToastAlert";
import BoletinFormModal, {
  BoletinRecord,
} from "./components/BoletinFormModal";
import BoletinDeleteModal from "./components/BoletinDeleteModal";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface DraftState {
  titulo: string;
  descripcion: string;
  isActive: boolean;
  file: File | null;
  previewUrl: string | null;
  fileName: string;
}

export default function BoletinPage() {
  const [boletin, setBoletin] = useState<BoletinRecord | null>(null);
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingChanges, setSavingChanges] = useState(false);

  const blobUrlRef = useRef<string | null>(null);

  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: ToastType;
  }>({
    show: false,
    message: "",
    type: "success",
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BoletinRecord | null>(null);

  const [itemToDelete, setItemToDelete] = useState<BoletinRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const revokeBlobIfNeeded = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeBlobIfNeeded();
    };
  }, [revokeBlobIfNeeded]);

  const notify = useCallback((message: string, type: ToastType = "success") => {
    setToast({ show: false, message: "", type });
    requestAnimationFrame(() => {
      setToast({ show: true, message, type });
    });
  }, []);

  const handleCloseToast = useCallback(() => {
    setToast((prev) => ({ ...prev, show: false }));
  }, []);

  useEffect(() => {
    document.title = boletin?.titulo
      ? `${boletin.titulo} | Boletín PDF | Panel`
      : "Boletín PDF | Panel";
  }, [boletin?.titulo]);

  const buildFullPdfUrl = useCallback((pdfUrl: string) => {
    return pdfUrl.startsWith("http") ? pdfUrl : `${API_URL}${pdfUrl}`;
  }, []);

  const syncFromRecord = useCallback(
    (record: BoletinRecord | null) => {
      revokeBlobIfNeeded();
      setBoletin(record);
      if (!record) {
        setDraft(null);
        return;
      }
      setDraft({
        titulo: record.titulo,
        descripcion: record.descripcion || "",
        isActive: record.isActive,
        file: null,
        previewUrl: buildFullPdfUrl(record.pdfUrl),
        fileName: record.fileName,
      });
    },
    [buildFullPdfUrl, revokeBlobIfNeeded]
  );

  const fetchBoletin = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/boletin?t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "No se pudo cargar el boletín.", "error");
        return;
      }
      const list: BoletinRecord[] = Array.isArray(data.boletines)
        ? data.boletines
        : [];
      syncFromRecord(list[0] || null);
    } catch {
      notify("Error de conexión al cargar el boletín.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify, syncFromRecord]);

  useEffect(() => {
    void fetchBoletin();
  }, [fetchBoletin]);

  const hasPendingChanges = Boolean(
    boletin &&
      draft &&
      (draft.titulo !== boletin.titulo ||
        draft.descripcion !== (boletin.descripcion || "") ||
        draft.isActive !== boletin.isActive ||
        draft.file !== null)
  );

  const handleToggleDraftActive = () => {
    if (!draft) return;
    setDraft((prev) => (prev ? { ...prev, isActive: !prev.isActive } : prev));
  };

  const handleOpenAdd = () => {
    if (boletin || draft) {
      notify("Solo se permite un archivo PDF de boletín a la vez.", "warning");
      return;
    }
    setEditingItem(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = () => {
    if (!boletin || !draft) return;
    setEditingItem({
      ...boletin,
      titulo: draft.titulo,
      descripcion: draft.descripcion || null,
      isActive: draft.isActive,
      fileName: draft.fileName,
    });
    setIsFormOpen(true);
  };

  const handleSubmitForm = async (payload: {
    titulo: string;
    descripcion: string;
    file: File | null;
    isActive: boolean;
  }) => {
    if (editingItem && boletin) {
      let nextPreviewUrl =
        draft?.previewUrl || buildFullPdfUrl(boletin.pdfUrl);

      if (payload.file) {
        revokeBlobIfNeeded();
        const objectUrl = URL.createObjectURL(payload.file);
        blobUrlRef.current = objectUrl;
        nextPreviewUrl = objectUrl;
      }

      setDraft({
        titulo: payload.titulo,
        descripcion: payload.descripcion,
        isActive: payload.isActive,
        file: payload.file || draft?.file || null,
        previewUrl: nextPreviewUrl,
        fileName: payload.file ? payload.file.name : boletin.fileName,
      });
      setIsFormOpen(false);
      notify(
        "Cambios cargados. Pulsa 'Guardar cambios' para aplicarlos.",
        "info"
      );
      return;
    }

    setSavingChanges(true);
    try {
      const formData = new FormData();
      formData.append("titulo", payload.titulo);
      formData.append("descripcion", payload.descripcion);
      formData.append("isActive", String(payload.isActive));
      if (payload.file) {
        formData.append("pdf", payload.file);
      }

      const res = await fetch(`${API_URL}/api/boletin`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        notify(data.error || "No se pudo añadir el boletín.", "error");
        return;
      }

      notify("Boletín añadido correctamente.", "success");
      setIsFormOpen(false);
      await fetchBoletin();
    } catch {
      notify("Error de conexión al añadir el boletín.", "error");
    } finally {
      setSavingChanges(false);
    }
  };

  const handleSaveChanges = async () => {
    if (!boletin || !draft || !hasPendingChanges || savingChanges) return;

    setSavingChanges(true);
    try {
      let res: Response;

      if (draft.file) {
        const formData = new FormData();
        formData.append("titulo", draft.titulo);
        formData.append("descripcion", draft.descripcion);
        formData.append("isActive", String(draft.isActive));
        formData.append("pdf", draft.file);

        res = await fetch(`${API_URL}/api/boletin/${boletin.id}`, {
          method: "PATCH",
          body: formData,
        });
      } else {
        res = await fetch(`${API_URL}/api/boletin/${boletin.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            titulo: draft.titulo,
            descripcion: draft.descripcion,
            isActive: draft.isActive,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "No se pudieron guardar los cambios.", "error");
        return;
      }

      notify("Cambios guardados correctamente.", "success");
      await fetchBoletin();
    } catch {
      notify("Error de conexión al guardar los cambios.", "error");
    } finally {
      setSavingChanges(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_URL}/api/boletin/${itemToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "No se pudo eliminar el boletín.", "error");
        return;
      }

      notify("Boletín eliminado correctamente.", "success");
      setItemToDelete(null);
      syncFromRecord(null);
    } catch {
      notify("Error de conexión al eliminar el boletín.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const hasBoletin = draft !== null;
  const pdfSrc = draft?.previewUrl
    ? `${draft.previewUrl}#navpanes=0&zoom=90`
    : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <ToastAlert
        show={toast.show}
        message={toast.message}
        type={toast.type}
        duration={3500}
        onClose={handleCloseToast}
      />

      {/* Cabecera: Título, info del archivo (solo si existe) y acciones */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold text-[#16275d] tracking-tight break-words">
              {hasBoletin ? draft.titulo : "Boletín PDF"}
            </h1>

            {hasPendingChanges && (
              <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold shrink-0">
                Cambios sin guardar
              </span>
            )}
          </div>

          {hasBoletin ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 max-w-full">
                <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span className="truncate max-w-[200px] sm:max-w-xs">
                  {draft.fileName}
                </span>
              </span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                PDF
              </span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="text-[11px] text-slate-500">
                Estado:{" "}
                <span
                  className={
                    draft.isActive
                      ? "font-semibold text-emerald-700"
                      : "font-semibold text-slate-500"
                  }
                >
                  {draft.isActive ? "Habilitado" : "Deshabilitado"}
                </span>
              </span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="text-slate-400 text-[11px]">
                Límite: 1 / 1 archivo
              </span>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Aún no hay ningún archivo PDF añadido (límite: 1 archivo).
            </p>
          )}
        </div>

        {/* Acciones ordenadas en móvil, tablet y escritorio */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5 shrink-0">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void handleSaveChanges()}
              disabled={!hasPendingChanges || savingChanges || loading}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title={
                hasPendingChanges
                  ? "Guardar cambios en el servidor"
                  : "No hay cambios pendientes"
              }
            >
              <Save className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{savingChanges ? "Guardando..." : "Guardar cambios"}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              disabled={hasBoletin || loading}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              title={
                hasBoletin
                  ? "Límite alcanzado (1 archivo máximo)"
                  : "Añadir archivo PDF"
              }
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Añadir</span>
            </button>
          </div>

          {hasBoletin && boletin && (
            <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleToggleDraftActive}
                className={`inline-flex items-center justify-center p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  draft.isActive
                    ? "border-emerald-200/90 bg-emerald-50/40 text-emerald-700 hover:bg-emerald-50"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-[#16275d]"
                }`}
                title={
                  draft.isActive
                    ? "Deshabilitar boletín (requiere Guardar cambios)"
                    : "Habilitar boletín (requiere Guardar cambios)"
                }
                aria-label={
                  draft.isActive
                    ? "Deshabilitar boletín"
                    : "Habilitar boletín"
                }
              >
                {draft.isActive ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <EyeOff className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenEdit}
                className="inline-flex items-center justify-center p-2.5 rounded-xl border border-slate-200 bg-white text-[#16275d] hover:bg-blue-50/70 hover:border-blue-200 transition-colors cursor-pointer"
                title="Editar boletín"
                aria-label="Editar boletín"
              >
                <Pencil className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setItemToDelete(boletin)}
                className="inline-flex items-center justify-center p-2.5 rounded-xl border border-rose-200/80 bg-rose-50/40 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer"
                title="Eliminar boletín"
                aria-label="Eliminar boletín"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Recuadro inferior: Preview del Boletín con scroll y controles del PDF */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Preview del Boletín
          </h2>
          {hasBoletin && (
            <span className="text-[11px] font-medium text-slate-400">
              Visor PDF embebido
            </span>
          )}
        </div>

        {/* Aviso y acceso directo solo en móvil y tablet */}
        {hasBoletin && draft?.previewUrl && (
          <div className="lg:hidden rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-slate-600 min-w-0">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                En móvil o tablet el visor embebido puede limitar el zoom o el
                desplazamiento. Ábrelo en una pestaña nueva para revisarlo con
                comodidad.
              </p>
            </div>

            <a
              href={draft.previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white text-xs font-bold whitespace-nowrap transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Abrir en pestaña nueva</span>
            </a>
          </div>
        )}

        <div className="w-full h-[440px] sm:h-[620px] lg:h-[720px] rounded-xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
          {loading ? (
            <p className="text-xs font-medium text-slate-400">
              Cargando preview del boletín...
            </p>
          ) : pdfSrc ? (
            <iframe
              key={pdfSrc}
              src={pdfSrc}
              title={draft?.titulo || "Preview del Boletín"}
              className="w-full h-full border-0"
            />
          ) : (
            <div className="text-center p-6 space-y-2 max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
                <FileQuestion className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-700">
                Sin PDF para previsualizar
              </p>
              <p className="text-xs text-slate-400">
                Usa el botón &ldquo;Añadir&rdquo; para subir el único boletín PDF
                permitido.
              </p>
            </div>
          )}
        </div>
      </section>

      <BoletinFormModal
        key={editingItem ? `edit-${editingItem.id}` : "create-boletin"}
        isOpen={isFormOpen}
        editingItem={editingItem}
        submitting={savingChanges}
        onClose={() => setIsFormOpen(false)}
        onNotify={notify}
        onSubmitForm={handleSubmitForm}
      />

      <BoletinDeleteModal
        item={itemToDelete}
        deleting={deleting}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}