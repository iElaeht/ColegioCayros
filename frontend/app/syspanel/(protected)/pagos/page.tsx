"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { CreditCard, Loader2, AlertTriangle, Trash2, X } from "lucide-react";
import { createPortal } from "react-dom";
import PagosFiltrosBar, { type FiltroEstadoPago } from "./components/PagosFiltrosBar";
import PagosTabla, { type RegistroPagoAdmin } from "./components/PagosTabla";
import PagoRevisionModal from "./components/PagoRevisionModal";
import ExportImportModal from "../components/ExportImport";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const POR_PAGINA = 8;

type ModoEliminacion =
  | { tipo: "uno"; pago: RegistroPagoAdmin }
  | { tipo: "seleccionados"; ids: number[] }
  | null;

export default function SyspanelPagosPage() {
  const [pagos, setPagos] = useState<RegistroPagoAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<FiltroEstadoPago>("TODOS");
  const [paginaActual, setPaginaActual] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [pagoSeleccionado, setPagoSeleccionado] = useState<RegistroPagoAdmin | null>(null);
  const [isExportImportOpen, setIsExportImportOpen] = useState(false);
  const [modoEliminacion, setModoEliminacion] = useState<ModoEliminacion>(null);
  const [eliminando, setEliminando] = useState(false);

  const cargarPagos = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/pagos-matricula`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudieron cargar los pagos de matrícula.");
        return;
      }
      setPagos(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error de conexión al obtener los pagos desde el backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Gestión de Pagos | I.E.P. Cayros";
    let active = true;

    const runInitialLoad = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`${API_URL}/api/pagos-matricula`, { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error || "No se pudieron cargar los pagos de matrícula.");
          return;
        }
        setPagos(Array.isArray(data) ? data : []);
      } catch {
        if (active) {
          setErrorMsg("Error de conexión al obtener los pagos desde el backend.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void runInitialLoad();

    return () => {
      active = false;
    };
  }, []);

  const conteos = useMemo<Record<FiltroEstadoPago, number>>(() => {
    const base: Record<FiltroEstadoPago, number> = {
      TODOS: pagos.length,
      PENDIENTE_SUBIDA: 0,
      EN_REVISION: 0,
      OBSERVADO_RECHAZADO: 0,
      CONFIRMADO: 0,
      COMPLETADO: 0,
    };

    for (const p of pagos) {
      base[p.estado] = (base[p.estado] || 0) + 1;
    }

    return base;
  }, [pagos]);

  const pagosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return pagos.filter((p) => {
      if (estadoFiltro !== "TODOS" && p.estado !== estadoFiltro) {
        return false;
      }

      if (!q) return true;

      const nombreCompleto =
        `${p.matricula.nombresEstudiante} ${p.matricula.apellidosEstudiante}`.toLowerCase();
      return (
        p.codigoPago.toLowerCase().includes(q) ||
        p.matricula.dniEstudiante.toLowerCase().includes(q) ||
        nombreCompleto.includes(q) ||
        p.matricula.nombresApoderado.toLowerCase().includes(q) ||
        (p.numeroOperacion || "").toLowerCase().includes(q)
      );
    });
  }, [pagos, busqueda, estadoFiltro]);

  const datosExportar = useMemo(
    () =>
      pagosFiltrados.map((p) => ({
        codigoPago: p.codigoPago,
        estado: p.estado,
        accesoHabilitado: p.accesoHabilitado ? "Habilitado" : "Cerrado",
        dniEstudiante: p.matricula.dniEstudiante,
        estudiante: `${p.matricula.nombresEstudiante} ${p.matricula.apellidosEstudiante}`,
        nivel: p.matricula.nivel,
        grado: p.matricula.grado,
        sede: p.matricula.sede,
        apoderado: p.matricula.nombresApoderado,
        telefono: p.matricula.telefono,
        bancoOrigen: p.bancoOrigen || "",
        numeroOperacion: p.numeroOperacion || "",
        montoPagado: p.montoPagado ?? "",
        mensajeAdmin: p.mensajeAdmin || "",
      })),
    [pagosFiltrados]
  );

  const handleImportarPagos = async (importedJson: Record<string, unknown>[]) => {
    const res = await fetch(`${API_URL}/api/pagos-matricula/importar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pagos: importedJson }),
    });
    if (res.ok) {
      await cargarPagos();
    }
  };

  const totalPaginas = Math.max(1, Math.ceil(pagosFiltrados.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const pagosPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return pagosFiltrados.slice(inicio, inicio + POR_PAGINA);
  }, [pagosFiltrados, paginaSegura]);

  const handleActualizado = (actualizado: RegistroPagoAdmin) => {
    setPagos((prev) => prev.map((item) => (item.id === actualizado.id ? actualizado : item)));
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectPage = (idsPagina: number[]) => {
    const todosMarcados = idsPagina.every((id) => selectedIds.includes(id));
    if (todosMarcados) {
      setSelectedIds((prev) => prev.filter((id) => !idsPagina.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...idsPagina])));
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds(pagosFiltrados.map((p) => p.id));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const confirmarEliminacion = useCallback(async () => {
    if (!modoEliminacion || eliminando) return;
    setEliminando(true);
    setErrorMsg(null);

    try {
      if (modoEliminacion.tipo === "uno") {
        const targetId = modoEliminacion.pago.id;
        const res = await fetch(`${API_URL}/api/pagos-matricula/${targetId}`, {
          method: "DELETE",
        });

        if (res.ok || res.status === 404) {
          setPagos((prev) => prev.filter((p) => p.id !== targetId));
          setSelectedIds((prev) => prev.filter((id) => id !== targetId));
        } else {
          setErrorMsg("No se pudo eliminar el registro desde el servidor.");
        }
      } else {
        const idsAEliminar = modoEliminacion.ids;
        const res = await fetch(`${API_URL}/api/pagos-matricula/eliminar-lote`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsAEliminar }),
        });

        if (res.ok) {
          setPagos((prev) => prev.filter((p) => !idsAEliminar.includes(p.id)));
          setSelectedIds((prev) => prev.filter((id) => !idsAEliminar.includes(id)));
        } else {
          setErrorMsg("No se pudieron eliminar los registros seleccionados desde el servidor.");
        }
      }

      setModoEliminacion(null);
    } catch {
      setErrorMsg("Error de red al intentar eliminar los registros.");
    } finally {
      setEliminando(false);
    }
  }, [modoEliminacion, eliminando]);

  useEffect(() => {
    if (!modoEliminacion) return;

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !eliminando) {
        e.preventDefault();
        setModoEliminacion(null);
        return;
      }
      if (e.key === "Enter" && !eliminando) {
        const target = e.target as HTMLElement | null;
        if (target?.dataset?.cancelDelete === "true") return;
        e.preventDefault();
        void confirmarEliminacion();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow || "unset";
      document.body.style.paddingRight = prevPaddingRight || "0px";
    };
  }, [modoEliminacion, eliminando, confirmarEliminacion]);

  const deleteModalPortal =
    modoEliminacion && typeof document !== "undefined"
      ? createPortal(
          <div
            onClick={() => {
              if (!eliminando) setModoEliminacion(null);
            }}
            className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="eliminar-pago-title"
              className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="eliminar-pago-title"
                      className="text-sm font-bold text-[#16275d] tracking-tight"
                    >
                      {modoEliminacion.tipo === "uno"
                        ? "Eliminar Registro de Pago"
                        : "Eliminar Pagos Seleccionados"}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Esta acción no se puede deshacer.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setModoEliminacion(null)}
                  disabled={eliminando}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none disabled:opacity-40 shrink-0"
                  aria-label="Cerrar modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-slate-600 leading-relaxed">
                {modoEliminacion.tipo === "uno" ? (
                  <p>
                    ¿Seguro que deseas eliminar el registro de pago{" "}
                    <strong className="text-slate-900 font-mono">
                      {modoEliminacion.pago.codigoPago}
                    </strong>{" "}
                    de{" "}
                    <strong className="text-slate-900">
                      {modoEliminacion.pago.matricula.nombresEstudiante}{" "}
                      {modoEliminacion.pago.matricula.apellidosEstudiante}
                    </strong>
                    ?
                  </p>
                ) : (
                  <p>
                    ¿Seguro que deseas eliminar los{" "}
                    <strong className="text-slate-900">
                      {modoEliminacion.ids.length} registros
                    </strong>{" "}
                    seleccionados de forma permanente?
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  data-cancel-delete="true"
                  onClick={() => setModoEliminacion(null)}
                  disabled={eliminando}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void confirmarEliminacion()}
                  disabled={eliminando}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {eliminando
                      ? "Eliminando..."
                      : modoEliminacion.tipo === "uno"
                        ? "Eliminar"
                        : `Eliminar (${modoEliminacion.ids.length})`}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#16275d] tracking-tight truncate">
              Pagos Institucionales de Matrícula
            </h1>
            <p className="text-xs text-slate-500">
              Revisa comprobantes, gestiona ventanas de corrección y controla el estado de pagos.
            </p>
          </div>
        </div>

        {!loading && !errorMsg && (
          <span className="text-xs text-slate-500 shrink-0">
            Total:{" "}
            <strong className="font-bold text-slate-800">
              {pagosFiltrados.length}
            </strong>
          </span>
        )}
      </section>

      <PagosFiltrosBar
        busqueda={busqueda}
        onBusquedaChange={(val) => {
          setBusqueda(val);
          setPaginaActual(1);
        }}
        estadoFiltro={estadoFiltro}
        onEstadoFiltroChange={(est) => {
          setEstadoFiltro(est);
          setPaginaActual(1);
        }}
        conteos={conteos}
        onLimpiar={() => {
          setBusqueda("");
          setEstadoFiltro("TODOS");
          setPaginaActual(1);
        }}
        onRefresh={() => void cargarPagos()}
        isRefreshing={loading}
        onOpenExportImport={() => setIsExportImportOpen(true)}
      />

      {errorMsg && (
        <section className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </section>
      )}

      {loading && pagos.length === 0 ? (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 bg-slate-100 animate-pulse rounded-xl"
            />
          ))}
        </section>
      ) : (
        <PagosTabla
          pagos={pagosPaginados}
          totalFilteredCount={pagosFiltrados.length}
          paginaActual={paginaSegura}
          totalPaginas={totalPaginas}
          porPagina={POR_PAGINA}
          onCambiarPagina={(num) => setPaginaActual(num)}
          onRevisar={(pago) => setPagoSeleccionado(pago)}
          onEliminarUno={(pago) => setModoEliminacion({ tipo: "uno", pago })}
          onEliminarSeleccionados={() =>
            setModoEliminacion({ tipo: "seleccionados", ids: selectedIds })
          }
          onSelectAllFiltered={handleSelectAllFiltered}
          onClearSelection={handleClearSelection}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectPage={handleToggleSelectPage}
        />
      )}

      <PagoRevisionModal
        apiUrl={API_URL}
        pago={pagoSeleccionado}
        onClose={() => setPagoSeleccionado(null)}
        onGuardado={handleActualizado}
      />

      <ExportImportModal
        isOpen={isExportImportOpen}
        onClose={() => setIsExportImportOpen(false)}
        title="Gestión de Pagos Institucionales"
        data={datosExportar}
        filename="reporte-pagos-matricula"
        onImportData={handleImportarPagos}
      />

      {deleteModalPortal}
    </div>
  );
}