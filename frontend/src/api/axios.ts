import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const stored = localStorage.getItem('auth-storage');
  if (stored) {
    try {
      const { state } = JSON.parse(stored);
      if (state?.accessToken) {
        config.headers.Authorization = `Bearer ${state.accessToken}`;
      }
    } catch {}
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const stored = localStorage.getItem('auth-storage');
        const { state } = JSON.parse(stored || '{}');
        if (state?.refreshToken) {
          const { data } = await axios.post('/api/v1/auth/refresh', {
            refreshToken: state.refreshToken,
          });
          const newToken = data.data.accessToken;
          const parsed = JSON.parse(localStorage.getItem('auth-storage') || '{}');
          parsed.state.accessToken = newToken;
          localStorage.setItem('auth-storage', JSON.stringify(parsed));
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      } catch {
        localStorage.removeItem('auth-storage');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
