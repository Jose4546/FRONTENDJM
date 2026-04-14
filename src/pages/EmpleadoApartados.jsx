import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import empleadoService from '../services/empleadoService';
import './Empleado.css';

const EmpleadoApartados = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [apartados, setApartados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('activo');
  const [busqueda, setBusqueda] = useState('');

  // Modales
  const [modalAbono, setModalAbono] = useState(null);
  const [modalCancelar, setModalCancelar] = useState(null);
  const [modalConvertir, setModalConvertir] = useState(null);
  const [montoAbono, setMontoAbono] = useState('');
  const [motivoCancelacion, setMotivoCancelacion] = useState('');
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    cargarApartados();
  }, [filtro]);

  // Abrir modal de abono si viene query param
  useEffect(() => {
    if (searchParams.get('accion') === 'abonar' && apartados.length > 0) {
      setModalAbono(apartados[0]);
    }
  }, [searchParams, apartados]);

  const cargarApartados = async () => {
    try {
      setLoading(true);
      const data = await empleadoService.getApartados({ estado: filtro });
      setApartados(Array.isArray(data) ? data : data?.apartados || []);
    } catch (error) {
      console.error('Error cargando apartados:', error);
      setApartados([]);
    } finally {
      setLoading(false);
    }
  };

  const handleValidarAbono = async () => {
    if (!montoAbono || parseFloat(montoAbono) <= 0) return alert('Ingresa un monto válido');
    try {
      setProcesando(true);
      await empleadoService.validarAbono(modalAbono.id_apartado || modalAbono.id, parseFloat(montoAbono));
      alert('✅ Abono registrado correctamente');
      setModalAbono(null);
      setMontoAbono('');
      cargarApartados();
    } catch (error) {
      alert(error.response?.data?.message || 'Error al registrar el abono');
    } finally {
      setProcesando(false);
    }
  };

  const handleConvertirVenta = async () => {
    try {
      setProcesando(true);
      const res = await empleadoService.convertirAVenta(modalConvertir.id_apartado || modalConvertir.id);
      alert(`✅ Apartado convertido a venta.\nFolio: ${res.folio || ''}`);
      setModalConvertir(null);
      cargarApartados();
    } catch (error) {
      alert(error.response?.data?.message || 'Error al convertir a venta');
    } finally {
      setProcesando(false);
    }
  };

  const handleCancelar = async () => {
    if (!motivoCancelacion.trim()) return alert('Ingresa el motivo de cancelación');
    try {
      setProcesando(true);
      await empleadoService.cancelarApartado(modalCancelar.id_apartado || modalCancelar.id, motivoCancelacion);
      alert('✅ Apartado cancelado');
      setModalCancelar(null);
      setMotivoCancelacion('');
      cargarApartados();
    } catch (error) {
      alert(error.response?.data?.message || 'Error al cancelar el apartado');
    } finally {
      setProcesando(false);
    }
  };

  const handleCancelarVencidos = async () => {
    if (!window.confirm('¿Cancelar todos los apartados vencidos?')) return;
    try {
      const res = await empleadoService.cancelarApartadosVencidos();
      alert(`✅ ${res.cancelados || 0} apartados vencidos cancelados`);
      cargarApartados();
    } catch (error) {
      alert('Error al cancelar apartados vencidos');
    }
  };

  const handleConfirmarEntrega = async (apartado) => {
    if (!window.confirm(`¿Confirmar entrega de "${apartado.producto || apartado.nombre_producto}"?`)) return;
    try {
      await empleadoService.confirmarEntrega(apartado.id_apartado || apartado.id);
      alert('✅ Entrega confirmada');
      cargarApartados();
    } catch (error) {
      alert('Error al confirmar entrega');
    }
  };

  const formatCurrency = (num) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(num || 0);

  const apartadosFiltrados = apartados.filter((a) => {
    const term = busqueda.toLowerCase();
    return (
      (a.producto || a.nombre_producto || '').toLowerCase().includes(term) ||
      (a.cliente || a.nombre_cliente || '').toLowerCase().includes(term)
    );
  });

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
            <Link to="/empleado/apartados" className="emp-nav-link active">🔖 Apartados</Link>
            <Link to="/empleado/pedidos" className="emp-nav-link">📦 Pedidos / Envíos</Link>
            <Link to="/empleado/inventario" className="emp-nav-link">📋 Inventario</Link>
            <Link to="/empleado/reportes" className="emp-nav-link">📈 Mis Reportes</Link>
          </nav>
        </aside>

        <main className="emp-main">
          <div className="emp-page-header">
            <h2>🔖 Gestión de Apartados</h2>
            <button className="emp-btn emp-btn-danger" onClick={handleCancelarVencidos}>
              ❌ Cancelar vencidos
            </button>
          </div>

          {/* Filtros */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            {['activo', 'liquidado', 'vencido', 'cancelado'].map((estado) => (
              <button
                key={estado}
                className={`emp-btn ${filtro === estado ? 'emp-btn-primary' : 'emp-btn-outline'}`}
                onClick={() => setFiltro(estado)}
                style={{ textTransform: 'capitalize' }}
              >
                {estado === 'activo' ? '✅ Activos' :
                 estado === 'liquidado' ? '💰 Liquidados' :
                 estado === 'vencido' ? '⏰ Vencidos' : '❌ Cancelados'}
              </button>
            ))}
          </div>

          <div className="emp-table-wrap">
            <div className="emp-table-toolbar">
              <input
                className="emp-search-input"
                type="text"
                placeholder="Buscar por producto o cliente..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                {apartadosFiltrados.length} apartados
              </span>
            </div>

            {loading ? (
              <div className="emp-loading"><div className="emp-spinner"></div><p>Cargando...</p></div>
            ) : apartadosFiltrados.length === 0 ? (
              <div className="emp-empty">
                <div className="emp-empty-icon">🔖</div>
                <p>No hay apartados {filtro === 'activo' ? 'activos' : `con estado "${filtro}"`}</p>
              </div>
            ) : (
              <table className="emp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Producto</th>
                    <th>Cliente</th>
                    <th>Total</th>
                    <th>Abonado</th>
                    <th>Pendiente</th>
                    <th>Progreso</th>
                    <th>Vence</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {apartadosFiltrados.map((ap) => {
                    const total = parseFloat(ap.total || ap.precio_total || 0);
                    const abonado = parseFloat(ap.abonado || ap.monto_pagado || 0);
                    const pendiente = total - abonado;
                    const progreso = total > 0 ? Math.min(100, Math.round((abonado / total) * 100)) : 0;

                    return (
                      <tr key={ap.id_apartado || ap.id}>
                        <td>#{ap.id_apartado || ap.id}</td>
                        <td><strong>{ap.producto || ap.nombre_producto || '—'}</strong></td>
                        <td>{ap.cliente || ap.nombre_cliente || '—'}</td>
                        <td>{formatCurrency(total)}</td>
                        <td>{formatCurrency(abonado)}</td>
                        <td style={{ color: pendiente > 0 ? '#ef4444' : '#22c55e', fontWeight: 600 }}>
                          {formatCurrency(pendiente)}
                        </td>
                        <td style={{ minWidth: 100 }}>
                          <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{progreso}%</span>
                          <div className="emp-progress-bar">
                            <div className="emp-progress-fill" style={{ width: `${progreso}%` }}></div>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                          {ap.fecha_limite ? new Date(ap.fecha_limite).toLocaleDateString('es-MX') : '—'}
                        </td>
                        <td>
                          <span className={`emp-badge ${ap.estado || filtro}`}>
                            {ap.estado || filtro}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {(ap.estado === 'activo' || filtro === 'activo') && (
                              <>
                                <button className="emp-btn emp-btn-success" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                                  onClick={() => { setModalAbono(ap); setMontoAbono(''); }}>
                                  💰 Abonar
                                </button>
                                {pendiente <= 0 && (
                                  <button className="emp-btn emp-btn-primary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                                    onClick={() => setModalConvertir(ap)}>
                                    🛒 Venta
                                  </button>
                                )}
                                <button className="emp-btn emp-btn-warning" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                                  onClick={() => handleConfirmarEntrega(ap)}>
                                  📦 Entrega
                                </button>
                                <button className="emp-btn emp-btn-danger" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                                  onClick={() => { setModalCancelar(ap); setMotivoCancelacion(''); }}>
                                  ❌
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {/* Modal Abono */}
      {modalAbono && (
        <div className="emp-modal-overlay" onClick={() => setModalAbono(null)}>
          <div className="emp-modal" onClick={(e) => e.stopPropagation()}>
            <h3>💰 Validar Abono</h3>
            <p style={{ color: '#6b7280', marginBottom: '1rem', fontSize: '0.9rem' }}>
              Apartado #{modalAbono.id_apartado || modalAbono.id} — {modalAbono.producto || modalAbono.nombre_producto}
            </p>
            <div className="emp-form-group">
              <label>Monto recibido del cliente *</label>
              <input
                type="number" min="0.01" step="0.01"
                placeholder="0.00"
                value={montoAbono}
                onChange={(e) => setMontoAbono(e.target.value)}
                autoFocus
              />
            </div>
            <div className="emp-modal-actions">
              <button className="emp-btn emp-btn-outline" onClick={() => setModalAbono(null)}>Cancelar</button>
              <button className="emp-btn emp-btn-success" onClick={handleValidarAbono} disabled={procesando}>
                {procesando ? 'Registrando...' : '✅ Confirmar abono'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Convertir a Venta */}
      {modalConvertir && (
        <div className="emp-modal-overlay" onClick={() => setModalConvertir(null)}>
          <div className="emp-modal" onClick={(e) => e.stopPropagation()}>
            <h3>🛒 Convertir a Venta</h3>
            <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              ¿Confirmas que el apartado <strong>#{modalConvertir.id_apartado || modalConvertir.id}</strong> está
              completamente liquidado y se cerrará como venta?
            </p>
            <div className="emp-modal-actions">
              <button className="emp-btn emp-btn-outline" onClick={() => setModalConvertir(null)}>Cancelar</button>
              <button className="emp-btn emp-btn-primary" onClick={handleConvertirVenta} disabled={procesando}>
                {procesando ? 'Procesando...' : '✅ Convertir a venta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cancelar */}
      {modalCancelar && (
        <div className="emp-modal-overlay" onClick={() => setModalCancelar(null)}>
          <div className="emp-modal" onClick={(e) => e.stopPropagation()}>
            <h3>❌ Cancelar Apartado</h3>
            <p style={{ color: '#6b7280', marginBottom: '1rem', fontSize: '0.9rem' }}>
              Apartado #{modalCancelar.id_apartado || modalCancelar.id} — {modalCancelar.producto || modalCancelar.nombre_producto}
            </p>
            <div className="emp-form-group">
              <label>Motivo de cancelación *</label>
              <textarea rows="3" placeholder="Ej: Solicitud del cliente..."
                value={motivoCancelacion}
                onChange={(e) => setMotivoCancelacion(e.target.value)} />
            </div>
            <div className="emp-modal-actions">
              <button className="emp-btn emp-btn-outline" onClick={() => setModalCancelar(null)}>Atrás</button>
              <button className="emp-btn emp-btn-danger" onClick={handleCancelar} disabled={procesando}>
                {procesando ? 'Cancelando...' : '❌ Confirmar cancelación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmpleadoApartados;
