import { useQuery } from '@tanstack/react-query';
import { userApi } from './userApi';

export const userKeys = {
  all: ['users'] as const,
};

export function useUsers() {
  return useQuery({ queryKey: userKeys.all, queryFn: userApi.list });
}
