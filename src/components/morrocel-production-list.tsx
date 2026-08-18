"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Search, RefreshCw, ChevronLeft, ChevronRight,
  Eye, Cpu,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { API_BASE_URL } from "@/lib/api-config";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface TrabajoRow {
  id: number;
  maquina_id: number;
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
  total_tiempo_h: number;
  velocidad_teorica: number;
  velocidad_real: number;
  desperdicio_ml: number;
  efectividad_pct: number;
  observaciones: string;
  paradas: { motivo: string; horas: number }[];
}

interface Maquina { id: number; nombre: string; }

const fmt = (n: number | null | undefined, d = 1) =>
  n === null || n === undefined ? "-" : Number(n).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });

export function MorrocelProductionList() {
  const [trabajos, setTrabajos] = useState<TrabajoRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filtroMaquina, setFiltroMaquina] = useState("");
  const [filtroMes, setFiltroMes] = useState("");
  const [meses, setMeses] = useState<string[]>([]);
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [selectedTrabajo, setSelectedTrabajo] = useState<TrabajoRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const token = () => localStorage.getItem("curex_token") || "";

  const fetchMaquinas = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/maquinas`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const j = await res.json();
      if (j.success) setMaquinas(j.data);
    } catch { /* ignore */ }
  }, []);

  const fetchMeses = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/meses`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const j = await res.json();
      if (j.success) setMeses(j.data);
    } catch { /* ignore */ }
  }, []);

  const fetchTrabajos = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filtroMes) params.set("mes", filtroMes);
      if (filtroMaquina) params.set("maquina_id", filtroMaquina);
      params.set("limit", String(pageSize));
      params.set("offset", String((page - 1) * pageSize));

      const res = await fetch(`${API_BASE_URL}/morrocel/trabajos?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const j = await res.json();
      if (j.success) {
        setTrabajos(j.data);
        setTotal(j.total ?? 0);
      }
    } catch {
      toast.error("Error al cargar trabajos de producción.");
    } finally {
      setLoading(false);
    }
  }, [filtroMes, filtroMaquina, page, pageSize]);

  useEffect(() => { fetchMaquinas(); fetchMeses(); }, [fetchMaquinas, fetchMeses]);
  useEffect(() => { fetchTrabajos(); }, [fetchTrabajos]);
  useEffect(() => { setPage(1); }, [filtroMes, filtroMaquina]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const filteredBySearch = searchTerm
    ? trabajos.filter((t) => {
        const s = searchTerm.toLowerCase();
        return (
          t.pedido.toLowerCase().includes(s) ||
          t.producto.toLowerCase().includes(s) ||
          t.cliente.toLowerCase().includes(s) ||
          t.maquina_nombre.toLowerCase().includes(s) ||
          t.op.toLowerCase().includes(s)
        );
      })
    : trabajos;

  const openDetail = async (trabajo: TrabajoRow) => {
    setSelectedTrabajo(trabajo);
    if (!trabajo.paradas || trabajo.paradas.length === 0) {
      setDetailLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/morrocel/trabajos/${trabajo.id}`, {
          headers: { Authorization: `Bearer ${token()}` },
        });
        const j = await res.json();
        if (j.success) setSelectedTrabajo(j.data);
      } catch { /* ignore */ }
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-end">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
          <Input
            placeholder="Buscar por pedido, producto, cliente o máquina..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-zinc-900/50 border-zinc-800 pl-10 h-11 rounded-xl text-sm"
          />
        </div>
        <div className="relative">
          <select
            value={filtroMaquina}
            onChange={(e) => setFiltroMaquina(e.target.value)}
            className="h-11 pl-3 pr-8 rounded-xl border border-zinc-800 bg-zinc-900/50 text-xs font-black uppercase tracking-widest text-zinc-400"
          >
            <option value="">TODAS LAS MÁQUINAS</option>
            {maquinas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </select>
        </div>
        <div className="relative">
          <select
            value={filtroMes}
            onChange={(e) => setFiltroMes(e.target.value)}
            className="h-11 pl-3 pr-8 rounded-xl border border-zinc-800 bg-zinc-900/50 text-xs font-black uppercase tracking-widest text-zinc-400"
          >
            <option value="">TODOS LOS MESES</option>
            {meses.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <Button
          onClick={fetchTrabajos}
          variant="outline"
          className="h-11 rounded-xl border-zinc-800 hover:bg-zinc-800 text-zinc-400 font-black uppercase tracking-widest text-[10px]"
        >
          <RefreshCw size={14} className={cn("mr-2", loading && "animate-spin")} />
          Actualizar
        </Button>
      </div>

      {/* Table */}
      <div className="bg-muted/10 border border-zinc-800 rounded-2xl overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-zinc-900/80 backdrop-blur-md">
              <TableRow className="border-zinc-800 hover:bg-transparent">
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4">Fecha</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4">Máquina</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4">Proceso</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4">Pedido / OP</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4">Producto</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 text-right">Metros</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 text-right">Kg</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 text-right">Vel Real</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 text-right">Paradas</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 text-right">Efect.</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest py-4 w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={11} className="h-48 text-center">
                    <RefreshCw className="animate-spin text-brand mx-auto mb-2" size={24} />
                    <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Cargando bitácora...</p>
                  </TableCell>
                </TableRow>
              ) : filteredBySearch.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="h-48 text-center text-zinc-600 font-bold uppercase text-[10px] tracking-widest">
                    No se encontraron trabajos de producción
                  </TableCell>
                </TableRow>
              ) : (
                filteredBySearch.map((t) => (
                  <TableRow key={t.id} className="border-zinc-800 hover:bg-zinc-800/20 transition-all group">
                    <TableCell className="py-3">
                      <span className="font-mono text-[11px] text-zinc-400">{t.fecha}</span>
                    </TableCell>
                    <TableCell className="py-3">
                      <span className="font-black text-[11px] tracking-wider uppercase">{t.maquina_nombre}</span>
                    </TableCell>
                    <TableCell className="py-3">
                      <span className={cn(
                        "inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider",
                        t.proceso === "LAMINACION"
                          ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          : "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                      )}>
                        {t.proceso}
                      </span>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex flex-col">
                        <span className="font-mono text-[11px]">{t.pedido}</span>
                        <span className="font-mono text-[10px] text-zinc-500">{t.op}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 max-w-[180px]">
                      <span className="text-[11px] text-zinc-400 truncate block">{t.producto}</span>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className="font-mono text-[11px] font-bold">{fmt(t.metros_producidos)}</span>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className="font-mono text-[11px] text-zinc-400">{fmt(t.kg_producidos)}</span>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className="font-mono text-[11px]">{fmt(t.velocidad_real)}</span>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className="font-mono text-[11px] text-amber-400">{fmt(t.total_paradas_h)}h</span>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <span className={cn(
                        "font-mono text-[11px] font-bold",
                        t.efectividad_pct >= 80 ? "text-emerald-400"
                          : t.efectividad_pct >= 50 ? "text-amber-400"
                          : "text-red-400"
                      )}>
                        {fmt(t.efectividad_pct)}%
                      </span>
                    </TableCell>
                    <TableCell className="py-3">
                      <button
                        onClick={() => openDetail(t)}
                        className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-brand transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Eye size={14} />
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {total > pageSize && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-800">
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              Mostrando {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="h-8 rounded-lg border-zinc-800 text-zinc-400"
              >
                <ChevronLeft size={14} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="h-8 rounded-lg border-zinc-800 text-zinc-400"
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Dialog open={!!selectedTrabajo} onOpenChange={(o) => { if (!o) setSelectedTrabajo(null); }}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-widest">
              <Cpu size={16} />
              Detalle del Trabajo
            </DialogTitle>
          </DialogHeader>

          {selectedTrabajo && (
            <div className="space-y-5">
              {/* Header info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <InfoBlock label="MÁQUINA" value={selectedTrabajo.maquina_nombre} />
                <InfoBlock label="PROCESO" value={selectedTrabajo.proceso} />
                <InfoBlock label="FECHA" value={selectedTrabajo.fecha} />
                <InfoBlock label="PEDIDO" value={selectedTrabajo.pedido} />
                <InfoBlock label="OP" value={selectedTrabajo.op} />
                <InfoBlock label="PRODUCTO" value={selectedTrabajo.producto} full />
                <InfoBlock label="CLIENTE" value={selectedTrabajo.cliente} />
              </div>

              {/* KPI row */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <KpiBlock label="METROS" value={fmt(selectedTrabajo.metros_producidos)} unit="m" />
                <KpiBlock label="KG" value={fmt(selectedTrabajo.kg_producidos)} unit="kg" />
                <KpiBlock label="VEL REAL" value={fmt(selectedTrabajo.velocidad_real)} unit="m/min" />
                <KpiBlock label="PARADAS" value={fmt(selectedTrabajo.total_paradas_h)} unit="h" />
                <KpiBlock
                  label="EFECTIVIDAD"
                  value={`${fmt(selectedTrabajo.efectividad_pct)}%`}
                  variant={selectedTrabajo.efectividad_pct >= 80 ? "ok" : selectedTrabajo.efectividad_pct >= 50 ? "warn" : "danger"}
                />
              </div>

              {/* Paradas */}
              {detailLoading ? (
                <div className="flex justify-center py-6">
                  <RefreshCw className="animate-spin text-brand" size={20} />
                </div>
              ) : selectedTrabajo.paradas && selectedTrabajo.paradas.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.15em] text-zinc-500">Desglose de Paradas</h4>
                  <div className="space-y-1">
                    {selectedTrabajo.paradas.map((p) => {
                      const totalH = selectedTrabajo.total_paradas_h || 1;
                      const pct = (p.horas / totalH) * 100;
                      return (
                        <div key={p.motivo} className="flex items-center gap-3">
                          <span className="w-[180px] text-[11px] font-bold uppercase tracking-wider text-zinc-400 truncate">{p.motivo}</span>
                          <div className="flex-1 h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <span className="w-[80px] text-right font-mono text-[11px] text-zinc-400">{fmt(p.horas)}h ({fmt(pct, 0)}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600 text-center py-4">Sin paradas registradas</p>
              )}

              {/* Observaciones */}
              {selectedTrabajo.observaciones && (
                <div className="space-y-1">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.15em] text-zinc-500">Observaciones</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{selectedTrabajo.observaciones}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoBlock({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={cn("space-y-1", full && "col-span-2")}>
      <span className="text-[9px] font-black uppercase tracking-[0.15em] text-zinc-500">{label}</span>
      <p className="text-[12px] font-bold text-zinc-200 truncate">{value || "-"}</p>
    </div>
  );
}

function KpiBlock({ label, value, unit, variant }: { label: string; value: string; unit?: string; variant?: "ok" | "warn" | "danger" }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-1">
      <span className="text-[9px] font-black uppercase tracking-[0.15em] text-zinc-500">{label}</span>
      <div className="flex items-baseline gap-1.5">
        <span className={cn(
          "text-lg font-black tracking-tight",
          variant === "ok" ? "text-emerald-400" : variant === "warn" ? "text-amber-400" : variant === "danger" ? "text-red-400" : "text-zinc-100"
        )}>
          {value}
        </span>
        {unit && <span className="text-[10px] font-bold text-zinc-500">{unit}</span>}
      </div>
    </div>
  );
}
