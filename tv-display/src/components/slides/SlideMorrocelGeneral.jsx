import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const fmt = (n, d = 0) =>
  Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function Kpi({ variant, label, value, unit }) {
  return (
    <div className={`tv-kpi tv-kpi--${variant}`} style={{ display: 'flex', flexDirection: 'column' }}>
      <p className="tv-kpi__label">{label}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
        <p className="stat-number tv-kpi__value">{value}</p>
        <span className="tv-kpi__unit">{unit}</span>
      </div>
    </div>
  );
}

function buildMetas(metasParada, maquinaId) {
  if (!metasParada) return null;
  const proceso = maquinaId && Number(maquinaId) <= 2 ? 'LAMINACION' : 'CORTE';
  if (maquinaId) {
    const set = metasParada[proceso];
    if (!set || set.length === 0) return null;
    const map = {};
    set.forEach((m) => { map[m.motivo] = Number(m.meta_horas); });
    return map;
  }
  const map = {};
  ['LAMINACION', 'CORTE'].forEach((p) => {
    (metasParada[p] || []).forEach((m) => { map[m.motivo] = Number(m.meta_horas); });
  });
  return Object.keys(map).length ? map : null;
}

export default function SlideMorrocelGeneral({ data, isLoading, maquina, maquina_id }) {
  const resumenRows = data?.resumen ?? [];
  const paradas = data?.paradas ?? [];
  const velocidad = data?.velocidad ?? {};
  const metas = buildMetas(data?.metas_parada, maquina_id);

  const resumen = maquina_id
    ? resumenRows.find((r) => Number(r.maquina_id) === Number(maquina_id)) || null
    : null;

  const totalMetros = resumen ? resumen.total_metros : resumenRows.reduce((a, r) => a + Number(r.total_metros ?? 0), 0);
  const totalKg = resumen ? resumen.total_kg : resumenRows.reduce((a, r) => a + Number(r.total_kg ?? 0), 0);
  const totalParadasH = resumen ? resumen.total_paradas_h : resumenRows.reduce((a, r) => a + Number(r.total_paradas_h ?? 0), 0);
  const trabajos = resumen ? resumen.trabajos_count : resumenRows.reduce((a, r) => a + Number(r.trabajos_count ?? 0), 0);
  const efectividad = resumen
    ? Number(resumen.efectividad_avg ?? 0)
    : resumenRows.length
      ? resumenRows.reduce((a, r) => a + Number(r.efectividad_avg ?? 0), 0) / resumenRows.length
      : 0;

  const velReal = Number(velocidad.real ?? 0);
  const velTeorica = Number(velocidad.teorica ?? 0);

  const totalHoras = paradas.reduce((a, p) => a + Number(p.total_horas ?? 0), 0);
  const chartData = paradas
    .map((p) => ({
      motivo: p.motivo,
      horas: Number(p.total_horas),
      pct: totalHoras > 0 ? (Number(p.total_horas) / totalHoras) * 100 : 0,
      meta: metas ? metas[p.motivo] : undefined,
    }))
    .sort((a, b) => b.horas - a.horas);

  const ITEMS_PER_PAGE = 6;
  const [currentPage, setCurrentPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(chartData.length / ITEMS_PER_PAGE));

  useEffect(() => setCurrentPage(0), [data, maquina_id]);

  useEffect(() => {
    if (totalPages <= 1) return;
    const interval = setInterval(() => setCurrentPage((p) => (p + 1) % totalPages), 25000);
    return () => clearInterval(interval);
  }, [totalPages]);

  const pageData = chartData.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);

  const dataMonth = data?._dataMonth;
  const dataMonthLabel = dataMonth
    ? new Date(dataMonth + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="slide-general" style={{ position: 'relative' }}>
      <div className="slide-general__kpis">
        <Kpi variant="primary" label="METROS PRODUCIDOS" value={fmt(totalMetros)} unit="m" />
        <Kpi variant="info" label="KILOGRAMOS" value={fmt(totalKg)} unit="kg" />
        <Kpi variant="warn" label="PARADAS" value={fmt(totalParadasH, 1)} unit="h" />
        <Kpi variant="danger" label="EFECTIVIDAD" value={`${fmt(efectividad, 1)}%`} unit="" />
      </div>

      <section className="tv-panel-clean slide-general__chart">
        {maquina && <div className="tv-unit-badge">MAQUINA: {maquina}</div>}

        <header className="slide-general__chart-header">
          <h2>PARADAS POR MOTIVO</h2>
          {dataMonthLabel && <span className="slide-general__chart-sub">{dataMonthLabel}</span>}
        </header>

        <div className="slide-general__chart-body">
          {chartData.length > 0 ? (
            <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                  }}
                >
                  {pageData.map((entry) => {
                    const isOverMeta = entry.meta !== undefined && entry.horas > entry.meta;
                    return (
                      <div key={entry.motivo} className="parada-row">
                        <div className="parada-row__info">
                          <span className="parada-row__name">{entry.motivo}</span>
                          <span className="parada-row__value">
                            {fmt(entry.horas, 1)} h
                            <span className="parada-row__time">({fmt(entry.pct, 0)}%)</span>
                          </span>
                        </div>
                        <div className="parada-row__bar-container">
                          <div
                            className="parada-row__bar-fill"
                            style={{
                              width: `${Math.min(entry.pct, 100)}%`,
                              backgroundColor: isOverMeta ? '#ef4444' : '#22c55e',
                              boxShadow: isOverMeta ? '0 0 8px #ef4444' : 'none',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: '9px', fontWeight: 700, color: isOverMeta ? '#ef4444' : '#22c55e', marginTop: 1 }}>
                          {isOverMeta ? `▲ supera meta ${fmt(entry.meta, 1)}h` : entry.meta !== undefined ? `✓ meta ${fmt(entry.meta, 1)}h` : 'sin meta'}
                        </span>
                      </div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>

              {totalPages > 1 && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 4,
                    zIndex: 10,
                  }}
                >
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: idx === currentPage ? 10 : 4,
                        height: 4,
                        borderRadius: 2,
                        background: idx === currentPage ? 'var(--col-brand)' : 'var(--col-text-muted)',
                        opacity: idx === currentPage ? 1 : 0.4,
                        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <p style={{ fontSize: '14px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--col-text-muted)' }}>
                SIN DATOS PARA ESTE PERÍODO
              </p>
            </div>
          )}
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, padding: '0 4px' }}>
        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
          VEL REAL {fmt(velReal, 1)} m/min &nbsp;·&nbsp; VEL TEÓRICA {fmt(velTeorica, 1)} m/min
        </span>
        <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--col-brand)', letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
          {trabajos} TRABAJOS
        </span>
      </div>
    </div>
  );
}
