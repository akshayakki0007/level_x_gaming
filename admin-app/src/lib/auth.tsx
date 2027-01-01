import { useQueryClient } from '@tanstack/react-query';
import { storage } from './storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, setToken, setUnauthorizedHandler } from './api';
import type { User } from './types';

const TOKEN_KEY = 'admin_token';

type AuthState = {
  ready: boolean;
  user: User | null;
  /** Shown on the Login screen, e.g. "Your session ended. Please log in again." */
  notice: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const signedIn = useRef(false);

  const clear = useCallback(
    async (message: string | null) => {
      signedIn.current = false;
      setToken(null);
      await storage.remove(TOKEN_KEY);
      queryClient.clear();
      setUser(null);
      setNotice(message);
    },
    [queryClient],
  );

  // A 401 on any request: delete the token and go to Login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (signedIn.current) clear('Your session ended. Please log in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  // On app start: a saved token is checked with /me.
  useEffect(() => {
    (async () => {
      const saved = await storage.get(TOKEN_KEY);
      if (saved) {
        setToken(saved);
        signedIn.current = true;
        try {
          const { user: me } = await api<{ user: User }>('/admin/me');
          setUser(me);
        } catch (e) {
          if (!(e instanceof ApiError) || e.status !== 401) {
            // Server unreachable: stay signed in with an unknown name; calls retry.
            setUser({ id: 0, name: 'Admin', email: '' });
          }
        }
      }
      setReady(true);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>('/admin/login', { method: 'POST', body: { email, password } });
    await storage.set(TOKEN_KEY, res.token);
    setToken(res.token);
    signedIn.current = true;
    setNotice(null);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/admin/logout', { method: 'POST' });
    } catch {
      // The token is deleted on the phone either way; it expires on the server within 12 hours.
    }
    await clear(null);
  }, [clear]);

  const value = useMemo(() => ({ ready, user, notice, login, logout }), [ready, user, notice, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
