import axios from 'axios';

const API_URL = 'https://careers-please-covering-college.trycloudflare.com';


const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (email, password) => api.post('/auth/login', { email, password }),
  bancaVerificar: (data) => api.post('/auth/banca-verificar', data),
  logout: () => api.post('/auth/logout'),
  checkSession: () => api.get('/auth/session')
};

export const bancaService = {
  getSaldo: () => api.get('/banca/saldo'),
  depositar: (monto, descripcion, moneda = 'PEN') => api.post('/banca/depositar', { monto, descripcion, moneda }),
  retirar: (monto, descripcion, moneda = 'PEN') => api.post('/banca/retirar', { monto, descripcion, moneda }),




    transferir: (destino, monto, descripcion, modo = 'cuenta', moneda = 'PEN') =>
    api.post('/banca/transferir', { destino, monto, descripcion, modo, moneda }),


    

  getServicios: () => api.get('/banca/servicios'),

  pagarServicio: (servicio_id, empresa, monto, descripcion) =>
    api.post('/banca/pagos', { servicio_id, empresa, monto, descripcion }),

  getHistorial: () => api.get('/banca/historial'),
  getNotificaciones: () => api.get('/banca/notificaciones')
};

export default api;