import API from '../api';

const clientesService = {
  getAll: async (params = {}) => {
    const response = await API.get('/clientes', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await API.get(`/clientes/${id}`);
    return response.data;
  },

  update: async (id, cliente) => {
    const response = await API.put(`/clientes/${id}`, cliente);
    return response.data;
  },

  delete: async (id) => {
    const response = await API.delete(`/clientes/${id}`);
    return response.data;
  },

  getStats: async () => {
    const response = await API.get('/clientes/stats/resumen');
    return response.data;
  }
};

export default clientesService;