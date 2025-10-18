import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

// Get token from localStorage
const getToken = () => localStorage.getItem('token');

// Get current user from localStorage
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// Set auth token
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

// Set current user
export const setCurrentUser = (user) => {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('user');
  }
};

// Create axios instance with auth
const apiClient = axios.create({
  baseURL: API_BASE,
});

// Add auth token to requests
apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth APIs
export const authAPI = {
  login: (credentials) => axios.post(`${API_BASE}/auth/login`, credentials),
  changePassword: (data) => apiClient.post('/auth/change-password', data),
};

// User APIs
export const userAPI = {
  getAll: () => apiClient.get('/users'),
  create: (data) => apiClient.post('/users', data),
};

// Production Request APIs
export const productionRequestAPI = {
  getAll: () => apiClient.get('/production-requests'),
  create: (data) => apiClient.post('/production-requests', data),
  update: (id, data) => apiClient.put(`/production-requests/${id}`, data),
  delete: (id) => apiClient.delete(`/production-requests/${id}`),
};

// Product Stock APIs
export const productStockAPI = {
  getAll: () => apiClient.get('/product-stock'),
  create: (data) => apiClient.post('/product-stock', data),
  update: (id, data) => apiClient.put(`/product-stock/${id}`, data),
  delete: (id) => apiClient.delete(`/product-stock/${id}`),
};

// Material Stock APIs
export const materialStockAPI = {
  getAll: () => apiClient.get('/material-stock'),
  create: (data) => apiClient.post('/material-stock', data),
  update: (id, data) => apiClient.put(`/material-stock/${id}`, data),
  delete: (id) => apiClient.delete(`/material-stock/${id}`),
};

// Stock Movement APIs
export const stockMovementAPI = {
  getAll: (stockId = null) => apiClient.get('/stock-movements', { params: { stock_id: stockId } }),
  create: (data) => apiClient.post('/stock-movements', data),
};

// Vehicle Maintenance APIs
export const vehicleMaintenanceAPI = {
  getAll: () => apiClient.get('/vehicle-maintenance'),
  create: (data) => apiClient.post('/vehicle-maintenance', data),
  update: (id, data) => apiClient.put(`/vehicle-maintenance/${id}`, data),
  delete: (id) => apiClient.delete(`/vehicle-maintenance/${id}`),
};

// Leave Request APIs
export const leaveRequestAPI = {
  getAll: () => apiClient.get('/leave-requests'),
  create: (data) => apiClient.post('/leave-requests', data),
  update: (id, data) => apiClient.put(`/leave-requests/${id}`, data),
  delete: (id) => apiClient.delete(`/leave-requests/${id}`),
};

// Shipment Vehicle APIs
export const shipmentVehicleAPI = {
  getAll: () => apiClient.get('/shipment-vehicles'),
  create: (data) => apiClient.post('/shipment-vehicles', data),
  delete: (id) => apiClient.delete(`/shipment-vehicles/${id}`),
};

// Shipment APIs
export const shipmentAPI = {
  getAll: () => apiClient.get('/shipments'),
  create: (data) => apiClient.post('/shipments', data),
  update: (id, data) => apiClient.put(`/shipments/${id}`, data),
  delete: (id) => apiClient.delete(`/shipments/${id}`),
};

// Notification APIs
export const notificationAPI = {
  getAll: () => apiClient.get('/notifications'),
  markAsRead: (id) => apiClient.put(`/notifications/${id}/read`),
  clearAll: () => apiClient.delete('/notifications/clear'),
};

// Machine Record APIs
export const machineRecordAPI = {
  getAll: () => apiClient.get('/machine-records'),
  create: (data) => apiClient.post('/machine-records', data),
};

// Shift APIs
export const shiftAPI = {
  getAll: () => apiClient.get('/shifts'),
  create: (data) => apiClient.post('/shifts', data),
};

// Report APIs
export const reportAPI = {
  getProductionReport: (filters) => apiClient.get('/reports/production', { params: filters }),
  getProductDetails: (productCode) => apiClient.get(`/reports/product-details/${productCode}`),
};

export default apiClient;
