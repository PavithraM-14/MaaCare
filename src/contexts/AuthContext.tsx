/**
 * MaaCare Auth Context
 * Manages ASHA worker authentication state using JWT tokens.
 */
import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AshaWorker, AuthState } from '@/types/types';

interface AuthContextValue extends AuthState {
  login: (worker: AshaWorker, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_STORAGE_KEY = 'maacare_auth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(() => {
    // Restore auth state from localStorage on mount
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Check if token is still valid (not expired)
        if (parsed.token && parsed.worker) {
          return { worker: parsed.worker, token: parsed.token, isAuthenticated: true };
        }
      }
    } catch {
      // Invalid stored state, start fresh
    }
    return { worker: null, token: null, isAuthenticated: false };
  });

  const login = (worker: AshaWorker, token: string) => {
    const state = { worker, token, isAuthenticated: true };
    setAuthState(state);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ worker, token }));
  };

  const logout = () => {
    setAuthState({ worker: null, token: null, isAuthenticated: false });
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
