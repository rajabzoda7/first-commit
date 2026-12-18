import axios from 'axios';

const ACCESS_KEY = 'rentacar_access_token';
const REFRESH_KEY = 'rentacar_refresh_token';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const method = String(original?.method || 'get').toLowerCase();

    // Retry transient gateway errors (502/503/504) on idempotent GET requests
    if ((status === 502 || status === 503 || status === 504) && method === 'get' && original) {
      const retryCount = (original._gatewayRetries as number) || 0;
      if (retryCount < 2) {
        original._gatewayRetries = retryCount + 1;
        await new Promise((r) => setTimeout(r, 450 * (retryCount + 1)));
        return api(original);
      }
    }

    if (status === 401 && !original?._retry && !String(original?.url).includes('/auth/')) {
      original._retry = true;
      const refresh = tokenStorage.getRefresh();
      if (!refresh) {
        tokenStorage.clear();
        return Promise.reject(error);
      }

      if (!refreshPromise) {
        refreshPromise = axios
          .post('/api/auth/refresh', { refreshToken: refresh })
          .then((res) => {
            tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken);
            return res.data.accessToken as string;
          })
          .catch(() => {
            tokenStorage.clear();
            return null;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const nextToken = await refreshPromise;
      if (nextToken) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);
