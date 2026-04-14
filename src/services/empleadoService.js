import API from '../api';

const empleadoService = {
  // Apartados
  getApartados: async (params = {}) => {
    const response = await API.get('/apartados', { params });
    return response.data;
  },

  getApartadoById: async (id) => {
    const response = await API.get(`/apartados/${id}`);
    return response.data;
  },

  validarAbono: async (id, monto) => {
    const response = await API.post(`/apartados/${id}/abonar`, { monto });
    return response.data;
  },

  convertirAVenta: async (id) => {
    const response = await API.post(`/apartados/${id}/convertir-venta`);
    return response.data;
  },

  cancelarApartado: async (id, motivo) => {
    const response = await API.post(`/apartados/${id}/cancelar`, { motivo });
    return response.data;
  },

  cancelarApartadosVencidos: async () => {
    const response = await API.post('/apartados/cancelar-vencidos');
    return response.data;
  },

  confirmarEntrega: async (id) => {
    const response = await API.post(`/apartados/${id}/confirmar-entrega`);
    return response.data;
  },

  // Ventas (empleado)
  crearVenta: async (venta) => {
    const response = await API.post('/ventas', venta);
    return response.data;
  },

  getVentasDia: async () => {
    const response = await API.get('/ventas/dia');
    return response.data;
  },

  // Inventario (solo lectura)
  getInventario: async (params = {}) => {
    const response = await API.get('/productos', { params });
    return response.data;
  },

  // Clientes
  getClientes: async (params = {}) => {
    const response = await API.get('/clientes', { params });
    return response.data;
  },

  // Pedidos / envíos
  actualizarEstadoEnvio: async (id, estado) => {
    const response = await API.put(`/apartados/${id}/envio`, { estado });
    return response.data;
  },

  prepararPedido: async (id) => {
    const response = await API.post(`/apartados/${id}/preparar`);
    return response.data;
  },

  // Reportes del empleado
  getReportesVentas: async (params = {}) => {
    const response = await API.get('/ventas/stats/resumen', { params });
    return response.data;
  },
};

export default empleadoService;