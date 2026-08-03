import { useQuery } from '@tanstack/react-query';
import { exchangeApi } from './exchangeApi';

export const exchangeKeys = {
  all: ['exchange'] as const,
  incoming: (ownerId: string) => ['exchange', 'incoming', ownerId] as const,
  outgoing: (requesterId: string) => ['exchange', 'outgoing', requesterId] as const,
  summary: (ownerId: string) => ['exchange', 'summary', ownerId] as const,
};

export function useIncomingRequests(ownerId?: string) {
  return useQuery({
    queryKey: exchangeKeys.incoming(ownerId ?? ''),
    queryFn: exchangeApi.listIncoming,
    enabled: Boolean(ownerId),
    refetchInterval: 15_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}

export function useOutgoingRequests(requesterId?: string) {
  return useQuery({
    queryKey: exchangeKeys.outgoing(requesterId ?? ''),
    queryFn: exchangeApi.listOutgoing,
    enabled: Boolean(requesterId),
    refetchInterval: 15_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}

export function useIncomingExchangeSummary(ownerId?: string) {
  return useQuery({
    queryKey: exchangeKeys.summary(ownerId ?? ''),
    queryFn: exchangeApi.getIncomingSummary,
    enabled: Boolean(ownerId),
    refetchInterval: 15_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}
