import { prisma } from '../../lib/prisma';
import { env } from '../../config/env';
import { badRequest, conflict, notFound } from '../../lib/http-error';
import { sendMail } from '../../lib/mailer';
import { Prisma } from '../../generated/prisma/client';
import { runSerializable } from '../../lib/transaction';
import { buildExchangeEmail } from './exchange.email';
import {
  toExchangeRequestDto,
  toOutgoingExchangeRequestDto,
  type ExchangeRequestDto,
  type OutgoingExchangeRequestDto,
} from './exchange.mapper';

const EXCHANGE_COOLDOWN_MS = 10 * 60 * 1000;

const exchangeDetailsInclude = {
  requester: { select: { id: true, name: true, email: true } },
  offeredBooks: { select: { id: true, name: true, author: true, photoUrl: true } },
} satisfies Prisma.ExchangeRequestInclude;

export async function requestExchange(
  bookId: string,
  requesterId: string,
  offeredBookIds: string[],
  message?: string,
): Promise<{ emailDelivered: boolean }> {
  const uniqueOfferedBookIds = [...new Set(offeredBookIds)];
  const now = new Date();
  const cooldownStart = new Date(now.getTime() - EXCHANGE_COOLDOWN_MS);
  const cooldownBucket = Math.floor(now.getTime() / EXCHANGE_COOLDOWN_MS);
  const dedupeKey = `${bookId}:${requesterId}:${cooldownBucket}`;

  let exchange;
  try {
    exchange = await runSerializable(async (transaction) => {
      const book = await transaction.book.findUnique({
        where: { id: bookId },
        include: { owner: { select: { id: true, name: true, email: true } } },
      });
      if (!book) throw notFound('Книгу не знайдено');
      if (book.ownerId === requesterId) {
        throw badRequest('Не можна надіслати запит на обмін власної книги');
      }

      const requester = await transaction.user.findUnique({
        where: { id: requesterId },
        select: { name: true, email: true },
      });
      if (!requester) throw notFound('Користувача не знайдено');

      const offeredBooks = await transaction.book.findMany({
        where: { ownerId: requesterId, id: { in: uniqueOfferedBookIds } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true, author: true, photoUrl: true },
      });
      if (offeredBooks.length !== uniqueOfferedBookIds.length) {
        throw badRequest('Одна або кілька запропонованих книг вам не належать');
      }

      const recent = await transaction.exchangeRequest.findFirst({
        where: { bookId, requesterId, createdAt: { gte: cooldownStart } },
        select: { id: true },
      });
      if (recent) throw conflict('Запит на цю книгу вже нещодавно надіслано');

      const request = await transaction.exchangeRequest.create({
        data: {
          bookId,
          bookName: book.name,
          bookAuthor: book.author,
          bookPhotoUrl: book.photoUrl,
          requesterId,
          ownerId: book.ownerId,
          message: message ?? null,
          dedupeKey,
          offeredBooks: {
            create: offeredBooks.map(({ id, ...offeredBook }) => ({
              ...offeredBook,
              bookId: id,
            })),
          },
        },
        select: { id: true },
      });

      return { requestId: request.id, book, requester, offeredBooks };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw conflict('Запит на цю книгу вже нещодавно надіслано');
    }
    throw error;
  }

  const email = buildExchangeEmail({
    owner: exchange.book.owner,
    requester: exchange.requester,
    book: exchange.book,
    requesterBooks: exchange.offeredBooks,
    message,
    bookUrl: `${env.CLIENT_URL}/books/${exchange.book.id}`,
  });

  let emailDelivered = false;
  let deliveryError: string | null = null;

  try {
    await sendMail({
      to: exchange.book.owner.email,
      replyTo: exchange.requester.email,
      ...email,
    });
    emailDelivered = true;
  } catch (error) {
    deliveryError = error instanceof Error ? error.message.slice(0, 500) : 'Невідома помилка';
  }

  await prisma.exchangeRequest.updateMany({
    where: { id: exchange.requestId },
    data: emailDelivered
      ? { deliveryStatus: 'SENT', sentAt: new Date(), deliveryError: null }
      : { deliveryStatus: 'FAILED', deliveryError },
  });

  return { emailDelivered };
}

export async function listIncoming(ownerId: string): Promise<ExchangeRequestDto[]> {
  const requests = await prisma.exchangeRequest.findMany({
    where: { ownerId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: {
      ...exchangeDetailsInclude,
    },
  });
  return requests.map(toExchangeRequestDto);
}

export async function listOutgoing(requesterId: string): Promise<OutgoingExchangeRequestDto[]> {
  const requests = await prisma.exchangeRequest.findMany({
    where: { requesterId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: {
      owner: { select: { id: true, name: true } },
      offeredBooks: { select: { id: true, name: true, author: true, photoUrl: true } },
    },
  });
  return requests.map(toOutgoingExchangeRequestDto);
}

export async function getIncomingSummary(ownerId: string): Promise<{ pendingCount: number }> {
  const pendingCount = await prisma.exchangeRequest.count({
    where: { ownerId, decisionStatus: 'PENDING' },
  });
  return { pendingCount };
}

export async function decideExchange(
  requestId: string,
  ownerId: string,
  decision: 'ACCEPTED' | 'REJECTED',
): Promise<ExchangeRequestDto> {
  return runSerializable(async (transaction) => {
    const request = await transaction.exchangeRequest.findUnique({
      where: { id: requestId },
      include: {
        offeredBooks: {
          select: { bookId: true, name: true, author: true, photoUrl: true },
        },
      },
    });

    if (!request || request.ownerId !== ownerId) {
      throw notFound('Запит на обмін не знайдено');
    }

    if (request.decisionStatus !== 'PENDING') {
      throw conflict('Рішення щодо цього запиту вже прийнято');
    }

    const decidedAt = new Date();

    if (decision === 'ACCEPTED') {
      const targetBookId = request.bookId;
      if (!targetBookId) {
        throw conflict('Книга, яку хотів отримати користувач, більше недоступна');
      }

      const offeredBookIds = request.offeredBooks.flatMap(({ bookId }) =>
        bookId ? [bookId] : [],
      );

      if (
        offeredBookIds.length !== request.offeredBooks.length ||
        new Set(offeredBookIds).size !== offeredBookIds.length
      ) {
        throw conflict('Запропоновані книги більше недоступні для обміну');
      }

      const targetBook = await transaction.book.findFirst({
        where: { id: targetBookId, ownerId },
        select: { id: true, name: true, author: true, photoUrl: true },
      });
      const availableOfferedBooks = await transaction.book.findMany({
        where: { id: { in: offeredBookIds }, ownerId: request.requesterId },
        select: { id: true, name: true, author: true, photoUrl: true },
      });

      if (!targetBook || availableOfferedBooks.length !== offeredBookIds.length) {
        throw conflict('Одна з книг уже змінила власника або була видалена');
      }

      const availableById = new Map(availableOfferedBooks.map((book) => [book.id, book]));
      const termsChanged =
        targetBook.name !== request.bookName ||
        targetBook.author !== request.bookAuthor ||
        targetBook.photoUrl !== request.bookPhotoUrl ||
        request.offeredBooks.some((offeredBook) => {
          const currentBook = offeredBook.bookId
            ? availableById.get(offeredBook.bookId)
            : undefined;
          return (
            !currentBook ||
            currentBook.name !== offeredBook.name ||
            currentBook.author !== offeredBook.author ||
            currentBook.photoUrl !== offeredBook.photoUrl
          );
        });

      if (termsChanged) {
        throw conflict('Умови обміну змінилися. Створіть новий запит');
      }

      const accepted = await transaction.exchangeRequest.updateMany({
        where: {
          id: requestId,
          ownerId,
          decisionStatus: 'PENDING',
        },
        data: { decisionStatus: 'ACCEPTED', decidedAt },
      });
      const transferredTarget = await transaction.book.updateMany({
        where: { id: targetBookId, ownerId },
        data: { ownerId: request.requesterId },
      });
      const transferredOffered = await transaction.book.updateMany({
        where: { id: { in: offeredBookIds }, ownerId: request.requesterId },
        data: { ownerId },
      });

      if (
        accepted.count !== 1 ||
        transferredTarget.count !== 1 ||
        transferredOffered.count !== offeredBookIds.length
      ) {
        throw conflict('Книги вже недоступні для цього обміну');
      }

      await transaction.exchangeRequest.updateMany({
        where: {
          id: { not: requestId },
          decisionStatus: 'PENDING',
          OR: [
            { bookId: { in: [targetBookId, ...offeredBookIds] } },
            {
              offeredBooks: {
                some: { bookId: { in: [targetBookId, ...offeredBookIds] } },
              },
            },
          ],
        },
        data: { decisionStatus: 'REJECTED', decidedAt },
      });
    } else {
      const rejected = await transaction.exchangeRequest.updateMany({
        where: {
          id: requestId,
          ownerId,
          decisionStatus: 'PENDING',
        },
        data: { decisionStatus: 'REJECTED', decidedAt },
      });

      if (rejected.count !== 1) {
        throw conflict('Рішення щодо цього запиту вже прийнято');
      }
    }

    const updatedRequest = await transaction.exchangeRequest.findUniqueOrThrow({
      where: { id: requestId },
      include: exchangeDetailsInclude,
    });

    return toExchangeRequestDto(updatedRequest);
  });
}
