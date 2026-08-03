import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  authApi,
  type UpdateProfilePayload,
} from '@/entities/session/api/authApi';
import { useSessionStore } from '@/entities/session/model/sessionStore';
import { bookKeys } from '@/entities/book/api/bookQueries';
import { exchangeKeys } from '@/entities/exchange/api/exchangeQueries';

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const updateUser = useSessionStore((state) => state.updateUser);
  const clearSession = useSessionStore((state) => state.clear);

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => authApi.updateProfile(payload),
    onSuccess: async ({ user, sessionInvalidated }) => {
      if (sessionInvalidated) {
        await queryClient.cancelQueries();
        queryClient.clear();
        clearSession();
        return;
      }

      updateUser(user);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookKeys.all }),
        queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
      ]);
    },
  });
}
