"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { GraduationCap } from "lucide-react";
import MatriculaSolicitudesTable, {
  SolicitudMatricula,
} from "./components/MatriculaSolicitudesTable";
import ToastAlert, {
  ToastType,
} from "@/app/syspanel/(protected)/components/ToastAlert";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function MatriculasContent() {
  const [solicitudes, setSolicitudes] = useState<SolicitudMatricula[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: ToastType;
  }>({
    show: false,
    message: "",
    type: "success",
  });

  useEffect(() => {
    if (!loading) {
      document.title = "Gestión de Matrículas | I.E.P. Cayros";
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

  const fetchSolicitudes = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await fetch(
          `${API_URL}/api/matricula-inscripcion?t=${Date.now()}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error("Error al obtener solicitudes");

        const data = await res.json();
        const lista = Array.isArray(data)
          ? data
          : Array.isArray(data?.solicitudes)
            ? data.solicitudes
            : [];

        setSolicitudes(lista);
        setError(false);
      } catch (err) {
        console.error("Error al cargar solicitudes:", err);
        setError(true);
        notify("Error al conectar con el servidor.", "error");
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void fetchSolicitudes(false);
  }, [fetchSolicitudes]);

  const handleDeleteOne = useCallback(
    async (id: number): Promise<boolean> => {
      try {
        const res = await fetch(`${API_URL}/api/matricula-inscripcion/${id}`, {
          method: "DELETE",
        });

        if (res.ok) {
          setSolicitudes((prev) => prev.filter((item) => item.id !== id));
          notify("Solicitud eliminada con éxito.", "success");
          return true;
        }

        notify("No se pudo eliminar la solicitud.", "error");
        return false;
      } catch (err) {
        console.error("Error al eliminar la solicitud:", err);
        notify("Error de red al intentar eliminar.", "error");
        return false;
      }
    },
    [notify]
  );

  const handleDeleteSelected = useCallback(
    async (ids: number[]) => {
      if (!ids.length) return;

      try {
        const res = await fetch(
          `${API_URL}/api/matricula-inscripcion/eliminar-masivo`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids }),
          }
        );

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          const deletedSet = new Set(ids);
          setSolicitudes((prev) =>
            prev.filter((item) => !deletedSet.has(item.id))
          );
          notify(
            data.message ||
              `${ids.length} ${
                ids.length === 1
                  ? "solicitud eliminada"
                  : "solicitudes eliminadas"
              } con éxito.`,
            "success"
          );
        } else {
          notify(
            data.error ||
              "No se pudieron eliminar las solicitudes seleccionadas.",
            "error"
          );
        }
      } catch (err) {
        console.error("Error al eliminar seleccionados:", err);
        notify("Error de red al eliminar seleccionados.", "error");
      }
    },
    [notify]
  );

  const handleImportData = useCallback(
    async (importedJson: Record<string, unknown>[]) => {
      try {
        const res = await fetch(
          `${API_URL}/api/matricula-inscripcion/importar`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ matriculas: importedJson }),
          }
        );

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          await fetchSolicitudes(false);
          notify(
            data.message || "Matrículas importadas y guardadas con éxito.",
            "success"
          );
        } else {
          notify(
            data.error || "Error al guardar las matrículas importadas.",
            "error"
          );
        }
      } catch (err) {
        console.error("Error al importar matrículas:", err);
        notify("Error de red al intentar importar.", "error");
      }
    },
    [fetchSolicitudes, notify]
  );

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
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#16275d] tracking-tight truncate">
              Gestión de Matrículas
            </h1>
            <p className="text-xs text-slate-500">
              Revisa, filtra, exporta o administra las solicitudes de
              pre-inscripción registradas.
            </p>
          </div>
        </div>

        {!loading && !error && (
          <span className="text-xs text-slate-500 shrink-0">
            Total:{" "}
            <strong className="font-bold text-slate-800">
              {solicitudes.length}
            </strong>
          </span>
        )}
      </section>

      <MatriculaSolicitudesTable
        solicitudes={solicitudes}
        loading={loading}
        error={error}
        isRefreshing={isRefreshing}
        onRefresh={() => fetchSolicitudes(true)}
        onDeleteOne={handleDeleteOne}
        onDeleteSelected={handleDeleteSelected}
        onImportData={handleImportData}
      />
    </div>
  );
}

export default function MatriculasPage() {
  return (
    <Suspense
      fallback={
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 text-center text-slate-400 text-xs font-medium">
          Cargando vista de matrículas...
        </section>
      }
    >
      <MatriculasContent />
    </Suspense>
  );
}