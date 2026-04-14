// src/pages/Dbmonitor.jsx
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api";
import "./DBMonitor.css";

// ─── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (n, dec = 0) =>
  new Intl.NumberFormat("es-MX", { maximumFractionDigits: dec }).format(n ?? 0);

const fmtCurrency = (n) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(n ?? 0);

const fmtBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + " GB";
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + " MB";
  if (bytes >= 1024) return (bytes / 1024).toFixed(2) + " KB";
  return bytes + " B";
};

const fmtDate = (isoStr) => {
  if (!isoStr) return "—";
  try {
    return new Date(isoStr).toLocaleString("es-MX", {
      day: "2-digit", month: "2-digit", year: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return "—"; }
};

// ─── ProgressBar ───────────────────────────────────────────────────────────────
const ProgressBar = React.memo(({ value, max, invertido = false }) => {
  const pct = Math.min((value / (max || 1)) * 100, 100);
  let color;
  if (invertido) {
    color = pct >= 95 ? "#10b981" : pct >= 80 ? "#f59e0b" : "#ef4444";
  } else {
    color = pct <= 50 ? "#10b981" : pct <= 80 ? "#f59e0b" : "#ef4444";
  }
  return (
    <div className="progress-bar-track">
      <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
      <span className="progress-bar-label">{pct.toFixed(1)}%</span>
    </div>
  );
});

// ─── HealthDot ─────────────────────────────────────────────────────────────────
const HealthDot = ({ estado }) => {
  const map = {
    bueno:  { color: "#22c55e", label: "OK" },
    medio:  { color: "#f59e0b", label: "MEDIO" },
    malo:   { color: "#ef4444", label: "CRÍTICO" },
  };
  const { color, label } = map[estado] || map.bueno;
  return (
    <span className="health-dot">
      <span className="health-dot__pulse" style={{ "--dot-color": color }} />
      {label}
    </span>
  );
};

// ─── MetricCard ────────────────────────────────────────────────────────────────
const MetricCard = React.memo(({ titulo, valor, subtitulo, icono, color = "pink", badge, healthStatus }) => (
  <div className={`monitor-card monitor-card--${color}`}>
    <div className="monitor-card__icon">{icono}</div>
    <div className="monitor-card__body">
      <span className="monitor-card__valor">{valor}</span>
      <span className="monitor-card__titulo">{titulo}</span>
      {subtitulo && <span className="monitor-card__sub">{subtitulo}</span>}
    </div>
    {badge && (
      <span className={`monitor-badge monitor-badge--${badge.tipo}`}>{badge.texto}</span>
    )}
    {healthStatus && (
      <div className="monitor-card__health">
        <HealthDot estado={healthStatus} />
      </div>
    )}
  </div>
));

// ─── MiniBarChart ──────────────────────────────────────────────────────────────
const MiniBarChart = ({ data, colorFn }) => {
  const max = data.length ? Math.max(...data.map((d) => d.value), 1) : 1;
  return (
    <div className="mini-bar-chart">
      {data.map((d, i) => (
        <div key={i} className="mini-bar-chart__item">
          <div className="mini-bar-chart__bar-wrap">
            <div
              className="mini-bar-chart__bar"
              style={{
                height: `${(d.value / max) * 100}%`,
                background: colorFn
                  ? colorFn(d.value, max)
                  : "linear-gradient(180deg,#ec4899,#db2777)",
              }}
            />
          </div>
          <span className="mini-bar-chart__val">{fmt(d.value)}</span>
          <span className="mini-bar-chart__label">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Tab: General ──────────────────────────────────────────────────────────────
const TabGeneral = ({ status }) => {
  if (!status) return <div className="monitor-loading"><div className="monitor-spinner" /> Cargando...</div>;

  const { conexion, conexiones, rendimiento, trafico, operaciones } = status;
  const conexPct = conexiones.activas / (conexiones.limite_maximo || 1);
  const estadoConex = conexPct > 0.8 ? "malo" : conexPct > 0.6 ? "medio" : "bueno";

  const dmlTotal = operaciones.selects + operaciones.inserts + operaciones.updates + operaciones.deletes || 1;
  const dmlRows = [
    { label: "SELECT", value: operaciones.selects, color: "#06b6d4" },
    { label: "INSERT", value: operaciones.inserts, color: "#10b981" },
    { label: "UPDATE", value: operaciones.updates, color: "#f59e0b" },
    { label: "DELETE", value: operaciones.deletes, color: "#ef4444" },
  ];

  const bufferPct = rendimiento.buffer_pool_hit_rate;
  const bufferBadge = bufferPct >= 95 ? "badge--ok" : bufferPct >= 80 ? "badge--warn" : "badge--crit";

  return (
    <>
      {/* Alertas */}
      <div className="alertas-container">
        <div className="alertas-header">
          <span className="alertas-header__icon">🔔</span>
          Estado del sistema
        </div>
        {conexPct > 0.8 && (
          <div className="alerta-banner alerta-banner--critico">
            <span className="alerta-banner__icon">🔴</span>
            Conexiones en nivel crítico: {conexiones.activas}/{conexiones.limite_maximo}
          </div>
        )}
        {conexiones.abortadas_conexion > 50 && (
          <div className="alerta-banner alerta-banner--advertencia">
            <span className="alerta-banner__icon">⚠️</span>
            {conexiones.abortadas_conexion} conexiones abortadas detectadas
          </div>
        )}
        {rendimiento.consultas_lentas > 0 && (
          <div className="alerta-banner alerta-banner--advertencia">
            <span className="alerta-banner__icon">⚠️</span>
            {rendimiento.consultas_lentas} consultas lentas registradas
          </div>
        )}
        {conexPct <= 0.6 && conexiones.abortadas_conexion <= 50 && rendimiento.consultas_lentas === 0 && (
          <div className="alerta-banner alerta-banner--ok">
            <span className="alerta-banner__icon">✅</span>
            Sistema operando con normalidad
          </div>
        )}
      </div>

      {/* Tarjetas de métricas */}
      <div className="stats-grid stats-grid--monitor" style={{ display: "grid", gap: "1rem", marginBottom: "1.5rem" }}>
        <MetricCard
          titulo="Conexiones Activas"
          valor={`${conexiones.activas} / ${conexiones.limite_maximo}`}
          subtitulo={`Pool: ${conexiones.pool_limite} | En ejecución: ${conexiones.en_ejecucion}`}
          icono="🔌"
          color="pink"
          healthStatus={estadoConex}
        />
        <MetricCard
          titulo="Uptime"
          valor={conexion.uptime_formateado}
          subtitulo={`MySQL ${conexion.version}`}
          icono="⏱️"
          color="cyan"
          badge={{ tipo: "bueno", texto: conexion.estado?.toUpperCase() }}
        />
        <MetricCard
          titulo="Consultas Totales"
          valor={fmt(rendimiento.consultas_totales)}
          subtitulo={`Lentas: ${rendimiento.consultas_lentas}`}
          icono="📊"
          color="purple"
          badge={rendimiento.consultas_lentas > 0 ? { tipo: "malo", texto: "ALERTA" } : { tipo: "bueno", texto: "OK" }}
        />
        <MetricCard
          titulo="Buffer Pool"
          valor={`${bufferPct}%`}
          subtitulo={`Tamaño: ${rendimiento.buffer_pool_size_mb} MB`}
          icono="💾"
          color={bufferPct >= 95 ? "green" : bufferPct >= 80 ? "yellow" : "red"}
          badge={{ tipo: bufferPct >= 95 ? "bueno" : bufferPct >= 80 ? "medio" : "malo", texto: "HIT RATE" }}
        />
        <MetricCard
          titulo="Bloqueos de Tabla"
          valor={fmt(rendimiento.bloqueos_tablas)}
          subtitulo="Esperas registradas"
          icono="🔒"
          color={rendimiento.bloqueos_tablas > 100 ? "red" : "green"}
          healthStatus={rendimiento.bloqueos_tablas > 100 ? "malo" : "bueno"}
        />
      </div>

      {/* Conexiones — barra de capacidad */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
        <div className="data-box" style={{ background: "white", borderRadius: "12px", padding: "1.25rem", border: "1px solid #f3f4f6" }}>
          <h4 className="monitor-section-title">🔌 Capacidad de Conexiones</h4>
          <div className="capacity-indicator">
            <div className="capacity-indicator__header">
              <span>Uso actual</span>
              <span className="capacity-indicator__pct">{((conexiones.activas / conexiones.limite_maximo) * 100).toFixed(1)}%</span>
            </div>
            <ProgressBar value={conexiones.activas} max={conexiones.limite_maximo} />
          </div>
          <div className="monitor-row">
            <span className="monitor-row__label">Máximo histórico</span>
            <span className="monitor-row__val">{conexiones.maximo_usado}</span>
          </div>
          <div className="monitor-row">
            <span className="monitor-row__label">Abortadas (cliente)</span>
            <span className={`monitor-row__val ${conexiones.abortadas_clientes > 10 ? "val--warn" : ""}`}>
              {conexiones.abortadas_clientes}
            </span>
          </div>
          <div className="monitor-row">
            <span className="monitor-row__label">Abortadas (conexión)</span>
            <span className={`monitor-row__val ${conexiones.abortadas_conexion > 50 ? "val--warn" : ""}`}>
              {conexiones.abortadas_conexion}
            </span>
          </div>
        </div>

        {/* Tráfico de red */}
        <div className="data-box" style={{ background: "white", borderRadius: "12px", padding: "1.25rem", border: "1px solid #f3f4f6" }}>
          <h4 className="monitor-section-title">🌐 Tráfico de Red</h4>
          <div className="traffic-grid">
            <div className="traffic-stat traffic-stat--in">
              <span className="traffic-stat__icon">📥</span>
              <span className="traffic-stat__val">{trafico.mb_recibidos} MB</span>
              <span className="traffic-stat__label">Recibidos</span>
            </div>
            <div className="traffic-stat traffic-stat--out">
              <span className="traffic-stat__icon">📤</span>
              <span className="traffic-stat__val">{trafico.mb_enviados} MB</span>
              <span className="traffic-stat__label">Enviados</span>
            </div>
          </div>
          <div className="monitor-row">
            <span className="monitor-row__label">Total recibido</span>
            <span className="monitor-row__val">{fmtBytes(trafico.bytes_recibidos)}</span>
          </div>
          <div className="monitor-row">
            <span className="monitor-row__label">Total enviado</span>
            <span className="monitor-row__val">{fmtBytes(trafico.bytes_enviados)}</span>
          </div>
        </div>
      </div>

      {/* Operaciones DML */}
      <div className="data-box" style={{ background: "white", borderRadius: "12px", padding: "1.25rem", border: "1px solid #f3f4f6", marginTop: "1.25rem" }}>
        <h4 className="monitor-section-title">⚡ Operaciones DML</h4>
        <MiniBarChart
          data={[
            { label: "SELECT", value: operaciones.selects },
            { label: "INSERT", value: operaciones.inserts },
            { label: "UPDATE", value: operaciones.updates },
            { label: "DELETE", value: operaciones.deletes },
          ]}
          colorFn={(val, max) => {
            const pct = val / max;
            return pct > 0.7 ? "#ec4899" : pct > 0.4 ? "#8b5cf6" : "#06b6d4";
          }}
        />
        {dmlRows.map((row) => (
          <div key={row.label} className="dml-row">
            <span className="dml-row__label">{row.label}</span>
            <div className="dml-row__bar-wrap">
              <div
                className="dml-row__bar"
                style={{
                  width: `${(row.value / dmlTotal) * 100}%`,
                  background: row.color,
                }}
              />
            </div>
            <span className="dml-row__val">{fmt(row.value)}</span>
            <span className="dml-row__pct">{((row.value / dmlTotal) * 100).toFixed(0)}%</span>
          </div>
        ))}
        <div style={{ marginTop: "1rem" }}>
          <div className="buffer-indicator">
            <div className="buffer-indicator__label">
              <span>InnoDB Buffer Pool Hit Rate</span>
              <span className={bufferBadge}>{bufferPct}%</span>
            </div>
            <ProgressBar value={bufferPct} max={100} invertido />
          </div>
        </div>
      </div>

      <p className="timestamp-info">Última actualización: {fmtDate(status.timestamp)}</p>
    </>
  );
};

// ─── Tab: Tablas ───────────────────────────────────────────────────────────────
const TabTablas = ({ tablas }) => {
  if (!tablas) return <div className="monitor-loading"><div className="monitor-spinner" /> Cargando tablas...</div>;

  const maxMB = Math.max(...tablas.tablas.map((t) => parseFloat(t.total_mb) || 0), 0.001);

  return (
    <>
      {/* Resumen */}
      <div className="stats-grid stats-grid--5" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        <MetricCard titulo="Total Tablas" valor={tablas.resumen.total_tablas} icono="🗂️" color="pink" />
        <MetricCard titulo="Filas Est." valor={fmt(tablas.resumen.total_filas_estimadas)} icono="📋" color="cyan" />
        <MetricCard titulo="Datos" valor={`${tablas.resumen.total_datos_mb} MB`} icono="💽" color="purple" />
        <MetricCard titulo="Índices" valor={`${tablas.resumen.total_indices_mb} MB`} icono="🔍" color="yellow" />
        <MetricCard titulo="Total BD" valor={`${tablas.resumen.total_mb} MB`} icono="🗄️" color="green" />
      </div>

      {/* Tabla */}
      <div style={{ overflowX: "auto", borderRadius: "12px", border: "1px solid #f3f4f6" }}>
        <table className="monitor-table">
          <thead>
            <tr>
              <th className="table-rank">#</th>
              <th>Tabla</th>
              <th>Motor</th>
              <th>Filas est.</th>
              <th>Datos</th>
              <th>Índices</th>
              <th>Total</th>
              <th>Peso relativo</th>
              <th>Actualización</th>
            </tr>
          </thead>
          <tbody>
            {tablas.tablas.map((t, i) => (
              <tr key={t.tabla}>
                <td className="table-rank">{i + 1}</td>
                <td className="table-name"><strong>{t.tabla}</strong></td>
                <td><span className="monitor-chip monitor-chip--engine">{t.motor}</span></td>
                <td>{fmt(t.filas_estimadas)}</td>
                <td>{t.datos_mb} MB</td>
                <td>{t.indices_mb} MB</td>
                <td><strong>{t.total_mb} MB</strong></td>
                <td>
                  <div className="table-weight-bar">
                    <div
                      className="table-weight-bar__fill"
                      style={{ width: `${((parseFloat(t.total_mb) || 0) / maxMB) * 100}%` }}
                    />
                  </div>
                </td>
                <td className="table-date">{fmtDate(t.ultima_actualizacion)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="timestamp-info">Base de datos: <strong>{tablas.base_de_datos}</strong> · {fmtDate(tablas.timestamp)}</p>
    </>
  );
};

// ─── Tab: Procesos ─────────────────────────────────────────────────────────────
const TabProcesos = ({ procesos }) => {
  if (!procesos) return <div className="monitor-loading"><div className="monitor-spinner" /> Cargando procesos...</div>;

  const getTimeBadge = (secs) => {
    if (secs >= 60) return "tiempo-badge--critico";
    if (secs >= 10) return "tiempo-badge--advertencia";
    return "tiempo-badge--normal";
  };

  const getRowClass = (secs) => {
    if (secs >= 60) return "proceso-row--critico";
    if (secs >= 10) return "proceso-row--advertencia";
    return "";
  };

  return (
    <>
      <div className="procesos-header">
        <h4 className="monitor-section-title" style={{ margin: 0 }}>
          ⚡ Procesos Activos
          <span className="monitor-chip" style={{ marginLeft: "0.75rem" }}>{procesos.total} procesos</span>
        </h4>
      </div>

      <div className="procesos-aviso">
        🔒 Los datos de usuario, host y base de datos están ofuscados por seguridad.
      </div>

      {procesos.procesos.length === 0 ? (
        <div className="monitor-empty monitor-empty--ok">
          <span>✅</span>
          <p>No hay procesos en ejecución activa</p>
        </div>
      ) : (
        <div style={{ overflowX: "auto", borderRadius: "12px", border: "1px solid #f3f4f6" }}>
          <table className="monitor-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Usuario</th>
                <th>Host</th>
                <th>Base de datos</th>
                <th>Comando</th>
                <th>Tiempo</th>
                <th>Estado</th>
                <th>Query</th>
              </tr>
            </thead>
            <tbody>
              {procesos.procesos.map((p, i) => (
                <tr key={`${p.id}-${i}`} className={getRowClass(p.tiempo_segundos)}>
                  <td className="proceso-id">#{p.id}</td>
                  <td><span className="proceso-dato-oculto">{p.usuario}</span></td>
                  <td className="proceso-host"><span className="proceso-dato-oculto">{p.host}</span></td>
                  <td><span className="proceso-dato-oculto">{p.base_datos}</span></td>
                  <td><span className="monitor-chip">{p.comando}</span></td>
                  <td>
                    <span className={`tiempo-badge ${getTimeBadge(p.tiempo_segundos)}`}>
                      {p.tiempo_segundos}s
                    </span>
                  </td>
                  <td className="proceso-estado">{p.estado}</td>
                  <td>
                    {!p.info ? (
                      <span className="proceso-query proceso-query--vacia">—</span>
                    ) : p.info === "[query interna]" ? (
                      <span className="proceso-query proceso-query--interna">[interna]</span>
                    ) : (
                      <span className="proceso-query" title={p.info}>{p.info}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="proceso-leyenda">
        <span className="tiempo-badge tiempo-badge--normal">{"< 10s"} Normal</span>
        <span className="tiempo-badge tiempo-badge--advertencia">10–60s Advertencia</span>
        <span className="tiempo-badge tiempo-badge--critico">{"> 60s"} Crítico</span>
      </div>
      <p className="timestamp-info">{fmtDate(procesos.timestamp)}</p>
    </>
  );
};

// ─── Tab: Métricas de negocio ──────────────────────────────────────────────────
const TabMetricas = ({ metricas }) => {
  if (!metricas) return <div className="monitor-loading"><div className="monitor-spinner" /> Cargando métricas...</div>;

  const { productos, usuarios, ventas } = metricas;
  const stockPct = productos.activos > 0
    ? ((productos.sin_stock / productos.activos) * 100).toFixed(1)
    : 0;

  return (
    <>
      {/* Ventas destacadas */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.5rem" }}>
        <div className="data-box" style={{ background: "white", borderRadius: "12px", padding: "1.25rem", border: "1px solid #f3f4f6" }}>
          <h4 className="monitor-section-title">💰 Ventas de Hoy</h4>
          <div className="negocio-big-stat">
            <span className="negocio-big-stat__num">{fmtCurrency(ventas.hoy_monto)}</span>
            <span className="negocio-big-stat__lbl">{fmt(ventas.hoy_cantidad)} transacciones hoy</span>
          </div>
          <div className="ventas-grid">
            <div className="ventas-stat">
              <span className="ventas-stat__val">{fmt(ventas.total_historico)}</span>
              <span className="ventas-stat__lbl">Ventas históricas</span>
            </div>
            <div className="ventas-stat ventas-stat--money">
              <span className="ventas-stat__val">{fmtCurrency(ventas.mes_actual_monto)}</span>
              <span className="ventas-stat__lbl">Este mes</span>
            </div>
          </div>
        </div>

        <div className="data-box" style={{ background: "white", borderRadius: "12px", padding: "1.25rem", border: "1px solid #f3f4f6" }}>
          <h4 className="monitor-section-title">👥 Usuarios Registrados</h4>
          <div className="negocio-big-stat">
            <span className="negocio-big-stat__num">{fmt(usuarios.total_registrados)}</span>
            <span className="negocio-big-stat__lbl">Cuentas en el sistema</span>
          </div>
        </div>
      </div>

      {/* Productos */}
      <div className="data-box" style={{ background: "white", borderRadius: "12px", padding: "1.25rem", border: "1px solid #f3f4f6" }}>
        <h4 className="monitor-section-title">📦 Estado de Productos</h4>
        <div className="negocio-gauge">
          <div className="negocio-gauge__item negocio-gauge__item--ok">
            <span className="negocio-gauge__num">{fmt(productos.activos)}</span>
            <span className="negocio-gauge__lbl">Activos</span>
          </div>
          <div className="negocio-gauge__item negocio-gauge__item--neutral">
            <span className="negocio-gauge__num">{fmt(productos.inactivos)}</span>
            <span className="negocio-gauge__lbl">Inactivos</span>
          </div>
          <div className={`negocio-gauge__item ${productos.sin_stock > 0 ? "negocio-gauge__item--crit" : "negocio-gauge__item--ok"}`}>
            <span className="negocio-gauge__num">{fmt(productos.sin_stock)}</span>
            <span className="negocio-gauge__lbl">Sin stock</span>
          </div>
        </div>
        {productos.sin_stock > 0 && (
          <div className="alerta-banner alerta-banner--advertencia" style={{ borderRadius: "8px" }}>
            <span className="alerta-banner__icon">⚠️</span>
            {productos.sin_stock} productos activos ({stockPct}%) sin unidades disponibles
          </div>
        )}
      </div>
      <p className="timestamp-info">{fmtDate(metricas.timestamp)}</p>
    </>
  );
};

// ─── Página principal ──────────────────────────────────────────────────────────
const DBMonitor = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("general");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [countdown, setCountdown] = useState(30);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [status, setStatus]     = useState(null);
  const [tablas, setTablas]     = useState(null);
  const [procesos, setProcesos] = useState(null);
  const [metricas, setMetricas] = useState(null);

  const fetchStatus = useCallback(async () => {
    try {
      const { data } = await API.get("/db-monitor/status");
      setStatus(data);
      setError(null);
      setLastUpdate(new Date());
    } catch (e) {
      if (e.response?.status === 401 || e.response?.status === 403) navigate("/login");
      else setError("No se pudo conectar al monitor de base de datos.");
    }
  }, [navigate]);

  const fetchTablas = useCallback(async () => {
    try {
      const { data } = await API.get("/db-monitor/tablas");
      setTablas(data);
    } catch {/* silencioso */ }
  }, []);

  const fetchProcesos = useCallback(async () => {
    try {
      const { data } = await API.get("/db-monitor/procesos");
      setProcesos(data);
    } catch {/* silencioso */ }
  }, []);

  const fetchMetricas = useCallback(async () => {
    try {
      const { data } = await API.get("/db-monitor/metricas-negocio");
      setMetricas(data);
    } catch {/* silencioso */ }
  }, []);

  const refreshAll = useCallback(async () => {
    await fetchStatus();
    if (activeTab === "tablas")   fetchTablas();
    if (activeTab === "procesos") fetchProcesos();
    if (activeTab === "metricas") fetchMetricas();
    setCountdown(refreshInterval);
  }, [activeTab, fetchStatus, fetchTablas, fetchProcesos, fetchMetricas, refreshInterval]);

  // Carga inicial
  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([fetchStatus(), fetchMetricas()]);
      setLoading(false);
    })();
  }, [fetchStatus, fetchMetricas]);

  // Carga perezosa de tabs
  useEffect(() => {
    if (activeTab === "tablas"   && !tablas)   fetchTablas();
    if (activeTab === "procesos" && !procesos) fetchProcesos();
  }, [activeTab, tablas, procesos, fetchTablas, fetchProcesos]);

  // Countdown y auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;
    setCountdown(refreshInterval);
    const tick = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          refreshAll();
          return refreshInterval;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [autoRefresh, refreshInterval, refreshAll]);

  const TABS = [
    { id: "general",  label: "🏠 General" },
    { id: "tablas",   label: "🗂️ Tablas" },
    { id: "procesos", label: "⚡ Procesos" },
    { id: "metricas", label: "📈 Métricas" },
  ];

  if (loading) {
    return (
      <div className="admin-body">
        <div className="monitor-loading" style={{ minHeight: "60vh" }}>
          <div className="monitor-spinner" />
          Cargando monitor de base de datos...
        </div>
      </div>
    );
  }

  return (
    <div className="admin-body">
      {/* Header */}
      <header className="admin-header">
        <div className="header-container">
          <div className="header-left">
            <div className="logo-circle">JM</div>
            <div>
              <h1 className="header-title">Juguetería Martínez</h1>
              <p className="header-subtitle">Monitor de Base de Datos</p>
            </div>
          </div>
          <div className="header-right">
            <div className="header-user">
              <span>Admin</span>
              <div className="user-avatar"></div>
            </div>
            <button
              onClick={() => { localStorage.removeItem("token"); localStorage.removeItem("user"); navigate("/login"); }}
              className="logout-button"
              title="Cerrar Sesión"
            >
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div className="admin-container">
        {/* Sidebar */}
        <aside className="sidebar">
          <nav>
            <Link to="/admin">📊 Dashboard</Link>
            <Link to="/admin/productos">📦 Productos</Link>
            <Link to="/admin/ventas">💰 Ventas</Link>
            <Link to="/admin/inventario">📋 Inventario</Link>
            <Link to="/admin/apartados">🔖 Apartados</Link>
            <Link to="/admin/clientes">👥 Clientes</Link>
            <Link to="/admin/mensajes-contacto">📧 Mensajes</Link>
            <Link to="/admin/reportes">📈 Reportes</Link>
            <Link to="/admin/db-monitor" className="active">🗄️ Base de Datos</Link>
            <Link to="/admin/informacion-institucional">🏢 Info Institucional</Link>
          </nav>
        </aside>

        {/* Contenido principal */}
        <main className="main-content">
          {/* Header de sección */}
          <div className="monitor-header-row">
            <div className="section-header" style={{ margin: 0 }}>
              <h2>🗄️ Monitor de Base de Datos</h2>
              <p>Estado en tiempo real del servidor MySQL</p>
            </div>
            <div className="monitor-controls">
              {lastUpdate && (
                <span className="monitor-last-update">
                  Actualizado: {lastUpdate.toLocaleTimeString("es-MX")}
                  {autoRefresh && <> · <span className="monitor-countdown">{countdown}s</span></>}
                </span>
              )}
              <div className="monitor-auto-refresh">
                <label>
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                  />
                  Auto-refresh
                </label>
                <select
                  className="monitor-select"
                  value={refreshInterval}
                  onChange={(e) => setRefreshInterval(Number(e.target.value))}
                  disabled={!autoRefresh}
                >
                  <option value={15}>15s</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                </select>
              </div>
              <button className="monitor-btn monitor-btn--refresh" onClick={refreshAll}>
                🔄 Actualizar
              </button>
            </div>
          </div>

          {error && (
            <div className="monitor-error">
              <span className="monitor-error__icon">❌</span>
              {error}
            </div>
          )}

          {/* Tabs */}
          <div className="monitor-tabs">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                className={`monitor-tab ${activeTab === tab.id ? "monitor-tab--active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Contenido por tab */}
          {activeTab === "general"  && <TabGeneral  status={status} />}
          {activeTab === "tablas"   && <TabTablas   tablas={tablas} />}
          {activeTab === "procesos" && <TabProcesos procesos={procesos} />}
          {activeTab === "metricas" && <TabMetricas metricas={metricas} />}
        </main>
      </div>
    </div>
  );
};

export default DBMonitor;
