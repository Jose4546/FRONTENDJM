import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import empleadoService from '../services/empleadoService';
import './Empleado.css';

const EmpleadoInventario = () => {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');

  useEffect(() => {
    cargarInventario();
  }, []);

  const cargarInventario = async () => {
    try {
      setLoading(true);
      const data = await empleadoService.getInventario();
      setProductos(Array.isArray(data) ? data : data?.productos || []);
    } catch (error) {
      console.error('Error cargando inventario:', error);
      setProductos([]);
    } finally {
      setLoading(false);
    }
  };

  const categorias = [...new Set(productos.map((p) => p.categoria).filter(Boolean))];

  const productosFiltrados = productos.filter((p) => {
    const term = busqueda.toLowerCase();
    const matchBusqueda =
      (p.nombre || '').toLowerCase().includes(term) ||
      (p.sku || '').toLowerCase().includes(term);
    const matchCategoria = categoriaFiltro ? p.categoria === categoriaFiltro : true;
    return matchBusqueda && matchCategoria;
  });

  const getStockColor = (cantidad) => {
    if (cantidad === 0) return '#ef4444';
    if (cantidad <= 5) return '#f59e0b';
    return '#22c55e';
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
            <Link to="/empleado/inventario" className="emp-nav-link active">📋 Inventario</Link>
            <Link to="/empleado/reportes" className="emp-nav-link">📈 Mis Reportes</Link>
          </nav>
        </aside>

        <main className="emp-main">
          <div className="emp-page-header">
            <h2>📋 Inventario</h2>
            <span style={{ fontSize: '0.8rem', color: '#9ca3af', background: '#f3f4f6', padding: '0.3rem 0.75rem', borderRadius: 8 }}>
              Solo lectura
            </span>
          </div>

          {/* Filtros */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="emp-search-input"
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <select
              style={{ padding: '0.5rem 1rem', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: '0.9rem', outline: 'none' }}
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categorias.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="emp-table-wrap">
            <div className="emp-table-toolbar">
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                {productosFiltrados.length} productos
              </span>
            </div>

            {loading ? (
              <div className="emp-loading"><div className="emp-spinner"></div><p>Cargando inventario...</p></div>
            ) : productosFiltrados.length === 0 ? (
              <div className="emp-empty">
                <div className="emp-empty-icon">📦</div>
                <p>No se encontraron productos</p>
              </div>
            ) : (
              <table className="emp-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Existencias</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {productosFiltrados.map((p) => (
                    <tr key={p.id_producto || p.id}>
                      <td style={{ fontFamily: 'monospace', color: '#6b7280' }}>{p.sku}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {p.imagen ? (
                            <img
                              src={p.imagen.split(',')[0]}
                              alt={p.nombre}
                              style={{ width: 40, height: 40, objectFit: 'contain', borderRadius: 6, background: '#f9fafb' }}
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          ) : (
                            <div style={{ width: 40, height: 40, background: '#f3f4f6', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📦</div>
                          )}
                          <strong>{p.nombre}</strong>
                        </div>
                      </td>
                      <td style={{ textTransform: 'capitalize', fontSize: '0.85rem' }}>{(p.categoria || '').replace('_', ' ')}</td>
                      <td><strong>{formatCurrency(p.precio)}</strong></td>
                      <td>
                        <span style={{
                          fontWeight: 700,
                          color: getStockColor(p.cantidad),
                          fontSize: '1rem'
                        }}>
                          {p.cantidad ?? p.stock ?? 0}
                        </span>
                      </td>
                      <td>
                        {(p.cantidad ?? p.stock ?? 0) === 0 ? (
                          <span className="emp-badge vencido">Sin stock</span>
                        ) : (p.cantidad ?? p.stock ?? 0) <= 5 ? (
                          <span className="emp-badge preparacion">Stock bajo</span>
                        ) : (
                          <span className="emp-badge activo">Disponible</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default EmpleadoInventario;
