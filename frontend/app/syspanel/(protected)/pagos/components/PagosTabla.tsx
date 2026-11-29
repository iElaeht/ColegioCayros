"use client";

import React from "react";
import {
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Lock,
  CheckSquare,
} from "lucide-react";

export interface RegistroPagoAdmin {
  id: number;
  codigoPago: string;
  estado:
    | "PENDIENTE_SUBIDA"
    | "EN_REVISION"
    | "OBSERVADO_RECHAZADO"
    | "CONFIRMADO"
    | "COMPLETADO";
  accesoHabilitado: boolean;
  habilitadoHasta: string | null;
  voucherUrl: string | null;
  numeroOperacion: string | null;
  bancoOrigen: string | null;
  montoPagado: string | number | null;
  fechaSubidaVoucher: string | null;
  mensajeAdmin: string | null;
  revisadoPor: string | null;
  fechaRevision: string | null;
  updatedAt: string;
  matricula: {
    id: number;
    sede: string;
    nombresEstudiante: string;
    apellidosEstudiante: string;
    dniEstudiante: string;
    nivel: string;
    grado: string;
    nombresApoderado: string;
    telefono: string;
  };
}

interface PagosTablaProps {
  pagos: RegistroPagoAdmin[];
  totalFilteredCount: number;
  paginaActual: number;
  totalPaginas: number;
  porPagina: number;
  onCambiarPagina: (pagina: number) => void;
  onRevisar: (pago: RegistroPagoAdmin) => void;
  onEliminarUno: (pago: RegistroPagoAdmin) => void;
  onEliminarSeleccionados: () => void;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onToggleSelectPage: (idsPagina: number[]) => void;
}

function renderBadgeEstado(estado: RegistroPagoAdmin["estado"]) {
  switch (estado) {
    case "CONFIRMADO":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3 shrink-0" /> Confirmado
        </span>
      );
    case "EN_REVISION":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 whitespace-nowrap">
          <Clock className="w-3 h-3 shrink-0" /> En revisión
        </span>
      );
    case "OBSERVADO_RECHAZADO":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 shrink-0" /> Observado (48h)
        </span>
      );
    case "COMPLETADO":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-800 whitespace-nowrap">
          <Lock className="w-3 h-3 shrink-0" /> Completado
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 whitespace-nowrap">
          <FileText className="w-3 h-3 shrink-0" /> Pendiente subida
        </span>
      );
  }
}

export default function PagosTabla({
  pagos,
  totalFilteredCount,
  paginaActual,
  totalPaginas,
  porPagina,
  onCambiarPagina,
  onRevisar,
  onEliminarUno,
  onEliminarSeleccionados,
  onSelectAllFiltered,
  onClearSelection,
  selectedIds,
  onToggleSelect,
  onToggleSelectPage,
}: PagosTablaProps) {
  const inicioIdx = totalFilteredCount === 0 ? 0 : (paginaActual - 1) * porPagina + 1;
  const finIdx = Math.min(paginaActual * porPagina, totalFilteredCount);

  const selectedSet = new Set(selectedIds);
  const idsPagina = pagos.map((p) => p.id);
  const todosSeleccionadosEnPagina =
    idsPagina.length > 0 && idsPagina.every((id) => selectedSet.has(id));
  const algunosSeleccionadosEnPagina =
    idsPagina.some((id) => selectedSet.has(id)) && !todosSeleccionadosEnPagina;

  return (
    <div className="space-y-4">
      {selectedIds.length > 0 && (
        <section className="bg-[#16275d] text-white rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {selectedIds.length}{" "}
                {selectedIds.length === 1
                  ? "registro seleccionado"
                  : "registros seleccionados"}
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
              onClick={onEliminarSeleccionados}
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
          <table className="w-full text-xs text-left min-w-[700px]">
            <thead className="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200/80 tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-11 text-center">
                  <input
                    type="checkbox"
                    checked={todosSeleccionadosEnPagina}
                    ref={(el) => {
                      if (el) el.indeterminate = algunosSeleccionadosEnPagina;
                    }}
                    onChange={() => onToggleSelectPage(idsPagina)}
                    aria-label="Seleccionar todos en esta página"
                    className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle"
                  />
                </th>
                <th className="px-4 py-3.5">Código / Estado</th>
                <th className="px-4 py-3.5">Estudiante</th>
                <th className="px-4 py-3.5 hidden md:table-cell">Comprobante</th>
                <th className="px-4 py-3.5 hidden sm:table-cell">Ventana / Acceso</th>
                <th className="px-4 py-3.5 w-28 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {pagos.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-slate-400 text-xs font-medium"
                  >
                    No se encontraron trámites de pago que coincidan con los filtros actuales.
                  </td>
                </tr>
              ) : (
                pagos.map((item) => {
                  const estaSeleccionado = selectedSet.has(item.id);
                  const idEstaAbierto = item.estado !== "COMPLETADO" && item.accesoHabilitado;
                  const estaCerradoDefinitivo = item.estado === "COMPLETADO";

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        estaSeleccionado
                          ? "bg-[#16275d]/[0.04]"
                          : "hover:bg-slate-50/70"
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center align-top">
                        <input
                          type="checkbox"
                          checked={estaSeleccionado}
                          onChange={() => onToggleSelect(item.id)}
                          aria-label={`Seleccionar ${item.codigoPago}`}
                          className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer mt-0.5"
                        />
                      </td>

                      <td className="px-4 py-3.5 space-y-1.5 align-top whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {item.codigoPago}
                        </div>
                        <div>{renderBadgeEstado(item.estado)}</div>
                      </td>

                      <td className="px-4 py-3.5 space-y-0.5 align-top">
                        <p className="font-bold text-slate-900">
                          {item.matricula.nombresEstudiante}{" "}
                          {item.matricula.apellidosEstudiante}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          DNI:{" "}
                          <span className="font-mono text-slate-700">
                            {item.matricula.dniEstudiante}
                          </span>{" "}
                          · {item.matricula.nivel} ({item.matricula.grado})
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Apoderado: {item.matricula.nombresApoderado}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 space-y-1 align-top hidden md:table-cell">
                        {item.voucherUrl ? (
                          <>
                            <p className="font-semibold text-slate-800">
                              {item.bancoOrigen || "Banco"} · Op:{" "}
                              <span className="font-mono text-slate-900">
                                {item.numeroOperacion || "—"}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {item.montoPagado
                                ? `S/ ${Number(item.montoPagado).toFixed(2)}`
                                : "Monto no indicado"}
                              {item.fechaSubidaVoucher
                                ? ` · ${new Date(item.fechaSubidaVoucher).toLocaleDateString("es-PE")}`
                                : ""}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-400 italic">Sin voucher subido</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 space-y-1 align-top hidden sm:table-cell">
                        <span
                          className={`inline-block text-[11px] font-bold ${
                            estaCerradoDefinitivo
                              ? "text-slate-500"
                              : idEstaAbierto || item.estado === "CONFIRMADO"
                                ? "text-emerald-700"
                                : "text-amber-700"
                          }`}
                        >
                          {estaCerradoDefinitivo
                            ? "ID Cerrado"
                            : item.estado === "CONFIRMADO" || idEstaAbierto
                              ? "ID Abierto"
                              : "En revisión"}
                        </span>
                        {item.estado === "OBSERVADO_RECHAZADO" && item.habilitadoHasta && (
                          <p className="text-[11px] text-rose-700">
                            Límite:{" "}
                            {new Date(item.habilitadoHasta).toLocaleString("es-PE", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-center align-top">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.currentTarget.blur();
                              onRevisar(item);
                            }}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#16275d] hover:bg-blue-50/70 hover:border-blue-200 transition-colors cursor-pointer outline-none"
                            title="Revisar comprobante"
                            aria-label={`Revisar ${item.codigoPago}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.currentTarget.blur();
                              onEliminarUno(item);
                            }}
                            className="p-2 rounded-xl border border-rose-200/80 bg-rose-50/40 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer outline-none"
                            title="Eliminar registro"
                            aria-label={`Eliminar ${item.codigoPago}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs select-none">
          <p className="text-slate-500">
            Mostrando <strong className="font-bold text-slate-800">{inicioIdx}</strong> a{" "}
            <strong className="font-bold text-slate-800">{finIdx}</strong> de{" "}
            <strong className="font-bold text-slate-800">{totalFilteredCount}</strong> registros
          </p>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 hidden md:inline">
              Página <strong className="text-slate-700">{paginaActual}</strong> de{" "}
              <strong className="text-slate-700">{Math.max(1, totalPaginas)}</strong>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={paginaActual <= 1}
                onClick={() => onCambiarPagina(paginaActual - 1)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none"
                aria-label="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Anterior
              </button>

              <button
                type="button"
                disabled={paginaActual >= totalPaginas}
                onClick={() => onCambiarPagina(paginaActual + 1)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer outline-none"
                aria-label="Página siguiente"
              >
                Siguiente
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}