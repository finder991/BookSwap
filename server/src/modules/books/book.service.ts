import { prisma } from '../../lib/prisma';
import { Prisma } from '../../generated/prisma/client';
import { conflict, forbidden, notFound } from '../../lib/http-error';
import { buildMeta, toSkipTake, type Paginated } from '../../lib/pagination';
import { runSerializable } from '../../lib/transaction';
import type { AuthUser } from '../../types/express';
import { toBookDto, type BookDto } from './book.mapper';
import type { ListBooksQuery } from './book.schema';
import { removeUploadedPhotoIfUnreferenced } from '../../lib/upload-cleanup';

const ownerSelect = { owner: { select: { id: true, name: true } } } satisfies Prisma.BookInclude;

const ORDER_BY: Record<ListBooksQuery['sort'], Prisma.BookOrderByWithRelationInput[]> = {
  name_asc: [{ name: 'asc' }, { id: 'asc' }],
  name_desc: [{ name: 'desc' }, { id: 'asc' }],
  author_asc: [{ author: 'asc' }, { id: 'asc' }],
  author_desc: [{ author: 'desc' }, { id: 'asc' }],
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
};

export async function listBooks(query: ListBooksQuery): Promise<Paginated<BookDto>> {
  const { search, sort, page, limit } = query;

  const where: Prisma.BookWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { author: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  const [total, books] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      orderBy: ORDER_BY[sort],
      include: ownerSelect,
      ...toSkipTake(page, limit),
    }),
  ]);

  return { data: books.map(toBookDto), meta: buildMeta(page, limit, total) };
}

export async function getBookById(id: string): Promise<BookDto> {
  const book = await prisma.book.findUnique({ where: { id }, include: ownerSelect });
  if (!book) throw notFound('Книгу не знайдено');
  return toBookDto(book);
}

export async function listUserBooks(ownerId: string): Promise<BookDto[]> {
  const books = await prisma.book.findMany({
    where: { ownerId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: ownerSelect,
  });
  return books.map(toBookDto);
}

export interface CreateBookData {
  name: string;
  author: string;
  photoUrl?: string;
}

export async function createBook(ownerId: string, data: CreateBookData): Promise<BookDto> {
  const book = await prisma.book.create({
    data: { name: data.name, author: data.author, photoUrl: data.photoUrl ?? null, ownerId },
    include: ownerSelect,
  });
  return toBookDto(book);
}

export interface UpdateBookData {
  name?: string;
  author?: string;
  photoUrl?: string | null;
}

async function ensureBookIsNotInPendingExchange(
  transaction: Prisma.TransactionClient,
  bookId: string,
): Promise<void> {
  const pendingRequest = await transaction.exchangeRequest.findFirst({
    where: {
      decisionStatus: 'PENDING',
      OR: [{ bookId }, { offeredBooks: { some: { bookId } } }],
    },
    select: { id: true },
  });

  if (pendingRequest) {
    throw conflict('Книгу не можна змінити, доки вона бере участь у запиті на обмін');
  }
}

export async function updateBook(id: string, ownerId: string, data: UpdateBookData): Promise<BookDto> {
  const { updated, previousPhotoUrl } = await runSerializable(async (transaction) => {
    const book = await transaction.book.findUnique({ where: { id } });
    if (!book) throw notFound('Книгу не знайдено');
    if (book.ownerId !== ownerId) throw forbidden('Можна редагувати лише власні книги');

    await ensureBookIsNotInPendingExchange(transaction, id);

    const updatedBook = await transaction.book.update({
      where: { id },
      data,
      include: ownerSelect,
    });
    return { updated: updatedBook, previousPhotoUrl: book.photoUrl };
  });

  if (data.photoUrl !== undefined && data.photoUrl !== previousPhotoUrl) {
    await removeUploadedPhotoIfUnreferenced(previousPhotoUrl);
  }
  return toBookDto(updated);
}

export async function deleteBook(id: string, actor: AuthUser): Promise<void> {
  const photoUrl = await runSerializable(async (transaction) => {
    const book = await transaction.book.findUnique({ where: { id } });
    if (!book) throw notFound('Книгу не знайдено');

    const isOwner = book.ownerId === actor.id;
    if (!isOwner && actor.role !== 'ADMIN') {
      throw forbidden('Можна видаляти лише власні книги');
    }

    await transaction.exchangeRequest.updateMany({
      where: {
        decisionStatus: 'PENDING',
        OR: [{ bookId: id }, { offeredBooks: { some: { bookId: id } } }],
      },
      data: { decisionStatus: 'REJECTED', decidedAt: new Date() },
    });
    await transaction.book.delete({ where: { id } });
    return book.photoUrl;
  });

  await removeUploadedPhotoIfUnreferenced(photoUrl);
}
