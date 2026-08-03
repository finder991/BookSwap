import { useMutation, useQueryClient } from '@tanstack/react-query';
import { exchangeApi } from '@/entities/exchange/api/exchangeApi';
import { exchangeKeys } from '@/entities/exchange/api/exchangeQueries';
import { bookKeys } from '@/entities/book/api/bookQueries';

export function useExchangeDecision() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requestId,
      decision,
    }: {
      requestId: string;
      decision: 'ACCEPTED' | 'REJECTED';
    }) => exchangeApi.decide(requestId, decision),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: exchangeKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookKeys.all }),
      ]);
    },
  });
}
