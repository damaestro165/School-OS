import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

const normalizeHostname = (value = '') =>
  value.toLowerCase().trim().replace(/^https?:\/\//, '').split('/')[0].split(':')[0];

const getTenantHeaders = () => {
  if (typeof window === 'undefined') return {};

  const headers = {};
  const hostname = normalizeHostname(window.location.hostname);
  const storedAuth = localStorage.getItem('schoolos_user');

  if (storedAuth) {
    try {
      const parsed = JSON.parse(storedAuth);
      const school = parsed?.state?.school;
      if (school?.customDomain) headers['X-School-Domain'] = normalizeHostname(school.customDomain);
      if (school?.subdomain) headers['X-School-Subdomain'] = String(school.subdomain).toLowerCase();
    } catch (err) {
      console.warn('Unable to parse stored school context', err);
    }
  }

  if (!hostname || hostname === 'localhost' || hostname === '127.0.0.1') {
    return headers;
  }

  const hostParts = hostname.split('.');
  if (hostParts.length >= 3) {
    headers['X-School-Subdomain'] = headers['X-School-Subdomain'] || hostParts[0];
  } else {
    headers['X-School-Domain'] = headers['X-School-Domain'] || hostname;
  }

  return headers;
};

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('schoolos_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers = {
    ...config.headers,
    ...getTenantHeaders(),
  };
  return config;
});

// Handle auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('schoolos_token');
      localStorage.removeItem('schoolos_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
