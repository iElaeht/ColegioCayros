"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import {
  Upload,
  Download,
  FileSpreadsheet,
  X,
  ArrowLeftRight,
  FileText,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  data: Record<string, unknown>[];
  filename: string;
  onImportData?: (
    importedJson: Record<string, unknown>[]
  ) => Promise<void> | void;
}

type ExportFormat = "" | "xlsx" | "csv";

const ALLOWED_EXTENSIONS = new Set(["xlsx", "xls", "csv"]);

function formatFileSize(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function ExportImportModal({
  isOpen,
  onClose,
  title,
  data,
  filename,
  onImportData,
}: ExportImportModalProps) {
  const [exportFormat, setExportFormat] = useState<ExportFormat>("");
  const [customFilename, setCustomFilename] = useState(filename);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const dragCounter = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = useCallback(() => {
    if (isImporting) return;
    onClose();
  }, [isImporting, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const resetTimer = setTimeout(() => {
      setCustomFilename(filename);
      setExportFormat("");
      setSelectedFile(null);
      setIsImporting(false);
      setIsDragging(false);
      setFileError(null);
      dragCounter.current = 0;
    }, 0);

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      clearTimeout(resetTimer);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isOpen, filename, handleClose]);

  const estimatedExportInfo = useMemo(() => {
    if (!data || data.length === 0) return { count: 0, sizeText: "0 KB" };

    const jsonString = JSON.stringify(data);
    const factor = exportFormat === "csv" ? 0.8 : 1.4;
    const estimatedBytes = Math.max(1024, jsonString.length * factor);

    return {
      count: data.length,
      sizeText: formatFileSize(estimatedBytes),
    };
  }, [data, exportFormat]);

  const hasRecords = Array.isArray(data) && data.length > 0;
  const isExportReady =
    hasRecords &&
    customFilename.trim().length > 0 &&
    exportFormat !== "" &&
    !isImporting;

  const validateAndSelectFile = useCallback((file?: File) => {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      setSelectedFile(null);
      setFileError("Formato no válido. Usa un archivo .xlsx, .xls o .csv.");
      return;
    }

    setFileError(null);
    setSelectedFile(file);
  }, []);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isImporting) return;
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isImporting) {
      e.dataTransfer.dropEffect = "copy";
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setIsDragging(false);
    if (isImporting) return;

    const droppedFile = e.dataTransfer.files?.[0];
    validateAndSelectFile(droppedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleExport = () => {
    if (!isExportReady) return;

    const cleanName = customFilename
      .trim()
      .replace(/\.(xlsx|xls|csv)$/i, "")
      .replace(/[\\/:*?"<>|]/g, "_");

    const finalName = cleanName || "Reporte_Datos";

    const formattedData = data.map((item) => {
      const upperRow: Record<string, unknown> = {};
      Object.keys(item).forEach((key) => {
        upperRow[key.toUpperCase()] = item[key];
      });
      return upperRow;
    });

    if (exportFormat === "xlsx") {
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();

      const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1");
      const colWidths: { wch: number }[] = [];

      for (let C = range.s.c; C <= range.e.c; ++C) {
        let maxWidth = 10;
        for (let R = range.s.r; R <= range.e.r; ++R) {
          const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
          const cell = worksheet[cellAddress];
          if (cell?.v !== undefined && cell?.v !== null) {
            const cellLength = String(cell.v).length;
            if (cellLength > maxWidth) maxWidth = cellLength;
          }
        }
        colWidths.push({ wch: Math.min(maxWidth + 4, 50) });
      }
      worksheet["!cols"] = colWidths;

      XLSX.utils.book_append_sheet(workbook, worksheet, "Datos");
      XLSX.writeFile(workbook, `${finalName}.xlsx`);
    } else {
      const csv = Papa.unparse(formattedData);
      const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${finalName}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const normalizeImportedData = (rawRows: Record<string, unknown>[]) => {
    return rawRows.map((row) => {
      const normalizedRow: Record<string, unknown> = {};
      Object.keys(row).forEach((key) => {
        normalizedRow[key.trim().toLowerCase()] = row[key];
      });
      return normalizedRow;
    });
  };

  const handleConfirmImport = async () => {
    if (!selectedFile || isImporting) return;

    setIsImporting(true);
    setFileError(null);
    const fileExtension = selectedFile.name.split(".").pop()?.toLowerCase();

    try {
      if (fileExtension === "csv") {
        await new Promise<void>((resolve, reject) => {
          Papa.parse<Record<string, unknown>>(selectedFile, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
              try {
                const cleanedData = normalizeImportedData(results.data);
                if (onImportData) {
                  await onImportData(cleanedData);
                }
                resolve();
              } catch (err) {
                reject(err);
              }
            },
            error: (err) => reject(err),
          });
        });
      } else if (fileExtension === "xlsx" || fileExtension === "xls") {
        const buffer = await selectedFile.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });
        const firstSheet = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheet];
        const dataJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
        const cleanedData = normalizeImportedData(dataJson);

        if (onImportData) {
          await onImportData(cleanedData);
        }
      } else {
        setFileError("Selecciona un archivo válido .csv, .xls o .xlsx.");
        setIsImporting(false);
        return;
      }

      setIsImporting(false);
      onClose();
    } catch (error) {
      console.error("Error al procesar archivo:", error);
      setIsImporting(false);
      setFileError("No se pudo leer el archivo. Verifica su formato.");
    }
  };

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-import-title"
        className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 w-full max-w-2xl shadow-2xl space-y-5 my-auto"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 flex items-center justify-center text-[#16275d] shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="export-import-title"
                className="text-base font-bold text-[#16275d] tracking-tight truncate"
              >
                {title}
              </h3>
              <p className="text-xs text-slate-500">
                Exporta reportes personalizados o importa registros masivamente.
              </p>
            </div>
          </div>

          {!isImporting && (
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none shrink-0"
              aria-label="Cerrar modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {/* Columna Exportar */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#16275d] uppercase tracking-wider">
                <Download className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Exportar Registros</span>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="export-filename"
                  className="text-[11px] font-semibold text-slate-600 block"
                >
                  Nombre del archivo
                </label>
                <input
                  id="export-filename"
                  type="text"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="Ej: Reporte_Mensajes_2026"
                  disabled={isImporting}
                  className="w-full bg-white border border-slate-200 focus:border-[#16275d] rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal outline-none transition-colors disabled:opacity-60"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="export-format"
                  className="text-[11px] font-semibold text-slate-600 block"
                >
                  Formato de salida
                </label>
                <select
                  id="export-format"
                  value={exportFormat}
                  onChange={(e) =>
                    setExportFormat(e.target.value as ExportFormat)
                  }
                  disabled={isImporting}
                  className={`w-full bg-white border border-slate-200 focus:border-[#16275d] rounded-xl px-3 py-2 text-xs font-semibold outline-none transition-colors cursor-pointer disabled:opacity-60 ${
                    exportFormat === "" ? "text-slate-400" : "text-slate-800"
                  }`}
                >
                  <option value="" disabled>
                    Selecciona un formato...
                  </option>
                  <option value="xlsx">Excel (.xlsx)</option>
                  <option value="csv">CSV (.csv)</option>
                </select>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2.5 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium">
                  Registros:{" "}
                  <strong className="text-slate-800">
                    {estimatedExportInfo.count}
                  </strong>
                </span>
                <span className="text-slate-500 font-medium">
                  Peso est.:{" "}
                  <strong className="text-amber-600 font-bold">
                    {exportFormat ? estimatedExportInfo.sizeText : "—"}
                  </strong>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={!isExportReady}
              title={
                !hasRecords
                  ? "No hay registros disponibles para exportar"
                  : !customFilename.trim()
                    ? "Escribe un nombre para el archivo"
                    : !exportFormat
                      ? "Selecciona un formato de salida"
                      : "Descargar archivo"
              }
              className={`w-full font-bold py-2.5 px-4 rounded-xl text-xs transition-colors outline-none flex items-center justify-center gap-2 ${
                isExportReady
                  ? "bg-[#16275d] hover:bg-[#233a7d] text-white cursor-pointer"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <Download
                className={`w-3.5 h-3.5 ${
                  isExportReady ? "text-amber-400" : "text-slate-400"
                }`}
              />
              <span>Descargar Archivo</span>
            </button>
          </div>

          {/* Columna Importar con Drag & Drop */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#16275d] uppercase tracking-wider">
                <Upload className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Importar Archivo</span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={handleFileChange}
                className="hidden"
              />

              {isImporting ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center space-y-2.5 min-h-[146px]">
                  <Loader2 className="w-7 h-7 text-[#16275d] animate-spin" />
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-800">
                      Procesando datos...
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Guardando registros en la base de datos
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className="relative"
                >
                  {!selectedFile ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-5 min-h-[146px] cursor-pointer transition-colors group outline-none ${
                        isDragging
                          ? "border-[#16275d] bg-[#16275d]/[0.05]"
                          : "border-slate-300 hover:border-[#16275d] bg-white"
                      }`}
                    >
                      <FileSpreadsheet
                        className={`w-7 h-7 mb-2 transition-colors ${
                          isDragging
                            ? "text-[#16275d]"
                            : "text-slate-400 group-hover:text-[#16275d]"
                        }`}
                      />
                      <span className="text-xs font-bold text-slate-700 text-center">
                        {isDragging
                          ? "Suelta el archivo aquí"
                          : "Arrastra tu archivo o haz clic"}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        Formatos: .xlsx, .xls o .csv
                      </span>
                    </button>
                  ) : (
                    <div
                      className={`bg-white border rounded-2xl p-3.5 space-y-2.5 transition-colors ${
                        isDragging
                          ? "border-[#16275d] ring-2 ring-[#16275d]/15"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-2 rounded-xl bg-[#16275d]/8 text-[#16275d] shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p
                              className="text-xs font-bold text-slate-800 truncate"
                              title={selectedFile.name}
                            >
                              {selectedFile.name}
                            </p>
                            <p className="text-[11px] text-slate-500 font-medium">
                              Peso:{" "}
                              <span className="text-amber-600 font-bold">
                                {formatFileSize(selectedFile.size)}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null);
                            setFileError(null);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                          title="Quitar archivo"
                          aria-label="Quitar archivo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-lg font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Listo para procesar
                        </span>

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-[11px] font-semibold text-[#16275d] hover:underline cursor-pointer"
                        >
                          Cambiar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {fileError && (
                <div className="flex items-center gap-1.5 text-[11px] text-rose-600 bg-rose-50 border border-rose-200/80 px-2.5 py-1.5 rounded-xl font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleConfirmImport()}
              disabled={!selectedFile || isImporting}
              className={`w-full font-bold py-2.5 px-4 rounded-xl text-xs transition-colors outline-none flex items-center justify-center gap-2 ${
                selectedFile && !isImporting
                  ? "bg-amber-400 hover:bg-amber-500 text-slate-950 cursor-pointer"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Importando...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Procesar Importación</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}