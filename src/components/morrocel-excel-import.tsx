"use client";

import { useState, useRef, useEffect } from "react";
import {
  FileSpreadsheet, UploadCloud, Eye, CheckCircle2, Loader2,
  AlertTriangle, Search, RefreshCw, Table2, Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { API_BASE_URL } from "@/lib/api-config";

interface PreviewRow {
  fecha: string;
  maquina: string;
  proceso: string;
  pedido: string;
  op: string;
  producto: string;
  cliente: string;
  metros: number;
  kg: number;
  vel_real: number;
  paradas: number;
}

interface PreviewData {
  total: number;
  conteo: { laminacion: number; corte: number };
  errores: { fila: number; razon: string }[];
  preview: PreviewRow[];
  metas: { LAMINACION: Record<string, number>; CORTE: Record<string, number> };
  por_maquina: Record<string, number>;
}

interface ImportResult {
  total: number;
  insertados: number;
  actualizados: number;
  errores: { fila: number; razon: string }[];
  conteo: { laminacion: number; corte: number };
  por_maquina: Record<string, number>;
  resumen: { maquina_id: number; mes: string; total_metros: number; total_kg: number; vel_real_avg: number; trabajos_count: number }[];
}

interface TrabajoRow {
  id: number;
  maquina_nombre: string;
  proceso: string;
  fecha: string;
  pedido: string;
  op: string;
  compania: string;
  cliente: string;
  producto: string;
  metros_producidos: number;
  kg_producidos: number;
  total_paradas_h: number;
  tiempo_efectivo_h: number;
  velocidad_real: number;
  velocidad_teorica: number;
  efectividad_pct: number;
}

interface Maquina { id: number; nombre: string; }

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined ? "-" : Number(n).toLocaleString("es-ES", { maximumFractionDigits: 2 });

export function MorrocelExcelImport() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [fileObj, setFileObj] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [showList, setShowList] = useState(false);

  const [trabajos, setTrabajos] = useState<TrabajoRow[]>([]);
  const [meses, setMeses] = useState<string[]>([]);
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [filtroMes, setFiltroMes] = useState("");
  const [filtroMaquina, setFiltroMaquina] = useState("");
  const [loadingList, setLoadingList] = useState(false);

  const token = () => localStorage.getItem("curex_token") || "";

  useEffect(() => {
    fetch(`${API_BASE_URL}/morrocel/trabajos/meses`, { headers: { Authorization: `Bearer ${token()}` } })
      .then((r) => r.json())
      .then((j) => { if (j.success) setMeses(j.data); })
      .catch(() => {});
    fetch(`${API_BASE_URL}/morrocel/trabajos/maquinas`, { headers: { Authorization: `Bearer ${token()}` } })
      .then((r) => r.json())
      .then((j) => { if (j.success) setMaquinas(j.data); })
      .catch(() => {});
  }, []);

  const loadTrabajos = async (mes?: string, maq?: string) => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (mes) params.set("mes", mes);
      if (maq) params.set("maquina_id", maq);
      params.set("limit", "100");
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const j = await res.json();
      if (j.success) setTrabajos(j.data);
    } catch {
      toast.error("No se pudieron cargar los trabajos.");
    } finally {
      setLoadingList(false);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFileObj(f);
    setFileName(f ? f.name : "");
    setPreview(null);
    setResult(null);
  };

  const runPreview = async () => {
    if (!fileObj) return toast.error("Seleccioná un archivo Excel primero.");
    setPreviewing(true);
    setResult(null);
    const fd = new FormData();
    fd.append("file", fileObj);
    try {
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/import?preview=true`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}` },
        body: fd,
      });
      const j = await res.json();
      if (j.success) setPreview(j.data);
      else toast.error(j.error?.message || "Error al previsualizar.");
    } catch {
      toast.error("Error de conexión con la API.");
    } finally {
      setPreviewing(false);
    }
  };

  const runImport = async () => {
    if (!fileObj) return;
    setImporting(true);
    const fd = new FormData();
    fd.append("file", fileObj);
    try {
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/import`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}` },
        body: fd,
      });
      const j = await res.json();
      if (j.success) {
        setResult(j.data);
        toast.success(`Importación completada: ${j.data.insertados} insertados, ${j.data.actualizados} actualizados.`);
        if (filtroMes) loadTrabajos(filtroMes, filtroMaquina);
      } else {
        toast.error(j.error?.message || "Error al importar.");
      }
    } catch {
      toast.error("Error de conexión con la API.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Carga del archivo ── */}
      <Card className="p-6 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30">
        <div className="flex flex-col md:flex-row gap-4 md:items-end justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand mb-2">
              <FileSpreadsheet size={12} /> ARCHIVO DE PRODUCCIÓN MORROCEL
            </div>
            <Input
              ref={fileRef}
              type="file"
              accept=".xlsm,.xlsx,.xls"
              onChange={handleFile}
              className="file:mr-4 file:rounded-md file:border-0 file:bg-brand/10 file:px-4 file:py-2 file:text-xs file:font-black file:tracking-wider file:text-brand hover:file:bg-brand/20"
            />
            {fileName && (
              <p className="text-[10px] text-muted-foreground font-semibold mt-2 uppercase tracking-wider">
                {fileName}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={runPreview} disabled={previewing || !fileObj}>
              {previewing ? <Loader2 size={14} className="animate-spin mr-2" /> : <Eye size={14} className="mr-2" />}
              Previsualizar
            </Button>
            <Button size="sm" onClick={runImport} disabled={importing || !fileObj}>
              {importing ? <Loader2 size={14} className="animate-spin mr-2" /> : <UploadCloud size={14} className="mr-2" />}
              Importar
            </Button>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground mt-3 font-semibold uppercase tracking-wider leading-relaxed">
          Se leen las hojas LAMINACION y CORTE del archivo &quot;KPI MACROS PROD. MCL&quot;. La importación actualiza los registros existentes
          (máquina + fecha + pedido + OP) y recalcula los resúmenes mensuales.
        </p>
      </Card>

      {/* ── Resultado de la previsualización ── */}
      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card className="p-6 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30">
              <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand mb-4">
                <Eye size={12} /> PREVISUALIZACIÓN
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <Stat label="TOTAL TRABAJOS" value={String(preview.total)} />
                <Stat label="LAMINACION" value={String(preview.conteo.laminacion)} />
                <Stat label="CORTE" value={String(preview.conteo.corte)} />
                <Stat label="ERRORES" value={String(preview.errores.length)} tone={preview.errores.length ? "warn" : "ok"} />
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {Object.entries(preview.por_maquina).map(([m, c]) => (
                  <span key={m} className="rounded-md bg-brand/10 border border-brand/20 px-3 py-1 text-[10px] font-black tracking-wider text-brand uppercase">
                    {m}: {c}
                  </span>
                ))}
              </div>
              <PreviewTable rows={preview.preview} />
              {preview.errores.length > 0 && (
                <div className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-2 text-[10px] font-black text-amber-400 uppercase tracking-wider mb-1">
                    <AlertTriangle size={12} /> Errores detectados
                  </div>
                  {preview.errores.slice(0, 10).map((e, i) => (
                    <p key={i} className="text-[10px] text-amber-300/80 font-semibold">
                      Fila {e.fila}: {e.razon}
                    </p>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Resultado de la importación ── */}
      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card className="p-6 border border-emerald-500/20 bg-emerald-500/5">
              <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-emerald-400 mb-4">
                <CheckCircle2 size={12} /> IMPORTACIÓN COMPLETADA
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Stat label="TOTAL" value={String(result.total)} />
                <Stat label="INSERTADOS" value={String(result.insertados)} />
                <Stat label="ACTUALIZADOS" value={String(result.actualizados)} />
                <Stat label="ERRORES" value={String(result.errores.length)} tone={result.errores.length ? "warn" : "ok"} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {result.resumen.slice(0, 12).map((r, i) => (
                  <span key={i} className="rounded-md bg-zinc-900/50 border border-white/10 px-3 py-1 text-[10px] font-bold tracking-wider uppercase text-muted-foreground">
                    M{String(r.maquina_id)} {r.mes} — {fmt(r.total_metros)}m · {fmt(r.total_kg)}kg
                  </span>
                ))}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Listado de trabajos importados ── */}
      <Card className="p-6 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <Table2 size={12} /> TRABAJOS IMPORTADOS
          </div>
          <div className="flex gap-2 items-center">
            <div className="relative">
              <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <select
                value={filtroMes}
                onChange={(e) => { setFiltroMes(e.target.value); setShowList(true); loadTrabajos(e.target.value, filtroMaquina); }}
                className="h-8 pl-7 pr-3 rounded-md border border-input bg-background text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                <option value="">TODOS LOS MESES</option>
                {meses.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="relative">
              <Filter size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <select
                value={filtroMaquina}
                onChange={(e) => { setFiltroMaquina(e.target.value); setShowList(true); loadTrabajos(filtroMes, e.target.value); }}
                className="h-8 pl-7 pr-3 rounded-md border border-input bg-background text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                <option value="">TODAS LAS MÁQUINAS</option>
                {maquinas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
              </select>
            </div>
            <Button variant="outline" size="sm" onClick={() => { setShowList(true); loadTrabajos(filtroMes, filtroMaquina); }}>
              {loadingList ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
            </Button>
          </div>
        </div>

        {showList && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/5 text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Máquina</th>
                  <th className="py-2 pr-3">Pedido</th>
                  <th className="py-2 pr-3">OP</th>
                  <th className="py-2 pr-3">Producto</th>
                  <th className="py-2 pr-3 text-right">Metros</th>
                  <th className="py-2 pr-3 text-right">Kg</th>
                  <th className="py-2 pr-3 text-right">Vel Real</th>
                  <th className="py-2 pr-3 text-right">Paradas h</th>
                  <th className="py-2 pr-3 text-right">Efectividad</th>
                </tr>
              </thead>
              <tbody>
                {trabajos.map((t) => (
                  <tr key={t.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="py-2 pr-3 font-mono text-[10px] text-muted-foreground">{t.fecha}</td>
                    <td className="py-2 pr-3 font-black tracking-wider">{t.maquina_nombre}</td>
                    <td className="py-2 pr-3 font-mono text-[10px]">{t.pedido}</td>
                    <td className="py-2 pr-3 font-mono text-[10px] text-muted-foreground">{t.op}</td>
                    <td className="py-2 pr-3 max-w-[220px] truncate text-muted-foreground">{t.producto}</td>
                    <td className="py-2 pr-3 text-right font-mono">{fmt(t.metros_producidos)}</td>
                    <td className="py-2 pr-3 text-right font-mono">{fmt(t.kg_producidos)}</td>
                    <td className="py-2 pr-3 text-right font-mono">{fmt(t.velocidad_real)}</td>
                    <td className="py-2 pr-3 text-right font-mono">{fmt(t.total_paradas_h)}</td>
                    <td className="py-2 pr-3 text-right font-mono">{fmt(t.efectividad_pct)}%</td>
                  </tr>
                ))}
                {trabajos.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-6 text-center text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                      Sin trabajos para los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "ok" | "warn" }) {
  return (
    <div className="rounded-md border border-white/10 bg-zinc-900/40 p-3">
      <div className="text-[8px] font-black uppercase tracking-[0.25em] text-muted-foreground mb-1">{label}</div>
      <div className={cn(
        "text-lg font-black tracking-wider",
        tone === "warn" ? "text-amber-400" : tone === "ok" ? "text-emerald-400" : "text-foreground"
      )}>
        {value}
      </div>
    </div>
  );
}

function PreviewTable({ rows }: { rows: PreviewRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-white/5 text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">
            <th className="py-2 pr-3">Fecha</th>
            <th className="py-2 pr-3">Máquina</th>
            <th className="py-2 pr-3">Proceso</th>
            <th className="py-2 pr-3">Pedido</th>
            <th className="py-2 pr-3">OP</th>
            <th className="py-2 pr-3">Producto</th>
            <th className="py-2 pr-3 text-right">Metros</th>
            <th className="py-2 pr-3 text-right">Kg</th>
            <th className="py-2 pr-3 text-right">Vel Real</th>
            <th className="py-2 pr-3 text-right">Paradas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]">
              <td className="py-2 pr-3 font-mono text-[10px] text-muted-foreground">{r.fecha}</td>
              <td className="py-2 pr-3 font-black tracking-wider">{r.maquina}</td>
              <td className="py-2 pr-3 text-[10px] text-muted-foreground">{r.proceso}</td>
              <td className="py-2 pr-3 font-mono text-[10px]">{r.pedido}</td>
              <td className="py-2 pr-3 font-mono text-[10px] text-muted-foreground">{r.op}</td>
              <td className="py-2 pr-3 max-w-[220px] truncate text-muted-foreground">{r.producto}</td>
              <td className="py-2 pr-3 text-right font-mono">{fmt(r.metros)}</td>
              <td className="py-2 pr-3 text-right font-mono">{fmt(r.kg)}</td>
              <td className="py-2 pr-3 text-right font-mono">{fmt(r.vel_real)}</td>
              <td className="py-2 pr-3 text-right font-mono">{r.paradas}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
