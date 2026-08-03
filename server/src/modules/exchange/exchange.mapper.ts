export interface ExchangeRequestDto {
  id: string;
  message: string | null;
  createdAt: Date;
  decisionStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  book: { id: string | null; name: string; author: string; photoUrl: string | null };
  requester: { id: string; name: string; email: string };
  offeredBooks: { id: string; name: string; author: string; photoUrl: string | null }[];
}

export interface OutgoingExchangeRequestDto {
  id: string;
  message: string | null;
  createdAt: Date;
  decidedAt: Date | null;
  deliveryStatus: 'PENDING' | 'SENT' | 'FAILED';
  decisionStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  book: { id: string | null; name: string; author: string; photoUrl: string | null };
  owner: { id: string; name: string };
  offeredBooks: { id: string; name: string; author: string; photoUrl: string | null }[];
}

interface ExchangeRequestRecord {
  id: string;
  bookId: string | null;
  bookName: string;
  bookAuthor: string;
  bookPhotoUrl: string | null;
  message: string | null;
  createdAt: Date;
  decisionStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  requester: { id: string; name: string; email: string };
  offeredBooks: { id: string; name: string; author: string; photoUrl: string | null }[];
}

export const toExchangeRequestDto = (request: ExchangeRequestRecord): ExchangeRequestDto => ({
  id: request.id,
  message: request.message,
  createdAt: request.createdAt,
  decisionStatus: request.decisionStatus,
  book: {
    id: request.bookId,
    name: request.bookName,
    author: request.bookAuthor,
    photoUrl: request.bookPhotoUrl,
  },
  requester: request.requester,
  offeredBooks: request.offeredBooks,
});

interface OutgoingExchangeRequestRecord {
  id: string;
  bookId: string | null;
  bookName: string;
  bookAuthor: string;
  bookPhotoUrl: string | null;
  message: string | null;
  createdAt: Date;
  decidedAt: Date | null;
  deliveryStatus: 'PENDING' | 'SENT' | 'FAILED';
  decisionStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  owner: { id: string; name: string };
  offeredBooks: { id: string; name: string; author: string; photoUrl: string | null }[];
}

export const toOutgoingExchangeRequestDto = (
  request: OutgoingExchangeRequestRecord,
): OutgoingExchangeRequestDto => ({
  id: request.id,
  message: request.message,
  createdAt: request.createdAt,
  decidedAt: request.decidedAt,
  deliveryStatus: request.deliveryStatus,
  decisionStatus: request.decisionStatus,
  book: {
    id: request.bookId,
    name: request.bookName,
    author: request.bookAuthor,
    photoUrl: request.bookPhotoUrl,
  },
  owner: request.owner,
  offeredBooks: request.offeredBooks,
});
