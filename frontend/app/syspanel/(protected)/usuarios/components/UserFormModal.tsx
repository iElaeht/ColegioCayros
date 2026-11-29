"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, UserPlus, Pencil, ChevronDown, Check, Info } from "lucide-react";
import {
  ROLES,
  type GeneroUsuario,
  type RolUsuario,
  type UsuarioItem,
} from "../types";

export interface UserFormPayload {
  nombre: string;
  usuario: string;
  password: string;
  rol: RolUsuario;
  genero: GeneroUsuario;
  activo: boolean;
}

interface UserFormModalProps {
  isOpen: boolean;
  editingUser: UsuarioItem | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (data: UserFormPayload) => Promise<void> | void;
}

const INITIAL_FORM: UserFormPayload = {
  nombre: "",
  usuario: "",
  password: "",
  rol: "USUARIO",
  genero: "MASCULINO",
  activo: true,
};

const ROLE_DESCRIPTIONS: Record<RolUsuario, string> = {
  ADMIN: "Acceso total al sistema y usuarios",
  DIRECTOR: "Gestión institucional y supervisión",
  COORDINADOR: "Coordinación académica y procesos",
  SECRETARIA: "Atención, matrículas y registro",
  MONITOR: "Seguimiento y soporte operativo",
  SOPORTE: "Mantenimiento y asistencia técnica",
  EDITOR: "Publicación y gestión de contenido",
  USUARIO: "Acceso estándar de consulta",
};

const GENDER_OPTIONS: { value: GeneroUsuario; label: string }[] = [
  { value: "MASCULINO", label: "Masculino" },
  { value: "FEMENINO", label: "Femenino" },
];

export default function UserFormModal({
  isOpen,
  editingUser,
  submitting,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const [formData, setFormData] = useState<UserFormPayload>(INITIAL_FORM);
  const [openDropdown, setOpenDropdown] = useState<"rol" | "genero" | null>(
    null
  );

  const rolDropdownRef = useRef<HTMLDivElement>(null);
  const generoDropdownRef = useRef<HTMLDivElement>(null);

  const isEditing = Boolean(editingUser);

  useEffect(() => {
    if (!isOpen) {
      setOpenDropdown(null);
      return;
    }
    if (editingUser) {
      setFormData({
        nombre: editingUser.nombre || "",
        usuario: editingUser.usuario,
        password: "",
        rol: editingUser.rol,
        genero: editingUser.genero,
        activo: editingUser.activo,
      });
    } else {
      setFormData(INITIAL_FORM);
    }
  }, [isOpen, editingUser]);

  const handleOutsideClick = useCallback((event: MouseEvent) => {
    const target = event.target as Node;
    const insideRol = rolDropdownRef.current?.contains(target);
    const insideGenero = generoDropdownRef.current?.contains(target);
    if (!insideRol && !insideGenero) {
      setOpenDropdown(null);
    }
  }, []);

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
      if (e.key === "Escape" && !submitting) {
        e.preventDefault();
        e.stopPropagation();
        if (openDropdown) {
          setOpenDropdown(null);
        } else {
          onClose();
        }
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [isOpen, submitting, openDropdown, onClose, handleOutsideClick]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setOpenDropdown(null);
    void onSubmit(formData);
  };

  const selectedGenderLabel =
    GENDER_OPTIONS.find((item) => item.value === formData.genero)?.label ||
    "Masculino";

  return createPortal(
    <div
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-[99999] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-title"
        className="bg-white border border-slate-200/90 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
              {isEditing ? (
                <Pencil className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="user-form-title"
                className="text-sm font-bold text-[#16275d] truncate"
              >
                {isEditing ? "Editar Usuario" : "Nuevo Usuario"}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {isEditing
                  ? `Modificando la cuenta @${editingUser?.usuario}`
                  : "Registra una nueva cuenta de acceso al panel"}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer outline-none disabled:opacity-40 shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
            isEditing
              ? "bg-amber-50/80 border-amber-200/80 text-amber-950"
              : "bg-slate-50 border-slate-200/80 text-slate-700"
          }`}
        >
          <Info
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              isEditing ? "text-amber-600" : "text-[#16275d]"
            }`}
          />
          <p className="leading-relaxed">
            {isEditing ? (
              <>
                <strong>Nota de edición:</strong> Deja la contraseña en blanco si
                deseas conservar la actual. Los cambios en rol o estado aplican
                de inmediato.
              </>
            ) : (
              <>
                <strong>Nota de creación:</strong> Define un identificador único y
                una contraseña de al menos 6 caracteres para habilitar el ingreso.
              </>
            )}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Usuario de acceso *
            </label>
            <input
              type="text"
              required
              value={formData.usuario}
              onChange={(e) =>
                setFormData((p) => ({ ...p, usuario: e.target.value }))
              }
              placeholder="Ingresa el identificador de acceso"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nombre completo
            </label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) =>
                setFormData((p) => ({ ...p, nombre: e.target.value }))
              }
              placeholder="Opcional"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Contraseña {isEditing ? "(opcional)" : "*"}
            </label>
            <input
              type="password"
              required={!isEditing}
              minLength={isEditing ? 0 : 6}
              value={formData.password}
              onChange={(e) =>
                setFormData((p) => ({ ...p, password: e.target.value }))
              }
              placeholder={isEditing ? "••••••••" : "Mínimo 6 caracteres"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#16275d] transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Selector de Rol estilizado */}
            <div className="relative" ref={rolDropdownRef}>
              <label className="block font-semibold text-slate-700 mb-1">
                Rol
              </label>
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) => (prev === "rol" ? null : "rol"))
                }
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "rol"}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer outline-none ${
                  openDropdown === "rol"
                    ? "border-[#16275d] bg-white text-[#16275d]"
                    : "border-slate-200 bg-slate-50/70 hover:bg-slate-50 text-slate-800"
                }`}
              >
                <span className="truncate">{formData.rol}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                    openDropdown === "rol" ? "rotate-180 text-[#16275d]" : ""
                  }`}
                />
              </button>

              {openDropdown === "rol" && (
                <div
                  role="listbox"
                  aria-label="Seleccionar rol"
                  className="absolute left-0 mt-1.5 w-64 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 space-y-0.5"
                >
                  {ROLES.map((r) => {
                    const isSelected = formData.rol === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setFormData((p) => ({ ...p, rol: r }));
                          setOpenDropdown(null);
                        }}
                        className={`w-full flex items-start justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer outline-none ${
                          isSelected
                            ? "bg-[#16275d]/8 text-[#16275d]"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs truncate ${
                              isSelected ? "font-bold" : "font-semibold"
                            }`}
                          >
                            {r}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {ROLE_DESCRIPTIONS[r]}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#16275d] shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selector de Género estilizado */}
            <div className="relative" ref={generoDropdownRef}>
              <label className="block font-semibold text-slate-700 mb-1">
                Género
              </label>
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === "genero" ? null : "genero"
                  )
                }
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "genero"}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer outline-none ${
                  openDropdown === "genero"
                    ? "border-[#16275d] bg-white text-[#16275d]"
                    : "border-slate-200 bg-slate-50/70 hover:bg-slate-50 text-slate-800"
                }`}
              >
                <span className="truncate">{selectedGenderLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                    openDropdown === "genero"
                      ? "rotate-180 text-[#16275d]"
                      : ""
                  }`}
                />
              </button>

              {openDropdown === "genero" && (
                <div
                  role="listbox"
                  aria-label="Seleccionar género"
                  className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-full sm:w-44 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 space-y-0.5"
                >
                  {GENDER_OPTIONS.map((item) => {
                    const isSelected = formData.genero === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setFormData((p) => ({ ...p, genero: item.value }));
                          setOpenDropdown(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer outline-none ${
                          isSelected
                            ? "bg-[#16275d]/8 text-[#16275d] font-bold"
                            : "text-slate-700 hover:bg-slate-50 font-medium"
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#16275d] shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.activo}
              onChange={(e) =>
                setFormData((p) => ({ ...p, activo: e.target.checked }))
              }
              className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer"
            />
            <span className="font-medium text-slate-700">
              Usuario habilitado para ingresar
            </span>
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white font-semibold transition-colors cursor-pointer outline-none disabled:opacity-50"
            >
              {submitting ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}