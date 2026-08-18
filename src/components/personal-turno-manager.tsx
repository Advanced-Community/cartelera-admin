"use client";

import { useState, useEffect } from "react";
import {
  Users, Plus, X, Edit2, Trash2, Loader2, Calendar, UserRound, Tag, Clock, Wrench
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/api-config";
import { useAuth } from "@/components/auth-provider";

interface PersonalTurno {
  id: number;
  empresa_id: number;
  maquina_id: number | null;
  maquina_nombre?: string | null;
  nombre: string;
  cargo: string | null;
  turno_id: number | null;
  turno?: string | null;
  fecha: string;
  activo: boolean;
}

interface Turno {
  id: number;
  nombre: string;
}

interface Maquina {
  id: number;
  nombre: string;
}

export function PersonalTurnoManager() {
  const { canEdit, user } = useAuth();
  const [items, setItems] = useState<PersonalTurno[]>([]);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filtroFecha, setFiltroFecha] = useState<string>(new Date().toISOString().split('T')[0]);

  const [formData, setFormData] = useState({
    nombre: "",
    cargo: "",
    turno_id: "",
    maquina_id: "",
    fecha: new Date().toISOString().split('T')[0]
  });

  const empresaId = user?.empresa_id ?? 2;

  const fetchItems = async () => {
    try {
      const token = localStorage.getItem("curex_token");
      const url = `${API_BASE_URL}/personal-turno?empresa_id=${empresaId}${filtroFecha ? `&fecha=${filtroFecha}` : ""}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setItems(data.success ? data.data : []);
    } catch {
      toast.error("Error al cargar el personal de turno");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalogs = async () => {
    try {
      const token = localStorage.getItem("curex_token");
      const [turnosRes, maquinasRes] = await Promise.all([
        fetch(`${API_BASE_URL}/personal-turno/turnos`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/public/maquinas?empresa_id=${empresaId}`)
      ]);
      const turnosData = await turnosRes.json();
      const maquinasData = await maquinasRes.json();
      if (turnosData.success) setTurnos(turnosData.data);
      if (maquinasData.success) setMaquinas(maquinasData.data);
    } catch {
      console.error("Error al cargar catálogos de personal");
    }
  };

  useEffect(() => {
    fetchItems();
  }, [filtroFecha, empresaId]);

  useEffect(() => {
    fetchCatalogs();
  }, [empresaId]);

  const resetForm = () => {
    setFormData({
      nombre: "",
      cargo: "",
      turno_id: "",
      maquina_id: "",
      fecha: new Date().toISOString().split('T')[0]
    });
    setEditingId(null);
    setIsAdding(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim()) return toast.error("El nombre es obligatorio");

    try {
      const payload = {
        ...formData,
        turno_id: formData.turno_id ? Number(formData.turno_id) : null,
        maquina_id: formData.maquina_id ? Number(formData.maquina_id) : null,
        empresa_id: empresaId,
        activo: true
      };

      const url = editingId
        ? `${API_BASE_URL}/personal-turno/${editingId}`
        : `${API_BASE_URL}/personal-turno`;

      const token = localStorage.getItem("curex_token");
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(editingId ? "Registro actualizado" : "Personal registrado");
        resetForm();
        fetchItems();
      } else {
        const data = await res.json();
        toast.error(data.error?.message || "Error en la operación");
      }
    } catch {
      toast.error("Error en la operación");
    }
  };

  const handleEdit = (item: PersonalTurno) => {
    setFormData({
      nombre: item.nombre,
      cargo: item.cargo || "",
      turno_id: item.turno_id ? String(item.turno_id) : "",
      maquina_id: item.maquina_id ? String(item.maquina_id) : "",
      fecha: (item.fecha || "").split('T')[0]
    });
    setEditingId(item.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Eliminar este registro de personal?")) return;
    try {
      const token = localStorage.getItem("curex_token");
      const res = await fetch(`${API_BASE_URL}/personal-turno/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success("Registro eliminado");
        fetchItems();
      }
    } catch {
      toast.error("Error al eliminar");
    }
  };

  const turnoNombre = (id: number | null) => turnos.find(t => t.id === id)?.nombre || (items.find(i => i.turno_id === id)?.turno) || null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <Users size={12} />
            MÓDULO // PERSONAL DE TURNO
          </div>
          <h1 className="text-base font-black tracking-widest text-foreground uppercase mt-1">
            PERSONAL DE TURNO
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
            Personal asignado por turno y fecha — {user?.empresa || ""}
          </p>
        </div>

        {canEdit && (
          <Button
            onClick={() => { resetForm(); setIsAdding(!isAdding); }}
            className="bg-brand hover:bg-brand/90 text-white font-black text-xs uppercase tracking-widest h-10"
          >
            {isAdding ? <X size={14} className="mr-2" /> : <Plus size={14} className="mr-2" />}
            {isAdding ? "CANCELAR" : "NUEVO REGISTRO"}
          </Button>
        )}
      </header>

      <div className="flex items-center gap-3">
        <div className="relative">
          <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="date"
            value={filtroFecha}
            onChange={(e) => setFiltroFecha(e.target.value)}
            className="h-10 text-xs pl-9 w-48"
          />
        </div>
        <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
          {items.length} registro(s)
        </span>
      </div>

      {canEdit && isAdding && (
        <Card className="border-zinc-200/5 dark:border-white/[0.04] p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Nombre *</label>
                <div className="relative">
                  <UserRound size={14} className="absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    required
                    placeholder="Nombre del personal"
                    className="h-10 text-xs pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Cargo</label>
                <div className="relative">
                  <Tag size={14} className="absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    value={formData.cargo}
                    onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                    placeholder="Ej. Supervisor"
                    className="h-10 text-xs pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Turno</label>
                <div className="relative">
                  <Clock size={14} className="absolute left-3 top-3 text-muted-foreground" />
                  <select
                    value={formData.turno_id}
                    onChange={(e) => setFormData({ ...formData, turno_id: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-4 py-2 text-xs ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring appearance-none"
                  >
                    <option value="">Sin turno</option>
                    {turnos.map(t => (
                      <option key={t.id} value={t.id}>Turno {t.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Máquina</label>
                <div className="relative">
                  <Wrench size={14} className="absolute left-3 top-3 text-muted-foreground" />
                  <select
                    value={formData.maquina_id}
                    onChange={(e) => setFormData({ ...formData, maquina_id: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-4 py-2 text-xs ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring appearance-none"
                  >
                    <option value="">Sin máquina</option>
                    {maquinas.map(m => (
                      <option key={m.id} value={m.id}>{m.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Fecha</label>
              <Input
                type="date"
                value={formData.fecha}
                onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                className="h-10 text-xs w-48"
              />
            </div>

            <Button type="submit" className="bg-brand hover:bg-brand/90 text-white font-black text-xs uppercase tracking-widest h-10">
              <Plus size={14} className="mr-2" />
              {editingId ? "GUARDAR CAMBIOS" : "REGISTRAR"}
            </Button>
          </form>
        </Card>
      )}

      <Card className="border-zinc-200/5 dark:border-white/[0.04]">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-center text-xs text-muted-foreground font-bold py-12 uppercase tracking-widest">
            No hay personal registrado para esta fecha
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-3">Nombre</th>
                  <th className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-3">Cargo</th>
                  <th className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-3">Turno</th>
                  <th className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-3">Máquina</th>
                  <th className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-3">Fecha</th>
                  {canEdit && <th className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-4 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 text-xs font-black text-foreground uppercase tracking-tight">{item.nombre}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-semibold">{item.cargo || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="text-[9px] font-black uppercase tracking-widest text-brand bg-brand/10 px-2 py-0.5 rounded">
                        {turnoNombre(item.turno_id) ? `Turno ${turnoNombre(item.turno_id)}` : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-semibold">{item.maquina_nombre || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-semibold">{(item.fecha || "").split('T')[0]}</td>
                    {canEdit && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEdit(item)}
                            className="p-2 rounded-lg text-muted-foreground hover:text-brand hover:bg-brand/10 transition-all"
                            title="Editar"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all"
                            title="Eliminar"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
