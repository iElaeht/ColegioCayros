"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Pencil,
  Trash2,
  Shield,
  Lock,
  Users,
  CheckSquare,
} from "lucide-react";
import ToastAlert, {
  ToastType,
} from "@/app/syspanel/(protected)/components/ToastAlert";
import UserFilter from "./components/UserFilter";
import UserFormModal, { type UserFormPayload } from "./components/UserFormModal";
import UserDeleteModal from "./components/UserDeleteModal";
import { getRoleTitle, type UsuarioItem } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function UsuariosPage() {
  const router = useRouter();

  const [canManageUsers, setCanManageUsers] = useState<boolean | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [rolFilter, setRolFilter] = useState("TODOS");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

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
  const [editingUser, setEditingUser] = useState<UsuarioItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [userToDelete, setUserToDelete] = useState<UsuarioItem | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = "Usuarios | I.E.P. Cayros";
  }, [canManageUsers]);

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
    try {
      const rawUser =
        sessionStorage.getItem("admin_user") ||
        localStorage.getItem("admin_user");
      if (!rawUser) {
        setCanManageUsers(false);
        return;
      }
      const parsed = JSON.parse(rawUser);
      setCurrentUserId(typeof parsed?.id === "number" ? parsed.id : null);
      setCanManageUsers(parsed?.rol === "ADMIN");
    } catch {
      setCanManageUsers(false);
    }
  }, []);

  const fetchUsuarios = useCallback(
    async (manualRefresh = false) => {
      if (manualRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const res = await fetch(`${API_URL}/api/usuarios?t=${Date.now()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error || "No se pudieron cargar los usuarios.", "error");
          return;
        }
        const lista = Array.isArray(data.usuarios) ? data.usuarios : [];
        setUsuarios(lista);
        const validIds = new Set(lista.map((u: UsuarioItem) => u.id));
        setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
      } catch {
        notify("Error de conexión al cargar usuarios.", "error");
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (canManageUsers) {
      void fetchUsuarios(false);
    } else if (canManageUsers === false) {
      setLoading(false);
    }
  }, [canManageUsers, fetchUsuarios]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return usuarios.filter((u) => {
      if (rolFilter !== "TODOS" && u.rol !== rolFilter) return false;
      if (!q) return true;
      return (
        u.usuario.toLowerCase().includes(q) ||
        (u.nombre || "").toLowerCase().includes(q) ||
        u.rol.toLowerCase().includes(q)
      );
    });
  }, [usuarios, search, rolFilter]);

  const deletableFilteredIds = useMemo(
    () =>
      filteredUsers
        .filter((u) => u.id !== currentUserId)
        .map((u) => u.id),
    [filteredUsers, currentUserId]
  );

  const selectedSet = new Set(selectedIds);
  const allSelectableChecked =
    deletableFilteredIds.length > 0 &&
    deletableFilteredIds.every((id) => selectedSet.has(id));
  const someSelectableChecked =
    deletableFilteredIds.some((id) => selectedSet.has(id)) &&
    !allSelectableChecked;

  const toggleSelectAll = () => {
    if (allSelectableChecked) {
      const removeSet = new Set(deletableFilteredIds);
      setSelectedIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...deletableFilteredIds]))
      );
    }
  };

  const toggleSelectRow = (id: number) => {
    if (id === currentUserId) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setIsFormOpen(true);
  };

  const openEditModal = (user: UsuarioItem) => {
    setEditingUser(user);
    setIsFormOpen(true);
  };

  const handleSaveUser = async (formData: UserFormPayload) => {
    if (submitting) return;

    const cleanUsuario = formData.usuario.trim();
    if (!cleanUsuario) {
      notify("El nombre de usuario es obligatorio.", "warning");
      return;
    }

    if (!editingUser && formData.password.length < 6) {
      notify("La contraseña debe tener al menos 6 caracteres.", "warning");
      return;
    }

    if (editingUser && formData.password && formData.password.length < 6) {
      notify(
        "La nueva contraseña debe tener al menos 6 caracteres.",
        "warning"
      );
      return;
    }

    setSubmitting(true);
    try {
      const url = editingUser
        ? `${API_URL}/api/usuarios/${editingUser.id}`
        : `${API_URL}/api/usuarios`;
      const method = editingUser ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        nombre: formData.nombre.trim() || null,
        usuario: cleanUsuario,
        rol: formData.rol,
        genero: formData.genero,
        activo: formData.activo,
      };

      if (formData.password.trim()) {
        payload.password = formData.password;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "No se pudo guardar el usuario.", "error");
        return;
      }

      if (editingUser && editingUser.id === currentUserId && data.usuario) {
        try {
          sessionStorage.setItem("admin_user", JSON.stringify(data.usuario));
        } catch {}
      }

      notify(
        editingUser
          ? "Usuario actualizado correctamente."
          : "Usuario creado correctamente.",
        "success"
      );
      setIsFormOpen(false);
      await fetchUsuarios(false);
    } catch {
      notify("Error de conexión al guardar el usuario.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user: UsuarioItem) => {
    if (user.id === currentUserId && user.activo) {
      notify("No puedes deshabilitar tu propia sesión activa.", "warning");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/usuarios/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: !user.activo }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "No se pudo cambiar el estado.", "error");
        return;
      }
      setUsuarios((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, activo: !user.activo } : item
        )
      );
      notify(
        !user.activo
          ? `Usuario ${user.usuario} habilitado.`
          : `Usuario ${user.usuario} deshabilitado.`,
        "success"
      );
    } catch {
      notify("Error al actualizar el estado del usuario.", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (deleting) return;

    if (userToDelete) {
      setDeleting(true);
      try {
        const res = await fetch(`${API_URL}/api/usuarios/${userToDelete.id}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error || "No se pudo eliminar el usuario.", "error");
          return;
        }
        notify(`Usuario ${userToDelete.usuario} eliminado.`, "success");
        setUserToDelete(null);
        await fetchUsuarios(false);
      } catch {
        notify("Error de conexión al eliminar el usuario.", "error");
      } finally {
        setDeleting(false);
      }
      return;
    }

    if (isBulkDeleteOpen && selectedIds.length > 0) {
      setDeleting(true);
      try {
        const idsToDelete = selectedIds.filter((id) => id !== currentUserId);
        let eliminados = 0;

        for (const id of idsToDelete) {
          const res = await fetch(`${API_URL}/api/usuarios/${id}`, {
            method: "DELETE",
          });
          if (res.ok) eliminados += 1;
        }

        if (eliminados > 0) {
          notify(
            `${eliminados} ${
              eliminados === 1 ? "usuario eliminado" : "usuarios eliminados"
            }.`,
            "success"
          );
        } else {
          notify("No se pudieron eliminar los usuarios seleccionados.", "error");
        }

        setSelectedIds([]);
        setIsBulkDeleteOpen(false);
        await fetchUsuarios(false);
      } catch {
        notify("Error de conexión al eliminar usuarios.", "error");
      } finally {
        setDeleting(false);
      }
    }
  };

  if (canManageUsers === false) {
    return (
      <div className="w-full space-y-5 sm:space-y-6">
        <ToastAlert
          show={toast.show}
          message={toast.message}
          type={toast.type}
          duration={3500}
          onClose={handleCloseToast}
        />

        <section className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center max-w-md mx-auto space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-[#16275d]">
            Acceso Restringido
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Solo las cuentas con rol de administración pueden gestionar
            usuarios y permisos del sistema.
          </p>
          <button
            type="button"
            onClick={() => router.push("/syspanel/dashboard")}
            className="mt-2 px-4 py-2 rounded-xl bg-[#16275d] hover:bg-[#233a7d] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Volver al inicio
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <ToastAlert
        show={toast.show}
        message={toast.message}
        type={toast.type}
        duration={3500}
        onClose={handleCloseToast}
      />

      {/* Cabecera */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#16275d]/8 border border-[#16275d]/15 text-[#16275d] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#16275d] tracking-tight truncate">
              Usuarios del Sistema
            </h1>
            <p className="text-xs text-slate-500">
              Administra cuentas, roles, estado de acceso y permisos del panel.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {!loading && canManageUsers !== null && (
            <span className="text-xs text-slate-500 shrink-0">
              Total:{" "}
              <strong className="font-bold text-slate-800">
                {filteredUsers.length}
              </strong>
            </span>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold transition-colors cursor-pointer shrink-0 outline-none"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Nuevo Usuario</span>
          </button>
        </div>
      </section>

      {/* Filtro */}
      <UserFilter
        search={search}
        onSearchChange={setSearch}
        rolFilter={rolFilter}
        onRolFilterChange={setRolFilter}
        onClear={() => {
          setSearch("");
          setRolFilter("TODOS");
        }}
        onRefresh={() => fetchUsuarios(true)}
        isRefreshing={isRefreshing}
      />

      {/* Barra de selección masiva */}
      {selectedIds.length > 0 && (
        <section className="bg-[#16275d] text-white rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {selectedIds.length}{" "}
                {selectedIds.length === 1
                  ? "usuario seleccionado"
                  : "usuarios seleccionados"}
              </span>
            </span>

            {deletableFilteredIds.length > selectedIds.length && (
              <button
                type="button"
                onClick={() => setSelectedIds(deletableFilteredIds)}
                className="text-amber-300 hover:text-amber-200 underline font-semibold cursor-pointer"
              >
                Seleccionar los {deletableFilteredIds.length} disponibles
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Deseleccionar
            </button>

            <button
              type="button"
              onClick={() => setIsBulkDeleteOpen(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Eliminar ({selectedIds.length})</span>
            </button>
          </div>
        </section>
      )}

      {/* Tabla */}
      {loading || canManageUsers === null ? (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 bg-slate-100 animate-pulse rounded-xl"
            />
          ))}
        </section>
      ) : filteredUsers.length === 0 ? (
        <section className="p-10 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
          <p className="text-slate-400 text-xs font-medium">
            No hay usuarios para mostrar con los filtros seleccionados.
          </p>
        </section>
      ) : (
        <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead className="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200/80 tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 w-11 text-center">
                    <input
                      type="checkbox"
                      checked={allSelectableChecked}
                      ref={(el) => {
                        if (el) el.indeterminate = someSelectableChecked;
                      }}
                      onChange={toggleSelectAll}
                      disabled={deletableFilteredIds.length === 0}
                      aria-label="Seleccionar usuarios"
                      className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle disabled:opacity-40"
                    />
                  </th>
                  <th className="px-3 py-3.5 w-12 text-center">#</th>
                  <th className="px-5 py-3.5">Usuario</th>
                  <th className="px-5 py-3.5 hidden sm:table-cell">Nombre</th>
                  <th className="px-5 py-3.5">Rol / Título</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-4 py-3.5 w-24 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredUsers.map((user, index) => {
                  const isSelf = user.id === currentUserId;
                  const isChecked = selectedSet.has(user.id);

                  return (
                    <tr
                      key={user.id}
                      className={`transition-colors ${
                        isChecked
                          ? "bg-[#16275d]/[0.04]"
                          : "hover:bg-slate-50/70"
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isSelf}
                          onChange={() => toggleSelectRow(user.id)}
                          aria-label={`Seleccionar usuario ${user.usuario}`}
                          className="w-4 h-4 rounded border-slate-300 text-[#16275d] focus:ring-[#16275d] cursor-pointer align-middle disabled:opacity-30 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="px-3 py-3.5 text-center font-bold text-slate-400 text-xs">
                        {index + 1}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                        {user.usuario}
                      </td>
                      <td
                        className="px-5 py-3.5 text-slate-600 truncate max-w-[200px] hidden sm:table-cell"
                        title={user.nombre || undefined}
                      >
                        {user.nombre || "—"}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#16275d]/8 text-[#16275d] text-[11px] font-semibold">
                          <Shield className="w-3 h-3 shrink-0" />
                          {getRoleTitle(user.rol, user.genero)} ({user.rol})
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(user)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer outline-none ${
                            user.activo
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          {user.activo ? "Activo" : "Inactivo"}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.currentTarget.blur();
                              openEditModal(user);
                            }}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#16275d] hover:bg-blue-50/70 hover:border-blue-200 transition-colors cursor-pointer outline-none"
                            title="Editar usuario"
                            aria-label={`Editar ${user.usuario}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={(e) => {
                              e.currentTarget.blur();
                              setUserToDelete(user);
                            }}
                            className="p-2 rounded-xl border border-rose-200/80 bg-rose-50/40 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer outline-none disabled:opacity-30 disabled:pointer-events-none"
                            title={
                              isSelf
                                ? "No puedes eliminar tu propia cuenta"
                                : "Eliminar usuario"
                            }
                            aria-label={`Eliminar ${user.usuario}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <UserFormModal
        isOpen={isFormOpen}
        editingUser={editingUser}
        submitting={submitting}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSaveUser}
      />

      <UserDeleteModal
        user={userToDelete}
        bulkCount={userToDelete ? 0 : isBulkDeleteOpen ? selectedIds.length : 0}
        deleting={deleting}
        onClose={() => {
          setUserToDelete(null);
          setIsBulkDeleteOpen(false);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}