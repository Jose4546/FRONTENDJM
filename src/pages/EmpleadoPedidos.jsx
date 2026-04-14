import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import empleadoService from '../services/empleadoService';
import './Empleado.css';

const ESTADOS_ENVIO = ['preparacion', 'camino', 'entregado'];

const EmpleadoPedidos = () => {
  const [searchParams] = useSearchParams();
  const tabInicial = searchParams.get('tab') === 'envio' ? 'envio' : 'pedidos';

  const [tab, setTab] = useState(tabInicial);
  const [apartados, setApartados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [modalEstado, setModalEstado] = useState(null);
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    cargarPedidos();
  }, []);

  const cargarPedidos = async () => {
    try {
      setLoading(true);
      // Pedidos = apartados activos que tienen envío (a domicilio)
      const data = await empleadoService.getApartados({ tipo: 'envio' });
      setApartados(Array.isArray(data) ? data : data?.apartados || []);
    } catch (error) {
      console.error('Error cargando pedidos:', error);
      setApartados([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePrepararPedido = async (apartado) => {
    if (!window.confirm(`¿Marcar como "en preparación" el pedido #${apartado.id_apartado || apartado.id}?`)) return;
    try {
      await empleadoService.prepararPedido(apartado.id_apartado || apartado.id);
      alert('✅ Pedido marcado como en preparación');
      cargarPedidos();
    } catch (error) {
      alert(error.response?.data?.message || 'Error al preparar el pedido');
    }
  };

  const handleActualizarEstado = async () => {
    if (!nuevoEstado) return alert('Selecciona un estado');
    try {
      setProcesando(true);
      await empleadoService.actualizarEstadoEnvio(modalEstado.id_apartado || modalEstado.id, nuevoEstado);
      alert(`✅ Estado actualizado a "${nuevoEstado}"`);
      setModalEstado(null);
      setNuevoEstado('');
      cargarPedidos();
    } catch (error) {
      alert(error.response?.data?.message || 'Error al actualizar estado');
    } finally {
      setProcesando(false);
    }
  };

  const handleConfirmarEntrega = async (apartado) => {
    if (!window.confirm('¿Confirmar que el producto fue entregado al cliente?')) return;
    try {
      await empleadoService.confirmarEntrega(apartado.id_apartado || apartado.id);
      alert('✅ Entrega confirmada');
      cargarPedidos();
    } catch (error) {
      alert('Error al confirmar la entrega');
    }
  };

  const pedidosFiltrados = apartados.filter((a) => {
    const term = busqueda.toLowerCase();
    return (
      (a.producto || a.nombre_producto || '').toLowerCase().includes(term) ||
      (a.cliente || a.nombre_cliente || '').toLowerCase().includes(term)
    );
  });

  const porEstado = (estado) => pedidosFiltrados.filter(
    (a) => (a.estado_envio || 'preparacion') === estado
  );

  const sidebarLinks = (
    <nav className="emp-nav">
      <Link to="/empleado" className="emp-nav-link">📊 Dashboard</Link>
      <Link to="/empleado/venta" className="emp-nav-link">🛒 Punto de Venta</Link>
      <Link to="/empleado/clientes" className="emp-nav-link">👥 Clientes</Link>
      <Link to="/empleado/apartados" className="emp-nav-link">🔖 Apartados</Link>
      <Link to="/empleado/pedidos" className="emp-nav-link active">📦 Pedidos / Envíos</Link>
      <Link to="/empleado/inventario" className="emp-nav-link">📋 Inventario</Link>
      <Link to="/empleado/reportes" className="emp-nav-link">📈 Mis Reportes</Link>
    </nav>
  );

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
        <aside className="emp-sidebar">{sidebarLinks}</aside>

        <main className="emp-main">
          <div className="emp-page-header">
            <h2>📦 Pedidos y Envíos</h2>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '2px solid #e5e7eb' }}>
            {['pedidos', 'envio'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  padding: '0.6rem 1.2rem',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: tab === t ? 700 : 400,
                  color: tab === t ? '#7c3aed' : '#6b7280',
                  borderBottom: tab === t ? '2px solid #7c3aed' : '2px solid transparent',
                  marginBottom: '-2px',
                  fontFamily: 'Poppins, sans-serif',
                }}
              >
                {t === 'pedidos' ? '📦 Preparar Pedidos' : '🚚 Estado de Envío'}
              </button>
            ))}
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <input
              className="emp-search-input"
              type="text"
              placeholder="Buscar por producto o cliente..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="emp-loading"><div className="emp-spinner"></div><p>Cargando pedidos...</p></div>
          ) : tab === 'pedidos' ? (
            /* ── Tab Preparar Pedidos ── */
            <div className="emp-table-wrap">
              {pedidosFiltrados.length === 0 ? (
                <div className="emp-empty">
                  <div className="emp-empty-icon">📦</div>
                  <p>No hay pedidos pendientes de preparar</p>
                </div>
              ) : (
                <table className="emp-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Producto</th>
                      <th>Cliente</th>
                      <th>Estado envío</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFiltrados.map((ap) => (
                      <tr key={ap.id_apartado || ap.id}>
                        <td>#{ap.id_apartado || ap.id}</td>
                        <td><strong>{ap.producto || ap.nombre_producto || '—'}</strong></td>
                        <td>{ap.cliente || ap.nombre_cliente || '—'}</td>
                        <td>
                          <span className={`emp-badge ${ap.estado_envio || 'preparacion'}`}>
                            {ap.estado_envio || 'En preparación'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              className="emp-btn emp-btn-warning"
                              style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                              onClick={() => handlePrepararPedido(ap)}
                            >
                              📦 Preparar
                            </button>
                            <button
                              className="emp-btn emp-btn-success"
                              style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                              onClick={() => handleConfirmarEntrega(ap)}
                            >
                              ✅ Entregado
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            /* ── Tab Estado de Envío ── */
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
              {ESTADOS_ENVIO.map((estado) => {
                const items = porEstado(estado);
                return (
                  <div key={estado} style={{
                    background: 'white',
                    borderRadius: 12,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      padding: '0.75rem 1rem',
                      background: estado === 'preparacion' ? '#fef3c7' : estado === 'camino' ? '#e0f2fe' : '#d1fae5',
                      borderBottom: '1px solid #e5e7eb'
                    }}>
                      <span className={`emp-badge ${estado}`} style={{ fontSize: '0.85rem' }}>
                        {estado === 'preparacion' ? '📦 En preparación' :
                         estado === 'camino' ? '🚚 En camino' : '✅ Entregado'}
                      </span>
                      <span style={{ float: 'right', fontSize: '0.8rem', color: '#6b7280' }}>
                        {items.length}
                      </span>
                    </div>
                    <div style={{ padding: '0.75rem' }}>
                      {items.length === 0 ? (
                        <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.85rem', padding: '1rem 0' }}>
                          Sin pedidos
                        </p>
                      ) : (
                        items.map((ap) => (
                          <div key={ap.id_apartado || ap.id} style={{
                            padding: '0.75rem',
                            border: '1px solid #f3f4f6',
                            borderRadius: 8,
                            marginBottom: '0.5rem'
                          }}>
                            <strong style={{ fontSize: '0.88rem' }}>{ap.producto || ap.nombre_producto}</strong>
                            <p style={{ margin: '0.25rem 0 0.5rem', fontSize: '0.8rem', color: '#6b7280' }}>
                              {ap.cliente || ap.nombre_cliente} — #{ap.id_apartado || ap.id}
                            </p>
                            <button
                              className="emp-btn emp-btn-primary"
                              style={{ fontSize: '0.75rem', padding: '0.3rem 0.7rem', width: '100%' }}
                              onClick={() => { setModalEstado(ap); setNuevoEstado(''); }}
                            >
                              ✏️ Cambiar estado
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Modal cambiar estado */}
      {modalEstado && (
        <div className="emp-modal-overlay" onClick={() => setModalEstado(null)}>
          <div className="emp-modal" onClick={(e) => e.stopPropagation()}>
            <h3>🚚 Actualizar Estado de Envío</h3>
            <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '1rem' }}>
              Pedido #{modalEstado.id_apartado || modalEstado.id} — {modalEstado.producto || modalEstado.nombre_producto}
            </p>
            <div className="emp-form-group">
              <label>Nuevo estado *</label>
              <select value={nuevoEstado} onChange={(e) => setNuevoEstado(e.target.value)}>
                <option value="">Seleccionar estado...</option>
                <option value="preparacion">📦 En preparación</option>
                <option value="camino">🚚 En camino</option>
                <option value="entregado">✅ Entregado</option>
              </select>
            </div>
            <div className="emp-modal-actions">
              <button className="emp-btn emp-btn-outline" onClick={() => setModalEstado(null)}>Cancelar</button>
              <button className="emp-btn emp-btn-primary" onClick={handleActualizarEstado} disabled={procesando}>
                {procesando ? 'Actualizando...' : '✅ Actualizar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmpleadoPedidos;
