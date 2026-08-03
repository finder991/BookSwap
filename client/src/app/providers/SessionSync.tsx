import { useEffect, type ReactNode } from 'react';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/entities/session/api/authApi';
import { useSessionStore } from '@/entities/session/model/sessionStore';
import { setUnauthorizedHandler } from '@/shared/api/httpClient';

export function SessionSync({ children }: { children: ReactNode }) {
  const token = useSessionStore((state) => state.token);
  const status = useSessionStore((state) => state.status);
  const updateUser = useSessionStore((state) => state.updateUser);
  const setStatus = useSessionStore((state) => state.setStatus);
  const clearSession = useSessionStore((state) => state.clear);
  const queryClient = useQueryClient();

  useEffect(() => {
    setUnauthorizedHandler((requestToken) => {
      const currentToken = useSessionStore.getState().token;
      if (!requestToken || requestToken !== currentToken) return;
      queryClient.removeQueries();
      clearSession();
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession, queryClient]);

  useEffect(() => {
    if (!token) {
      if (status !== 'anonymous') setStatus('anonymous');
      return;
    }
    if (status !== 'checking') return;

    let active = true;
    void authApi
      .me()
      .then((user) => {
        if (active) updateUser(user);
      })
      .catch((error: unknown) => {
        if (!active) return;

        if (axios.isAxiosError(error) && error.response?.status === 401) {
          if (useSessionStore.getState().token === token) clearSession();
          return;
        }

        if (useSessionStore.getState().token === token) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [clearSession, setStatus, status, token, updateUser]);

  return children;
}
