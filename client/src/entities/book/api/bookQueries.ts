import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { bookApi } from './bookApi';
import type { BooksQuery } from '../model/types';

export const bookKeys = {
  all: ['books'] as const,
  list: (query: BooksQuery) => ['books', 'list', query] as const,
  detail: (id: string) => ['books', 'detail', id] as const,
  mine: ['books', 'mine'] as const,
};

export function useBooks(query: BooksQuery) {
  return useQuery({
    queryKey: bookKeys.list(query),
    queryFn: () => bookApi.list(query),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  });
}

export function useBook(id: string) {
  return useQuery({
    queryKey: bookKeys.detail(id),
    queryFn: () => bookApi.getById(id),
    enabled: Boolean(id),
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}

export function useMyBooks({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: bookKeys.mine,
    queryFn: bookApi.listMine,
    enabled,
    refetchInterval: enabled ? 15_000 : false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}
