import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  userApi,
  type CreateUserPayload,
  type UpdateUserPayload,
} from '@/entities/user/api/userApi';
import { userKeys } from '@/entities/user/api/userQueries';
import { useSessionStore } from '@/entities/session/model/sessionStore';
import { bookKeys } from '@/entities/book/api/bookQueries';
import { exchangeKeys } from '@/entities/exchange/api/exchangeQueries';

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => userApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((state) => state.user);
  const updateCurrentUser = useSessionStore((state) => state.updateUser);
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
      userApi.update(id, payload),
    onSuccess: async (user) => {
      if (user.id === currentUser?.id) updateCurrentUser(user);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: userKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookKeys.all }),
        queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
      ]);
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => userApi.remove(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: userKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookKeys.all }),
        queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
      ]);
    },
  });
}
