import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AuthResponse, UserRole, UserSummary } from '../types/auth';
import { apiRequest, configureAuthRefresh } from './api';

interface AuthContextValue {
  user: UserSummary | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserSummary>;
  register: (fullName: string, email: string, password: string) => Promise<UserSummary>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (role: UserRole) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Auth session tokens only — all application data lives in PostgreSQL.
const TOKEN_KEY = 'learnhub-access-token';
const REFRESH_KEY = 'learnhub-refresh-token';

export function getDefaultDashboardPath(user: UserSummary): string {
  if (user.roles.includes('ADMIN')) return '/dashboard/admin';
  if (user.roles.includes('INSTRUCTOR')) return '/dashboard/instructor';
  return '/dashboard/student';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? window.sessionStorage.getItem(TOKEN_KEY) : null,
  );
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((data: AuthResponse) => {
    window.sessionStorage.setItem(TOKEN_KEY, data.accessToken);
    window.sessionStorage.setItem(REFRESH_KEY, data.refreshToken);
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  const redirectToLogin = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
  }, []);

  const attemptRefresh = useCallback(async (): Promise<string | null> => {
    const refreshToken = window.sessionStorage.getItem(REFRESH_KEY);
    if (!refreshToken) {
      clearSession();
      redirectToLogin();
      return null;
    }
    try {
      const refreshed = await apiRequest<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
      persistSession(refreshed);
      return refreshed.accessToken;
    } catch {
      clearSession();
      redirectToLogin();
      return null;
    }
  }, [clearSession, persistSession, redirectToLogin]);

  useEffect(() => {
    configureAuthRefresh(attemptRefresh);
    return () => configureAuthRefresh(null);
  }, [attemptRefresh]);

  const refreshUser = useCallback(async () => {
    const token = window.sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await apiRequest<UserSummary>('/auth/me', {}, token);
      setUser(profile);
      setAccessToken(window.sessionStorage.getItem(TOKEN_KEY));
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      persistSession(data);
      return data.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const data = await apiRequest<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      });
      persistSession(data);
      return data.user;
    },
    [persistSession],
  );

  const logout = useCallback(async () => {
    const refreshToken = window.sessionStorage.getItem(REFRESH_KEY);
    const currentAccess = window.sessionStorage.getItem(TOKEN_KEY) ?? accessToken;
    try {
      await apiRequest(
        '/auth/logout',
        {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        },
        currentAccess,
      );
    } catch {
      // Always clear local session even if the logout request fails.
    } finally {
      clearSession();
    }
  }, [accessToken, clearSession]);

  const hasRole = useCallback(
    (role: UserRole) => Boolean(user?.roles.includes(role)),
    [user],
  );

  return (
    <AuthContext.Provider
      value={{ user, accessToken, loading, login, register, logout, refreshUser, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
