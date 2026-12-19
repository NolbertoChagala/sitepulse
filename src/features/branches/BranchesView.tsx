'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Search,
  ExternalLink,
  Pencil,
  X,
  Loader2,
  Building2,
  FileText,
} from 'lucide-react';
import type { Branch, BranchFormValues } from './branch.types';
import { createBranch, listBranches, updateBranch } from './branch.service';

const EMPTY_FORM: BranchFormValues = {
  cr_code: '',
  name: '',
  client: 'BBVA',
  city: 'CANCÚN',
  maps_url: '',
  access_notes: '',
};

export function BranchesView() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [form, setForm] = useState<BranchFormValues>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

   useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const data = await listBranches();
        if (isMounted) {
          setBranches(data);
          setErrorMsg(null);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Error al cargar datos.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, []);


  const filteredBranches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter(
      (b) =>
        b.cr_code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.client.toLowerCase().includes(q)
    );
  }, [branches, query]);

  const openCreateModal = () => {
    setEditingBranch(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (branch: Branch) => {
    setEditingBranch(branch);
    setForm({
      cr_code: branch.cr_code,
      name: branch.name,
      client: branch.client,
      city: branch.city,
      maps_url: branch.maps_url,
      access_notes: branch.access_notes ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      if (editingBranch) {
        const updated = await updateBranch(editingBranch.id, form);
        setBranches((prev) =>
          prev
            .map((b) => (b.id === updated.id ? updated : b))
            .sort((a, b) => a.cr_code.localeCompare(b.cr_code))
        );
      } else {
        const created = await createBranch(form);
        setBranches((prev) =>
          [...prev, created].sort((a, b) => a.cr_code.localeCompare(b.cr_code))
        );
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Directorio de Sucursales (CR)
          </h1>
          <p className="text-xs text-zinc-400">
            Ubicaciones exactas en Google Maps y notas de acceso en sitio
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Nueva sucursal
        </button>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por CR, sucursal, cliente o ciudad..."
          className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
        />
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Listado */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-zinc-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Cargando sucursales...
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-2">
          <MapPin className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">
            {query ? 'Sin resultados para tu búsqueda' : 'Aún no hay sucursales registradas'}
          </p>
          <p className="text-xs text-zinc-500">
            {query
              ? 'Intenta con otro código CR o ciudad.'
              : 'Agrega tu primera sucursal con su link exacto de Google Maps.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredBranches.map((branch) => (
            <div
              key={branch.id}
              className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 flex flex-col justify-between gap-3 hover:border-zinc-700 transition"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-bold text-emerald-400">
                      CR {branch.cr_code}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                      <Building2 className="w-3 h-3" />
                      {branch.client}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(branch)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
                    title="Editar sucursal"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-white leading-snug">
                    {branch.name}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">{branch.city}</p>
                </div>

                {branch.access_notes && (
                  <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-2.5 flex items-start gap-2">
                    <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {branch.access_notes}
                    </p>
                  </div>
                )}
              </div>

              <a
                href={branch.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-emerald-600/20 border border-zinc-700 hover:border-emerald-500/40 py-2.5 text-xs font-semibold text-zinc-100 hover:text-emerald-300 transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                Abrir en Google Maps
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear / Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                {editingBranch ? `Editar CR ${editingBranch.cr_code}` : 'Nueva sucursal'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-400">
                    Código CR *
                  </label>
                  <input
                    required
                    value={form.cr_code}
                    onChange={(e) => setForm({ ...form, cr_code: e.target.value })}
                    placeholder="1840"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-400">
                    Cliente
                  </label>
                  <input
                    value={form.client}
                    onChange={(e) => setForm({ ...form, client: e.target.value })}
                    placeholder="BBVA"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">
                  Nombre de la sucursal *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="EMPRESAS Y GOBIERNO PLAYA DEL CARMEN"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white uppercase focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">
                  Ciudad / Zona
                </label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="PLAYA DEL CARMEN"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white uppercase focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">
                  Enlace de Google Maps *
                </label>
                <input
                  required
                  type="url"
                  value={form.maps_url}
                  onChange={(e) => setForm({ ...form, maps_url: e.target.value })}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">
                  Notas de acceso (opcional)
                </label>
                <textarea
                  rows={2}
                  value={form.access_notes}
                  onChange={(e) =>
                    setForm({ ...form, access_notes: e.target.value })
                  }
                  placeholder="Ej. Requiere correo previo en recepción o acceso por caseta lateral"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {formError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-400">
                  {formError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 py-2.5 text-sm font-medium text-zinc-300 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 py-2.5 text-sm font-semibold text-white transition"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    'Guardar'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
