export type ExchangeDecisionStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export const exchangeDecisionStatusMeta = {
  PENDING: { label: 'Очікує рішення', color: 'warning' },
  ACCEPTED: { label: 'Обмін прийнято', color: 'success' },
  REJECTED: { label: 'Відхилено', color: 'error' },
} as const satisfies Record<
  ExchangeDecisionStatus,
  { label: string; color: 'warning' | 'success' | 'error' }
>;

export interface IncomingExchangeRequest {
  id: string;
  message: string | null;
  createdAt: string;
  decisionStatus: ExchangeDecisionStatus;
  book: { id: string | null; name: string; author: string; photoUrl: string | null };
  requester: { id: string; name: string; email: string };
  offeredBooks: { id: string; name: string; author: string; photoUrl: string | null }[];
}

export interface OutgoingExchangeRequest {
  id: string;
  message: string | null;
  createdAt: string;
  decidedAt: string | null;
  deliveryStatus: 'PENDING' | 'SENT' | 'FAILED';
  decisionStatus: ExchangeDecisionStatus;
  book: { id: string | null; name: string; author: string; photoUrl: string | null };
  owner: { id: string; name: string };
  offeredBooks: { id: string; name: string; author: string; photoUrl: string | null }[];
}
