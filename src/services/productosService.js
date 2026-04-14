import API from '../api';

const productosService = {
  getAll: async (params = {}) => {
    const response = await API.get('/productos', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await API.get(`/productos/${id}`);
    return response.data;
  },

  create: async (producto) => {
    const response = await API.post('/productos', producto);
    return response.data;
  },

  update: async (id, producto) => {
    const response = await API.put(`/productos/${id}`, producto);
    return response.data;
  },

  delete: async (id) => {
    const response = await API.delete(`/productos/${id}`);
    return response.data;
  },

  getStats: async () => {
    const response = await API.get('/productos/stats/inventario');
    return response.data;
  }
};

export default productosService;