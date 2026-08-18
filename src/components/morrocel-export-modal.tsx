"use client";

import { useState, useEffect } from "react";
import { Download, Loader2, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { API_BASE_URL } from "@/lib/api-config";

interface ExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MORROCEL_MACHINES = [
  { id: "todas", label: "Todas las máquinas" },
  { id: "1", label: "LAMINEX" },
  { id: "2", label: "VARICOTER" },
  { id: "3", label: "COMEXI" },
  { id: "4", label: "KAMPF" },
  { id: "5", label: "TITAN" },
];

export function MorrocelExportModal({ open, onOpenChange }: ExportModalProps) {
  const [maquina, setMaquina] = useState<string>("todas");
  const [mes, setMes] = useState<string>("todos");
  const [meses, setMeses] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const token = localStorage.getItem("curex_token") || "";
    fetch(`${API_BASE_URL}/morrocel/trabajos/meses`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((j) => { if (j.success) setMeses(j.data); })
      .catch(() => {});
  }, [open]);

  async function handleExport() {
    setIsExporting(true);
    const toastId = toast.loading("Generando reporte Excel...");

    try {
      const token = localStorage.getItem("curex_token") || "";
      const params = new URLSearchParams();
      if (maquina !== "todas") params.set("maquina_id", maquina);
      if (mes !== "todos") params.set("mes", mes);

      const url = `${API_BASE_URL}/morrocel/trabajos/export?${params.toString()}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || "Error al generar el reporte");
      }

      const blob = await res.blob();
      const maqLabel = maquina === "todas" ? "todas" : MORROCEL_MACHINES.find((m) => m.id === maquina)?.label || maquina;
      const filename = `morrocel_produccion_${maqLabel}_${mes || "todo"}.xlsx`;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);

      toast.dismiss(toastId);
      toast.success("Reporte exportado exitosamente");
      onOpenChange(false);
    } catch (error) {
      toast.dismiss(toastId);
      toast.error(error instanceof Error ? error.message : "Error al exportar");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet size={18} />
            Exportar Reporte MORROCEL
          </DialogTitle>
          <DialogDescription>
            Selecciona la máquina y el mes para generar el reporte de producción importada.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="maquina">Máquina</Label>
            <Select value={maquina} onValueChange={setMaquina}>
              <SelectTrigger id="maquina">
                <SelectValue placeholder="Seleccionar máquina" />
              </SelectTrigger>
              <SelectContent>
                {MORROCEL_MACHINES.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="mes">Mes</Label>
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger id="mes">
                <SelectValue placeholder="Seleccionar mes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los meses</SelectItem>
                {meses.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isExporting}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting}
            className="gap-2"
          >
            {isExporting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            {isExporting ? "Exportando..." : "Exportar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
