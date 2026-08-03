import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { bookKeys } from '@/entities/book/api/bookQueries';
import {
  useIncomingExchangeSummary,
  useOutgoingRequests,
} from '@/entities/exchange/api/exchangeQueries';

interface ExchangeNotice {
  id: string;
  message: string;
}

const storageKey = (userId: string) => `book-exchange-outgoing-statuses:${userId}`;

function readPendingIds(userId: string): { pendingIds: Set<string> | null; failed: boolean } {
  try {
    const value = localStorage.getItem(storageKey(userId));
    if (!value) return { pendingIds: null, failed: false };

    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return { pendingIds: null, failed: true };
    if (parsed.every((item) => typeof item === 'string')) {
      return { pendingIds: new Set(parsed), failed: false };
    }

    const legacyStatuses = parsed.filter(
      (item): item is [string, string] =>
        Array.isArray(item) &&
        item.length === 2 &&
        typeof item[0] === 'string' &&
        typeof item[1] === 'string',
    );
    if (legacyStatuses.length !== parsed.length) {
      return { pendingIds: null, failed: true };
    }

    return {
      pendingIds: new Set(
        legacyStatuses.filter(([, status]) => status === 'PENDING').map(([id]) => id),
      ),
      failed: false,
    };
  } catch {
    return { pendingIds: null, failed: true };
  }
}

function savePendingIds(userId: string, pendingIds: Set<string>): boolean {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify([...pendingIds]));
    return true;
  } catch {
    return false;
  }
}

export function useExchangeNotifications(userId?: string) {
  const queryClient = useQueryClient();
  const {
    data: incomingSummary,
    isLoading: incomingLoading,
    isError: incomingError,
  } = useIncomingExchangeSummary(userId);
  const {
    data: outgoingRequests,
    isError: outgoingError,
  } = useOutgoingRequests(userId);
  const previousPendingIds = useRef<Set<string> | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [noticeQueue, setNoticeQueue] = useState<ExchangeNotice[]>([]);

  useEffect(() => {
    if (!userId) {
      previousPendingIds.current = null;
      setStorageError(false);
      setNoticeQueue([]);
      return;
    }

    const stored = readPendingIds(userId);
    previousPendingIds.current = stored.pendingIds;
    setStorageError(stored.failed);
    setNoticeQueue([]);
  }, [userId]);

  useEffect(() => {
    if (!userId || !outgoingRequests) return;

    const currentPendingIds = new Set(
      outgoingRequests
        .filter((request) => request.decisionStatus === 'PENDING')
        .map((request) => request.id),
    );
    const storedPendingIds = previousPendingIds.current;

    if (storedPendingIds) {
      const finishedRequests = outgoingRequests.filter(
        (request) =>
          storedPendingIds.has(request.id) && request.decisionStatus !== 'PENDING',
      );

      if (finishedRequests.length > 0) {
        if (finishedRequests.some((request) => request.decisionStatus === 'ACCEPTED')) {
          void queryClient.invalidateQueries({ queryKey: bookKeys.all });
        }

        setNoticeQueue((current) => [
          ...current,
          ...finishedRequests.map((request) => ({
            id: `${request.id}:${request.decisionStatus}`,
            message:
              request.decisionStatus === 'ACCEPTED'
                ? `Ваш обмін щодо «${request.book.name}» прийнято. Список книг оновлено.`
                : `Вашу пропозицію щодо «${request.book.name}» відхилено.`,
          })),
        ]);
      }
    }

    previousPendingIds.current = currentPendingIds;
    setStorageError(!savePendingIds(userId, currentPendingIds));
  }, [outgoingRequests, queryClient, userId]);

  return {
    pendingRequestCount: incomingSummary?.pendingCount ?? 0,
    isLoading: incomingLoading && !incomingSummary,
    isSummaryUnavailable: incomingError && !incomingSummary,
    hasSyncError: incomingError || outgoingError || storageError,
    notice: noticeQueue[0] ?? null,
    dismissNotice: () => setNoticeQueue((current) => current.slice(1)),
  };
}
