import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAuthToken } from '@/shared/api/httpClient';
import type { User } from '@/entities/user/model/types';

export type AuthStatus = 'checking' | 'authenticated' | 'anonymous' | 'error';

interface SessionState {
  token: string | null;
  user: User | null;
  status: AuthStatus;
  setSession: (token: string, user: User) => void;
  updateUser: (user: User) => void;
  setStatus: (status: AuthStatus) => void;
  clear: () => void;
}

interface PersistedSession {
  token: string | null;
  user: User | null;
}

export const useSessionStore = create<SessionState>()(
  persist<SessionState, [], [], PersistedSession>(
    (set) => ({
      token: null,
      user: null,
      status: 'checking',
      setSession: (token, user) => {
        setAuthToken(token);
        set({ token, user, status: 'authenticated' });
      },
      updateUser: (user) => set({ user, status: 'authenticated' }),
      setStatus: (status) => set({ status }),
      clear: () => {
        setAuthToken(null);
        set({ token: null, user: null, status: 'anonymous' });
      },
    }),
    {
      name: 'book-exchange-session',
      partialize: ({ token, user }) => ({ token, user }),
      onRehydrateStorage: (initialState) => (state, error) => {
        if (error) {
          setAuthToken(null);
          initialState.setStatus('anonymous');
          return;
        }

        const token = state?.token ?? null;
        setAuthToken(token);
        state?.setStatus(token ? 'checking' : 'anonymous');
      },
    },
  ),
);
