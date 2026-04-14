import API from '../api';

const ventasService = {
  getAll: async (params = {}) => {
    const response = await API.get('/ventas', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await API.get(`/ventas/${id}`);
    return response.data;
  },

  create: async (venta) => {
    const response = await API.post('/ventas', venta);
    return response.data;
  },

  getMisCompras: async (clienteId) => {
    const response = await API.get(`/ventas/mis-compras/${clienteId}`);
    return response.data;
  },

  getStats: async () => {
    const response = await API.get('/ventas/stats/resumen');
    return response.data;
  }
};

export default ventasService;