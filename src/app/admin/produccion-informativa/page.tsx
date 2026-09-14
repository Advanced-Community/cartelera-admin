"use client";

import { ProduccionInformativaManager } from "@/components/produccion-informativa-manager";
import { MorrocelProduccionInformativaManager } from "@/components/morrocel-produccion-informativa-manager";
import { useCompany } from "@/contexts/company-context";
import { ClipboardList } from "lucide-react";

export default function ProduccionInformativaPage() {
  const { selectedCompany, isAdmin } = useCompany();
  const isCurex = isAdmin ? selectedCompany === "curex" : true;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30 p-5 rounded-lg relative overflow-hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <ClipboardList size={12} />
            PRODUCCIÓN INFORMATIVA // {isCurex ? "CUREX C.A." : "MORROCEL C.A."}
          </div>
          <h1 className="text-base font-black tracking-widest text-foreground uppercase mt-1">
            GESTIÓN DE METAS DIARIAS
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider leading-relaxed">
            Asignación, seguimiento y control de metas y tareas diarias por máquina para visualización interactiva.
          </p>
        </div>
      </header>

      {/* Company View */}
      <section className="bg-white dark:bg-zinc-900/20 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/40 p-4 md:p-6 shadow-sm">
        {isCurex ? <ProduccionInformativaManager /> : <MorrocelProduccionInformativaManager />}
      </section>
    </div>
  );
}