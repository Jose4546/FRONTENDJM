import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import empleadoService from '../services/empleadoService';
import ventasService from '../services/ventasService';
import './Empleado.css';

const EmpleadoReportes = () => {
  const [stats, setStats] = useState(null);
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [periodo, setPeriodo] = useState('dia');

  useEffect(() => {
    cargarReportes();
  }, [periodo]);

  const cargarReportes = async () => {
    try {
      setLoading(true);
      const [statsData, ventasData] = await Promise.all([
        empleadoService.getReportesVentas({ periodo }).catch(() => null),
        ventasService.getAll({ periodo, limit: 20 }).catch(() => []),
      ]);
      setStats(statsData);
      setVentas(Array.isArray(ventasData) ? ventasData : ventasData?.ventas || []);
    } catch (error) {
      console.error('Error cargando reportes:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (num) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(num || 0);

  return (
    <div className="emp-body">
      <header className="emp-header">
        <div className="emp-header-inner">
          <div className="emp-header-left">
            <div className="emp-logo">JM</div>
            <div>
              <h1 className="emp-header-title">Juguetería Martínez</h1>
              <p className="emp-header-sub">Panel de Empleado</p>
            </div>
          </div>
          <Link to="/empleado" className="emp-back-btn">← Dashboard</Link>
        </div>
      </header>

      <div className="emp-layout">
        <aside className="emp-sidebar">
          <nav className="emp-nav">
            <Link to="/empleado" className="emp-nav-link">📊 Dashboard</Link>
            <Link to="/empleado/venta" className="emp-nav-link">🛒 Punto de Venta</Link>
            <Link to="/empleado/clientes" className="emp-nav-link">👥 Clientes</Link>
            <Link to="/empleado/apartados" className="emp-nav-link">🔖 Apartados</Link>
            <Link to="/empleado/pedidos" className="emp-nav-link">📦 Pedidos / Envíos</Link>
            <Link to="/empleado/inventario" className="emp-nav-link">📋 Inventario</Link>
            <Link to="/empleado/reportes" className="emp-nav-link active">📈 Mis Reportes</Link>
          </nav>
        </aside>

        <main className="emp-main">
          <div className="emp-page-header">
            <h2>📈 Reportes de Ventas</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['dia', 'semana', 'mes'].map((p) => (
                <button
                  key={p}
                  className={`emp-btn ${periodo === p ? 'emp-btn-primary' : 'emp-btn-outline'}`}
                  onClick={() => setPeriodo(p)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {p === 'dia' ? 'Hoy' : p === 'semana' ? 'Semana' : 'Mes'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="emp-loading"><div className="emp-spinner"></div><p>Cargando reportes...</p></div>
          ) : (
            <>
              {/* Stats cards */}
              <div className="emp-stats-grid" style={{ marginBottom: '2rem' }}>
                <div className="emp-stat-card pink">
                  <div className="emp-stat-icon">🛒</div>
                  <h3>{stats?.total_ventas ?? ventas.length}</h3>
                  <p>Ventas en el periodo</p>
                </div>
                <div className="emp-stat-card cyan">
                  <div className="emp-stat-icon">💰</div>
                  <h3>{formatCurrency(stats?.monto_total)}</h3>
                  <p>Monto total</p>
                </div>
                <div className="emp-stat-card purple">
                  <div className="emp-stat-icon">📊</div>
                  <h3>{formatCurrency(stats?.ticket_promedio)}</h3>
                  <p>Ticket promedio</p>
                </div>
                <div className="emp-stat-card yellow">
                  <div className="emp-stat-icon">📦</div>
                  <h3>{stats?.unidades_vendidas ?? 0}</h3>
                  <p>Unidades vendidas</p>
                </div>
              </div>

              {/* Tabla ventas */}
              <div className="emp-table-wrap">
                <div className="emp-table-toolbar">
                  <strong style={{ fontSize: '0.95rem' }}>Historial de ventas</strong>
                  <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    {ventas.length} registros
                  </span>
                </div>
                {ventas.length === 0 ? (
                  <div className="emp-empty">
                    <div className="emp-empty-icon">📈</div>
                    <p>No hay ventas en este periodo</p>
                  </div>
                ) : (
                  <table className="emp-table">
                    <thead>
                      <tr>
                        <th>Folio</th>
                        <th>Cliente</th>
                        <th>Productos</th>
                        <th>Total</th>
                        <th>Método pago</th>
                        <th>Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ventas.map((v) => (
                        <tr key={v.id_venta || v.id}>
                          <td style={{ fontFamily: 'monospace', color: '#6b7280' }}>
                            {v.folio || `#${v.id_venta || v.id}`}
                          </td>
                          <td>{v.cliente || v.nombre_cliente || '—'}</td>
                          <td style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                            {v.num_productos ?? '—'} productos
                          </td>
                          <td><strong>{formatCurrency(v.total)}</strong></td>
                          <td style={{ textTransform: 'capitalize' }}>
                            {v.metodo_pago === 'efectivo' ? '💵' :
                             v.metodo_pago === 'tarjeta' ? '💳' :
                             v.metodo_pago === 'transferencia' ? '🏦' : '💰'} {v.metodo_pago}
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                            {v.fecha || v.created_at
                              ? new Date(v.fecha || v.created_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default EmpleadoReportes;
