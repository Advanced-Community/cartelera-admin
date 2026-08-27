"use client";

import { useState, useEffect, useCallback } from "react";
import { Save, Loader2, LayoutGrid, RefreshCw, Gauge } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { API_BASE_URL } from "@/lib/api-config";

const currentMonth = new Date().toISOString().slice(0, 7);

const MAQUINAS = [
  { id: 1, nombre: "LAMINEX" },
  { id: 2, nombre: "VARICOTER" },
  { id: 3, nombre: "COMEXI" },
  { id: 4, nombre: "KAMPF" },
  { id: 5, nombre: "TITAN" },
];

const MOTIVOS_LAMINACION = [
  "PREPARACION", "PRODUCCION", "IMPRESIÓN", "ADHESIVO", "LOGISTICA",
  "MANTENIMIENTO", "CAMBIOS MANUALES", "CALIDAD", "PRUEBAS", "PLANIFCACION",
  "PROVEEDOR", "FALLAS ELECTRICA", "LIMPIEZA", "FALTA DE INSUMOS",
  "FALTA DE PERSONAL", "RECURSOS HUMANOS",
];

const MOTIVOS_CORTE = [
  "PREPARACION", "PRODUCCION", "IMPRESIÓN", "ADHESIVO", "LAMINACION",
  "LOGISTICA", "FALLA DEL SISTEMA BANDA", "CALIDAD", "PRUEBAS", "PLANIFCACION",
  "FALLA ELECTRICA", "MANTENIMIENTO", "PROVEEDOR", "FALTA DE INSUMOS",
  "LIMPIEZA", "FALTA DE PERSONAL", "RECURSOS HUMANOS",
];

function isLam(id: number) { return id === 1 || id === 2; }

interface KpiFields {
  trabajos_count: string;
  total_metros: string;
  total_kg: string;
  total_paradas_h: string;
  tiempo_efectivo_h: string;
  total_tiempo_h: string;
  vel_teorica_avg: string;
  vel_real_avg: string;
  desperdicio_kg: string;
  desperdicio_ml: string;
  efectividad_avg: string;
}

const emptyKpi: KpiFields = {
  trabajos_count: "", total_metros: "", total_kg: "", total_paradas_h: "",
  tiempo_efectivo_h: "", total_tiempo_h: "", vel_teorica_avg: "", vel_real_avg: "",
  desperdicio_kg: "", desperdicio_ml: "", efectividad_avg: "",
};

export function MorrocelTotalesForm() {
  const [maquinaId, setMaquinaId] = useState(1);
  const [mes, setMes] = useState(currentMonth);
  const [paradas, setParadas] = useState<Record<string, string>>({});
  const [kpi, setKpi] = useState<KpiFields>(emptyKpi);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const motivos = isLam(maquinaId) ? MOTIVOS_LAMINACION : MOTIVOS_CORTE;
  const maquinaNombre = MAQUINAS.find((m) => m.id === maquinaId)?.nombre || "";

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("curex_token");
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/totales?mes=${mes}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!json.success) throw new Error("Error al cargar");

      // Paradas existentes para esta máquina
      const existentes: Record<string, number> = {};
      for (const row of (json.data.paradas || []) as { maquina_id: number; motivo: string; total_horas: number }[]) {
        if (row.maquina_id === maquinaId) existentes[row.motivo] = row.total_horas;
      }
      const initP: Record<string, string> = {};
      for (const m of motivos) initP[m] = String(existentes[m] ?? "");
      setParadas(initP);

      // KPIs existentes
      const resumen = (json.data.resumen || []) as { maquina_id: number;[key: string]: any }[];
      const manual = resumen.find((r) => r.maquina_id === maquinaId);
      if (manual) {
        setKpi({
          trabajos_count: String(manual.trabajos_count ?? ""),
          total_metros: String(manual.total_metros ?? ""),
          total_kg: String(manual.total_kg ?? ""),
          total_paradas_h: String(manual.total_paradas_h ?? ""),
          tiempo_efectivo_h: String(manual.tiempo_efectivo_h ?? ""),
          total_tiempo_h: String(manual.total_tiempo_h ?? ""),
          vel_teorica_avg: String(manual.vel_teorica_avg ?? ""),
          vel_real_avg: String(manual.vel_real_avg ?? ""),
          desperdicio_kg: String(manual.desperdicio_kg ?? ""),
          desperdicio_ml: String(manual.desperdicio_ml ?? ""),
          efectividad_avg: String(manual.efectividad_avg ?? ""),
        });
      } else {
        setKpi(emptyKpi);
      }
    } catch {
      setParadas(Object.fromEntries(motivos.map((m) => [m, ""])));
      setKpi(emptyKpi);
    } finally {
      setLoading(false);
    }
  }, [maquinaId, mes, motivos]);

  useEffect(() => { loadData(); }, [loadData]);

  function handleVal(motivo: string, v: string) {
    setParadas((p) => ({ ...p, [motivo]: v }));
  }
  function handleKpi(key: keyof KpiFields, v: string) {
    setKpi((p) => ({ ...p, [key]: v }));
  }

  async function handleSave() {
    setSaving(true);
    const toastId = toast.loading(`Guardando totales ${maquinaNombre} — ${mes}...`);
    try {
      const paradasPayload: Record<string, number> = {};
      for (const m of motivos) {
        const n = parseFloat(paradas[m] || "0");
        if (!isNaN(n) && n > 0) paradasPayload[m] = n;
      }
      const kpiPayload: Record<string, number | undefined> = {};
      for (const [k, v] of Object.entries(kpi)) {
        const n = parseFloat(v);
        kpiPayload[k] = isNaN(n) ? undefined : n;
      }
      const token = localStorage.getItem("curex_token");
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/totales`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ maquina_id: maquinaId, mes, paradas: paradasPayload, ...kpiPayload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Error");
      toast.success(`Totales de ${maquinaNombre} — ${mes} guardados`, { id: toastId });
      loadData();
    } catch (e: any) {
      toast.error(e.message || "Error al guardar", { id: toastId });
    } finally {
      setSaving(false);
    }
  }

  const totalParadasH = Object.values(paradas).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const velReal = parseFloat(kpi.vel_real_avg) || 0;
  const velTeo = parseFloat(kpi.vel_teorica_avg) || 0;
  const eficiencia = velTeo > 0 ? Math.round((velReal / velTeo) * 100) : 0;

  const KPI_FIELDS: { key: keyof KpiFields; label: string; unit?: string; half?: boolean }[] = [
    { key: "trabajos_count", label: "Trabajos Totales" },
    { key: "total_metros", label: "Metros Producidos", unit: "m" },
    { key: "total_kg", label: "Kg Producidos", unit: "kg" },
    { key: "tiempo_efectivo_h", label: "Tiempo Efectivo", unit: "h" },
    { key: "total_paradas_h", label: "Total Paradas", unit: "h" },
    { key: "total_tiempo_h", label: "Total Tiempo", unit: "h" },
    { key: "vel_teorica_avg", label: "Vel Teórica", unit: "m/min" },
    { key: "vel_real_avg", label: "Vel Real", unit: "m/min" },
    { key: "desperdicio_kg", label: "Desperdicio", unit: "kg" },
    { key: "desperdicio_ml", label: "Desperdicio ML", unit: "ml" },
    { key: "efectividad_avg", label: "Efectividad", unit: "%" },
  ];

  return (
    <div className="space-y-5">
      {/* Selectores */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Máquina</span>
          <Select value={String(maquinaId)} onValueChange={(v) => setMaquinaId(Number(v))}>
            <SelectTrigger className="w-40 bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-xs font-bold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MAQUINAS.map((m) => (
                <SelectItem key={m.id} value={String(m.id)}>{m.nombre}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Mes</span>
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)}
            className="flex h-9 w-40 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-3 text-xs font-bold" />
        </div>
        <Button variant="outline" size="sm" onClick={loadData} disabled={loading}
          className="text-[10px] font-bold uppercase tracking-widest">
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Recargar
        </Button>
      </div>

      {/* KPIs Agregados */}
      <Card className="p-4 bg-zinc-100/60 dark:bg-zinc-900/40 border-zinc-200/60 dark:border-zinc-800">
        <div className="flex items-center gap-2 mb-4">
          <Gauge size={14} className="text-brand" />
          <span className="text-xs font-black uppercase tracking-widest text-brand">
            KPIs del Mes
          </span>
          {eficiencia > 0 && (
            <span className="ml-auto text-[10px] font-bold tabular-nums text-muted-foreground">
              Eficiencia: <span className="text-foreground">{eficiencia}%</span>
            </span>
          )}
        </div>
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-xs py-6 justify-center">
            <Loader2 size={14} className="animate-spin" /> Cargando...
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-3">
            {KPI_FIELDS.map(({ key, label, unit }) => (
              <div key={key} className="space-y-0.5">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground leading-tight block">
                  {label}{unit ? ` (${unit})` : ""}
                </label>
                <input type="number" step="any" min="0" placeholder="0"
                  value={kpi[key]}
                  onChange={(e) => handleKpi(key, e.target.value)}
                  className="flex h-8 w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs font-mono tabular-nums" />
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Grid de paradas */}
      <Card className="p-4 bg-zinc-100/60 dark:bg-zinc-900/40 border-zinc-200/60 dark:border-zinc-800">
        <div className="flex items-center gap-2 mb-4">
          <LayoutGrid size={14} className="text-brand" />
          <span className="text-xs font-black uppercase tracking-widest text-brand">
            Paradas Mensuales por Motivo (horas)
          </span>
          <span className="ml-auto text-[10px] font-bold tabular-nums text-muted-foreground">
            Total: <span className="text-foreground">{totalParadasH.toFixed(2)} h</span>
          </span>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-xs py-8 justify-center">
            <Loader2 size={14} className="animate-spin" /> Cargando paradas...
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
            {motivos.map((motivo) => (
              <div key={motivo} className="space-y-0.5">
                <label className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground leading-tight block truncate" title={motivo}>
                  {motivo}
                </label>
                <input type="number" step="0.01" min="0" placeholder="0"
                  value={paradas[motivo] ?? ""}
                  onChange={(e) => handleVal(motivo, e.target.value)}
                  className="flex h-8 w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs font-mono tabular-nums" />
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-end mt-4 pt-3 border-t border-zinc-200/50 dark:border-zinc-800/50">
          <Button size="sm" onClick={handleSave} disabled={saving || loading}
            className="bg-brand hover:bg-brand/90 text-white text-[10px] font-black uppercase tracking-widest px-6">
            {saving ? <Loader2 size={12} className="animate-spin mr-1" /> : <Save size={12} className="mr-1" />}
            Guardar Totales
          </Button>
        </div>
      </Card>
    </div>
  );
}
