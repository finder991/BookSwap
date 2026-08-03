import { httpClient } from '@/shared/api/httpClient';
import type { User } from '@/entities/user/model/types';

export interface AuthResult {
  token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  avatarUrl?: string | null;
  currentPassword?: string;
}

export interface UpdateProfileResult {
  user: User;
  sessionInvalidated: boolean;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    httpClient.post<AuthResult>('/auth/login', payload).then((res) => res.data),
  register: (payload: RegisterPayload) =>
    httpClient.post<AuthResult>('/auth/register', payload).then((res) => res.data),
  forgotPassword: (payload: ForgotPasswordPayload) =>
    httpClient
      .post<{ message: string }>('/auth/forgot-password', payload)
      .then((res) => res.data),
  resetPassword: (payload: ResetPasswordPayload) =>
    httpClient
      .post<{ message: string }>('/auth/reset-password', payload)
      .then((res) => res.data),
  me: () => httpClient.get<{ user: User }>('/auth/me').then((res) => res.data.user),
  updateProfile: (payload: UpdateProfilePayload) =>
    httpClient.patch<UpdateProfileResult>('/auth/me', payload).then((res) => res.data),
};
