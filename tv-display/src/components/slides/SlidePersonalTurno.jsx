import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Calendar, Clock, Wrench, UserCircle2 } from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 14
    }
  },
  exit: {
    opacity: 0,
    y: -15,
    scale: 0.97,
    transition: { duration: 0.2 }
  }
};

export default function SlidePersonalTurno({ data, isLoading }) {
  const [currentPage, setCurrentPage] = useState(0);

  const personal = Array.isArray(data) ? data : [];

  const PAGE_SIZE = 4;
  const pageCount = Math.ceil(personal.length / PAGE_SIZE);

  const pages = [];
  for (let i = 0; i < personal.length; i += PAGE_SIZE) {
    pages.push(personal.slice(i, i + PAGE_SIZE));
  }

  useEffect(() => {
    setCurrentPage(0);
  }, [personal.length]);

  useEffect(() => {
    if (pageCount <= 1) return;
    const interval = setInterval(() => {
      setCurrentPage((prev) => (prev + 1) % pageCount);
    }, 6000);
    return () => clearInterval(interval);
  }, [pageCount]);

  if (isLoading) return <LoadingState />;

  if (personal.length === 0) return <EmptyState />;

  const currentItems = pages[currentPage] || [];

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ flex: 1, position: 'relative' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            variants={containerVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {currentItems.map((persona, idx) => (
              <PersonaCard key={persona.id} persona={persona} index={currentPage * PAGE_SIZE + idx} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {pageCount > 1 && (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 8,
          paddingTop: 8,
          zIndex: 10
        }}>
          {Array.from({ length: pageCount }).map((_, idx) => (
            <div
              key={idx}
              style={{
                width: idx === currentPage ? 20 : 8,
                height: 8,
                borderRadius: 4,
                background: idx === currentPage ? 'var(--col-brand)' : 'var(--col-border-lg)',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const PersonaCard = ({ persona, index }) => {
  const isActive = persona.activo === 1 || persona.activo === true;

  const formattedFecha = (() => {
    if (!persona.fecha) return 'SIN FECHA';
    const rawDate = String(persona.fecha).split('T')[0];
    const [year, month, day] = rawDate.split('-');
    if (!year || !month || !day) return rawDate;
    return `${day}/${month}/${year}`;
  })();

  return (
    <motion.div
      variants={itemVariants}
      style={{
        background: 'var(--col-surface-md)',
        padding: '16px 22px',
        borderRadius: 16,
        border: '1px solid var(--col-border)',
        borderLeft: `6px solid ${isActive ? 'var(--col-brand)' : 'var(--col-border-lg)'}`,
        boxShadow: isActive ? '0 4px 16px var(--col-glass-shadow)' : '0 4px 14px rgba(0, 0, 0, 0.04)',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        position: 'relative',
        overflow: 'hidden',
        minHeight: '82px',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 6,
          right: 12,
          fontSize: '9px',
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--col-text-muted)',
          opacity: 0.8,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
        }}
      >
        <Calendar size={11} color="var(--col-brand)" />
        {formattedFecha}
      </div>

      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          background: 'var(--col-gauge-track)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--col-brand)',
          flexShrink: 0,
        }}
      >
        <UserCircle2 size={24} strokeWidth={2} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <h3
          style={{
            fontSize: '18px',
            fontWeight: 800,
            color: 'var(--col-text-primary)',
            textTransform: 'uppercase',
            lineHeight: 1.25,
            wordBreak: 'break-word',
            display: '-webkit-box',
            WebkitLineClamp: 1,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            margin: 0,
            paddingRight: 90,
          }}
        >
          {persona.nombre}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6, flexWrap: 'wrap' }}>
          {persona.cargo && (
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--col-text-secondary)',
                background: 'var(--col-gauge-track)',
                padding: '3px 10px',
                borderRadius: 8,
                border: '1px solid var(--col-border)',
              }}
            >
              <Wrench size={11} color="var(--col-brand)" />
              {persona.cargo}
            </span>
          )}
          {persona.turno && (
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '12px',
                fontWeight: 800,
                color: 'var(--col-brand)',
                background: 'var(--col-brand-dim)',
                padding: '3px 10px',
                borderRadius: 8,
                border: '1px solid var(--col-brand-glow)',
              }}
            >
              <Clock size={11} />
              TURNO {persona.turno}
            </span>
          )}
          {persona.maquina_nombre && (
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--col-text-secondary)',
                padding: '3px 10px',
                borderRadius: 8,
                border: '1px solid var(--col-border)',
              }}
            >
              <Users size={11} />
              {persona.maquina_nombre}
            </span>
          )}
        </div>
      </div>

      <div style={{ minWidth: 90, textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--col-text-muted)', marginBottom: 2 }}>
          ORDEN
        </div>
        <div style={{ fontSize: '16px', fontWeight: 900, color: 'var(--col-text-primary)', fontFamily: 'var(--font-mono)' }}>
          #{index + 1}
        </div>
      </div>
    </motion.div>
  );
};

const LoadingState = () => (
  <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 20 }}>
    <div style={{ width: 36, height: 36, border: '3px solid var(--col-border)', borderTopColor: 'var(--col-brand)', borderRadius: '50%' }} className="animate-spin" />
    <p style={{ color: 'var(--col-text-muted)', fontWeight: 800, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.2em' }}>Cargando Personal de Turno...</p>
  </div>
);

const EmptyState = () => (
  <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 20 }}>
    <div style={{ padding: 24, background: 'var(--col-brand-dim)', borderRadius: '50%', border: '1px solid var(--col-brand-glow)' }}>
      <Users size={48} color="var(--col-brand)" />
    </div>
    <div style={{ textAlign: 'center' }}>
      <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--col-text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sin personal de turno</h3>
      <p style={{ color: 'var(--col-text-muted)', fontWeight: 600, fontSize: '13px', marginTop: 6 }}>No hay personal registrado para el turno actual.</p>
    </div>
  </div>
);
