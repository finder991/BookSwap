import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  authApi,
  type ForgotPasswordPayload,
  type LoginPayload,
  type RegisterPayload,
  type ResetPasswordPayload,
} from '@/entities/session/api/authApi';
import { useSessionStore } from '@/entities/session/model/sessionStore';

export function useLogin() {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.setSession);
  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: ({ token, user }) => {
      queryClient.removeQueries();
      setSession(token, user);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const setSession = useSessionStore((state) => state.setSession);
  return useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: ({ token, user }) => {
      queryClient.removeQueries();
      setSession(token, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const clearSession = useSessionStore((state) => state.clear);

  return useCallback(() => {
    void queryClient.cancelQueries();
    clearSession();
    queryClient.removeQueries();
  }, [clearSession, queryClient]);
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => authApi.forgotPassword(payload),
  });
}

export function useResetPassword() {
  const queryClient = useQueryClient();
  const clearSession = useSessionStore((state) => state.clear);

  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) => authApi.resetPassword(payload),
    onSuccess: () => {
      void queryClient.cancelQueries();
      clearSession();
      queryClient.removeQueries();
    },
  });
}
