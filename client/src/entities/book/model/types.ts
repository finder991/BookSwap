export interface BookOwner {
  id: string;
  name: string;
}

export interface Book {
  id: string;
  name: string;
  author: string;
  photoUrl: string | null;
  ownerId: string;
  owner: BookOwner;
  createdAt: string;
}

export type BookSort = 'name_asc' | 'name_desc' | 'author_asc' | 'author_desc' | 'newest';

export interface BooksQuery {
  search: string;
  sort: BookSort;
  page: number;
  limit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface BookFormValues {
  name: string;
  author: string;
  photoUrl?: string | null;
  photoFile?: File | null;
}
