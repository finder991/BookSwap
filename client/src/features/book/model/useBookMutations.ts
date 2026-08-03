import { useMutation, useQueryClient } from '@tanstack/react-query';
import { bookApi } from '@/entities/book/api/bookApi';
import { bookKeys } from '@/entities/book/api/bookQueries';
import type { BookFormValues } from '@/entities/book/model/types';
import { exchangeKeys } from '@/entities/exchange/api/exchangeQueries';

export function useCreateBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: BookFormValues) => bookApi.create(values),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookKeys.all }),
  });
}

export function useUpdateBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: BookFormValues }) => bookApi.update(id, values),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookKeys.all }),
        queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
      ]);
    },
  });
}

export function useDeleteBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookApi.remove(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookKeys.all }),
        queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
      ]);
    },
  });
}
