import { useMutation, useQueryClient } from '@tanstack/react-query';
import { exchangeApi } from '@/entities/exchange/api/exchangeApi';
import { exchangeKeys } from '@/entities/exchange/api/exchangeQueries';

export function useRequestExchange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      bookId,
      offeredBookIds,
      message,
    }: {
      bookId: string;
      offeredBookIds: string[];
      message?: string;
    }) => exchangeApi.request(bookId, offeredBookIds, message),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
  });
}
