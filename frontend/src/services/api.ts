import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
});

// Interceptor de Requisição: Anexa o JWT em todas as chamadas
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bakeryCostToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Interceptor de Resposta: Se 401, remove token e manda para login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('bakeryCostToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
