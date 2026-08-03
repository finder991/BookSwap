import axios from 'axios';
import { env } from '@/shared/config/env';

export const httpClient = axios.create({ baseURL: env.apiBaseUrl });

export function setAuthToken(token: string | null): void {
  if (token) {
    httpClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete httpClient.defaults.headers.common.Authorization;
  }
}

let unauthorizedHandler: ((requestToken: string | null) => void) | null = null;

export function setUnauthorizedHandler(
  handler: ((requestToken: string | null) => void) | null,
): void {
  unauthorizedHandler = handler;
}

function getRequestToken(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;

  const headers = error.config?.headers;
  const authorization =
    typeof headers?.get === 'function'
      ? headers.get('Authorization')
      : (headers as Record<string, unknown> | undefined)?.Authorization;

  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) return null;
  return authorization.slice(7);
}

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      unauthorizedHandler?.(getRequestToken(error));
    }
    return Promise.reject(error);
  },
);
