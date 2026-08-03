import { httpClient } from '@/shared/api/httpClient';
import type { AdminUser, Role } from '../model/types';

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export type UpdateUserPayload = Partial<CreateUserPayload>;

export const userApi = {
  list: () => httpClient.get<{ data: AdminUser[] }>('/users').then((res) => res.data.data),
  create: (payload: CreateUserPayload) =>
    httpClient.post<{ user: AdminUser }>('/users', payload).then((res) => res.data.user),
  update: (id: string, payload: UpdateUserPayload) =>
    httpClient.patch<{ user: AdminUser }>(`/users/${id}`, payload).then((res) => res.data.user),
  remove: (id: string) => httpClient.delete(`/users/${id}`).then(() => undefined),
};
