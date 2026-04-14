import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import empleadoService from '../services/empleadoService';
import './Empleado.css';

const Empleado = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    cargarStats();
  }, []);

  const cargarStats = async () => {
    try {
      setLoading(true);
      const [apartados, ventas] = await Promise.all([
        empleadoService.getApartados({ estado: 'activo' }).catch(() => []),
        empleadoService.getReportesVentas().catch(() => null),
      ]);

      setStats({
        apartadosActivos: Array.isArray(apartados) ? apartados.length : 0,
        ventasHoy: ventas?.ventas_hoy || 0,
        montoHoy: ventas?.monto_hoy || 0,
        apartadosVencidos: Array.isArray(apartados)
          ? apartados.filter((a) => a.estado === 'vencido').length
          : 0,
      });
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
      setStats({ apartadosActivos: 0, ventasHoy: 0, montoHoy: 0, apartadosVencidos: 0 });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const formatCurrency = (num) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(num || 0);

  const accesosRapidos = [
    { icon: '🛒', label: 'Punto de Venta', desc: 'Nueva venta presencial', to: '/empleado/venta' },
    { icon: '👥', label: 'Clientes', desc: 'Gestión y historial', to: '/empleado/clientes' },
    { icon: '🔖', label: 'Apartados', desc: 'Ver apartados activos', to: '/empleado/apartados' },
    { icon: '✅', label: 'Validar Abono', desc: 'Confirmar pagos', to: '/empleado/apartados?accion=abonar' },
    { icon: '📦', label: 'Preparar Pedido', desc: 'Pedidos y envíos', to: '/empleado/pedidos' },
    { icon: '📋', label: 'Inventario', desc: 'Consultar existencias', to: '/empleado/inventario' },
    { icon: '📈', label: 'Mis Reportes', desc: 'Ventas del empleado', to: '/empleado/reportes' },
    { icon: '🚚', label: 'Estado de Envío', desc: 'Actualizar envíos', to: '/empleado/pedidos?tab=envio' },
  ];

  return (
    <div className="emp-body">
      {/* Header */}
      <header className="emp-header">
        <div className="emp-header-inner">
          <div className="emp-header-left">
            <div className="emp-logo">JM</div>
            <div>
              <h1 className="emp-header-title">Juguetería Martínez</h1>
              <p className="emp-header-sub">Panel de Empleado</p>
            </div>
          </div>
          <div className="emp-header-right">
            <span className="emp-user-name">
              👤 {user.first_name || user.username || 'Empleado'}
            </span>
            <button className="emp-logout-btn" onClick={handleLogout} title="Cerrar sesión">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div className="emp-layout">
        {/* Sidebar */}
        <aside className="emp-sidebar">
          <nav className="emp-nav">
            <Link to="/empleado" className="emp-nav-link active">📊 Dashboard</Link>
            <Link to="/empleado/venta" className="emp-nav-link">🛒 Punto de Venta</Link>
            <Link to="/empleado/clientes" className="emp-nav-link">👥 Clientes</Link>
            <Link to="/empleado/apartados" className="emp-nav-link">🔖 Apartados</Link>
            <Link to="/empleado/pedidos" className="emp-nav-link">📦 Pedidos / Envíos</Link>
            <Link to="/empleado/inventario" className="emp-nav-link">📋 Inventario</Link>
            <Link to="/empleado/reportes" className="emp-nav-link">📈 Mis Reportes</Link>
          </nav>
        </aside>

        {/* Main */}
        <main className="emp-main">
          <div className="emp-section-header">
            <h2>Dashboard</h2>
            <p>Bienvenido, {user.first_name || 'Empleado'}. Aquí está tu resumen del día.</p>
          </div>

          {loading ? (
            <div className="emp-loading">
              <div className="emp-spinner"></div>
              <p>Cargando información...</p>
            </div>
          ) : (
            <>
              {/* Stats */}
              <div className="emp-stats-grid">
                <div className="emp-stat-card pink">
                  <div className="emp-stat-icon">🛒</div>
                  <h3>{stats?.ventasHoy ?? 0}</h3>
                  <p>Ventas hoy</p>
                </div>
                <div className="emp-stat-card cyan">
                  <div className="emp-stat-icon">💰</div>
                  <h3>{formatCurrency(stats?.montoHoy)}</h3>
                  <p>Monto recaudado hoy</p>
                </div>
                <div className="emp-stat-card purple">
                  <div className="emp-stat-icon">🔖</div>
                  <h3>{stats?.apartadosActivos ?? 0}</h3>
                  <p>Apartados activos</p>
                </div>
                <div className="emp-stat-card yellow">
                  <div className="emp-stat-icon">⚠️</div>
                  <h3>{stats?.apartadosVencidos ?? 0}</h3>
                  <p>Apartados vencidos</p>
                </div>
              </div>

              {/* Accesos rápidos */}
              <div className="emp-quick-title">
                <h3>Accesos Rápidos</h3>
              </div>
              <div className="emp-quick-grid">
                {accesosRapidos.map((item) => (
                  <Link key={item.to} to={item.to} className="emp-quick-card">
                    <div className="emp-quick-icon">{item.icon}</div>
                    <div>
                      <strong>{item.label}</strong>
                      <p>{item.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Empleado;
