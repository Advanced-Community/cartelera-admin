"use client";

import Link from "next/link";
import { Megaphone, ClipboardList, Factory, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export default function MorrocelHomePage() {
  const { user } = useAuth();

  const modules = [
    {
      href: "/admin/morrocel/informacion",
      icon: Megaphone,
      title: "Información Diaria",
      description: "Publicación y control de avisos e información general para la cartelera.",
      badge: "CARTELERA DIGITAL",
    },
    {
      href: "/admin/morrocel/produccion-informativa",
      icon: ClipboardList,
      title: "Producción Informativa",
      description: "Asignación, seguimiento y control de metas y tareas diarias por máquina.",
      badge: "PLANIFICACIÓN // METAS",
    },
  ];

  return (
    <main className="p-4 md:p-8 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30 p-6 rounded-lg relative overflow-hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.35em] text-brand">
            <Factory size={14} />
            MÓDULO EMPRESARIAL
          </div>
          <h1 className="text-xl font-black tracking-widest text-foreground uppercase mt-1">
            MORROCEL C.A.
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider leading-relaxed">
            Bienvenido{user ? `, ${user.nombre}` : ""}. Seleccione un módulo para comenzar a operar.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className="group relative overflow-hidden p-10 rounded-2xl border-2 border-zinc-200/60 dark:border-white/[0.06] bg-white dark:bg-zinc-900/40 hover:border-brand/40 hover:shadow-[0_20px_60px_-15px_rgba(184,115,51,0.15)] transition-all duration-500"
            >
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand/5 blur-3xl rounded-full group-hover:bg-brand/10 transition-all duration-700" />

              <div className="flex items-start justify-between relative z-10">
                <div className="w-16 h-16 bg-brand/10 border border-brand/20 text-brand rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                  <Icon size={30} strokeWidth={2.2} />
                </div>
                <ArrowRight size={20} className="text-zinc-300 dark:text-zinc-600 group-hover:text-brand group-hover:translate-x-1 transition-all duration-300" />
              </div>

              <div className="mt-8 relative z-10">
                <span className="text-[9px] font-black text-brand uppercase tracking-[0.3em] bg-brand/10 px-3 py-1 rounded-full border border-brand/20">
                  {m.badge}
                </span>
                <h2 className="text-2xl font-black text-zinc-900 dark:text-white uppercase tracking-tighter mt-4 group-hover:text-brand transition-colors">
                  {m.title}
                </h2>
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 leading-relaxed mt-2">
                  {m.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
