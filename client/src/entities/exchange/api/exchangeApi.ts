import { httpClient } from '@/shared/api/httpClient';
import type { IncomingExchangeRequest, OutgoingExchangeRequest } from '../model/types';

export const exchangeApi = {
  request: (bookId: string, offeredBookIds: string[], message?: string) =>
    httpClient
      .post<{ message: string; emailDelivered: boolean }>(`/books/${bookId}/exchange-request`, {
        offeredBookIds,
        message: message || undefined,
      })
      .then((res) => res.data),

  listIncoming: () =>
    httpClient
      .get<{ data: IncomingExchangeRequest[] }>('/me/exchange-requests')
      .then((res) => res.data.data),

  listOutgoing: () =>
    httpClient
      .get<{ data: OutgoingExchangeRequest[] }>('/me/exchange-requests/outgoing')
      .then((res) => res.data.data),

  getIncomingSummary: () =>
    httpClient
      .get<{ pendingCount: number }>('/me/exchange-requests/summary')
      .then((res) => res.data),

  decide: (requestId: string, decision: 'ACCEPTED' | 'REJECTED') =>
    httpClient
      .patch<{ request: IncomingExchangeRequest }>(`/me/exchange-requests/${requestId}`, {
        decision,
      })
      .then((res) => res.data.request),
};
