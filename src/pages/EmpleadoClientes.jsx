import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import empleadoService from '../services/empleadoService';
import './Empleado.css';

const EmpleadoClientes = () => {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [clienteDetalle, setClienteDetalle] = useState(null);

  useEffect(() => {
    cargarClientes();
  }, []);

  const cargarClientes = async () => {
    try {
      setLoading(true);
      const data = await empleadoService.getClientes();
      setClientes(Array.isArray(data) ? data : data?.clientes || []);
    } catch (error) {
      console.error('Error cargando clientes:', error);
      setClientes([]);
    } finally {
      setLoading(false);
    }
  };

  const clientesFiltrados = clientes.filter((c) => {
    const term = busqueda.toLowerCase();
    return (
      (c.first_name || '').toLowerCase().includes(term) ||
      (c.last_name || '').toLowerCase().includes(term) ||
      (c.email || '').toLowerCase().includes(term) ||
      (c.phone || '').toLowerCase().includes(term)
    );
  });

  const getInitials = (c) =>
    `${(c.first_name || '?').charAt(0)}${(c.last_name || '').charAt(0)}`.toUpperCase();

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
            <Link to="/empleado/clientes" className="emp-nav-link active">👥 Clientes</Link>
            <Link to="/empleado/apartados" className="emp-nav-link">🔖 Apartados</Link>
            <Link to="/empleado/pedidos" className="emp-nav-link">📦 Pedidos / Envíos</Link>
            <Link to="/empleado/inventario" className="emp-nav-link">📋 Inventario</Link>
            <Link to="/empleado/reportes" className="emp-nav-link">📈 Mis Reportes</Link>
          </nav>
        </aside>

        <main className="emp-main">
          <div className="emp-page-header">
            <h2>👥 Gestión de Clientes</h2>
          </div>

          <div className="emp-table-wrap">
            <div className="emp-table-toolbar">
              <input
                className="emp-search-input"
                type="text"
                placeholder="Buscar por nombre, email o teléfono..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                {clientesFiltrados.length} clientes
              </span>
            </div>

            {loading ? (
              <div className="emp-loading"><div className="emp-spinner"></div><p>Cargando...</p></div>
            ) : clientesFiltrados.length === 0 ? (
              <div className="emp-empty">
                <div className="emp-empty-icon">👥</div>
                <p>No se encontraron clientes</p>
              </div>
            ) : (
              <table className="emp-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Email</th>
                    <th>Teléfono</th>
                    <th>Registro</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {clientesFiltrados.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{
                            width: 36, height: 36,
                            borderRadius: '50%',
                            background: '#ede9fe',
                            color: '#7c3aed',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, fontSize: '0.85rem'
                          }}>
                            {getInitials(c)}
                          </div>
                          <div>
                            <strong>{c.first_name} {c.last_name}</strong>
                          </div>
                        </div>
                      </td>
                      <td>{c.email || '—'}</td>
                      <td>{c.phone || '—'}</td>
                      <td style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                        {c.created_at ? new Date(c.created_at).toLocaleDateString('es-MX') : '—'}
                      </td>
                      <td>
                        <button
                          className="emp-btn emp-btn-outline"
                          style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                          onClick={() => setClienteDetalle(c)}
                        >
                          🔍 Ver detalle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {/* Modal detalle cliente */}
      {clienteDetalle && (
        <div className="emp-modal-overlay" onClick={() => setClienteDetalle(null)}>
          <div className="emp-modal" onClick={(e) => e.stopPropagation()}>
            <h3>👤 Detalle del Cliente</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{
                width: 56, height: 56,
                borderRadius: '50%',
                background: '#ede9fe', color: '#7c3aed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: '1.2rem'
              }}>
                {getInitials(clienteDetalle)}
              </div>
              <div>
                <strong style={{ fontSize: '1.1rem' }}>
                  {clienteDetalle.first_name} {clienteDetalle.last_name}
                </strong>
                <p style={{ margin: 0, color: '#6b7280', fontSize: '0.85rem' }}>{clienteDetalle.email}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.88rem' }}>
              <div><span style={{ color: '#6b7280' }}>Teléfono</span><br /><strong>{clienteDetalle.phone || 'No registrado'}</strong></div>
              <div><span style={{ color: '#6b7280' }}>Registro</span><br /><strong>{clienteDetalle.created_at ? new Date(clienteDetalle.created_at).toLocaleDateString('es-MX') : '—'}</strong></div>
              <div><span style={{ color: '#6b7280' }}>Total compras</span><br /><strong>{clienteDetalle.total_compras || 0}</strong></div>
              <div><span style={{ color: '#6b7280' }}>Puntos / fidelidad</span><br /><strong>{clienteDetalle.puntos || 0}</strong></div>
            </div>

            <div className="emp-modal-actions">
              <button className="emp-btn emp-btn-outline" onClick={() => setClienteDetalle(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmpleadoClientes;
