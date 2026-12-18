import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStorage } from '../lib/api';
import type { SiteSettings, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  settings: SiteSettings;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    driverLicense?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'RENTACAR',
  heroHeadline: 'FIND YOUR PERFECT DRIVE',
  heroSubtitle: 'Premium Cars. Exceptional Experiences.',
  contactEmail: '',
  contactPhone: '502010818',
  headquartersAddress: '',
  taxRatePercent: 8,
  currency: 'USD',
  maintenanceBanner: '',
  updatedAt: '',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.get<SiteSettings>('/settings');
      setSettings(res.data);
    } catch {
      // keep default fallback
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = tokenStorage.getAccess();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<User>('/users/me');
      setUser(res.data);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    refreshSettings();
  }, [refreshProfile, refreshSettings]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', {
      email,
      password,
    });
    tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    driverLicense?: string;
  }): Promise<User> => {
    const res = await api.post<{ user: User; accessToken: string; refreshToken: string }>('/auth/register', payload);
    tokenStorage.setTokens(res.data.accessToken, res.data.refreshToken);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    const refresh = tokenStorage.getRefresh();
    try {
      await api.post('/auth/logout', { refreshToken: refresh });
    } catch {
      // ignore
    }
    tokenStorage.clear();
    setUser(null);
  };

  const isAdmin = Boolean(user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'));

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        settings,
        login,
        register,
        logout,
        refreshProfile,
        refreshSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
