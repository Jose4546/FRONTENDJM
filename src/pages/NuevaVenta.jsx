// src/pages/NuevaVenta.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import productosService from '../services/productosService';
import clientesService from '../services/clientesService';
import ventasService from '../services/ventasService';
import './NuevaVenta.css';

// ─── Helpers ───────────────────────────────────────────────────────────────────
const fmtCurrency = (n) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n || 0);

const fmtHora = () =>
  new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

const fmtFecha = () =>
  new Date().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });

const genFolio = () => `JM-${Date.now().toString(36).toUpperCase()}`;

const METODOS = [
  { value: 'efectivo',      label: 'Efectivo',       icon: '💵' },
  { value: 'tarjeta',       label: 'Tarjeta',        icon: '💳' },
  { value: 'transferencia', label: 'Transferencia',  icon: '🏦' },
  { value: 'otro',          label: 'Otro',           icon: '💰' },
];

// ─── Sidebar nav (reutilizable igual al Empleado) ─────────────────────────────
const Sidebar = () => (
  <aside className="pos-sidebar">
    <nav className="pos-nav">
      <Link to="/empleado"            className="pos-nav-link">📊 Dashboard</Link>
      <Link to="/empleado/venta"      className="pos-nav-link active">🛒 Punto de Venta</Link>
      <Link to="/empleado/clientes"   className="pos-nav-link">👥 Clientes</Link>
      <Link to="/empleado/apartados"  className="pos-nav-link">🔖 Apartados</Link>
      <Link to="/empleado/pedidos"    className="pos-nav-link">📦 Pedidos / Envíos</Link>
      <Link to="/empleado/inventario" className="pos-nav-link">📋 Inventario</Link>
      <Link to="/empleado/reportes"   className="pos-nav-link">📈 Mis Reportes</Link>
    </nav>
  </aside>
);

// ─── Modal de ticket ───────────────────────────────────────────────────────────
const TicketModal = ({ ventaData, carrito, cliente, metodoPago, descuento, cambio, pagoCon, onNuevaVenta, onVerHistorial }) => {
  const subtotal = carrito.reduce((s, p) => s + p.precio_unitario * p.cantidad, 0);
  const total = subtotal - descuento;

  return (
    <div className="pos-modal-overlay">
      <div className="pos-modal">
        <div className="pos-modal-success-icon">✅</div>
        <h2>¡Venta Completada!</h2>
        <p className="pos-modal-sub">Folio: <strong>{ventaData?.folio || '—'}</strong></p>

        {/* Ticket imprimible */}
        <div className="pos-ticket-receipt">
          <div className="pos-ticket-receipt-header">
            <h4>🧸 Juguetería Martínez</h4>
            <p>{fmtFecha()} · {fmtHora()}</p>
            {cliente && <p>{cliente.first_name} {cliente.last_name}</p>}
          </div>

          {carrito.map((p) => (
            <div key={p.id_producto} className="pos-receipt-row">
              <span>{p.nombre} ×{p.cantidad}</span>
              <span>{fmtCurrency(p.precio_unitario * p.cantidad)}</span>
            </div>
          ))}

          <hr className="pos-receipt-divider" />

          {descuento > 0 && (
            <div className="pos-receipt-row">
              <span>Descuento</span>
              <span>-{fmtCurrency(descuento)}</span>
            </div>
          )}

          <div className="pos-receipt-total">
            <span>TOTAL</span>
            <span>{fmtCurrency(total)}</span>
          </div>

          {metodoPago === 'efectivo' && pagoCon > 0 && (
            <>
              <div className="pos-receipt-row" style={{ marginTop: '0.35rem' }}>
                <span>Con:</span>
                <span>{fmtCurrency(pagoCon)}</span>
              </div>
              <div className="pos-receipt-cambio">
                <span>Cambio:</span>
                <span>{fmtCurrency(Math.max(pagoCon - total, 0))}</span>
              </div>
            </>
          )}

          <div className="pos-receipt-row" style={{ marginTop: '0.35rem' }}>
            <span>Pago:</span>
            <span>{METODOS.find(m => m.value === metodoPago)?.label}</span>
          </div>

          <div className="pos-receipt-footer">
            ¡Gracias por su compra! Vuelva pronto 🎉
          </div>
        </div>

        <div className="pos-modal-actions">
          <button className="pos-btn-nueva-venta" onClick={onNuevaVenta}>
            🛒 Nueva Venta
          </button>
          <button className="pos-btn-ver-historial" onClick={onVerHistorial}>
            📋 Ver Historial
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Componente principal ──────────────────────────────────────────────────────
const NuevaVenta = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // ── Estado de datos ──
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [guardando, setGuardando] = useState(false);

  // ── Estado del carrito ──
  const [carrito, setCarrito]                     = useState([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [metodoPago, setMetodoPago]               = useState('efectivo');
  const [descuento, setDescuento]                 = useState('');
  const [pagoCon, setPagoCon]                     = useState('');
  const [notas, setNotas]                         = useState('');

  // ── Búsqueda de productos ──
  const [busqProducto, setBusqProducto]   = useState('');
  const [filtProductos, setFiltProductos] = useState([]);
  const [showDropProd, setShowDropProd]   = useState(false);
  const refProd = useRef(null);

  // ── Búsqueda de clientes ──
  const [busqCliente, setBusqCliente]     = useState('');
  const [filtClientes, setFiltClientes]   = useState([]);
  const [showDropCli, setShowDropCli]     = useState(false);
  const refCli = useRef(null);

  // ── Hora en tiempo real ──
  const [hora, setHora] = useState(fmtHora());

  // ── Modal ticket ──
  const [ventaCompletada, setVentaCompletada] = useState(null);

  // Reloj
  useEffect(() => {
    const t = setInterval(() => setHora(fmtHora()), 30000);
    return () => clearInterval(t);
  }, []);

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    const handler = (e) => {
      if (refProd.current && !refProd.current.contains(e.target)) setShowDropProd(false);
      if (refCli.current  && !refCli.current.contains(e.target))  setShowDropCli(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Carga inicial
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [prodData, cliData] = await Promise.all([
          productosService.getAll(),
          clientesService.getAll(),
        ]);
        setProductos(prodData.filter(p => p.cantidad > 0));
        setClientes(cliData);
      } catch {
        alert('Error al cargar datos del servidor.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Filtro de productos
  useEffect(() => {
    if (busqProducto.trim().length > 0) {
      const q = busqProducto.toLowerCase();
      setFiltProductos(
        productos.filter(p =>
          p.nombre.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q))
        ).slice(0, 8)
      );
      setShowDropProd(true);
    } else {
      setShowDropProd(false);
    }
  }, [busqProducto, productos]);

  // Filtro de clientes
  useEffect(() => {
    if (busqCliente.trim().length > 0) {
      const q = busqCliente.toLowerCase();
      setFiltClientes(
        clientes.filter(c =>
          c.first_name?.toLowerCase().includes(q) ||
          c.last_name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q)
        ).slice(0, 6)
      );
      setShowDropCli(true);
    } else {
      setShowDropCli(false);
    }
  }, [busqCliente, clientes]);

  // ── Acciones del carrito ───────────────────────────────────────────────────
  const agregarProducto = (producto) => {
    setCarrito(prev => {
      const existe = prev.find(p => p.id_producto === producto.id_producto);
      if (existe) {
        if (existe.cantidad >= producto.cantidad) {
          alert(`Stock máximo disponible: ${producto.cantidad}`);
          return prev;
        }
        return prev.map(p =>
          p.id_producto === producto.id_producto
            ? { ...p, cantidad: p.cantidad + 1 }
            : p
        );
      }
      return [...prev, {
        id_producto: producto.id_producto,
        nombre: producto.nombre,
        precio_unitario: producto.precio,
        cantidad: 1,
        stock_disponible: producto.cantidad,
        imagen: producto.imagen,
        sku: producto.sku,
      }];
    });
    setBusqProducto('');
    setShowDropProd(false);
  };

  const actualizarCantidad = (id_producto, val) => {
    const n = parseInt(val);
    if (isNaN(n) || n <= 0) { eliminarProducto(id_producto); return; }
    setCarrito(prev => prev.map(p => {
      if (p.id_producto !== id_producto) return p;
      if (n > p.stock_disponible) {
        alert(`Stock disponible: ${p.stock_disponible}`);
        return p;
      }
      return { ...p, cantidad: n };
    }));
  };

  const eliminarProducto = (id_producto) =>
    setCarrito(prev => prev.filter(p => p.id_producto !== id_producto));

  const limpiarVenta = () => {
    setCarrito([]);
    setClienteSeleccionado(null);
    setMetodoPago('efectivo');
    setDescuento('');
    setPagoCon('');
    setNotas('');
  };

  // ── Cálculos ───────────────────────────────────────────────────────────────
  const subtotal    = carrito.reduce((s, p) => s + p.precio_unitario * p.cantidad, 0);
  const descuentoN  = parseFloat(descuento) || 0;
  const total       = Math.max(subtotal - descuentoN, 0);
  const pagoConN    = parseFloat(pagoCon) || 0;
  const cambio      = pagoConN - total;

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (carrito.length === 0)       { alert('Agrega al menos un producto al carrito.'); return; }
    if (!clienteSeleccionado)       { alert('Selecciona un cliente para continuar.');   return; }
    if (metodoPago === 'efectivo' && pagoConN > 0 && pagoConN < total) {
      alert('El monto recibido es menor al total de la venta.');
      return;
    }

    try {
      setGuardando(true);
      const resultado = await ventasService.create({
        id_usuario: clienteSeleccionado.id,
        metodo_pago: metodoPago,
        descuento: descuentoN,
        notas,
        productos: carrito.map(p => ({
          id_producto: p.id_producto,
          cantidad: p.cantidad,
          precio_unitario: p.precio_unitario,
        })),
      });
      setVentaCompletada(resultado);
    } catch (error) {
      alert(error.response?.data?.details || 'Error al procesar la venta. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="pos-body">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', color: '#6b7280' }}>
          <div className="pos-spinner" />
          Cargando punto de venta...
        </div>
      </div>
    );
  }

  return (
    <div className="pos-body">
      {/* Header */}
      <header className="pos-header">
        <div className="pos-header-inner">
          <div className="pos-header-left">
            <div className="pos-logo">JM</div>
            <div>
              <h1 className="pos-header-title">Juguetería Martínez</h1>
              <p className="pos-header-sub">Panel de Empleado</p>
            </div>
          </div>
          <div className="pos-header-right">
            <span className="pos-badge-hora">🕐 {hora}</span>
            <span className="pos-user-chip">
              👤 {user.first_name || user.username || 'Empleado'}
            </span>
            <button className="pos-logout-btn" onClick={handleLogout} title="Cerrar sesión">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div className="pos-layout">
        <Sidebar />

        <main className="pos-main">
          {/* Barra de sección */}
          <div className="pos-section-bar">
            <div>
              <h2>🛒 Punto de Venta</h2>
              <p>Registra ventas presenciales · {fmtFecha()}</p>
            </div>
            <Link to="/empleado" className="pos-btn-back">
              ← Dashboard
            </Link>
          </div>

          {/* Grid POS */}
          <form onSubmit={handleSubmit}>
            <div className="pos-grid">

              {/* ── Panel izquierdo: productos ── */}
              <div className="pos-panel-productos">
                <div className="pos-panel-header">
                  <h3>🛒 Carrito</h3>
                  <span className="pos-count-chip">{carrito.length} producto{carrito.length !== 1 ? 's' : ''}</span>
                </div>

                {/* Búsqueda */}
                <div className="pos-search-wrap" ref={refProd}>
                  <span className="pos-search-icon">🔍</span>
                  <input
                    className="pos-search-input"
                    type="text"
                    placeholder="Buscar por nombre o SKU y presiona Enter..."
                    value={busqProducto}
                    onChange={e => setBusqProducto(e.target.value)}
                    autoComplete="off"
                  />

                  {showDropProd && (
                    <div className="pos-dropdown">
                      {filtProductos.length === 0 ? (
                        <div className="pos-dropdown-empty">Sin resultados para "{busqProducto}"</div>
                      ) : (
                        filtProductos.map(p => (
                          <div
                            key={p.id_producto}
                            className="pos-dropdown-item"
                            onClick={() => agregarProducto(p)}
                          >
                            {p.imagen
                              ? <img className="pos-dropdown-img" src={p.imagen.split(',')[0]} alt={p.nombre} onError={e => e.target.style.display = 'none'} />
                              : <div className="pos-dropdown-img-placeholder">🧸</div>
                            }
                            <div className="pos-dropdown-info">
                              <strong>{p.nombre}</strong>
                              <p className="pos-dropdown-meta">SKU: {p.sku || '—'}</p>
                            </div>
                            <span className={`pos-dropdown-stock ${p.cantidad <= 5 ? 'low' : ''}`}>
                              {p.cantidad} uds
                            </span>
                            <span className="pos-dropdown-price">{fmtCurrency(p.precio)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Lista del carrito */}
                <div className="pos-cart-list">
                  {carrito.length === 0 ? (
                    <div className="pos-empty-cart">
                      <span className="pos-empty-icon">🛒</span>
                      <p>Carrito vacío</p>
                      <small>Busca productos arriba para agregarlos</small>
                    </div>
                  ) : (
                    carrito.map(p => (
                      <div key={p.id_producto} className="pos-cart-item">
                        {p.imagen
                          ? <img className="pos-cart-img" src={p.imagen.split(',')[0]} alt={p.nombre} onError={e => e.target.style.display = 'none'} />
                          : <div className="pos-cart-img-placeholder">🧸</div>
                        }
                        <div className="pos-cart-info">
                          <strong>{p.nombre}</strong>
                          <p className="pos-cart-unitprice">{fmtCurrency(p.precio_unitario)} c/u · Stock: {p.stock_disponible}</p>
                        </div>

                        <div className="pos-qty-ctrl">
                          <button type="button" className="pos-qty-btn"
                            onClick={() => actualizarCantidad(p.id_producto, p.cantidad - 1)}>
                            −
                          </button>
                          <input
                            className="pos-qty-input"
                            type="number"
                            value={p.cantidad}
                            min="1"
                            max={p.stock_disponible}
                            onChange={e => actualizarCantidad(p.id_producto, e.target.value)}
                          />
                          <button type="button" className="pos-qty-btn"
                            onClick={() => actualizarCantidad(p.id_producto, p.cantidad + 1)}>
                            +
                          </button>
                        </div>

                        <span className="pos-cart-subtotal">
                          {fmtCurrency(p.precio_unitario * p.cantidad)}
                        </span>

                        <button type="button" className="pos-cart-del"
                          onClick={() => eliminarProducto(p.id_producto)} title="Quitar">
                          🗑️
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* ── Panel derecho: ticket / pago ── */}
              <div className="pos-panel-ticket">
                <div className="pos-ticket-header">
                  <h3>🧾 Resumen de Venta</h3>
                  <p>{fmtFecha()} · {hora} · {user.first_name || 'Empleado'}</p>
                </div>

                <div className="pos-ticket-body">

                  {/* Cliente */}
                  <div>
                    <p className="pos-field-label">👤 Cliente *</p>
                    {clienteSeleccionado ? (
                      <div className="pos-cliente-seleccionado">
                        <div className="pos-cliente-avatar">
                          {clienteSeleccionado.first_name?.charAt(0)}{clienteSeleccionado.last_name?.charAt(0)}
                        </div>
                        <div className="pos-cliente-datos">
                          <strong>{clienteSeleccionado.first_name} {clienteSeleccionado.last_name}</strong>
                          <span>{clienteSeleccionado.email}</span>
                        </div>
                        <button
                          type="button"
                          className="pos-btn-cambiar"
                          onClick={() => { setClienteSeleccionado(null); setBusqCliente(''); }}
                        >
                          Cambiar
                        </button>
                      </div>
                    ) : (
                      <div style={{ position: 'relative' }} ref={refCli}>
                        <input
                          className="pos-input"
                          type="text"
                          placeholder="Buscar cliente por nombre o email..."
                          value={busqCliente}
                          onChange={e => setBusqCliente(e.target.value)}
                          autoComplete="off"
                        />
                        {showDropCli && (
                          <div className="pos-dropdown-cliente">
                            {filtClientes.length === 0 ? (
                              <div className="pos-dropdown-empty">Sin resultados</div>
                            ) : (
                              filtClientes.map(c => (
                                <div
                                  key={c.id}
                                  className="pos-cliente-item"
                                  onClick={() => { setClienteSeleccionado(c); setBusqCliente(''); setShowDropCli(false); }}
                                >
                                  <div className="pos-cliente-avatar" style={{ width: 34, height: 34, fontSize: '0.8rem' }}>
                                    {c.first_name?.charAt(0)}{c.last_name?.charAt(0)}
                                  </div>
                                  <div>
                                    <strong style={{ fontSize: '0.875rem', color: '#1f2937' }}>
                                      {c.first_name} {c.last_name}
                                    </strong>
                                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>{c.email}</p>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Método de pago */}
                  <div>
                    <p className="pos-field-label">💳 Método de Pago *</p>
                    <div className="pos-metodo-grid">
                      {METODOS.map(m => (
                        <button
                          key={m.value}
                          type="button"
                          className={`pos-metodo-btn ${metodoPago === m.value ? 'selected' : ''}`}
                          onClick={() => setMetodoPago(m.value)}
                        >
                          <span className="pos-metodo-icon">{m.icon}</span>
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Descuento */}
                  <div>
                    <p className="pos-field-label">🏷️ Descuento</p>
                    <div className="pos-input-prefix">
                      <span className="prefix-symbol">$</span>
                      <input
                        className="pos-input"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={descuento}
                        onChange={e => setDescuento(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Calculadora de cambio (solo efectivo) */}
                  {metodoPago === 'efectivo' && (
                    <div>
                      <p className="pos-field-label">💵 Pago con (efectivo)</p>
                      <div className="pos-input-prefix" style={{ marginBottom: '0.6rem' }}>
                        <span className="prefix-symbol">$</span>
                        <input
                          className="pos-input"
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="0.00"
                          value={pagoCon}
                          onChange={e => setPagoCon(e.target.value)}
                        />
                      </div>
                      {pagoConN > 0 && (
                        <div className="pos-cambio-section">
                          <div className="pos-cambio-row">
                            <span className="pos-cambio-label">💰 Cambio:</span>
                            <span className={`pos-cambio-result ${cambio < 0 ? 'negative' : ''}`}>
                              {cambio < 0 ? `Faltan ${fmtCurrency(Math.abs(cambio))}` : fmtCurrency(cambio)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notas */}
                  <div>
                    <p className="pos-field-label">📝 Notas</p>
                    <textarea
                      className="pos-textarea"
                      rows={2}
                      placeholder="Notas adicionales de la venta..."
                      value={notas}
                      onChange={e => setNotas(e.target.value)}
                    />
                  </div>

                  {/* Totales */}
                  <div className="pos-totales">
                    <div className="pos-total-row">
                      <span>Subtotal</span>
                      <strong>{fmtCurrency(subtotal)}</strong>
                    </div>
                    {descuentoN > 0 && (
                      <div className="pos-total-row descuento">
                        <span>Descuento</span>
                        <strong>−{fmtCurrency(descuentoN)}</strong>
                      </div>
                    )}
                    <div className="pos-total-row final">
                      <span>TOTAL</span>
                      <strong>{fmtCurrency(total)}</strong>
                    </div>
                  </div>

                </div>

                {/* Footer con botones */}
                <div className="pos-ticket-footer">
                  <button
                    type="submit"
                    className="pos-btn-cobrar"
                    disabled={guardando || carrito.length === 0 || !clienteSeleccionado}
                  >
                    {guardando ? '⏳ Procesando...' : `💜 Cobrar ${fmtCurrency(total)}`}
                  </button>
                  <button
                    type="button"
                    className="pos-btn-limpiar"
                    onClick={limpiarVenta}
                    disabled={guardando}
                  >
                    🗑️ Limpiar venta
                  </button>
                </div>
              </div>

            </div>
          </form>
        </main>
      </div>

      {/* Modal de confirmación + ticket */}
      {ventaCompletada && (
        <TicketModal
          ventaData={ventaCompletada}
          carrito={carrito}
          cliente={clienteSeleccionado}
          metodoPago={metodoPago}
          descuento={descuentoN}
          cambio={cambio}
          pagoCon={pagoConN}
          onNuevaVenta={() => { setVentaCompletada(null); limpiarVenta(); }}
          onVerHistorial={() => navigate('/empleado/reportes')}
        />
      )}
    </div>
  );
};

export default NuevaVenta;
