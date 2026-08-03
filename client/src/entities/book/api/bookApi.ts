import { httpClient } from '@/shared/api/httpClient';
import type { Book, BookFormValues, BooksQuery, Paginated } from '../model/types';

function toBookRequest(
  values: BookFormValues,
): FormData | { name: string; author: string; photoUrl?: string | null } {
  if (values.photoFile) {
    const form = new FormData();
    form.append('name', values.name);
    form.append('author', values.author);
    form.append('photo', values.photoFile);
    return form;
  }

  const body: { name: string; author: string; photoUrl?: string | null } = {
    name: values.name,
    author: values.author,
  };
  if (values.photoUrl !== undefined) body.photoUrl = values.photoUrl;
  return body;
}

export const bookApi = {
  list: (query: BooksQuery) =>
    httpClient
      .get<Paginated<Book>>('/books', {
        params: {
          search: query.search || undefined,
          sort: query.sort,
          page: query.page,
          limit: query.limit,
        },
      })
      .then((res) => res.data),

  getById: (id: string) =>
    httpClient.get<{ book: Book }>(`/books/${id}`).then((res) => res.data.book),

  listMine: () => httpClient.get<{ data: Book[] }>('/me/books').then((res) => res.data.data),

  create: (values: BookFormValues) =>
    httpClient.post<{ book: Book }>('/me/books', toBookRequest(values)).then((res) => res.data.book),

  update: (id: string, values: BookFormValues) =>
    httpClient
      .patch<{ book: Book }>(`/me/books/${id}`, toBookRequest(values))
      .then((res) => res.data.book),

  remove: (id: string) => httpClient.delete(`/books/${id}`).then(() => undefined),
};
