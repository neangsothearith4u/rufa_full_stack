'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { UserSession, AuthState } from '@/types/user';

interface AuthContextType extends AuthState {
  loading: boolean;
  login: (username: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  verify2FA: (code: string) => Promise<boolean>;
  refreshUser: () => Promise<void>;
}

interface LoginResult {
  success: boolean;
  requires2FA?: boolean;
  isFirstLogin?: boolean;
  error?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true); // true until first session check completes
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    requires2FA: false,
    tempToken: null,
  });

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setState((prev) => ({ ...prev, user: data.user, isAuthenticated: true }));
      } else {
        setState({ user: null, token: null, isAuthenticated: false, requires2FA: false, tempToken: null });
      }
    } catch {
      setState({ user: null, token: null, isAuthenticated: false, requires2FA: false, tempToken: null });
    } finally {
      setLoading(false); // session check done — pages can now decide to redirect
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (username: string, password: string): Promise<LoginResult> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) return { success: false, error: data.message || data.error };

      if (data.requiresTwoFA === 1) {
        setState((prev) => ({
          ...prev,
          requires2FA: true,
          tempToken: data.tempToken,
          user: data.user,
        }));
        return { success: true, requires2FA: true };
      }

      setState({
        user: data.user,
        token: data.token,
        isAuthenticated: true,
        requires2FA: false,
        tempToken: null,
      });
      return { success: true, isFirstLogin: data.isFirstLogin };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const verify2FA = async (code: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/2fa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, tempToken: state.tempToken }),
      });

      const data = await res.json();
      if (!res.ok) return false;

      setState({
        user: data.user,
        token: data.token,
        isAuthenticated: true,
        requires2FA: false,
        tempToken: null,
      });
      return true;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setState({ user: null, token: null, isAuthenticated: false, requires2FA: false, tempToken: null });
  };

  return (
    <AuthContext.Provider value={{ ...state, loading, login, logout, verify2FA, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}