import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { IS_DEMO_MODE } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type { AdminUser } from '@/types/domain';
import { getCurrentAdmin, signInAdmin, signOutAdmin } from './authService';

interface AuthContextValue {
  admin: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentAdmin()
      .then((user) => {
        if (active) setAdmin(user);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (IS_DEMO_MODE || !supabase) {
      return () => {
        active = false;
      };
    }

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setAdmin(null);
      } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        getCurrentAdmin().then((user) => {
          if (active) setAdmin(user);
        });
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const user = await signInAdmin(email, password);
    setAdmin(user);
  }, []);

  const logout = useCallback(async () => {
    await signOutAdmin();
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
