import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

let activeRequests = 0;

const emitNetworkBusy = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('schoolos:network-busy', { detail: { active: activeRequests } }));
};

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
  activeRequests += 1;
  emitNetworkBusy();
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
  (response) => {
    activeRequests = Math.max(0, activeRequests - 1);
    emitNetworkBusy();
    return response;
  },
  (error) => {
    activeRequests = Math.max(0, activeRequests - 1);
    emitNetworkBusy();
    if (error.response?.status === 401) {
      const requestUrl = String(error.config?.url || '');
      const isAuthLogin = requestUrl.includes('/auth/login');
      if (!isAuthLogin) {
        localStorage.removeItem('schoolos_token');
        localStorage.removeItem('schoolos_user');
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
